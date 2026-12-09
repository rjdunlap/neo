import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  /** Two Tablets by touch and keys: level 1 with a crib sign (stamps the key), an unknown sign (not yet), one wrong reading (the one miss), one Show me (dims a card), a portrait screenshot, then the ghost finger to a finish; level 2 with a wrong reading and a Show me, then a finish. */
  async function twoTabletsPlay() {
    // TABLETS_LEVELS=3 plays only level 3 (a new tablet); TABLETS_LEVELS=4 only level 4 (follow the trail);
    // TABLETS_LEVELS=5 only level 5 (a fresh tablet, seeded); TABLETS_LEVELS=6 only level 6 (another fresh tablet, seeded).
    const levels = (process.env.TABLETS_LEVELS ?? '1,2,3,4').split(',');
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
    if (levels.includes('4')) await levelFour();
    if (levels.includes('5')) await levelSeeded(5, botFinish);
    if (levels.includes('6')) await levelSeeded(6, botFinish);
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
  /**
   * Level 4 upright: the snowflake trap on the second group is a miss while the first and third read rightly. Show me on
   * the second group dims snowman, then dims the trap and glows the flake sign in the first group (the `used` hint).
   */
  async function levelFour() {
    const g = () =>
      page.evaluate(() => {
        const t = neo.scene.game;
        return {
          misses: t.misses,
          hints: t.hints,
          right: [...t.right],
          dimmed: t.dimmed.map((d) =>
            [...d].map((c) => t.round.def.groups[t.dimmed.indexOf(d)].candidates[c]),
          ),
          glow: { ...t.glow },
        };
      });
    const pick = (group, word) =>
      page.evaluate(
        ([group, word]) => {
          const t = neo.scene.game;
          kit.tapOn(t.cards[group][t.round.def.groups[group].candidates.indexOf(word)]);
        },
        [group, word],
      );
    const press = async (b) => {
      await page.evaluate((b) => kit.tapOn(neo.scene.game.buttons[b]), b);
      await page.waitForTimeout(700);
    };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await launch('two-tablets', 4, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => neo.scene.game.round.def.groups.length), 3);
    await pick(0, 'snowflake');
    await pick(1, 'snowflake');
    await pick(2, 'footprint');
    await press(0);
    let s = await g();
    assert.equal(s.misses, 1, 'snowflake fits the first tablet on the second group, but not the first group');
    assert.deepEqual(s.right.sort(), [0, 2]);
    await press(1);
    s = await g();
    assert.deepEqual(
      s.dimmed[1],
      ['snowman'],
      'the first Show me dims the card no key allows, never the trap',
    );
    await press(1);
    s = await g();
    assert.deepEqual(s.dimmed[1].sort(), ['snowflake', 'snowman'], 'the second dims the trap');
    assert.deepEqual(s.glow.groupSign, [0, 1], 'and glows the flake sign in the first group');
    await screenshot('two-tablets-level4-used-portrait');
    await pick(1, 'snowball');
    await press(0);
    await finished('two-tablets');
    const r = await page.evaluate(() => kit.store.stats('two-tablets').history.at(-1));
    assert.deepEqual([r.misses, r.hints, r.level], [1, 2, 4]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
  }
  /**
   * Level 5 upright: a seeded case. Every group's answer except one trap (a wrong card the first tablet alone allows) is a
   * miss that keeps the right groups read; one Show me, then the ghost finger finishes.
   */
  /** Levels 5 and 6 deal seeded cases: a trap miss, one Show me, then the ghost finger to the finish. */
  async function levelSeeded(level, botFinish) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await launch('two-tablets', level, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const t = neo.scene.game;
      return { level: t.round.level, groups: t.round.def.groups.length, crib: t.round.def.crib.length };
    });
    assert.deepEqual(
      info,
      { level, groups: 3, crib: 2 },
      'a seeded case has two first-tablet words and three groups',
    );
    // Find a trap with the game's own rules: a wrong card that fits a key of the first tablet.
    const trap = await page.evaluate(async () => {
      const t = neo.scene.game;
      const { readings } = await import('/src/games/two-tablets/logic.ts');
      const def = t.round.def;
      for (let gi = 0; gi < def.groups.length; gi++) {
        const w = readings(def, def.groups[gi]).find((c) => c !== def.groups[gi].answer);
        if (w) return { gi, w };
      }
      return null;
    });
    assert.ok(trap, 'every seeded case has a trap');
    await page.evaluate(({ gi, w }) => {
      const t = neo.scene.game;
      t.round.def.groups.forEach((gr, i) =>
        kit.tapOn(t.cards[i][gr.candidates.indexOf(i === gi ? w : gr.answer)]),
      );
      kit.tapOn(t.buttons[0]);
    }, trap);
    await page.waitForTimeout(300);
    let s = await page.evaluate(() => ({ misses: neo.scene.game.misses, right: [...neo.scene.game.right] }));
    assert.equal(s.misses, 1, 'a trap is a miss');
    assert.equal(s.right.length, 2, 'the other groups stay read');
    await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
    await page.waitForTimeout(300);
    await screenshot(`two-tablets-level${level}-portrait`);
    await botFinish();
    await finished('two-tablets');
    const r = await page.evaluate(() => kit.store.stats('two-tablets').history.at(-1));
    assert.deepEqual([r.misses, r.level], [1, level]);
    assert.ok(r.hints >= 1, 'the Show me press is counted');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
  }
  return { twoTabletsPlay };
}
