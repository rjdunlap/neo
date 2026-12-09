import assert from 'node:assert/strict';

// Orbit Garden levels 1–6 on an upright phone: free wrong tosses, one hint, finish and a sticker each.
// ORBIT_LEVELS=3 plays level 3 alone; use 4 for the speed slider, 5 for paired pulls, or 6 for starting heights.
export function createSuite({ page, launch, finished, screenshot }) {
  async function orbitGardenPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          upright: neo.view.upright,
          phase: g.phase,
          garden: g.garden,
          target: g.plan.gardens[g.garden]?.target,
          glowing: g.glowing,
          score: [g.score.misses, g.score.hints],
          flowers: g.flowerSpots.length,
          stickers: kit.store.data.stickers.length,
        };
      });
    const ready = () =>
      page.waitForFunction(() => neo.scene.game?.phase === 'ready', null, { timeout: 15000 });
    const toss = async (name) => {
      await ready();
      const point = await page.evaluate((name) => {
        const { node } = neo.scene.game.buttons.find((b) => b.toss === name);
        const p = node.toGlobal({ x: 0, y: 0 });
        const canvas = document.querySelector('canvas').getBoundingClientRect();
        return { x: p.x + canvas.left, y: p.y + canvas.top };
      }, name);
      await page.touchscreen.tap(point.x, point.y);
      await page.waitForTimeout(150);
    };
    const savedScore = () =>
      page.evaluate(() => {
        const round = kit.store.stats('orbit-garden').history.at(-1);
        return [round.misses, round.hints];
      });

    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    if (process.env.ORBIT_LEVELS === '3') return levelThree();
    if (process.env.ORBIT_LEVELS === '4') return levelFour();
    if (process.env.ORBIT_LEVELS === '5') return levelFive();
    if (process.env.ORBIT_LEVELS === '6') return levelSix();
    await launch('orbit-garden', 1, 'Mia', 'school');
    await page.waitForFunction(() => neo.view.upright === true, null, { timeout: 5000 }).catch(() => {});
    const first = await state();
    assert.equal(first.upright, true);
    await toss('soft');
    assert.equal((await state()).phase, 'flying');
    await toss('hard');
    let s = await state();
    assert.equal(s.flowers, 1, 'the soft toss landed and grew a flower');
    assert.deepEqual(s.score, [0, 0], 'a landing and a leaving are free tries');
    await screenshot('orbit-garden-1-upright');
    await toss('middle');
    await finished('orbit-garden');
    assert.deepEqual(await savedScore(), [0, 0]);
    assert.equal((await state()).stickers, first.stickers + 1);

    await launch('orbit-garden', 2, 'Mia', 'school');
    s = await state();
    // A wrong toss in the first garden: the loop misses the hoop, freely.
    const wrong = ['dip', 'middleDip', 'round'].find((t) => t !== s.target);
    await toss(wrong);
    await ready();
    assert.deepEqual((await state()).score, [0, 0], 'a loop that misses the hoop is free');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.glowing, s.target, 'the hint glows the finishing toss');
    assert.deepEqual(s.score, [0, 1]);
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.deepEqual((await state()).score, [0, 1], 'one hint per garden');
    for (let garden = 0; garden < 3; garden++) {
      await ready();
      s = await state();
      assert.equal(s.garden, garden);
      await toss(s.target);
      if (garden === 1) {
        await page.waitForFunction(() => neo.scene.game.phase === 'cheer', null, { timeout: 15000 });
        await screenshot('orbit-garden-2-upright');
      }
    }
    await finished('orbit-garden');
    assert.deepEqual(await savedScore(), [0, 1]);
    assert.equal((await state()).stickers, first.stickers + 2);
    await levelThree();

    async function levelFive() {
      const stickers = () => page.evaluate(() => kit.store.data.stickers.length);
      const before = await stickers();
      await page.evaluate(() => {
        kit.store.data.settings.showWords = true;
      });
      await launch('orbit-garden', 5, 'Mia', 'school');
      const comparison = () =>
        page.evaluate(() => {
          const { worlds, progress, advanceButton, glow, selected, flights } = neo.scene.game;
          return {
            upright: neo.view.upright,
            board: progress.board,
            pulled: Object.fromEntries(worlds.map((w) => [w.pull, w.ending.visible ? w.result.text : ''])),
            order: worlds.map((w) => w.pull),
            active: progress.active,
            tried: [...progress.tried],
            score: progress.result,
            advance: advanceButton.visible,
            glow,
            selected,
            times: flights.map((f) => f.duration),
          };
        });
      const tap = async (index) => {
        const point = await page.evaluate((index) => {
          const { tosses, advanceButton } = neo.scene.game;
          const target = index === null ? advanceButton : tosses[index].node;
          const p = target.toGlobal({ x: 0, y: 0 });
          const canvas = document.querySelector('canvas').getBoundingClientRect();
          return { x: p.x + canvas.left, y: p.y + canvas.top };
        }, index);
        await page.touchscreen.tap(point.x, point.y);
      };
      const waitForFlights = () =>
        page.waitForFunction(() => neo.scene.game?.progress.active === null, null, { timeout: 12000 });
      const hint = () => page.evaluate(() => neo.scene.game.askForHint());
      const play = async (index) => {
        await tap(index);
        assert.equal((await comparison()).active, index);
        await waitForFlights();
        return comparison();
      };

      assert.equal((await comparison()).upright, true);
      await hint();
      assert.equal((await comparison()).glow, 1);
      await hint();
      assert.deepEqual((await comparison()).score, { misses: 0, hints: 1 });

      await tap(1);
      await tap(2);
      let s = await comparison();
      assert.equal(s.active, 1, 'an extra tap cannot cut a paired flight short');
      assert.deepEqual(s.tried, [], 'neither arrival alone counts as a tried speed');
      assert.notEqual(s.times[0], s.times[1], 'the shared clock preserves the different arrival times');
      await waitForFlights();
      s = await comparison();
      assert.deepEqual(s.pulled, { weaker: 'Went round', stronger: 'Landed' });
      assert.deepEqual(s.tried, [1]);
      const initialOrder = s.order;

      s = await play(1);
      assert.deepEqual(s.tried, [1], 'replaying a toss contributes no extra progress');
      assert.equal(s.advance, false);
      assert.deepEqual(s.pulled, { weaker: 'Went round', stronger: 'Landed' });

      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForFunction(() => !neo.view.upright);
      s = await comparison();
      assert.deepEqual(s.pulled, { weaker: 'Went round', stronger: 'Landed' });
      assert.deepEqual(s.tried, [1]);
      assert.deepEqual(s.order, initialOrder);
      assert.equal(s.selected, 1);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => neo.view.upright === true);

      s = await play(2);
      assert.deepEqual(s.pulled, { weaker: 'Left the garden', stronger: 'Went round' });
      s = await play(0);
      assert.deepEqual(s.pulled, { weaker: 'Landed', stronger: 'Landed' });
      assert.equal(s.advance, true);
      await tap(null);
      s = await comparison();
      assert.equal(s.board, 1);
      assert.deepEqual(s.tried, []);
      assert.deepEqual(s.order, initialOrder);

      s = await play(0);
      assert.deepEqual(s.pulled, { weaker: 'Landed', stronger: 'Landed' });
      s = await play(2);
      assert.deepEqual(s.pulled, { weaker: 'Left the garden', stronger: 'Went round' });
      s = await play(1);
      assert.deepEqual(s.pulled, { weaker: 'Went round', stronger: 'Went round' });
      assert.equal(s.advance, true);
      await screenshot('orbit-garden-5-upright');
      await hint();
      s = await comparison();
      assert.equal(s.glow, null, 'once all tosses are tried the hint lights up Finish');
      assert.deepEqual(s.score, { misses: 0, hints: 2 });
      await tap(null);
      await finished('orbit-garden');
      assert.deepEqual(await savedScore(), [0, 2]);
      assert.equal(await stickers(), before + 1);
    }

    async function levelThree() {
      const before = (await page.evaluate(() => kit.store.data.stickers.length)) ?? 0;
      await launch('orbit-garden', 3, 'Mia', 'school');
      await page.waitForFunction(() => neo.view.upright === true, null, { timeout: 5000 }).catch(() => {});
      const buttons = await page.evaluate(() => neo.scene.game.buttons.map((b) => b.toss));
      assert.deepEqual(
        buttons,
        ['lowDip', 'middleDip', 'highDip', 'round'],
        'four toss buttons in speed order',
      );
      const hoops = await page.evaluate(() => neo.scene.game.plan.gardens.map((g) => g.hoops.length));
      assert.deepEqual(hoops, [2, 2], 'two gardens of two hoops');
      // A free wrong toss: the first button is never the finisher, and it dips inside.
      await toss('lowDip');
      await ready();
      assert.deepEqual((await state()).score, [0, 0], 'a loop that misses a hoop is free');
      await page.evaluate(() => neo.scene.game.askForHint());
      let t = await state();
      assert.equal(t.glowing, t.target, 'the hint glows the toss through both hoops');
      assert.deepEqual(t.score, [0, 1]);
      for (let garden = 0; garden < 2; garden++) {
        await ready();
        t = await state();
        assert.equal(t.garden, garden);
        if (garden === 1) await screenshot('orbit-garden-3-upright');
        await toss(t.target);
      }
      await finished('orbit-garden');
      assert.deepEqual(await savedScore(), [0, 1]);
      assert.equal((await state()).stickers, before + 1);
    }

    await levelFour();
    await levelFive();
    await levelSix();

    async function levelSix() {
      const stickers = () => page.evaluate(() => kit.store.data.stickers.length);
      const before = await stickers();
      await page.evaluate(() => {
        kit.store.data.settings.showWords = true;
      });
      await launch('orbit-garden', 6, 'Mia', 'school');
      const comparison = () =>
        page.evaluate(() => {
          const { worlds, progress, advanceButton, glow, selected, flights } = neo.scene.game;
          return {
            upright: neo.view.upright,
            board: progress.board,
            heights: Object.fromEntries(worlds.map((w) => [w.height, w.ending.visible ? w.result.text : ''])),
            order: worlds.map((w) => w.height),
            active: progress.active,
            tried: [...progress.tried],
            score: progress.result,
            advance: advanceButton.visible,
            glow,
            selected,
            times: flights.map((f) => f.duration),
          };
        });
      const tap = async (index) => {
        const point = await page.evaluate((index) => {
          const { tosses, advanceButton } = neo.scene.game;
          const target = index === null ? advanceButton : tosses[index].node;
          const p = target.toGlobal({ x: 0, y: 0 });
          const canvas = document.querySelector('canvas').getBoundingClientRect();
          return { x: p.x + canvas.left, y: p.y + canvas.top };
        }, index);
        await page.touchscreen.tap(point.x, point.y);
      };
      const waitForFlights = () =>
        page.waitForFunction(() => neo.scene.game?.progress.active === null, null, { timeout: 12000 });
      const hint = () => page.evaluate(() => neo.scene.game.askForHint());
      const play = async (index) => {
        await tap(index);
        assert.equal((await comparison()).active, index);
        await waitForFlights();
        return comparison();
      };

      assert.equal((await comparison()).upright, true);
      await hint();
      assert.equal((await comparison()).glow, 1);
      await hint();
      assert.deepEqual((await comparison()).score, { misses: 0, hints: 1 });

      await tap(1);
      await tap(2);
      let s = await comparison();
      assert.equal(s.active, 1, 'an extra tap cannot cut a paired flight short');
      assert.deepEqual(s.tried, [], 'neither arrival alone counts as a tried speed');
      await waitForFlights();
      s = await comparison();
      assert.deepEqual(s.heights, { higher: 'Went round', lower: 'Landed' });
      assert.deepEqual(s.tried, [1]);
      const initialOrder = s.order;

      s = await play(1);
      assert.deepEqual(s.tried, [1], 'replaying a toss contributes no extra progress');
      assert.equal(s.advance, false);
      assert.deepEqual(s.heights, { higher: 'Went round', lower: 'Landed' });

      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForFunction(() => !neo.view.upright);
      s = await comparison();
      assert.deepEqual(s.heights, { higher: 'Went round', lower: 'Landed' });
      assert.deepEqual(s.tried, [1]);
      assert.deepEqual(s.order, initialOrder);
      assert.equal(s.selected, 1);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => neo.view.upright === true);

      s = await play(2);
      assert.deepEqual(s.heights, { higher: 'Left the garden', lower: 'Went round' });
      s = await play(0);
      assert.deepEqual(s.heights, { higher: 'Landed', lower: 'Landed' });
      assert.equal(s.advance, true);
      await screenshot('orbit-garden-6-upright');
      await hint();
      s = await comparison();
      assert.equal(s.glow, null, 'once all tosses are tried the hint lights up Finish');
      assert.deepEqual(s.score, { misses: 0, hints: 1 });
      await tap(null);
      await finished('orbit-garden');
      assert.deepEqual(await savedScore(), [0, 1]);
      assert.equal(await stickers(), before + 1);
    }

    async function levelFour() {
      const before = (await page.evaluate(() => kit.store.data.stickers.length)) ?? 0;
      await launch('orbit-garden', 4, 'Mia', 'grownup');
      await page.waitForFunction(() => neo.view.upright === true, null, { timeout: 5000 }).catch(() => {});
      await ready();
      const s0 = await page.evaluate(() => {
        const g = neo.scene.game;
        return {
          upright: neo.view.upright,
          speed: g.speed,
          gardens: g.plan.gardens.length,
          buttons: g.buttons.length,
        };
      });
      assert.equal(s0.upright, true);
      assert.equal(s0.speed, 0.6);
      assert.equal(s0.gardens, 3);
      assert.equal(s0.buttons, 0);

      const tapObj = async (pick) => {
        const pt = await page.evaluate((pick) => {
          const g = neo.scene.game;
          const obj = g[pick];
          const p = obj.toGlobal({ x: 0, y: 0 });
          const canvas = document.querySelector('canvas').getBoundingClientRect();
          return { x: p.x + canvas.left, y: p.y + canvas.top };
        }, pick);
        await page.touchscreen.tap(pt.x, pt.y);
        await page.waitForTimeout(120);
      };

      // Free try at V_START = 0.60: lands and grows a flower with zero misses.
      await tapObj('tossBtn');
      await ready();
      let s4 = await page.evaluate(() => {
        const g = neo.scene.game;
        return {
          flowers: g.flowerSpots.length,
          score: [g.score.misses, g.score.hints],
          live: g.live4.length,
        };
      });
      assert.equal(s4.flowers, 1, '0.60 landed and grew a flower');
      assert.deepEqual(s4.score, [0, 0], 'a landing on level 4 is a free try');
      assert.equal(s4.live, 1);

      // Nudge + and − buttons step by 0.01.
      await tapObj('plusBtn');
      assert.equal(await page.evaluate(() => neo.scene.game.speed), 0.61);
      await tapObj('minusBtn');
      assert.equal(await page.evaluate(() => neo.scene.game.speed), 0.6);

      // Show a hint glows the passing speed band once per garden.
      await page.evaluate(() => neo.scene.game.askForHint());
      const hintInfo = await page.evaluate(() => {
        const g = neo.scene.game;
        return {
          band: g.hintBand,
          target: g.here.targetSpeed,
          score: [g.score.misses, g.score.hints],
        };
      });
      assert.ok(
        hintInfo.band && hintInfo.band.min <= hintInfo.target && hintInfo.target <= hintInfo.band.max,
      );
      assert.deepEqual(hintInfo.score, [0, 1]);
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.score.misses, neo.scene.game.score.hints]),
        [0, 1],
      );
      await screenshot('orbit-garden-4-upright');

      // Solve all 3 gardens by dragging the slider handle (garden 0) and tapping/nudging (gardens 1–2).
      for (let garden = 0; garden < 3; garden++) {
        await ready();
        const coords = await page.evaluate(() => {
          const g = neo.scene.game;
          const L = g.sliderL;
          const target = g.here.targetSpeed;
          const t = (target - 0.5) / 1.0;
          const localTo = {
            x: L.track.a.x + (L.track.b.x - L.track.a.x) * t,
            y: L.track.a.y + (L.track.b.y - L.track.a.y) * t,
          };
          const from = g.sliderHandle.toGlobal({ x: 0, y: 0 });
          const to = g.sliderGroup.toGlobal(localTo);
          const canvas = document.querySelector('canvas').getBoundingClientRect();
          return {
            garden: g.garden,
            target,
            from: { x: from.x + canvas.left, y: from.y + canvas.top },
            to: { x: to.x + canvas.left, y: to.y + canvas.top },
          };
        });
        assert.equal(coords.garden, garden);
        await page.mouse.move(coords.from.x, coords.from.y);
        await page.mouse.down();
        await page.mouse.move(coords.to.x, coords.to.y, { steps: 8 });
        await page.mouse.up();
        await page.waitForTimeout(100);
        // Fine-nudge if pointer rounding left speed 0.01 off target.
        for (let i = 0; i < 6; i++) {
          const cur = await page.evaluate(() => neo.scene.game.speed);
          if (Math.round(cur * 100) === Math.round(coords.target * 100)) break;
          await tapObj(cur < coords.target ? 'plusBtn' : 'minusBtn');
        }
        assert.equal(await page.evaluate(() => neo.scene.game.speed), coords.target);
        await tapObj('tossBtn');
      }
      await finished('orbit-garden');
      assert.deepEqual(await savedScore(), [0, 1]);
      assert.equal((await state()).stickers, before + 1);
    }
  }
  return { orbitGardenPlay };
}
