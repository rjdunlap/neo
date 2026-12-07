import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  /** Market Days by touch and keys (arrow, 2, Enter on level 1): level 1 with a banner placed beside a town of the same banner (the one miss), Undo, two Hint requests (glow, then place), then the ghost finger's taps to a finish and a portrait screenshot; level 3 with Why? (uncounted) and the finish on three banners; level 4 with a wrong first banner that runs into a dead end (not a miss), Undo, one Hint, Why? on the square and the ghost finger's finish, with a screenshot (MARKET_PHONE=1 plays level 4 alone, upright on a touch phone). */
  const tapOn = (path) =>
    page.evaluate((path) => kit.tapOn(path.split('.').reduce((o, k) => o[k], neo.scene.game)), path);
  const state = () =>
    page.evaluate(() => {
      const g = neo.scene.game;
      return { misses: g.misses, hints: g.hints, assign: [...g.assign], finished: g.finished };
    });
  /** Taps the ghost finger's next target until the round is finished. */
  const botFinish = async () => {
    for (let i = 0; i < 60; i++) {
      const done = await page.evaluate(() => neo.scene.finished || neo.scene.game.finished);
      if (done) return;
      await page.evaluate(() => {
        const intent = neo.scene.game.autotouch();
        if (intent) kit.tapOn(intent.tap.on);
      });
      await page.waitForTimeout(220);
    }
  };
  async function marketDaysPlay() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    // MARKET_PHONE=1: the fixture opens a 390 × 844 touch phone, and only level 4 is played (upright).
    if (process.env.MARKET_PHONE !== '1') await levelsOneToThree();
    await levelFour();
  }

  async function levelsOneToThree() {
    await launch('market-days', 1, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    // Keys: the first arrow shows the ring, 2 picks the second banner, Enter sets it on the ringed town (then Enter clears it again).
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('2');
    const ringed = await page.evaluate(() => neo.scene.game.focus);
    await page.keyboard.press('Enter');
    const keyed = await page.evaluate(() => neo.scene.game.assign[neo.scene.game.focus]);
    assert.ok(
      ringed !== null && keyed === 1,
      `keys set banner 2 on the ringed town (ring ${ringed}, banner ${keyed})`,
    );
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    assert.equal(
      await page.evaluate(() => neo.scene.game.assign[neo.scene.game.focus]),
      -1,
      'Enter again clears it',
    );
    await launch('market-days', 1, 'Mia', 'grownup'); // a fresh round: the keyed banner may itself have clashed
    await page.waitForTimeout(400);
    // A miss: a banner on a town beside a town that already holds it.
    const clash = await page.evaluate(async () => {
      const L = await import('/src/games/market-days/logic.ts');
      const g = neo.scene.game;
      const near = L.neighbourLists(g.round.map);
      for (let t = 0; t < g.assign.length; t++) {
        if (g.assign[t] !== -1) continue;
        const n = near[t].find((n) => g.assign[n] !== -1);
        if (n !== undefined) return { town: t, banner: g.assign[n] };
      }
      return null;
    });
    assert.ok(clash, 'a town beside a preset town');
    await page.evaluate((b) => kit.tapOn(neo.scene.game.banners[b]), clash.banner);
    await page.evaluate((t) => kit.tapOn(neo.scene.game.towns[t]), clash.town);
    await page.waitForTimeout(300);
    let s = await state();
    assert.equal(s.misses, 1, 'one miss for the clash');
    await page.waitForTimeout(500);
    await tapOn('buttons.1'); // Undo
    s = await state();
    assert.equal(s.assign[clash.town], -1, 'undo clears the clash');
    await tapOn('hintBtn');
    await page.waitForTimeout(500);
    await tapOn('hintBtn');
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.hints, 2, 'two hint requests');
    assert.equal(s.misses, 1);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(400);
    await screenshot('market-days-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await botFinish();
    await finished('market-days');
    const r = await page.evaluate(() => kit.store.stats('market-days').history.at(-1));
    assert.equal(r.misses, 1);
    assert.equal(r.hints, 2);

    // Level 3: Why? explains and is not a hint; the round ends on three banners.
    await launch('market-days', 3, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    await tapOn('whyBtn');
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.hints, 0, 'Why? is not a hint');
    await botFinish();
    await finished('market-days');
    const r3 = await page.evaluate(() => kit.store.stats('market-days').history.at(-1));
    assert.equal(r3.misses, 0);
    assert.equal(r3.hints, 0);

    // Level 4, Four days: a legal but wrong banner leaves a town that runs out (glowed, not a miss); Undo; one Hint names a
    // town with one day left; Why? glows the square of four; the ghost finger follows the chain to the one finish.
  }

  async function levelFour() {
    if (process.env.MARKET_PHONE === '1') await page.setViewportSize({ width: 390, height: 844 });
    await launch('market-days', 4, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    const wrong = await page.evaluate(async () => {
      const L = await import('/src/games/market-days/logic.ts');
      const g = neo.scene.game;
      const answer = L.solve(g.round.map, 4, g.assign, 1)[0];
      for (let t = 0; t < g.assign.length; t++)
        if (g.assign[t] === -1)
          for (const b of L.options(g.round.map, g.assign, t, 4))
            if (b !== answer[t]) return { town: t, banner: b };
      return null;
    });
    assert.ok(wrong, 'a legal wrong first banner exists');
    await page.evaluate((b) => kit.tapOn(neo.scene.game.banners[b]), wrong.banner);
    await page.evaluate((t) => kit.tapOn(neo.scene.game.towns[t]), wrong.town);
    await page.waitForTimeout(300);
    const dead = await page.evaluate(() => ({
      glow: [...neo.scene.game.glowSet],
      misses: neo.scene.game.misses,
    }));
    assert.equal(dead.glow.length, 1, `a dead end glows the town that runs out (${JSON.stringify(dead)})`);
    assert.equal(dead.misses, 0, 'a dead end is not a miss');
    await tapOn('buttons.1'); // Undo
    await page.waitForTimeout(200);
    await tapOn('hintBtn');
    await page.waitForTimeout(300);
    const hinted = await page.evaluate(async () => {
      const L = await import('/src/games/market-days/logic.ts');
      const g = neo.scene.game;
      return {
        town: g.glowTown,
        left: L.options(g.round.map, g.assign, g.glowTown, 4).length,
        hints: g.hints,
      };
    });
    assert.equal(hinted.left, 1, `the hint names a town with one day left (${JSON.stringify(hinted)})`);
    await tapOn('whyBtn');
    await page.waitForTimeout(300);
    assert.equal(
      await page.evaluate(() => neo.scene.game.glowSet.length),
      4,
      'Why? glows the square of four',
    );
    await page.waitForTimeout(300);
    await screenshot(
      process.env.MARKET_PHONE === '1' ? 'market-days-four-days-upright' : 'market-days-four-days',
    );
    await botFinish();
    await finished('market-days');
    const r4 = await page.evaluate(() => kit.store.stats('market-days').history.at(-1));
    assert.equal(r4.misses, 0);
    assert.equal(r4.hints, 1);
  }
  return { marketDaysPlay };
}
