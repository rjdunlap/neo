import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function driftCardsPlanning(level) {
    await page.setViewportSize({ width: 390, height: 844 });
    const stickerCount = () =>
      page.evaluate(() => kit.store.data.stickers.filter((s) => s.game === 'drift-cards').length);
    const before = await stickerCount();
    if (level === 7) {
      await page.evaluate(() => {
        kit.store.entry.birth = null;
        kit.store.entry.startBand = 'grownup';
        kit.store.data.profile.band = 'grownup';
        kit.store.data.profile.name = 'Mia';
        kit.store.data.settings.howToCards = true;
        kit.store.stats('drift-cards').pinned = 7;
        neo.go.game('drift-cards', 'grownup');
      });
      await page.waitForFunction(() => !neo.switching && neo.scene.helpCard?.intro?.demo?.game);
      await page.evaluate(() => neo.scene.helpCard.intro.play());
    } else {
      await launch('drift-cards', level, 'Mia', 'grownup');
    }
    await page.waitForFunction(() => neo.view.upright && neo.scene.game?.planning && !neo.switching);
    const tap = async (kind, value) => {
      const at = await page.evaluate(
        ([kind, value]) => {
          const g = neo.scene.game;
          const node =
            kind === 'boat'
              ? g.boats.find((boat) => boat.col === value).node
              : kind === 'patch'
                ? g.patchCards[g.pc.options.findIndex((option) => option.join('') === value)]
                : g.checkBtn;
          const h = node.hitArea;
          const { x, y } = node.toGlobal({ x: h.x + h.width / 2, y: h.y + h.height / 2 });
          return { x, y };
        },
        [kind, value],
      );
      await page.touchscreen.tap(at.x, at.y);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          planning: g.planning,
          raised: [...g.raisedCols],
          option: g.option === null ? null : g.pc.options[g.option].join(''),
          returns: g.pc.returns.map(({ col, beach }) => [col, beach]),
          misses: g.misses,
          hints: g.hints,
          glow: g.turn.glow,
        };
      });
    const wait = (test, value) => page.waitForFunction(test, value, { timeout: 30000, polling: 50 });
    const idle = () => wait(() => !neo.scene.game.busy);
    const frame = () =>
      page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
    if (level === 7) {
      const right = 'ssesee';
      assert.deepEqual(
        await page.evaluate(() => neo.scene.game.pc.options.map((patch) => patch.join('')).sort()),
        ['ssewes', 'ssewse', 'ssesee', 'sswses'].sort(),
        'the how-to demonstration leaves the authored case for the first live round',
      );
      const indistinguishable = ['sswses', 'ssewes'];
      await tap('patch', 'ssewse');
      await tap('boat', 0);
      await tap('boat', 2);
      assert.deepEqual([(await state()).misses, (await state()).raised], [0, [0, 2]]);
      await frame();
      await screenshot('drift-cards-7-portrait-planning');
      await tap('check');
      await wait(() => neo.scene.game.misses === 1 && neo.scene.game.busy);
      const order = await page.evaluate(
        (patches) =>
          neo.scene.game.pc.options
            .map((option) => option.join(''))
            .filter((patch) => patches.includes(patch)),
        indistinguishable,
      );
      for (const patch of order) {
        await wait((arrows) => {
          const g = neo.scene.game;
          return g.busy && g.option !== null && g.pc.options[g.option].join('') === arrows;
        }, patch);
      }
      await idle();
      assert.deepEqual((await state()).returns, []);

      await tap('boat', 0);
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Show me', exact: true }).click();
      await wait(() => neo.scene.game.hints === 1 && neo.scene.game.planHintCol === 2);
      await tap('boat', 4);
      await tap('check');
      await wait(() => !neo.scene.game.planning && !neo.scene.game.busy);
      assert.deepEqual((await state()).returns, [
        [2, 'E'],
        [4, 'E'],
      ]);
      assert.equal((await state()).option, null);
      assert.equal(await page.evaluate(() => neo.scene.game.fog.length), 6);
      await frame();
      await screenshot('drift-cards-7-portrait-returns');

      await tap('patch', 'ssewse');
      await tap('check');
      await wait(() => neo.scene.game.misses === 2 && neo.scene.game.busy);
      await idle();
      await tap('patch', right);
      await tap('check');
      await finished('drift-cards');
      const round = await page.evaluate(() => kit.store.stats('drift-cards').history.at(-1));
      assert.deepEqual([round.level, round.misses, round.hints], [7, 2, 1]);
      assert.equal(await stickerCount(), before + 1);
      log(
        'Drift Cards 7: upright native touch, ambiguous Drop and two replayed patches, Show me, two returns, wrong Check and one sticker',
      );
      return;
    }
    const wrong = 'sess';
    await tap('check');
    await tap('patch', wrong);
    await tap('boat', 2);
    await tap('boat', 0);
    await tap('boat', 4);
    assert.deepEqual((await state()).raised, [0, 4], 'the third tap lowers the first card');
    assert.deepEqual([(await state()).misses, (await state()).option], [0, wrong], 'planning is free');
    await screenshot('drift-cards-4-portrait-planning');
    await tap('check');
    await wait(() => neo.scene.game.misses === 1 && neo.scene.game.busy);
    // The two indistinguishable patches both get replayed, in their visible order.
    for (const expected of await page.evaluate(() =>
      neo.scene.game.pc.options.map((p) => p.join('')).filter((p) => p !== 'eesw'),
    )) {
      await wait((arrows) => {
        const g = neo.scene.game;
        return g.busy && g.option !== null && g.pc.options[g.option].join('') === arrows;
      }, expected);
    }
    await idle();
    assert.deepEqual((await state()).returns, []);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show me', exact: true }).click();
    await wait(() => neo.scene.game.hints === 1 && neo.scene.game.busy);
    await idle();
    // The shared restart hook is available to the engine, while this mixed-band game's pause sheet offers only Show me.
    await page.evaluate(() => neo.scene.game.restart());
    assert.deepEqual([(await state()).raised, (await state()).misses, (await state()).hints], [[], 1, 1]);
    await tap('boat', 2);
    await tap('boat', 4);
    await tap('check');
    await wait(() => neo.scene.game.misses === 2 && neo.scene.game.turn.glow);
    await idle();
    await tap('boat', 4);
    await tap('boat', 0);
    await tap('check');
    await wait(() => !neo.scene.game.planning && !neo.scene.game.busy);
    assert.deepEqual((await state()).returns, [
      [0, 'SW'],
      [2, 'SW'],
    ]);
    assert.equal((await state()).option, null, 'the true current stays fogged when the cards come back');
    await screenshot('drift-cards-4-portrait-returns');
    await tap('patch', wrong);
    await tap('check');
    await wait(() => neo.scene.game.misses === 3 && neo.scene.game.busy);
    await idle();
    await tap('patch', 'swsw');
    await tap('check');
    await finished('drift-cards');
    const round = await page.evaluate(() => kit.store.stats('drift-cards').history.at(-1));
    assert.deepEqual([round.level, round.misses, round.hints], [4, 3, 1]);
    assert.equal(await stickerCount(), before + 1);
    log(
      'Drift Cards 4: native portrait touches, free selection, ambiguous Drop and hint replays, restart and glow, two returns, wrong Check and one sticker',
    );
  }

  /** Level 5, the authored island sea at phone size: West, the island, South-east (docs/definitions/drift-cards-5.md). */
  async function driftCards5() {
    await page.setViewportSize({ width: 390, height: 844 });
    const stickerCount = () =>
      page.evaluate(() => kit.store.data.stickers.filter((s) => s.game === 'drift-cards').length);
    const before = await stickerCount();
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('drift-cards', 5, 'Mia', 'school');
    const wait = (test, value) => page.waitForFunction(test, value, { timeout: 30000, polling: 50 });
    const ready = () =>
      wait(
        () =>
          neo.scene.finished ||
          (!neo.scene.game.busy &&
            neo.scene.game.held &&
            neo.scene.game.held.scale.x > 0.99 &&
            !neo.switching),
      );
    // Real touches at the middle of each plate's hit area; the island's sits on the sea, so this also shows it wins.
    const tap = async (beach) => {
      const at = await page.evaluate((beach) => {
        const node = neo.scene.game.plates.get(beach);
        const h = node.hitArea;
        return node.toGlobal({ x: h.x + h.width / 2, y: h.y + h.height / 2 });
      }, beach);
      await page.touchscreen.tap(at.x, at.y);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          index: g.index,
          misses: g.misses,
          hints: g.hints,
          land: g.sea.land,
          found: Object.fromEntries([...g.friends].map(([b, f]) => [b, f.found])),
        };
      });
    await wait(() => neo.view.upright && neo.scene.game?.held && !neo.switching);
    await ready();
    let s = await state();
    assert.deepEqual(s.land, { r: 2, c: 2 }, 'the first level-5 round is the authored sea');
    // Card 1 goes round the island's west side to the turtle; guessing the island is the free first guess.
    await tap('I');
    await ready();
    s = await state();
    assert.deepEqual(
      [s.index, s.misses, s.hints, s.found.W],
      [1, 0, 0, 1],
      'card 1: a free guess, found on West',
    );
    // Card 2 runs into the island: West is one miss and the card stays; then the island.
    await tap('W');
    await page.waitForTimeout(500);
    s = await state();
    assert.deepEqual([s.index, s.misses, s.hints], [1, 1, 0], 'card 2: a wrong beach is one miss');
    await tap('I');
    await ready();
    s = await state();
    assert.deepEqual(
      [s.index, s.found.I],
      [2, 1],
      'card 2 washes up on the island and the platypus holds it',
    );
    await screenshot('drift-cards-5-phone-island');
    // Card 3: Show me traces its whole drift round the east side (one hint), then South-east.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show me', exact: true }).click();
    await wait(() => neo.scene.game.hints === 1);
    await ready();
    await tap('SE');
    await finished('drift-cards');
    const round = await page.evaluate(() => kit.store.stats('drift-cards').history.at(-1));
    assert.deepEqual([round.level, round.misses, round.hints], [5, 1, 1]);
    assert.equal(await stickerCount(), before + 1);
    log(
      'Drift Cards 5: phone upright, authored island sea, free first guess on the island, a wrong beach then the island, Show me, saved 1/1 and one sticker',
    );
  }

  async function driftCards6() {
    await page.setViewportSize({ width: 390, height: 844 });
    const stickerCount = () =>
      page.evaluate(() => kit.store.data.stickers.filter((s) => s.game === 'drift-cards').length);
    const before = await stickerCount();
    await launch('drift-cards', 6, 'Mia', 'school');
    const wait = (test, value) => page.waitForFunction(test, value, { timeout: 30000, polling: 50 });
    const winterReady = (index) =>
      wait((index) => {
        const g = neo.scene.game;
        return g.season === 'winter' && !g.busy && g.index === index && g.held?.scale.x >= 1;
      }, index);
    const tap = async (target) => {
      const at = await page.evaluate((target) => {
        const g = neo.scene.game;
        const node = target === 'flag' ? g.windFlag : g.plates.get(target);
        const h = node.hitArea;
        return node.toGlobal({ x: h.x + h.width / 2, y: h.y + h.height / 2 });
      }, target);
      await page.touchscreen.tap(at.x, at.y);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          index: g.index,
          season: g.season,
          summerCards: g.summerCards.map(({ beach }) => beach),
          misses: g.misses,
          hints: g.hints,
          glow: g.turn?.glow ?? false,
          found: Object.fromEntries([...g.friends].map(([b, f]) => [b, f.found])),
          sea: g.sea.cells.map((row) => row.join('')),
          said: g.windTestLines,
        };
      });
    await wait(() => neo.view.upright && neo.scene.game?.season === 'summer' && !neo.switching);
    await page.evaluate(() => {
      const g = neo.scene.game;
      g.windTestLines = [];
      const { say } = g.ctx;
      g.ctx.say = (id, ...args) => {
        g.windTestLines.push(id);
        return say(id, ...args);
      };
    });
    const summer = (await state()).sea;
    assert.deepEqual(summer, ['essses', 'esesss', 'sesees', 'eessss'], 'the authored summer sea');
    // Summer's own cards ride to the beaches while touches to the plates are free.
    await tap('E');
    await wait(() => neo.scene.game.windFlag.eventMode === 'static' && !neo.scene.game.busy);
    let s = await state();
    assert.deepEqual([s.season, s.summerCards, s.misses, s.hints], ['summer', ['SW', 'SE', 'SE'], 0, 0]);
    await tap('SW');
    assert.deepEqual(await state(), s, 'a beach tap while the flag waits has no effect');
    assert.equal(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return g.showMove()?.tap?.on === g.windFlag;
      }),
      true,
      'Guided First Play targets the flag',
    );

    await tap('flag');
    await winterReady(0);
    s = await state();
    assert.deepEqual(
      s.sea,
      summer.map((row) => row.replaceAll('e', 'w')),
    );
    assert.deepEqual(s.summerCards, ['SW', 'SE', 'SE'], 'the summer cards stay beside the finders');
    // Card 1 guesses its summer beach but rides to West, without a miss.
    await tap('SW');
    await winterReady(1);
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.found.W], [0, 0, 1]);
    assert.ok(s.said.includes('drift.first'));
    assert.ok(s.said.includes('drift6.moved'));
    await screenshot('drift-cards-6-phone-turned-wind');

    // Card 2 picks last season's South-east, triggering the comparison line; a second miss glows South-west.
    await tap('SE');
    await wait(() => neo.scene.game.misses === 1);
    s = await state();
    assert.deepEqual([s.index, s.hints, s.glow, s.said.at(-1)], [1, 0, false, 'drift6.wrong']);
    await tap('W');
    await wait(() => neo.scene.game.misses === 2);
    s = await state();
    assert.deepEqual([s.index, s.hints, s.glow], [1, 1, true]);

    await page.setViewportSize({ width: 844, height: 390 });
    await wait(() => !neo.view.upright && !neo.switching);
    await winterReady(1);
    s = await state();
    assert.deepEqual([s.summerCards, s.misses, s.hints, s.glow], [['SW', 'SE', 'SE'], 2, 1, true]);
    await tap('SW');
    await winterReady(2);
    await page.setViewportSize({ width: 390, height: 844 });
    await wait(() => neo.view.upright && !neo.switching);
    await winterReady(2);

    // Card 3 follows the same beach in both seasons; Show me traces the winter route.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show me', exact: true }).click();
    await wait(() => neo.scene.game.hints === 2);
    assert.equal((await state()).said.at(-1), 'drift.hint.1');

    // Start again returns to the same summer sea, and keeps both the misses and the shown hints.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Start again', exact: true }).click();
    s = await state();
    assert.deepEqual(
      [s.season, s.index, s.summerCards, s.sea, s.misses, s.hints],
      ['summer', 0, [], summer, 2, 2],
    );
    await wait(() => neo.scene.game.windFlag.eventMode === 'static' && !neo.scene.game.busy);
    await tap('flag');
    await winterReady(0);
    await tap('W');
    await winterReady(1);
    await tap('SW');
    await winterReady(2);

    await tap('SE');
    await finished('drift-cards');
    s = await state();
    assert.ok(s.said.includes('drift6.same'));
    assert.ok(s.said.includes('drift6.real'));
    const round = await page.evaluate(() => kit.store.stats('drift-cards').history.at(-1));
    assert.deepEqual([round.level, round.misses, round.hints], [6, 2, 2]);
    assert.equal(await stickerCount(), before + 1);
    log(
      'Drift Cards 6: upright native touch, summer cards, one wind turn, free guess, glow after two misses, rotation, Show me, same-sea restart and one sticker',
    );
  }

  async function driftCardsPlay() {
    if (['4', '7'].includes(process.env.DRIFT_LEVELS))
      return driftCardsPlanning(Number(process.env.DRIFT_LEVELS));
    if (process.env.DRIFT_LEVELS === '5') return driftCards5();
    if (process.env.DRIFT_LEVELS === '6') return driftCards6();
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('drift-cards').history.at(-1);
        return [r.misses, r.hints];
      });
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const t = g.turns[g.index];
        return {
          index: g.index,
          misses: g.misses,
          hints: g.hints,
          busy: g.busy,
          glow: t?.glow ?? false,
          row0: g.sea.cells[0].join(''),
        };
      });
    const settle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () =>
          neo.scene.finished ||
          (!neo.scene.game.busy &&
            (neo.scene.game.plan.mode === 'send' ||
              (neo.scene.game.held && neo.scene.game.held.scale.x > 0.99))),
        null,
        { timeout: 30000 },
      );
      await page.waitForTimeout(400);
    };
    const tapBeach = (b) => page.evaluate((b) => kit.tapOn(neo.scene.game.plates.get(b)), b);
    const tapBoat = (col) =>
      page.evaluate((col) => kit.tapOn(neo.scene.game.boats.find((x) => x.col === col).node), col);
    /** The boats whose card reaches the asked friend, followed through the arrows in the page. */
    const rightBoats = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const sea = g.sea;
        const land = (col) => {
          let r = 0,
            c = col;
          for (;;) {
            const d = sea.cells[r][c];
            if (d === 'e') {
              if (++c >= sea.cols) return 'E';
            } else if (d === 'w') {
              if (--c < 0) return 'W';
            } else if (++r >= sea.rows) return c < sea.cols / 2 ? 'SW' : 'SE';
          }
        };
        return g.plan.boats.filter((b) => land(b) === g.request.ask);
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1, the authored sea: card 1 (west) guessed south is free; card 2 (south) east then west is two misses and the glow; then south; card 3 east.
    await launch('drift-cards', 1, 'Mia', 'school');
    await settle();
    let s = await state();
    assert.equal(s.row0, 'ssssw', 'the first level-1 round is the authored sea');
    await tapBeach('S');
    await settle();
    s = await state();
    assert.deepEqual(
      [s.index, s.misses, s.hints],
      [1, 0, 0],
      'the first card is a free guess; it drifts to the west beach anyway',
    );
    await tapBeach('E');
    await page.waitForTimeout(500);
    s = await state();
    assert.deepEqual(
      [s.index, s.misses, s.hints, s.glow],
      [1, 1, 0, false],
      'a wrong beach for card 2 is one miss and the card stays',
    );
    await tapBeach('W');
    await page.waitForTimeout(500);
    s = await state();
    assert.deepEqual(
      [s.index, s.misses, s.hints, s.glow],
      [1, 2, 1, true],
      'the second miss glows the south beach: one hint',
    );
    await tapBeach('S');
    // U7 R4: "Found by …" (2.4 s when muted) never holds the next card: it is held as soon as this one is found.
    await page.waitForFunction(
      () => [...neo.scene.game.friends.values()].reduce((n, f) => n + f.found, 0) === 2,
      null,
      { timeout: 30000, polling: 50 },
    );
    await page.waitForFunction(() => neo.scene.game.index === 2 && !neo.scene.game.busy, null, {
      timeout: 800,
    });
    await settle();
    s = await state();
    assert.deepEqual([s.index, s.misses, s.hints], [2, 2, 1], 'the right beach drops card 2');
    await tapBeach('E');
    await finished('drift-cards');
    assert.deepEqual(await score(), [2, 1], 'level 1 saved 2 misses, 1 hint');

    // Level 2, the authored first request (the frog, south-west): boat 5 reaches the penguin (a miss, the request stays), then boat 1.
    await launch('drift-cards', 2, 'Mia', 'school');
    await settle();
    assert.deepEqual(await rightBoats(), [1, 3], 'the authored request: boats 1 and 3 reach the frog');
    await tapBoat(5);
    await page.waitForTimeout(400);
    s = await state();
    assert.equal(s.misses, 1, 'a boat that misses the friend is one miss');
    await settle();
    s = await state();
    assert.deepEqual([s.index, s.misses], [0, 1], 'the card comes back and the request stays');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(900);
    await tapBoat(1);
    await page.waitForTimeout(1300);
    await screenshot('drift-cards-2-portrait-drift');
    await settle();
    s = await state();
    assert.deepEqual([s.index, s.misses, s.hints], [1, 1, 0], 'a right boat answers the request');
    for (let i = 1; i < 3; i++) {
      const right = await rightBoats();
      assert.ok(right.length >= 1, 'every seeded request has a right boat');
      await tapBoat(right[0]);
      if (i < 2) await settle();
    }
    await finished('drift-cards');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    assert.deepEqual(await score(), [1, 0], 'level 2 saved 1 miss, 0 hints');
    log(
      'Drift Cards 1–2: level 1 free first guess, two misses then the glow, saved 2/1; level 2 a wrong boat drifts to the penguin and back, right boats in portrait, saved 1/0; passed',
    );

    // Level 3, the authored case: B (card 1 rules it out) is a miss, B again counts nothing, C (card 2) is the second miss and
    // the glow, then A and the replay. The options' order is seeded, so each is found by its arrows.
    const ARROWS = { A: 'esse', B: 'esee', C: 'essw' };
    const patch = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const t = g.turns[0];
        return {
          misses: g.misses,
          hints: g.hints,
          busy: g.busy,
          glow: t.glow,
          option: g.option,
          fog: g.fog.length,
          options: g.pc.options.map((o) => o.join('')),
          answer: g.pc.answer,
          alpha: g.checkBtn.alpha,
        };
      });
    const lay = (arrows) =>
      page.evaluate((a) => {
        const g = neo.scene.game;
        kit.tapOn(g.patchCards[g.pc.options.findIndex((o) => o.join('') === a)]);
      }, arrows);
    const check = () => page.evaluate(() => kit.tapOn(neo.scene.game.checkBtn));
    const idle = async () => {
      await page.waitForTimeout(300);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 30000 });
      await page.waitForTimeout(300);
    };
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(400);
    await launch('drift-cards', 3, 'Mia', 'school');
    await page.waitForTimeout(800);
    let p = await patch();
    assert.deepEqual(
      [...p.options].sort(),
      Object.values(ARROWS).sort(),
      'the first level-3 case is the authored one',
    );
    assert.equal(p.options[p.answer], ARROWS.A, 'A is the answer');
    assert.deepEqual(
      [p.fog, p.option, p.alpha < 1],
      [4, null, true],
      'four fogged cells, no patch in, Check waiting',
    );
    await screenshot('drift-cards-3-portrait-fog');
    await check();
    await page.waitForTimeout(300);
    p = await patch();
    assert.deepEqual([p.misses, p.busy], [0, false], 'Check with nothing in the fog does nothing');
    await lay(ARROWS.B);
    await page.waitForTimeout(300);
    p = await patch();
    assert.deepEqual([p.fog, p.misses], [0, 0], 'laying a patch is free and lifts the fog');
    await check();
    await page.waitForTimeout(300);
    p = await patch();
    assert.deepEqual([p.misses, p.hints, p.glow], [1, 0, false], 'B: card 1 rules it out, one miss');
    await idle();
    await check();
    await page.waitForTimeout(300);
    p = await patch();
    assert.deepEqual([p.misses, p.hints], [1, 0], 'checking B again counts nothing');
    await lay(ARROWS.C);
    await page.waitForTimeout(300);
    await check();
    await page.waitForTimeout(300);
    p = await patch();
    assert.deepEqual(
      [p.misses, p.hints, p.glow],
      [2, 1, true],
      'C: card 2 rules it out, the second miss glows A (one hint)',
    );
    await idle();
    await lay(ARROWS.A);
    await page.waitForTimeout(300);
    await check();
    await finished('drift-cards');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    assert.deepEqual(await score(), [2, 1], 'level 3 saved 2 misses, 1 hint');
    log(
      'Drift Cards 3: authored case in portrait, B a miss, B again free, C the second miss and the glow, A and the replay, saved 2/1; passed',
    );
  }
  return { driftCardsPlay };
}
