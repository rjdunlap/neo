import assert from 'node:assert/strict';

export function createSuite({ page, log, screenshot, launch, finished }) {
  /**
   * Puppet Workshop: level 1 turned twice, the cam refitted, turned on to Take a bow (0/0); level 2's first case turned
   * with the unmet fit (a stretch), Show a hint (the cam refits itself, one hint), turned to the bow, an upright phone
   * screenshot of the next case, then every case and the free show played out (0/1); level 3's first case turned with
   * both birds moving together, cam 1 flipped so they take turns, Show a hint on the next case (cam 2 refits itself), an
   * upright phone screenshot, then played out (0/1); level 4 on an upright phone: the first case's far cam flipped, a
   * picture tapped twice before a turn (that bird's pose toggles and back), a distance-2 case with one flip, one look and
   * the second flip, Show a hint on the other case, a screenshot, then played out (0/1); level 5 on an upright phone: the
   * first case turned a full turn (one bob, a stretch), the peg's cam swapped in and turned to a met ask, the role swap's
   * pictures, the case two steps away swapped and turned by hand, Show a hint on the other, a screenshot, then played out
   * (0/1). PUPPET_LEVELS=5 (comma list) plays only those levels.
   */
  async function puppetWorkshopPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('puppet-workshop').history.at(-1);
        return [r.misses, r.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(150);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.motion && !neo.scene.game.busy),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(100);
    };
    const state = () =>
      page.evaluate(() => {
        const s = neo.scene.game.show;
        return {
          k: s.k,
          fit: s.fit,
          ask: s.ask,
          index: s.index,
          hints: s.hints,
          canBow: s.canBow,
          fit2: s.fit2,
        };
      });
    const wheel = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.wheelHit));
      await settle();
    };
    const cam = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.camHit));
      await settle();
    };
    /** Follow the ghost finger until the round finishes. */
    const playOut = async () => {
      for (let i = 0; i < 80; i++) {
        await settle();
        const done = await page.evaluate(() => {
          if (neo.scene.finished || neo.scene.game.show.done) return true;
          const m = neo.scene.game.autotouch();
          if (m) kit.tapOn(m.tap.on);
          return false;
        });
        if (done) break;
      }
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    const only = (process.env.PUPPET_LEVELS ?? '1,2,3,4,5').split(',').map(Number);

    if (only.includes(1)) {
      await launch('puppet-workshop', 1);
      await settle();
      await wheel();
      await wheel();
      assert.deepEqual(await state(), {
        k: 2,
        fit: 'down',
        ask: null,
        index: 0,
        hints: 0,
        canBow: false,
        fit2: 'down',
      });
      await cam();
      assert.deepEqual((await state()).fit, 'up', 'a tap on the cam fits it the other way round');
      assert.equal((await state()).k, 0, 'refitting returns the crank to the start pose');
      for (let i = 0; i < 5; i++) await wheel();
      assert.equal(
        await page.evaluate(() => neo.scene.game.bowButton.visible),
        false,
        'no bow before two full turns',
      );
      await wheel();
      assert.equal(
        await page.evaluate(() => neo.scene.game.bowButton.visible),
        true,
        'Take a bow after eight turns',
      );
      await page.evaluate(() => kit.tapOn(neo.scene.game.bowButton));
      await finished('puppet-workshop');
      assert.deepEqual(await score(), [0, 0]);
    }

    if (only.includes(2)) {
      await launch('puppet-workshop', 2);
      await settle();
      assert.deepEqual(
        (({ ask, fit, k }) => ({ ask, fit, k }))(await state()),
        { ask: 'bow', fit: 'down', k: 0 },
        'the first ask is a bow, starting from the fit that stretches',
      );
      await wheel();
      await wheel();
      assert.deepEqual(
        (({ index, hints }) => ({ index, hints }))(await state()),
        { index: 0, hints: 0 },
        'a stretch is an experiment: still the first case, nothing counted',
      );
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      assert.deepEqual(
        (({ fit, k, hints }) => ({ fit, k, hints }))(await state()),
        { fit: 'up', k: 0, hints: 1 },
        'Show a hint refits the cam and counts one hint',
      );
      await wheel();
      await wheel();
      assert.equal((await state()).index, 1, 'the bow meets the first ask');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await screenshot('puppet-workshop-2-upright');
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(400);
      await playOut();
      await finished('puppet-workshop');
      assert.deepEqual(await score(), [0, 1]);
    }

    if (only.includes(3)) {
      await launch('puppet-workshop', 3);
      await settle();
      assert.deepEqual(
        (({ ask, fit, fit2, k }) => ({ ask, fit, fit2, k }))(await state()),
        { ask: 'turns', fit: 'down', fit2: 'down', k: 0 },
        'the first ask is take turns, from both bumps down',
      );
      assert.ok(await page.evaluate(() => !!neo.scene.game.cam2Hit), 'level 3 has a second cam to tap');
      await wheel();
      await wheel();
      assert.deepEqual(
        (({ index, hints }) => ({ index, hints }))(await state()),
        { index: 0, hints: 0 },
        'moving together is an experiment: still the first case, nothing counted',
      );
      await cam();
      assert.deepEqual(
        (({ fit, fit2, k }) => ({ fit, fit2, k }))(await state()),
        { fit: 'up', fit2: 'down', k: 0 },
        'flipping cam 1 is equally right',
      );
      await wheel();
      await wheel();
      assert.equal((await state()).index, 1, 'taking turns meets the first ask');
      const before = await state();
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      const after = await state();
      assert.deepEqual(
        { fit: after.fit, fit2: after.fit2, hints: after.hints },
        { fit: before.fit, fit2: before.fit2 === 'down' ? 'up' : 'down', hints: 1 },
        'Show a hint refits cam 2 and counts one hint',
      );
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await screenshot('puppet-workshop-3-upright');
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(400);
      await playOut();
      await finished('puppet-workshop');
      assert.deepEqual(await score(), [0, 1]);
    }
    if (only.includes(4)) {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('puppet-workshop', 4);
      await settle();
      const show = () =>
        page.evaluate(() => {
          const s = neo.scene.game.show;
          return {
            ask: s.ask,
            fits: [s.fit, s.fit2],
            wrong: s.wrong,
            index: s.index,
            hints: s.hints,
            k: s.k,
          };
        });
      const flip = async (n) => {
        await page.evaluate((c) => kit.tapOn(c === 1 ? neo.scene.game.camHit : neo.scene.game.cam2Hit), n);
        await settle();
      };
      const look = async () => {
        await wheel();
        await wheel();
      };
      assert.deepEqual(
        (({ ask, fits, wrong }) => ({ ask, fits, wrong }))(await show()),
        { ask: ['stretch', 'bow'], fits: ['down', 'down'], wrong: [2] },
        'the first ask: the bird by the flower stretches, the far bird bows, from both bumps down',
      );
      await look();
      assert.deepEqual((await show()).index, 0, 'both stretched: still the first case');
      await flip(2);
      await look();
      assert.equal((await show()).index, 1, 'flipping the far cam meets the first ask');
      // The role swap: a picture tap before the first turn toggles that bird's pose and flips its cam.
      const before = await show();
      await page.evaluate(() => kit.tapOn(neo.scene.game.pictures[0]));
      await settle();
      const swapped = await show();
      assert.notDeepEqual(swapped.ask, before.ask, 'a picture tap changes one bird’s asked pose');
      assert.equal(swapped.wrong.length, before.wrong.length, 'the case keeps its distance');
      await page.evaluate(() => kit.tapOn(neo.scene.game.pictures[0]));
      await settle();
      assert.deepEqual((await show()).ask, before.ask, 'a second tap toggles it back');
      let manual = false;
      for (const i of [1, 2]) {
        const s = await show();
        assert.equal(s.index, i);
        if (s.wrong.length === 2 && !manual) {
          manual = true;
          await flip(s.wrong[0]);
          await look();
          const mid = await show();
          assert.deepEqual(
            [mid.index, mid.wrong.length, mid.hints],
            [i, 1, 0],
            'one right flip: one bird still wrong',
          );
          await flip(mid.wrong[0]);
          await look();
          assert.equal((await show()).index, i + 1, 'the second flip meets the ask');
        } else {
          await page.evaluate(() => neo.scene.game.askForHint());
          await settle();
          assert.equal((await show()).hints, 1, 'Show a hint counts one');
          await screenshot('puppet-workshop-4-upright');
          for (let t = 0; t < 12 && (await show()).index === i; t++) {
            await page.evaluate(() => {
              const m = neo.scene.game.autotouch();
              if (m) kit.tapOn(m.tap.on);
            });
            await settle();
          }
          assert.equal((await show()).index, i + 1, 'the ghost finger finishes the hinted case');
        }
      }
      assert.ok(manual, 'one later case starts with both cams wrong');
      await playOut();
      await finished('puppet-workshop');
      assert.deepEqual(await score(), [0, 1]);
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if (only.includes(5)) {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('puppet-workshop', 5);
      await settle();
      const cams = () =>
        page.evaluate(() => {
          const s = neo.scene.game.show;
          return {
            ask: s.ask,
            shape: s.shape,
            fits: [s.fit, s.fitTwo],
            miss: s.miss,
            index: s.index,
            hints: s.hints,
            k: s.k,
          };
        });
      const tapCam = async (n) => {
        await page.evaluate((c) => kit.tapOn(c === 1 ? neo.scene.game.camHit : neo.scene.game.cam2Hit), n);
        await settle();
      };
      const fullTurn = async () => {
        for (let t = 0; t < 4; t++) await wheel();
      };
      assert.deepEqual(
        (({ ask, shape, fits, miss }) => ({ ask, shape, fits, miss }))(await cams()),
        { ask: { bobs: 2, pose: 'bow' }, shape: 'one', fits: ['down', 'across'], miss: 'shape' },
        'the first ask: bob twice and bow, from the round cam on the shaft',
      );
      await fullTurn();
      assert.deepEqual(
        (({ index, k, hints }) => ({ index, k, hints }))(await cams()),
        { index: 0, k: 4, hints: 0 },
        'one bob and a stretch: still the first case, nothing counted',
      );
      await tapCam(2);
      const swapped = await cams();
      assert.deepEqual(
        [swapped.shape, swapped.k],
        ['two', 0],
        'a tap on the peg swaps the two-bump cam onto the shaft',
      );
      await fullTurn();
      assert.equal((await cams()).index, 1, 'two bobs and a bow meet the first ask');
      // The role swap: before the first turn each picture toggles its half of the ask and the case keeps its distance.
      const before = await cams();
      for (const i of [0, 1]) {
        await page.evaluate((n) => kit.tapOn(neo.scene.game.pictures[n]), i);
        await settle();
        const after = await cams();
        assert.notDeepEqual(after.ask, before.ask, `picture ${i + 1} changes the ask`);
        assert.equal(after.miss === 'both', before.miss === 'both', 'the case keeps its distance');
        await page.evaluate((n) => kit.tapOn(neo.scene.game.pictures[n]), i);
        await settle();
        assert.deepEqual((await cams()).ask, before.ask, 'a second tap toggles it back');
      }
      let manual = false;
      for (const i of [1, 2]) {
        const s = await cams();
        assert.equal(s.index, i);
        if (s.miss === 'both' && !manual) {
          manual = true;
          await tapCam(2);
          await fullTurn();
          const mid = await cams();
          assert.deepEqual(
            [mid.index, mid.miss, mid.hints],
            [i, 'fit', s.hints],
            'the right cam, still the wrong way round',
          );
          await tapCam(1);
          await fullTurn();
          assert.equal((await cams()).index, i + 1, 'turning the cam on the shaft meets the ask');
        } else {
          await page.evaluate(() => neo.scene.game.askForHint());
          await settle();
          assert.equal((await cams()).hints, 1, 'Show a hint counts one');
          await screenshot('puppet-workshop-5-upright');
          for (let t = 0; t < 12 && (await cams()).index === i; t++) {
            await page.evaluate(() => {
              const m = neo.scene.game.autotouch();
              if (m) kit.tapOn(m.tap.on);
            });
            await settle();
          }
          assert.equal((await cams()).index, i + 1, 'the ghost finger finishes the hinted case');
        }
      }
      assert.ok(manual, 'one later case starts two steps away');
      await playOut();
      await finished('puppet-workshop');
      assert.deepEqual(await score(), [0, 1]);
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    log(
      `Puppet Workshop ${only.join(', ')}: turns and refits, unmet looks, Show a hint, met asks, upright shots, Take a bow passed`,
    );
  }
  return { puppetWorkshopPlay };
}
