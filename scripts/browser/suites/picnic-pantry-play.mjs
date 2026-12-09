import assert from 'node:assert/strict';

export function createSuite({ page, context, log, launch, finished, screenshot }) {
  /**
   * Picnic Pantry level 1 (its first and last level): a bell on an empty blanket and a third card on a full one are free; a bell
   * on the pair that does not fit is one miss and leaves the plan; the pause sheet's Show a hint names the dish to put back
   * (one hint); the picnic is laid; Another way? rings the pair that does not fit again (free) and lays the other menu; the
   * second picnic is played by the demonstration bot; one sticker. One portrait screenshot with the outlines showing.
   */
  async function picnicPantryPlay() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('picnic-pantry', 1);
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => kit.store.data.stickers.length);
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.t.misses,
          hints: g.t.hints,
          selection: [...g.selection],
          phase: g.phase,
          again: g.again,
          laid: g.laid.length,
          at: g.at,
          hint: g.hintStep,
        };
      });
    const tapNode = (expr) =>
      page.evaluate(async (e) => {
        const g = neo.scene.game;
        kit.tapOn(new Function('g', `return ${e}`)(g));
        await kit.until(() => !g.fx.children.length);
        await new Promise((r) => setTimeout(r, 180));
      }, expr);
    const plan = await page.evaluate(async () => {
      const { PAIRS, fits, menusThatFit } = await import('/src/games/picnic-pantry/logic.ts');
      const c = neo.scene.game.picnic.case;
      const menus = menusThatFit(c);
      return { bad: PAIRS.find((p) => !fits(c, p)), menus, id: c.id };
    });
    const [badFirst, badSecond] = plan.bad;
    const hub = plan.menus[0].find((d) => plan.menus[1].includes(d));

    // Free: the bell with nothing placed.
    await tapNode('g.bell');
    let st = await state();
    assert.deepEqual([st.misses, st.hints, st.phase], [0, 0, 'plan'], 'a bell on an empty blanket is free');

    // The pair that does not fit, then the third card on a full blanket (free).
    await tapNode(`g.cardOf(${badFirst})`);
    await tapNode(`g.cardOf(${badSecond})`);
    await tapNode(`g.cardOf(${hub})`);
    st = await state();
    assert.deepEqual(st.selection, [badFirst, badSecond], 'the blanket holds two dishes');
    assert.deepEqual([st.misses, st.hints], [0, 0], 'placing and the full-blanket wobble are free');
    const outlines = await page.evaluate(() => {
      const g = neo.scene.game;
      return g.slotArt.map((slots) => slots.filter((s) => !s.filled).length);
    });
    assert.equal(outlines[0], 0, 'the dish placed first has all its tokens');
    assert.ok(outlines[1] > 0, 'the second dish shows an outline for each token the jar could not give');

    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.misses, st.hints, st.phase],
      [1, 0, 'plan'],
      'a bell on the pair that does not fit is one miss',
    );
    assert.deepEqual(st.selection, [badFirst, badSecond], 'the plan stays as she left it');

    // A phone held upright, the focus of current playtests.
    const touch = await context.newCDPSession(page);
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const fit = await page.evaluate(async () => {
      const { uprightProblems } = await import('/src/games/upright-check.ts');
      const g = neo.scene.game;
      const l = g.layout;
      const targets = [
        ...l.jars.map((b, i) => ({ what: `jar ${i}`, ...b })),
        ...l.places.map((b, i) => ({ what: `place ${i}`, ...b })),
        ...l.cards.map((b, i) => ({ what: `card ${i}`, ...b })),
        { what: 'bell', ...l.bell },
      ];
      const placed = g.cards.every(
        (c, i) => Math.abs(c.x - l.cards[i].x) < 1 && Math.abs(c.y - l.cards[i].y) < 1,
      );
      return { problems: uprightProblems(neo.view, targets), placed, upright: !!neo.view.upright };
    });
    assert.deepEqual(fit.problems, [], 'portrait targets fit');
    assert.ok(fit.upright, 'the game lays out on the upright area');
    assert.ok(fit.placed, 'the cards sit where the layout says');
    await screenshot('picnic-pantry-portrait');
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);

    // The pause sheet's hint: one repair step, the dish placed second goes back.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    await page.waitForTimeout(300);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [1, 1], 'a shown hint is one hint');
    assert.deepEqual(st.hint, { putBack: badSecond }, 'the hint puts back the dish placed second');
    await page.evaluate(() => neo.scene.game.askForHint());
    st = await state();
    assert.equal(st.hints, 1, 'the same hint asked again is not counted twice');
    // A second miss while that step still glows: two misses, and the due hint is the same step, so still one hint.
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual([st.misses, st.hints], [2, 1], 'the second miss does not count the glowing step again');
    assert.deepEqual(st.hint, { putBack: badSecond });
    await tapNode(`g.places[g.slots.indexOf(${badSecond})]`);
    st = await state();
    assert.deepEqual(st.selection, [badFirst], 'she makes the tap herself');
    assert.equal(st.hint, null, 'the glow clears when the plan changes');

    // Lay a menu that fits.
    await tapNode(`g.cardOf(${hub})`);
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual([st.phase, st.laid, st.misses, st.hints], ['laid', 1, 2, 1], 'the picnic is laid');
    await tapNode('g.bell');
    await tapNode(`g.cardOf(${badSecond})`);
    st = await state();
    assert.deepEqual(
      [st.phase, st.selection.length, st.misses],
      ['laid', 2, 2],
      'taps on a laid picnic change nothing',
    );
    assert.ok(
      await page.evaluate(() => neo.scene.game.friends.every((f) => f.visible)),
      'four friends sit down',
    );
    await page.waitForTimeout(900);
    await screenshot('picnic-pantry-laid');

    // Another way?: unjudged. The pair that does not fit explains itself for free; the other menu compares leftovers.
    await tapNode('g.anotherButton');
    st = await state();
    assert.deepEqual([st.phase, st.again, st.selection.length], ['plan', true, 0], 'the dishes go back');
    await tapNode(`g.cardOf(${badFirst})`);
    await tapNode(`g.cardOf(${badSecond})`);
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual([st.misses, st.hints, st.phase], [2, 1, 'plan'], 'nothing in Another way? is a miss');
    await tapNode(`g.cardOf(${badFirst})`);
    await tapNode(`g.cardOf(${hub})`);
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.phase, st.laid, st.misses, st.hints],
      ['laid', 2, 2, 1],
      'the other menu is laid too',
    );
    await page.waitForTimeout(500);
    await tapNode('g.nextButton');
    st = await state();
    assert.deepEqual(
      [st.at, st.phase, st.again, st.laid],
      [1, 'plan', false, 0],
      'the second picnic starts fresh',
    );
    assert.notEqual(await page.evaluate(() => neo.scene.game.picnic.case.id), plan.id, 'a different case');

    // The second picnic, as the demonstration plays it: only real taps, no wrong bell.
    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 12 && !g.finished; guard++) {
        await kit.until(() => !g.fx.children.length);
        const intent = g.autotouch();
        if (!intent?.tap) throw new Error('The demonstration has no next touch');
        kit.tapOn(intent.tap.on);
        await new Promise((r) => setTimeout(r, 450));
      }
      if (!g.finished) throw new Error('The second picnic did not finish');
      if (g.t.misses !== 2 || g.t.hints !== 1)
        throw new Error(`Tally ${g.t.misses}/${g.t.hints}, expected 2/1`);
    });
    await finished('picnic-pantry');
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), before + 1, 'one sticker');
    log(
      'Picnic Pantry level 1: free taps, two misses, one hint, Another way?, both picnics and one sticker passed',
    );
    await batchesPlay(state, tapNode);
  }

  /**
   * Level 2, Batches for six (its top level): a card tapped twice makes two batches; a bell on one of each is one miss; Show a
   * hint names one batch; the menu is laid; Another way? lays the other menu; the second picnic is played by the bot; one
   * sticker. One upright screenshot with three places.
   */
  async function batchesPlay(state, tapNode) {
    await launch('picnic-pantry', 2);
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => kit.store.data.stickers.length);
    const plan = await page.evaluate(async () => {
      const { menusThatFit } = await import('/src/games/picnic-pantry/logic.ts');
      const g = neo.scene.game;
      return { menus: menusThatFit(g.picnic.case), id: g.picnic.case.id, n: g.n };
    });
    assert.equal(plan.n, 3, 'three dish places');

    // A card twice is two batches of that dish, and the card stays bright with a badge.
    await tapNode('g.cardOf(0)');
    await tapNode('g.cardOf(0)');
    let st = await state();
    assert.deepEqual(st.selection, [0, 0], 'a card tapped twice makes two batches');
    const bright = await page.evaluate(() => {
      const g = neo.scene.game;
      const card = g.cardOf(0);
      return { alpha: card.alpha, badge: g.badges[g.picnic.order.indexOf(0)].visible };
    });
    assert.deepEqual(bright, { alpha: 1, badge: true }, 'the card never dims and shows ×2');
    // Tapping the first place puts one batch back; the other slides left.
    await tapNode('g.places[0]');
    st = await state();
    assert.deepEqual(st.selection, [0], 'one batch goes back');

    // One of each never fits: one miss, and the plan stays.
    await tapNode('g.cardOf(1)');
    await tapNode('g.cardOf(2)');
    await tapNode('g.cardOf(1)');
    st = await state();
    assert.deepEqual(st.selection, [0, 1, 2], 'a full blanket refuses a fourth batch');
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual([st.misses, st.hints, st.phase], [1, 0, 'plan'], 'one of each is one miss');

    // Upright phone, three places.
    const touch = await context.newCDPSession(page);
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const fit = await page.evaluate(async () => {
      const { uprightProblems } = await import('/src/games/upright-check.ts');
      const l = neo.scene.game.layout;
      const targets = [
        ...l.jars.map((b, i) => ({ what: `jar ${i}`, ...b })),
        ...l.places.map((b, i) => ({ what: `place ${i}`, ...b })),
        ...l.cards.map((b, i) => ({ what: `card ${i}`, ...b })),
        { what: 'bell', ...l.bell },
      ];
      return { problems: uprightProblems(neo.view, targets), places: l.places.length };
    });
    assert.deepEqual(fit, { problems: [], places: 3 }, 'portrait targets fit with three places');
    await screenshot('picnic-pantry-batches-portrait');
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);

    // Show a hint: one step, counted once; then follow the hints to a menu that fits.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    await page.waitForTimeout(300);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [1, 1], 'a shown hint is one hint');
    assert.ok(st.hint && st.hint !== 'lay', 'the hint names a batch');
    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 8 && g.phase === 'plan'; guard++) {
        await kit.until(() => !g.fx.children.length);
        kit.tapOn(g.autotouch().tap.on);
        await new Promise((r) => setTimeout(r, 400));
      }
    });
    st = await state();
    assert.deepEqual([st.phase, st.laid, st.misses], ['laid', 1, 1], 'a menu that fits is laid');
    assert.ok(
      await page.evaluate(() => neo.scene.game.friends.filter((f) => f.visible).length === 6),
      'six friends sit down',
    );

    // Another way?: the other menu.
    await tapNode('g.anotherButton');
    const other = await page.evaluate(async (menus) => {
      const { sameMenu } = await import('/src/games/picnic-pantry/logic.ts');
      const g = neo.scene.game;
      return menus.find((m) => !sameMenu(m, g.laid[0].menu));
    }, plan.menus);
    for (const d of other) await tapNode(`g.cardOf(${d})`);
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.phase, st.laid, st.misses, st.hints],
      ['laid', 2, 1, 1],
      'the other menu is laid too',
    );
    await tapNode('g.nextButton');
    assert.notEqual(await page.evaluate(() => neo.scene.game.picnic.case.id), plan.id, 'a different case');

    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 12 && !g.finished; guard++) {
        await kit.until(() => !g.fx.children.length);
        const intent = g.autotouch();
        if (!intent?.tap) throw new Error('The demonstration has no next touch');
        kit.tapOn(intent.tap.on);
        await new Promise((r) => setTimeout(r, 450));
      }
      if (!g.finished) throw new Error('The second picnic did not finish');
      if (g.t.misses !== 1 || g.t.hints !== 1)
        throw new Error(`Tally ${g.t.misses}/${g.t.hints}, expected 1/1`);
    });
    await finished('picnic-pantry');
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), before + 1, 'one sticker');
    log(
      'Picnic Pantry level 2: two batches, one miss, one hint, Another way?, both picnics and one sticker passed',
    );
    await wishesPlay(state, tapNode);
  }

  /**
   * Level 3, Two wishes (its top level): a tap on a wishing friend is free; a bell on a pair that misses a wish is one miss and
   * a bell on a short pair the second, which shows the hint (one hint); the hints lay a menu; Another way? lays the other; the
   * second picnic is played by the bot (it hears a wish first); one sticker. One upright screenshot with four cards.
   */
  async function wishesPlay(state, tapNode) {
    await launch('picnic-pantry', 3);
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => kit.store.data.stickers.length);
    const plan = await page.evaluate(async () => {
      const { menusThatFit, missedWishes, pairsOf, shortages } =
        await import('/src/games/picnic-pantry/logic.ts');
      const g = neo.scene.game;
      const c = g.picnic.case;
      const pairs = pairsOf(c);
      return {
        menus: menusThatFit(c),
        missWish: pairs.find((p) => missedWishes(c, p).length === 1),
        short: pairs.find((p) => shortages(c, p).length === 1),
        id: c.id,
        n: g.n,
        cards: g.cards.length,
        wishers: g.wishers.length,
      };
    });
    assert.deepEqual(
      [plan.n, plan.cards, plan.wishers],
      [2, 4, 2],
      'two places, four cards, two wishing friends',
    );
    const hearts = () =>
      page.evaluate(() => neo.scene.game.wishBubbles.map((b) => b.children[b.children.length - 1].visible));

    await tapNode('g.wishers[0]');
    let st = await state();
    assert.deepEqual([st.misses, st.hints], [0, 0], 'hearing a wish is free');
    assert.ok(await page.evaluate(() => neo.scene.game.wishHeard), 'the wish was heard');

    // A pair that keeps only one wish: one heart, then one miss on the bell.
    for (const d of plan.missWish) await tapNode(`g.cardOf(${d})`);
    assert.equal((await hearts()).filter(Boolean).length, 1, 'one kept wish shows one heart');
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.misses, st.hints, st.phase],
      [1, 0, 'plan'],
      'a pair that misses a wish is one miss',
    );
    assert.deepEqual(st.selection, plan.missWish, 'the plan stays');

    // Upright phone with four cards in two rows and the wishing friends beside the blanket.
    const touch = await context.newCDPSession(page);
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const fit = await page.evaluate(async () => {
      const { uprightProblems } = await import('/src/games/upright-check.ts');
      const g = neo.scene.game;
      const l = g.layout;
      const targets = [
        ...l.jars.map((b, i) => ({ what: `jar ${i}`, ...b })),
        ...l.places.map((b, i) => ({ what: `place ${i}`, ...b })),
        ...l.cards.map((b, i) => ({ what: `card ${i}`, ...b })),
        ...l.wishers.map((b, i) => ({ what: `wisher ${i}`, ...b })),
        { what: 'bell', ...l.bell },
      ];
      const placed = [...g.cards, ...g.wishers].every((n, i) => {
        const b = [...l.cards, ...l.wishers][i];
        return Math.abs(n.x - b.x) < 1 && Math.abs(n.y - b.y) < 1;
      });
      return { problems: uprightProblems(neo.view, targets), placed, upright: !!neo.view.upright };
    });
    assert.deepEqual(
      fit,
      { problems: [], placed: true, upright: true },
      'portrait targets fit with four cards',
    );
    await screenshot('picnic-pantry-wishes-portrait');
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);

    // Swap to a short pair: both wishes kept, the bell is the second miss and shows the next step (one hint).
    for (let guard = 0; guard < 2 && (await state()).selection.length; guard++) await tapNode('g.places[0]');
    for (const d of plan.short) await tapNode(`g.cardOf(${d})`);
    assert.deepEqual(await hearts(), [true, true], 'both wishes kept');
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.misses, st.hints, st.phase],
      [2, 1, 'plan'],
      'the short pair is the second miss and shows a hint',
    );
    assert.ok(st.hint && typeof st.hint === 'object' && 'putBack' in st.hint, 'the hint puts a dish back');

    // The demonstration's steps lay a menu that fits.
    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 6 && g.phase === 'plan'; guard++) {
        await kit.until(() => !g.fx.children.length);
        kit.tapOn(g.autotouch().tap.on);
        await new Promise((r) => setTimeout(r, 400));
      }
    });
    st = await state();
    assert.deepEqual([st.phase, st.laid, st.misses, st.hints], ['laid', 1, 2, 1], 'a menu that fits is laid');
    assert.ok(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return g.friends.filter((f) => f.visible).length === 4 && g.wishers.every((w) => !w.visible);
      }),
      'four friends sit down, the wishing two among them',
    );

    // Another way?: the other menu.
    await tapNode('g.anotherButton');
    const other = await page.evaluate(async (menus) => {
      const { sameMenu } = await import('/src/games/picnic-pantry/logic.ts');
      return menus.find((m) => !sameMenu(m, neo.scene.game.laid[0].menu));
    }, plan.menus);
    for (const d of other) await tapNode(`g.cardOf(${d})`);
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.phase, st.laid, st.misses, st.hints],
      ['laid', 2, 2, 1],
      'the other menu is laid too',
    );
    await tapNode('g.nextButton');
    assert.notEqual(await page.evaluate(() => neo.scene.game.picnic.case.id), plan.id, 'a different case');

    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 12 && !g.finished; guard++) {
        await kit.until(() => !g.fx.children.length);
        const intent = g.autotouch();
        if (!intent?.tap) throw new Error('The demonstration has no next touch');
        kit.tapOn(intent.tap.on);
        await new Promise((r) => setTimeout(r, 450));
      }
      if (!g.finished) throw new Error('The second picnic did not finish');
      if (!g.wishHeard) throw new Error('The demonstration did not hear a wish');
      if (g.t.misses !== 2 || g.t.hints !== 1)
        throw new Error(`Tally ${g.t.misses}/${g.t.hints}, expected 2/1`);
    });
    await finished('picnic-pantry');
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), before + 1, 'one sticker');
    log(
      'Picnic Pantry level 3: a wish heard, a missed wish and a short pair (two misses, one hint), Another way?, both picnics and one sticker passed',
    );
    await bothPlay(state, tapNode);
  }

  /**
   * Level 4, One dish for both (its top level): placing the both-wish dish lights both hearts at once; a bell on a pair short on
   * a wished jar is one miss; Show a hint names the dish to put back (one hint); the bot lays a menu; Another way? lays the
   * other; the second picnic is played by the bot; one sticker.
   */
  async function bothPlay(state, tapNode) {
    await launch('picnic-pantry', 4);
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => kit.store.data.stickers.length);
    const plan = await page.evaluate(async () => {
      const { menusThatFit, pairsOf, shortages } = await import('/src/games/picnic-pantry/logic.ts');
      const g = neo.scene.game;
      const c = g.picnic.case;
      const [w0, w1] = c.wishes;
      const bothDish = c.dishes.findIndex((d) => d.cost[w0] > 0 && d.cost[w1] > 0);
      const shortPair = pairsOf(c).find(
        (p) => p.includes(bothDish) && shortages(c, p).some((s) => c.wishes.includes(s.jar)),
      );
      const partner = shortPair.find((d) => d !== bothDish);
      return {
        menus: menusThatFit(c),
        bothDish,
        partner,
        id: c.id,
        n: g.n,
        cards: g.cards.length,
        wishers: g.wishers.length,
      };
    });
    assert.deepEqual(
      [plan.n, plan.cards, plan.wishers],
      [2, 4, 2],
      'level 4: two places, four cards, two wishing friends',
    );
    const hearts = () =>
      page.evaluate(() => neo.scene.game.wishBubbles.map((b) => b.children[b.children.length - 1].visible));

    // One dish keeps both wishes at once.
    await tapNode(`g.cardOf(${plan.bothDish})`);
    assert.deepEqual(await hearts(), [true, true], 'the both-wish dish lights both hearts at once');

    // A partner that leaves a wished jar short: one miss on the bell.
    await tapNode(`g.cardOf(${plan.partner})`);
    await tapNode('g.bell');
    let st = await state();
    assert.deepEqual(
      [st.misses, st.hints, st.phase],
      [1, 0, 'plan'],
      'a bell on a pair short on a wished jar is one miss',
    );
    assert.deepEqual(st.selection, [plan.bothDish, plan.partner], 'the plan stays');

    // Pause-sheet hint: puts back the second dish (one hint), then the bot lays a menu that fits.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    await page.waitForTimeout(300);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [1, 1], 'a shown hint is one hint');
    assert.deepEqual(st.hint, { putBack: plan.partner }, 'the hint puts back the partner');

    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 6 && g.phase === 'plan'; guard++) {
        await kit.until(() => !g.fx.children.length);
        kit.tapOn(g.autotouch().tap.on);
        await new Promise((r) => setTimeout(r, 400));
      }
    });
    st = await state();
    assert.deepEqual([st.phase, st.laid, st.misses, st.hints], ['laid', 1, 1, 1], 'a menu that fits is laid');

    // Another way?: the other menu.
    await tapNode('g.anotherButton');
    const other = await page.evaluate(async (menus) => {
      const { sameMenu } = await import('/src/games/picnic-pantry/logic.ts');
      return menus.find((m) => !sameMenu(m, neo.scene.game.laid[0].menu));
    }, plan.menus);
    for (const d of other) await tapNode(`g.cardOf(${d})`);
    await tapNode('g.bell');
    st = await state();
    assert.deepEqual(
      [st.phase, st.laid, st.misses, st.hints],
      ['laid', 2, 1, 1],
      'the other menu is laid too',
    );
    await tapNode('g.nextButton');
    assert.notEqual(await page.evaluate(() => neo.scene.game.picnic.case.id), plan.id, 'a different case');

    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let guard = 0; guard < 12 && !g.finished; guard++) {
        await kit.until(() => !g.fx.children.length);
        const intent = g.autotouch();
        if (!intent?.tap) throw new Error('The demonstration has no next touch');
        kit.tapOn(intent.tap.on);
        await new Promise((r) => setTimeout(r, 450));
      }
      if (!g.finished) throw new Error('The second picnic did not finish');
      if (!g.wishHeard) throw new Error('The demonstration did not hear a wish');
      if (g.t.misses !== 1 || g.t.hints !== 1)
        throw new Error(`Tally ${g.t.misses}/${g.t.hints}, expected 1/1`);
    });
    await finished('picnic-pantry');
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), before + 1, 'one sticker');
    log(
      'Picnic Pantry level 4: both-wish dish, wished-jar shortage (one miss, one hint), Another way?, both picnics and one sticker passed',
    );
  }
  return { picnicPantryPlay };
}
