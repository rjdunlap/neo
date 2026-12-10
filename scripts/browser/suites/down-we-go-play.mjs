import assert from 'node:assert/strict';

export function createSuite({ page, screenshot, launch, finished }) {
  /** Down We Go by touch: level 1 (pre-K) with a ledge tapped before the ride (free), the ride, a measured too-dark ledge twice (two misses, one glow hint), a lit ledge that is not the deepest (free), then the right ledge, and the other two dives; level 2 (school) with an unmeasured ledge (free), a requested hint, a portrait screenshot with the lantern at the darkest knot, then the right ledge on all three dives; level 3 with the other prediction first (free) and a screenshot of the plates; level 4 with the free first question wrong, one counted wrong dial and the right ones; level 5 (pre-K) with a free prediction on a dull friend, two counted taps on it once its ring shows (one glow hint), the glowing friends found hooded and a glowing friend found by a free prediction; level 5 (school) with a daylight friend tapped (free), a requested hint, a portrait screenshot hooded at the darkest knot, then the targets. */
  async function downWeGoPlay() {
    const settle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.moving),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(250);
    };
    const tapLedge = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.ledges[k]), k);
    const tapKnot = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.knotHits[k]), k);
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          idx: g.idx,
          misses: g.misses,
          hints: g.hints,
          ride: g.ride,
          glow: g.glowKnot,
          light: g.d.light,
          need: g.d.need,
          measured: g.measured,
        };
      });
    const deepestOf = (s) => s.light.reduce((best, n, k) => (n >= s.need ? k : best), 0);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    if (process.env.DOWN_WE_GO_ONLY === '6') return await sixteenPetals();
    if (process.env.DOWN_WE_GO_ONLY === '7') return await coloursFade();
    if (process.env.DOWN_WE_GO_ONLY === '8') return await fewestDips();
    // Pre-K, level 1.
    await launch('down-we-go', 1, 'Mia', 'prek');
    await settle();
    let s = await state();
    assert.equal(s.ride, true);
    await tapLedge(0); // before the ride: asked to pull the lantern down, free
    await settle();
    assert.equal((await state()).misses, 0);
    for (let k = 1; k < s.light.length; k++) {
      await tapKnot(k);
      await settle();
    }
    s = await state();
    assert.equal(s.ride, false);
    const dark = s.light.length - 1; // the last knot is always too dark
    await tapLedge(dark);
    await settle();
    await tapLedge(dark);
    await settle();
    s = await state();
    assert.equal(s.misses, 2);
    assert.equal(s.hints, 1);
    assert.equal(s.glow, deepestOf(s));
    if (deepestOf(s) > 0) {
      await tapLedge(0); // lit but not the deepest: free
      await settle();
      assert.equal((await state()).misses, 2);
    }
    await tapLedge(deepestOf(s));
    await page.waitForFunction(() => neo.scene.game.idx === 1, null, { timeout: 20000 });
    for (let dive = 1; dive < 3; dive++) {
      await settle();
      s = await state();
      for (let k = 1; k < s.light.length; k++) {
        await tapKnot(k);
        await settle();
      }
      await tapLedge(deepestOf(await state()));
      if (dive < 2) await page.waitForFunction((d) => neo.scene.game.idx === d + 1, dive, { timeout: 20000 });
    }
    await finished('down-we-go');
    const h = await page.evaluate(() => kit.store.stats('down-we-go').history.at(-1));
    assert.deepEqual([h.misses, h.hints], [2, 1]);
    // School, level 2.
    await launch('down-we-go', 2, 'Mia', 'school');
    await settle();
    s = await state();
    assert.equal(s.light.length, 5);
    await tapLedge(4); // not measured yet: a prediction, free
    await settle();
    assert.equal((await state()).misses, 0);
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    assert.equal((await state()).hints, 1);
    await tapKnot(4);
    await settle();
    await screenshot('down-we-go-darkest-knot');
    for (let dive = 0; dive < 3; dive++) {
      s = await state();
      for (let k = 0; k < s.light.length; k++) {
        await tapKnot(k);
        await settle();
      }
      await tapLedge(deepestOf(await state()));
      if (dive < 2) await page.waitForFunction((d) => neo.scene.game.idx === d + 1, dive, { timeout: 20000 });
    }
    await finished('down-we-go');
    // School, level 3: measure and plant the first cove, the OTHER prediction first (free), then the second cove.
    await launch('down-we-go', 3, 'Mia', 'school');
    await settle();
    let g = await page.evaluate(() => ({
      w: neo.scene.game.dives.map((d) => d.water),
      idx: neo.scene.game.idx,
    }));
    assert.notEqual(g.w[0], g.w[1]);
    for (let k = 0; k < 5; k++) {
      await tapKnot(k);
      await settle();
    }
    await tapLedge(deepestOf(await state()));
    await page.waitForFunction(() => neo.scene.game.predicting, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    await screenshot('down-we-go-cove-guess');
    const truthDeeper = await page.evaluate(() => {
      const [a, b] = neo.scene.game.dives;
      const dp = (d) => d.light.reduce((best, n, k) => (n >= d.need ? k : best), 0);
      return dp(b) > dp(a);
    });
    // The other plate: plates[0] is Deeper, plates[1] is Not as deep.
    await page.evaluate((i) => kit.tapOn(neo.scene.game.plates[i]), truthDeeper ? 1 : 0);
    await page.waitForFunction(() => !neo.scene.game.predicting, null, { timeout: 25000 });
    await settle();
    s = await state();
    assert.equal(s.misses, 0);
    for (let k = 0; k < 5; k++) {
      await tapKnot(k);
      await settle();
    }
    await tapLedge(deepestOf(await state()));
    await finished('down-we-go');
    // School, level 4: the free first question wrong, then a counted wrong dial, then the right ones.
    await launch('down-we-go', 4, 'Mia', 'school');
    await settle();
    const cardOf = (right) =>
      page.evaluate((right) => {
        const g = neo.scene.game;
        const q = g.qs[g.qi];
        return q.options.findIndex((o) => (o === q.answer) === right);
      }, right);
    const tapCard = (i) => page.evaluate((i) => kit.tapOn(neo.scene.game.cards[i]), i);
    await tapCard(await cardOf(false)); // first question: free
    await settle();
    assert.equal((await state()).misses, 0);
    await tapCard(await cardOf(true));
    await page.waitForFunction(() => neo.scene.game.qi === 1, null, { timeout: 20000 });
    await settle();
    await screenshot('down-we-go-dial-cards');
    await tapCard(await cardOf(false)); // second question: one miss
    await settle();
    assert.equal((await state()).misses, 1);
    await tapCard(await cardOf(true));
    await page.waitForFunction(() => neo.scene.game.qi === 2, null, { timeout: 20000 });
    await settle();
    await tapCard(await cardOf(true));
    await finished('down-we-go');
    await whoGlows();
  }

  /** Level 5, Who glows: pre-K then school (docs/definitions/down-we-go-who-glows.md#check-tier). */
  async function whoGlows() {
    const glow = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          idx: g.idx,
          misses: g.misses,
          hints: g.hints,
          ride: g.ride,
          hooded: g.hooded,
          found: g.found,
          seen: g.seen,
          glowFriend: g.glowFriend,
          light: g.g5.light,
          friends: g.g5.friends,
        };
      });
    const tapFriend = (i) => page.evaluate((i) => kit.tapOn(neo.scene.game.friendNodes[i]), i);
    const tapHood = () => page.evaluate(() => kit.tapOn(neo.scene.game.hood));
    const tapKnot = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.knotHits[k]), k);
    const targetsOf = (s) => s.friends.flatMap((f, i) => (f.glows === true ? [i] : []));
    const settle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.moving),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(250);
    };
    const nextDive = (d) => page.waitForFunction((d) => neo.scene.game.idx === d, d, { timeout: 25000 });
    // Pre-K: the authored dive first (fish at 2 glows, jelly at 2 does not, squid at 3 glows).
    await launch('down-we-go', 5, 'Mia', 'prek');
    await settle();
    let s = await glow();
    assert.deepEqual(s.light, [8, 4, 0, 0]);
    assert.equal(s.ride, true);
    for (let k = 1; k < 4; k++) {
      await tapKnot(k);
      await settle();
    }
    await tapFriend(1); // not looked at in the dark yet: a free prediction, the lantern hoods by itself
    await settle();
    s = await glow();
    assert.equal(s.misses, 0);
    assert.equal(s.seen[2], true);
    assert.equal(s.hooded, false);
    await tapFriend(1); // its ring shows it did not shine: one miss
    await settle();
    await tapFriend(1);
    await settle();
    s = await glow();
    assert.deepEqual([s.misses, s.hints], [2, 1]);
    assert.equal(s.friends[s.glowFriend].glows, true);
    await tapHood();
    await settle();
    assert.equal((await glow()).hooded, true);
    await tapFriend(0);
    await settle();
    await tapFriend(2);
    await nextDive(1);
    await settle();
    // Dive 2: a glowing friend tapped before looking is found by the prediction, free; then the hood for the other.
    s = await glow();
    for (let k = 1; k < 4; k++) {
      await tapKnot(k);
      await settle();
    }
    const [first, second] = targetsOf(s);
    await tapFriend(first);
    await settle();
    s = await glow();
    assert.equal(s.found[first], true);
    assert.equal(s.misses, 2);
    await tapHood();
    await settle();
    await tapFriend(second);
    await nextDive(2);
    await settle();
    s = await glow();
    for (let k = 1; k < 4; k++) {
      await tapKnot(k);
      await settle();
    }
    await tapHood();
    await settle();
    for (const i of targetsOf(s)) {
      await tapFriend(i);
      await settle();
    }
    await finished('down-we-go');
    let h = await page.evaluate(() => kit.store.stats('down-we-go').history.at(-1));
    assert.deepEqual([h.level, h.misses, h.hints], [5, 2, 1]);
    // School: the authored dive (fish at 0 and jelly at 2 in daylight; squid at 3 glows, fish at 3 does not, jelly at 4 glows).
    // School on a 390 × 844 phone held upright, where the hooded dark must stay readable.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('down-we-go', 5, 'Mia', 'school');
    await settle();
    s = await glow();
    assert.deepEqual(s.light, [8, 4, 1, 0, 0]);
    assert.equal(s.ride, false);
    await tapFriend(1); // daylight reaches it: can't be tested, free
    await settle();
    assert.equal((await glow()).misses, 0);
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    s = await glow();
    assert.equal(s.hints, 1);
    assert.equal(s.hooded, true);
    assert.equal(s.glowFriend, 2);
    await tapKnot(4);
    await settle();
    await page.waitForTimeout(500);
    await screenshot('down-we-go-who-glows-hooded');
    for (const i of [2, 4]) {
      await tapFriend(i);
      await settle();
    }
    for (let dive = 1; dive < 3; dive++) {
      await nextDive(dive);
      await settle();
      s = await glow();
      for (let k = 1; k < s.light.length; k++) {
        await tapKnot(k);
        await settle();
      }
      await tapHood();
      await settle();
      for (const i of targetsOf(s)) {
        await tapFriend(i);
        await settle();
      }
    }
    await finished('down-we-go');
    h = await page.evaluate(() => kit.store.stats('down-we-go').history.at(-1));
    assert.deepEqual([h.level, h.misses, h.hints], [5, 0, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    await sixteenPetals();
    await coloursFade();
  }

  /**
   * Level 7, Colours fade too, on a 390 × 844 upright phone: the red fish hung on an unmeasured ledge (free, grey), then on
   * that measured grey ledge (one miss), a requested hint, the right ledge; the middle fish after measuring; the free guess
   * plates before the blue fish; the blue fish's right ledge and a portrait screenshot with all three fish hung.
   */
  async function coloursFade() {
    const settle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.moving),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(250);
    };
    const tapLedge = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.ledges[k]), k);
    const tapKnot = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.knotHits[k]), k);
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          idx: g.idx,
          misses: g.misses,
          hints: g.hints,
          glow: g.glowKnot,
          light: g.d.light,
          need: g.d.need,
          fish: g.d.fish,
          measured: g.measured,
          hung: g.hung,
          predicting: g.predicting,
        };
      });
    const deepestOf = (s) => s.light.reduce((best, n, k) => (n >= s.need ? k : best), 0);
    const measureAll = async () => {
      const s = await state();
      for (let k = 1; k < s.light.length; k++)
        if (!s.measured[k]) {
          await tapKnot(k);
          await settle();
        }
    };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('down-we-go', 7, 'Mia', 'school');
    await settle();
    let s = await state();
    assert.equal(s.fish, 'red');
    assert.equal(s.light.length, 5);
    assert.equal(s.measured[3], false);
    await tapLedge(3); // unmeasured: red never reaches knot 3 on a fair rope, a free try
    await settle();
    s = await state();
    assert.deepEqual([s.misses, s.measured[3], s.hung[3]], [0, true, null]);
    await tapLedge(3); // now measured and grey: one miss
    await settle();
    assert.equal((await state()).misses, 1);
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    s = await state();
    assert.deepEqual([s.hints, s.glow], [1, deepestOf(s)]);
    await tapLedge(deepestOf(s));
    await page.waitForFunction(() => neo.scene.game.idx === 1, null, { timeout: 20000 });
    await settle();
    s = await state();
    assert.ok(['orange', 'yellow', 'green'].includes(s.fish));
    assert.equal(s.hung.filter(Boolean).length, 1);
    await measureAll();
    await tapLedge(deepestOf(await state()));
    await page.waitForFunction(() => neo.scene.game.idx === 2, null, { timeout: 20000 });
    await settle();
    s = await state();
    assert.equal(s.fish, 'blue');
    assert.equal(s.predicting, true);
    await page.evaluate(() => kit.tapOn(neo.scene.game.plates[1])); // "not as deep": free either way
    await settle();
    s = await state();
    assert.deepEqual([s.predicting, s.misses], [false, 1]);
    await measureAll();
    s = await state();
    const before = s.hung.findLastIndex(Boolean);
    assert.ok(deepestOf(s) > before, 'blue hangs deeper than the middle fish');
    await tapLedge(deepestOf(s));
    await page.waitForTimeout(300);
    await screenshot('down-we-go-colours-fade-three-fish');
    await finished('down-we-go');
    const h = await page.evaluate(() => kit.store.stats('down-we-go').history.at(-1));
    assert.deepEqual([h.level, h.misses, h.hints], [7, 1, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
  }

  /**
   * Level 8, Fewest dips (grown-up) on a 390 × 844 upright phone: a first dip that skips the middle, two plants on the open dark
   * floor (two misses, one glow hint), a requested hint (no dip), Start again (tally back to 0), Start again mid-walk (still 0), the over-par dive, then the two
   * logbook dives at par by halving.
   */
  async function fewestDips() {
    const settle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.moving),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(250);
    };
    const tapLedge = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.ledges[k]), k);
    const tapKnot = (k) => page.evaluate((k) => kit.tapOn(neo.scene.game.knotHits[k]), k);
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          idx: g.idx,
          dips: g.dd.dips,
          readings: g.dd.readings,
          need: g.dd.need,
          logbook: g.dd.logbook,
          misses: g.misses,
          hints: g.hints,
          glow: g.glowKnot,
          ended: g.ended,
        };
      });
    const bounds = (s) => {
      let lo = 0;
      let hi = 7;
      s.readings.forEach((r, k) => {
        if (r === null) return;
        if (r >= s.need) lo = Math.max(lo, k);
        else hi = Math.min(hi, k - 1);
      });
      return { lo, hi };
    };
    /** Halve the unknown knots until the ledge is proven, then plant on it; returns the dive's dips. */
    const halveAndPlant = async () => {
      for (;;) {
        const s = await state();
        const { lo, hi } = bounds(s);
        if (lo === hi) {
          const idx = s.idx;
          await tapLedge(lo);
          await page.waitForFunction((idx) => neo.scene.finished || neo.scene.game.idx !== idx, idx, {
            timeout: 25000,
          });
          return s.dips;
        }
        await tapKnot(lo + 1 + Math.floor((hi - lo) / 2));
        await settle();
      }
    };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('down-we-go', 8, 'Robin', 'grownup');
    await settle();
    let s = await state();
    assert.deepEqual([s.readings.length, s.logbook, s.dips], [9, null, 0]);
    await tapKnot(1); // skips the middle: the careful cove answers lit, seven ledges still possible
    await settle();
    s = await state();
    assert.equal(s.dips, 1);
    assert.ok(s.readings[1] >= s.need);
    await tapLedge(8); // the floor's open dial is dark: one miss
    await settle();
    await tapLedge(8);
    await settle();
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.dips], [2, 1, 1]);
    assert.equal(s.glow, 5, 'the glow is the middle of knots 2–7');
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    s = await state();
    assert.deepEqual([s.hints, s.dips], [2, 1], 'a hint costs no dip');
    await screenshot('down-we-go-fewest-dips-hint');
    await page.evaluate(() => neo.scene.game.restart());
    await settle();
    s = await state();
    assert.deepEqual([s.dips, s.readings[1], s.misses, s.hints], [0, null, 2, 2]);
    // Start again while a lit plant is still walking to the knot below: the walk finishes first, so the fresh dive opens no dial.
    await tapKnot(1);
    await settle();
    await tapLedge(1);
    await page.waitForTimeout(150);
    await page.evaluate(() => neo.scene.game.restart());
    await page.waitForTimeout(3000);
    await settle();
    s = await state();
    assert.deepEqual(
      [s.idx, s.dips, s.readings[2]],
      [0, 0, null],
      'Start again mid-walk leaves a fresh dive',
    );
    await tapKnot(1);
    await settle();
    assert.equal(await halveAndPlant(), 4, 'skipping the middle first costs one dip over par');
    await settle();
    s = await state();
    assert.equal(s.idx, 1);
    assert.notEqual(s.logbook, null);
    assert.equal(await halveAndPlant(), 2);
    await settle();
    assert.equal(await halveAndPlant(), 2);
    await finished('down-we-go');
    const h = await page.evaluate(() => kit.store.stats('down-we-go').history.at(-1));
    assert.deepEqual([h.level, h.misses, h.hints], [8, 2, 2]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
  }

  /** Level 6, Sixteen petals: clear then cloudy cove on a 390 × 844 upright phone. */
  async function sixteenPetals() {
    const settle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.moving),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(250);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          qi: g.qi,
          misses: g.misses,
          hints: g.hints,
          revealed: g.revealed,
          peek: g.peek,
          hintSplit: g.hintSplit,
          glowCard: g.glowCard,
          water: g.d.water,
          waters: g.qs.map((q) => q.water),
          answerIdx: g.qs[g.qi]?.options.indexOf(g.qs[g.qi].answer),
        };
      });
    const cardOf = (right) =>
      page.evaluate((right) => {
        const g = neo.scene.game;
        const q = g.qs[g.qi];
        return q.options.findIndex((o) => (o === q.answer) === right);
      }, right);
    const tapCard = (i) => page.evaluate((i) => kit.tapOn(neo.scene.game.cards[i]), i);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('down-we-go', 6, 'Mia', 'school');
    await settle();
    let s = await state();
    assert.deepEqual(s.waters, ['clear', 'clear', 'cloudy', 'cloudy']);
    assert.equal(s.water, 'clear');
    // Q0 (clear, free): wrong card lifts the cover and reveals the real dial with 0 misses.
    await tapCard(await cardOf(false));
    await settle();
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.revealed], [0, 0, true]);
    await tapCard(await cardOf(true));
    await page.waitForFunction(() => neo.scene.game.qi === 1, null, { timeout: 20000 });
    await settle();
    // Q1 (clear, counted): right card advances into the cloudy cove.
    await tapCard(await cardOf(true));
    await page.waitForFunction(() => neo.scene.game.qi === 2, null, { timeout: 20000 });
    await settle();
    s = await state();
    assert.equal(s.water, 'cloudy');
    await screenshot('down-we-go-sixteen-petals-cloudy');
    // Q2 (cloudy, free): right card advances to the counted cloudy question.
    await tapCard(await cardOf(true));
    await page.waitForFunction(() => neo.scene.game.qi === 3, null, { timeout: 20000 });
    await settle();
    // Q3 (cloudy, counted): wrong card counts 1 miss and shows hint split + peek; 2nd wrong card glows the right card (1 hint).
    await tapCard(await cardOf(false));
    await settle();
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.hintSplit, s.peek], [1, 0, true, true]);
    await tapCard(await cardOf(false));
    await settle();
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.glowCard], [2, 1, s.answerIdx]);
    await tapCard(await cardOf(true));
    await finished('down-we-go');
    const h = await page.evaluate(() => kit.store.stats('down-we-go').history.at(-1));
    assert.deepEqual([h.level, h.misses, h.hints], [6, 2, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
  }
  return { downWeGoPlay };
}
