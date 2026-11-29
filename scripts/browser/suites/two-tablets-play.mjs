import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  /** Two Tablets by touch and keys: level 1 with a crib sign (stamps the key), an unknown sign (not yet), one wrong reading (the one miss), one Show me (dims a card), a portrait screenshot, then the ghost finger to a finish; level 2 with a wrong reading and a Show me, then a finish. */
  async function twoTabletsPlay() {
    // TABLETS_LEVELS=3 plays only level 3 (a new tablet).
    const levels = (process.env.TABLETS_LEVELS ?? '1,2,3').split(',');
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.misses,
          hints: g.hints,
          picks: [...g.picks],
          right: [...g.right],
          stamped: [...g.stamped],
          dimmed: g.dimmed.map((d) => [...d]),
          finished: g.finished,
        };
      });
    /** Taps the ghost finger's next target until the round is finished. */
    const botFinish = async () => {
      for (let i = 0; i < 80; i++) {
        const done = await page.evaluate(() => neo.scene.finished || neo.scene.game.finished);
        if (done) return;
        await page.evaluate(() => {
          const intent = neo.scene.game.autotouch();
          if (intent) kit.tapOn(intent.tap.on);
        });
        await page.waitForTimeout(220);
      }
    };
    /** A wrong card for group 0, pressed, then Read it. */
    const wrongReading = async () => {
      await page.evaluate(() => {
        const g = neo.scene.game;
        const grp = g.round.def.groups;
        grp.forEach((gr, gi) => {
          if (g.right.has(gi)) return;
          const wrong = gr.candidates.findIndex((c, ci) => c !== gr.answer && !g.dimmed[gi].has(ci));
          kit.tapOn(g.cards[gi][wrong]);
        });
        kit.tapOn(g.buttons[0]);
      });
      await page.waitForTimeout(300);
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    if (levels.includes('3')) await levelThree();
    if (!levels.includes('1') && !levels.includes('2')) return;
    await launch('two-tablets', 1, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    // A first-tablet sign stamps its sound into the key strip; the unknown sign says "not yet" and stamps nothing.
    await page.evaluate(() => kit.tapOn(neo.scene.game.cribSigns[0][0]));
    await page.evaluate(() => kit.tapOn(neo.scene.game.groupSigns[0][1]));
    await page.waitForTimeout(200);
    let s = await state();
    assert.deepEqual(s.stamped, [0], 'the tapped crib sign is stamped, the unknown sign is not');
    // Keys: the first arrow shows the ring, Enter taps the first stop (a crib picture, free).
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    s = await state();
    assert.equal(s.misses, 0, 'looking things up is never a miss');
    // One wrong reading is one miss.
    await wrongReading();
    s = await state();
    assert.equal(s.misses, 1, 'one miss for the wrong reading');
    assert.deepEqual(s.picks, [-1], 'a wrong group goes back to unchosen');
    // Show me dims one card that cannot be it.
    await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.hints, 1, 'one hint request');
    assert.equal(s.dimmed[0].length, 1, 'one card dimmed');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(400);
    await screenshot('two-tablets-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await botFinish();
    await finished('two-tablets');
    const r = await page.evaluate(() => kit.store.stats('two-tablets').history.at(-1));
    assert.equal(r.misses, 1);
    assert.equal(r.hints, 1);

    // Level 2: two unknown signs; a wrong reading, one Show me, then the finish.
    await launch('two-tablets', 2, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    await wrongReading();
    await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.misses, 1, 'a wrong commit with two wrong groups is one miss');
    assert.equal(s.hints, 1);
    await botFinish();
    await finished('two-tablets');
    const r2 = await page.evaluate(() => kit.store.stats('two-tablets').history.at(-1));
    assert.equal(r2.misses, 1);
    assert.equal(r2.hints, 1);
  }
  /**
   * Level 3 upright: three groups. Reading the third group as starfish (one of its two readings from the crib alone) is
   * a miss while the first two read rightly; then starlight finishes the round.
   */
  async function levelThree() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return { misses: g.misses, hints: g.hints, right: [...g.right], glow: { ...g.glow } };
      });
    const pick = (group, word) =>
      page.evaluate(
        ([group, word]) => {
          const g = neo.scene.game;
          kit.tapOn(g.cards[group][g.round.def.groups[group].candidates.indexOf(word)]);
        },
        [group, word],
      );
    const read = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[0]));
      await page.waitForTimeout(300);
    };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await launch('two-tablets', 3, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => neo.scene.game.round.def.groups.length), 3);
    // The second group (pancake) and a wrong third (starfish, which the crib alone allows): one miss.
    await pick(0, 'starfish');
    await pick(1, 'pancake');
    await pick(2, 'starfish');
    await read();
    let s = await state();
    assert.equal(s.misses, 1, 'a reading the crib allows but the tablet does not is a miss');
    assert.deepEqual(s.right.sort(), [0, 1], 'the right groups stay read');
    await screenshot('two-tablets-level3-portrait');
    await pick(2, 'starlight');
    await read();
    await finished('two-tablets');
    const r = await page.evaluate(() => kit.store.stats('two-tablets').history.at(-1));
    assert.deepEqual([r.misses, r.hints, r.level], [1, 0, 3]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
  }
  return { twoTabletsPlay };
}
