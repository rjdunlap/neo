import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  async function waveRibbonPlay() {
    // WAVE_LEVELS=4 plays only level 4 (grown-up, two pulses meet).
    const levels = (process.env.WAVE_LEVELS ?? '1,2,3,4').split(',');
    if (levels.some((l) => l !== '4')) await waveRibbonEarly();
    if (levels.includes('4')) await waveRibbonMeet();
  }

  async function waveRibbonMeet() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('wave-ribbon').history.at(-1);
        return [r.misses, r.hints, r.level];
      });
    const settle = () => page.waitForTimeout(250);
    const tap = (expr) =>
      page.evaluate((e) => kit.tapOn(new Function('g', `return ${e}`)(neo.scene.game)), expr);
    const game = () =>
      page.evaluate(() => ({
        ...neo.scene.game.seen,
        misses: neo.scene.game.misses,
        hints: neo.scene.game.hints,
        playing: neo.scene.game.playing,
        pulse: { ...neo.scene.game.pulse },
        checked: neo.scene.game.checked,
      }));
    // Headless runs slowly: wait on the scene's own clock.
    const runThrough = () =>
      page.waitForFunction(() => !neo.scene.game.playing && neo.scene.game.t >= 2.9, null, {
        timeout: 60000,
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await launch('wave-ribbon', 4, 'Alex', 'grownup');
    await page.waitForFunction(() => neo.scene.game?.claims?.length === 3);
    // Two tall up pulses: the run is free and does not unlock the cards; an early Check is free.
    await tap('g.sendButton');
    await runThrough();
    await tap('g.checkButton');
    await settle();
    let s = await game();
    assert.deepEqual(
      [s.apart, s.misses],
      [false, 0],
      'two tall up pulses tell nothing apart, and that is free',
    );
    // Make the right pulse small and up: they pass through, the cards unlock.
    await tap('g.sizeButton');
    await tap('g.sendButton');
    await page
      .waitForFunction(() => neo.scene.game.t >= 1.6 && neo.scene.game.t < 1.9, null, { timeout: 60000 })
      .catch(() => {});
    await screenshot('wave-ribbon-meet-overlap');
    await runThrough();
    s = await game();
    assert.equal(s.apart, true, 'a small pulse against the tall one tells passing from bouncing');
    const idx = await page.evaluate(() => Object.fromEntries(neo.scene.game.claims.map((c, i) => [c, i])));
    // Bounce: one miss, not two for the same choice; the run plays again.
    await tap(`g.cardNodes[${idx.bounce}]`);
    await tap('g.checkButton');
    await settle();
    await tap('g.checkButton');
    await settle();
    s = await game();
    assert.equal(s.misses, 1, 'the same wrong picture counts once');
    await tap('g.helpButton');
    await settle();
    assert.equal((await game()).hints, 1, 'Help once is one hint');
    await tap(`g.cardNodes[${idx.through}]`);
    await tap('g.checkButton');
    await settle();
    assert.equal((await game()).checked, true, 'passing through is the right picture');
    await screenshot('wave-ribbon-meet-portrait');
    await tap('g.doneButton');
    await finished('wave-ribbon');
    assert.deepEqual(await score(), [1, 1, 4], 'level 4 saved 1 miss, 1 hint');
  }

  async function waveRibbonEarly() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('wave-ribbon').history.at(-1);
        return [r.misses, r.hints];
      });
    const settle = () => page.waitForTimeout(250);
    const tap = (expr) =>
      page.evaluate((e) => kit.tapOn(new Function('g', `return ${e}`)(neo.scene.game)), expr);
    const watched = (p) =>
      page.waitForFunction((k) => neo.scene.game.seen[k].peak && neo.scene.game.seen[k].arrival, p, {
        timeout: 9000,
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: an early tick is free; Send runs the pulse to the flag; Step moves one frame; then Done 0/0.
    await launch('wave-ribbon', 1, 'Mia', 'school');
    await tap('g.doneButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.finished), false, 'an early tick does not finish');
    await tap('g.sendButton');
    await watched('medium');
    await screenshot('wave-ribbon-1-landscape');
    await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 4000 });
    await tap('g.stepButton');
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.t),
      0,
      'a step after the end starts again from flat',
    );
    await tap('g.doneButton');
    await finished('wave-ribbon');
    assert.deepEqual(await score(), [0, 0], 'level 1 saved 0 misses, 0 hints');

    // Level 2 in portrait: an early Check only nudges; both heights sent; a wrong picture is one miss (not two for the
    // same choice); Help shows the matching picture (one hint); the right picture, Check, then Done: 1 miss, 1 hint.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await launch('wave-ribbon', 2, 'Mia', 'school');
    await tap('g.checkButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.misses), 0, 'an early Check is free');
    await tap('g.presetButtons.small');
    await tap('g.sendButton');
    await watched('small');
    await tap('g.presetButtons.tall');
    await tap('g.sendButton');
    await watched('tall');
    const [right, wrong] = await page.evaluate(() => {
      const g = neo.scene.game;
      const rightId = g.round.target;
      return [
        g.round.cards.indexOf(rightId),
        g.round.cards.indexOf(rightId === 'small' ? 'tall' : 'sideways'),
      ];
    });
    await tap(`g.cardNodes[${wrong}]`);
    await tap('g.checkButton');
    await settle();
    await tap('g.checkButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.misses), 1, 'the same wrong picture counts once');
    await tap('g.helpButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.tally.count), 1, 'Help once is one hint');
    await tap(`g.cardNodes[${right}]`);
    await tap('g.checkButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.checked), true, 'the matching picture passes');
    await screenshot('wave-ribbon-portrait');
    await tap('g.doneButton');
    await finished('wave-ribbon');
    assert.deepEqual(await score(), [1, 1], 'level 2 saved 1 miss, 1 hint');

    // Level 3 on grownup band in portrait: same-size run and early Check are free; toggling Lane B and running
    // unlocks the hypothesis cards; wrong Check replays and counts once; Help once is one hint; Same mark passes.
    await launch('wave-ribbon', 3, 'Alex', 'grownup');
    await tap('g.sendButton');
    await page.waitForFunction(() => !neo.scene.game.playing && neo.scene.game.t >= 2.5, null, {
      timeout: 9000,
    });
    await tap('g.checkButton');
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.misses),
      0,
      'same-size run and early Check are free',
    );
    await tap('g.laneBButton');
    await tap('g.sendButton');
    await watched('contrast');
    const [sameIdx, soonerIdx] = await page.evaluate(() => {
      const c = neo.scene.game.round.claims;
      return [c.indexOf('same-time'), c.indexOf('tall-sooner')];
    });
    await tap(`g.claimNodes[${soonerIdx}]`);
    await tap('g.checkButton');
    await settle();
    await tap('g.checkButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.misses), 1, 'same wrong claim counts once');
    assert.equal(await page.evaluate(() => neo.scene.game.playing), true, 'wrong Check replays both lanes');
    await tap('g.helpButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.tally.count), 1, 'Help once is one hint');
    await tap(`g.claimNodes[${sameIdx}]`);
    await tap('g.checkButton');
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.checked), true, 'Same mark passes');
    await screenshot('wave-ribbon-level3-portrait');
    await tap('g.doneButton');
    await finished('wave-ribbon');
    assert.deepEqual(await score(), [1, 1], 'level 3 saved 1 miss, 1 hint');
  }
  return { waveRibbonPlay };
}
