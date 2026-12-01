import assert from 'node:assert/strict';

export function createSuite({ page, log, screenshot, launch, finished }) {
  /**
   * Puppet Workshop: level 1 turned twice, the cam refitted, turned on to Take a bow (0/0); level 2's first case turned
   * with the unmet fit (a stretch), Show a hint (the cam refits itself, one hint), turned to the bow, an upright phone
   * screenshot of the next case, then every case and the free show played out (0/1).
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
        return { k: s.k, fit: s.fit, ask: s.ask, index: s.index, hints: s.hints, canBow: s.canBow };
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

    await launch('puppet-workshop', 1);
    await settle();
    await wheel();
    await wheel();
    assert.deepEqual(await state(), { k: 2, fit: 'down', ask: null, index: 0, hints: 0, canBow: false });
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
    log(
      'Puppet Workshop 1 and 2: turns, refit, Take a bow; unmet look, Show a hint, met asks, upright shot, 0/1 passed',
    );
  }
  return { puppetWorkshopPlay };
}
