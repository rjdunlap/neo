import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  /** Campsite by touch on an upright phone: a free tree tap and short check, the authored touching camp (one miss, checked again free), a fourth tent refused, a changed wrong camp (second miss and its hint), a Hint press, the revision and the finish. */
  async function campsitePlay() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    const tap = async (at) => {
      await page.evaluate((at) => kit.tapOn(neo.scene.game.cells[at]), at);
      await page.waitForTimeout(170);
    };
    const check = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.checkButton));
      await page.waitForTimeout(200);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.misses,
          hints: g.hints,
          tents: g.tents.slice().sort((a, b) => a - b),
          finished: g.finished,
        };
      });
    // CAMPSITE_LEVELS=3 plays level 3 alone; the default plays all three.
    const levels = (process.env.CAMPSITE_LEVELS ?? '1,2,3').split(',').map(Number);
    if (levels.includes(1)) {
      // Squares counted row by row from 0: R1C2 = 1, R1C3 = 2, R1C4 = 3, R3C3 = 10, R3C4 = 11, R4C1 = 12.
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('campsite', 1);
      await page.waitForTimeout(400);
      const [up, cell] = await page.evaluate(() => [neo.view.upright, neo.scene.game.cell]);
      assert.equal(up, true);
      assert.ok(cell >= 100, `squares are ${cell} units`);

      await tap(0);
      assert.deepEqual((await state()).tents, [], 'a tree tap lights its sides and pitches nothing');
      await tap(1);
      await check();
      assert.equal((await state()).misses, 0, 'checking a part-full camp is free');

      await tap(2);
      await tap(11);
      await tap(12);
      assert.deepEqual((await state()).tents, [1, 2, 11], 'a fourth tent is refused');
      await check();
      assert.equal((await state()).misses, 1, 'the touching camp is one miss');
      await screenshot('campsite-portrait');
      await check();
      assert.equal((await state()).misses, 1, 'the same camp checked again is free');

      await tap(11);
      await tap(12);
      await check();
      let s = await state();
      assert.equal(s.misses, 2, 'a changed wrong camp is a second miss');
      // The hint follows the spoken reason.
      await page.waitForFunction(() => neo.scene.game.hints === 1, null, { timeout: 15000 });
      s = await state();
      assert.equal(s.hints, 1, 'the second miss brings the hint by itself');
      await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
      await page.waitForTimeout(200);
      assert.equal((await state()).hints, 2, 'a Hint press counts one');

      // The revision: pack up the stray tents, pitch the answer.
      await tap(2);
      await tap(12);
      await tap(10);
      await tap(3);
      assert.deepEqual((await state()).tents, [1, 3, 10]);
      await check();
      await page.waitForTimeout(300);
      s = await state();
      assert.equal(s.finished, true);
      assert.equal(s.misses, 2);
      await finished('campsite');
      await page.setViewportSize({ width: 1024, height: 768 });
    }

    if (levels.includes(2)) {
      // Level 2 (grown-up): a 7 × 7 big camp. A wrong full camp (one miss), Hint (one), then the rule solver's tents in
      // order, then Check camp: one sticker.
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('campsite', 2);
      await page.waitForTimeout(400);
      const big = await page.evaluate(() => {
        const g = neo.scene.game;
        return { n: g.camp.n, trees: g.camp.trees, solution: g.camp.solution, cell: g.cell };
      });
      assert.equal(big.n, 7);
      assert.equal(big.trees.length, 8);
      assert.ok(big.cell >= 64, `big camp squares are ${big.cell} units`);
      await screenshot('campsite-2-portrait');
      // Eight tents on grass that is not the answer: a full wrong camp.
      const wrong = [...Array(49).keys()]
        .filter((s) => !big.trees.includes(s) && !big.solution.includes(s))
        .slice(0, 8);
      for (const s of wrong) await tap(s);
      await check();
      let b = await state();
      assert.equal(b.misses, 1, 'a full wrong big camp is one miss');
      await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
      await page.waitForTimeout(200);
      assert.equal((await state()).hints, 1, 'Hint counts one');
      for (const s of wrong) await tap(s);
      assert.deepEqual((await state()).tents, [], 'every stray tent packed up');
      for (const s of big.solution) await tap(s);
      await screenshot('campsite-2-solved');
      await check();
      await page.waitForTimeout(300);
      b = await state();
      assert.equal(b.finished, true);
      assert.deepEqual([b.misses, b.hints], [1, 1]);
      await finished('campsite');
      await page.setViewportSize({ width: 1024, height: 768 });
    }

    if (levels.includes(3)) {
      // Level 3 (school and grown-up): a 5 × 5 bigger camp. Five tents refused past the supply, a wrong full camp (one
      // miss), Hint (one) glowing a stray to pack up, then the rule solver's tents in order and Check camp.
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('campsite', 3);
      await page.waitForTimeout(400);
      const mid = await page.evaluate(() => {
        const g = neo.scene.game;
        return { n: g.camp.n, trees: g.camp.trees, solution: g.camp.solution, cell: g.cell };
      });
      assert.equal(mid.n, 5);
      assert.equal(mid.trees.length, 5);
      assert.ok(mid.cell >= 64, `bigger camp squares are ${mid.cell} units`);
      await screenshot('campsite-3-portrait');
      const wrong = [...Array(25).keys()]
        .filter((s) => !mid.trees.includes(s) && !mid.solution.includes(s))
        .slice(0, 6);
      for (const s of wrong) await tap(s);
      assert.equal((await state()).tents.length, 5, 'a sixth tent is refused');
      await check();
      let m = await state();
      assert.equal(m.misses, 1, 'a full wrong bigger camp is one miss');
      await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
      await page.waitForTimeout(200);
      assert.equal((await state()).hints, 1, 'Hint counts one');
      for (const s of wrong.slice(0, 5)) await tap(s);
      assert.deepEqual((await state()).tents, [], 'every stray tent packed up');
      for (const s of mid.solution) await tap(s);
      await check();
      await page.waitForTimeout(300);
      m = await state();
      assert.equal(m.finished, true);
      assert.deepEqual([m.misses, m.hints], [1, 1]);
      await finished('campsite');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
  }
  return { campsitePlay };
}
