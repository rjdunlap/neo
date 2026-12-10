import assert from 'node:assert/strict';

export function createSuite({ page, log, launch, finished, screenshot }) {
  /**
   * Common Ground level 1, in portrait: a cushion in the wrong row with the basket beside it, a Visit that names the cushion
   * (one miss), Help (one hint) and the glowing move, a plant on a free cell, then Visit again: the friend sits and the round
   * finishes with one miss and one hint.
   */
  async function commonGroundPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('common-ground').history.at(-1);
        return [r.misses, r.hints];
      });
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          room: [...g.room],
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          fixture: g.visit.fixture,
        };
      });
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('common-ground', 1);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    await screenshot('common-ground-portrait');
    const { fixture } = await state();
    const right = fixture === 'window' ? 0 : 1;
    const wrong = 1 - right;
    await dragToCell('cushion', wrong * 3 + 1);
    await dragToCell('basket', right * 3 + 1);
    await page.waitForTimeout(300);
    let s = await state();
    assert.equal(s.room[wrong * 3 + 1], 'cushion', 'the cushion goes where it was dropped');
    assert.equal(s.misses, 0, 'placing is free');
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.waitForTimeout(500);
    s = await state();
    assert.equal(s.misses, 1, 'Visit with the cushion off its wall is one miss');
    assert.equal(s.room[wrong * 3 + 1], 'cushion', 'her arrangement is kept');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Help is one hint');
    assert.equal(s.hint.piece, 'cushion');
    assert.equal(s.hint.cell, right * 3 + 1);
    await dragToCell('cushion', s.hint.cell);
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.room[right * 3 + 1], 'cushion');
    const free = s.room.findIndex((p) => p === null);
    await dragToCell('plant', free);
    await page.waitForTimeout(300);
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await finished('common-ground');
    assert.deepEqual(await score(), [1, 1], 'one miss and one hint are saved');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Common Ground 1: portrait, misplaced cushion, Visit miss, Help, plant, friend sits, saved score passed',
    );
  }

  /**
   * Common Ground level 2, in portrait: a first Visit that is right (cushion mid-row, basket on its left) makes the friend ask for
   * a different side; a Visit with the basket still on the left is one miss ("same"); Help lights the basket's move to the right;
   * one Undo restores the room before it; the same move again, then Visit: the friend sits and the round finishes with one miss
   * and one hint.
   */
  async function commonGroundChangePlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          room: [...g.room],
          phase: g.phase,
          previewed: g.previewed,
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          fixture: g.visit.fixture,
          stack: g.stack.length,
        };
      });
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('common-ground', 2);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    const { fixture } = await state();
    const row = fixture === 'window' ? 0 : 1;
    await dragToCell('cushion', row * 3 + 1);
    await dragToCell('basket', row * 3);
    await page.waitForTimeout(300);
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.waitForFunction(() => neo.scene.game.phase === 2, null, { timeout: 8000 });
    let s = await state();
    assert.equal(s.previewed, 'left', 'the preview put the basket on the left');
    assert.equal(s.misses, 0, 'a right first Visit is no miss');
    await screenshot('common-ground-changed-portrait');
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.waitForTimeout(500);
    s = await state();
    assert.equal(s.misses, 1, 'Visit with the basket on the old side is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Help is one hint');
    // The first cell beside the cushion, in reading order, that is not on the left: the right by the window, above for the door.
    assert.deepEqual(
      [s.hint.piece, s.hint.cell],
      ['basket', fixture === 'window' ? 2 : 1],
      'the glow names the other side',
    );
    await dragToCell('basket', s.hint.cell);
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.stack, 1, 'one move since the change');
    await page.evaluate(() => kit.tapOn(neo.scene.game.undoBtn));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.room[row * 3], 'basket', 'Undo puts the basket back on its old place');
    assert.equal(s.stack, 0);
    await dragToCell('basket', row * 3 + 2);
    await page.waitForTimeout(300);
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await finished('common-ground');
    const r = await page.evaluate(() => {
      const h = kit.store.stats('common-ground').history.at(-1);
      return [h.misses, h.hints];
    });
    assert.deepEqual(r, [1, 1], 'one miss and one hint across both Visits are saved');
    await page.setViewportSize({ width: 1024, height: 768 });
    log('Common Ground 2: changed request, same-side miss, Help, Undo, revised room, saved score passed');
  }

  /**
   * Common Ground level 3, in portrait: the drawing outside the window row (one miss), the two-wish clash (shown, not a miss), Help
   * (one hint), an accepted plan, Try another, then Keep this plan: one miss and one hint are saved.
   */
  async function commonGroundTwoPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          room: [...g.room],
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          accepted: g.accepted,
        };
      });
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    const visit = () => page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('common-ground', 3);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    await screenshot('common-ground-two-portrait');
    await dragToCell('drawing', 4);
    await dragToCell('drums', 5);
    await visit();
    await page.waitForTimeout(400);
    let s = await state();
    assert.equal(s.misses, 1, 'a drawing outside the window row is one miss');
    await dragToCell('drawing', 0);
    await dragToCell('drums', 3);
    await visit();
    await page.waitForTimeout(400);
    s = await state();
    assert.equal(s.misses, 1, 'the two-wish clash is shown, not counted');
    assert.equal(s.accepted, false);
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Help is one hint');
    assert.equal(s.hint.piece, 'drums');
    await dragToCell('drums', s.hint.cell);
    await visit();
    await page.waitForTimeout(2500);
    s = await state();
    assert.equal(s.accepted, true, 'an accepted plan lets the friends start');
    await screenshot('common-ground-two-accepted');
    await page.evaluate(() => kit.tapOn(neo.scene.game.again));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.accepted, false, 'Try another is free');
    await visit();
    await page.waitForTimeout(2500);
    await page.evaluate(() => kit.tapOn(neo.scene.game.keep));
    await finished('common-ground');
    const r = await page.evaluate(() => {
      const h = kit.store.stats('common-ground').history.at(-1);
      return [h.misses, h.hints];
    });
    assert.deepEqual(r, [1, 1], 'one miss and one hint are saved');
    await page.setViewportSize({ width: 1024, height: 768 });
    log('Common Ground 3: window miss, wish clash not a miss, Help, accepted plan, Try another, Keep passed');
  }

  /**
   * Common Ground level 4 (grown-up), in portrait: the easel off the window row (one miss), all three wishes together (the
   * clash, shown and not a miss), the chair on the door (no way through: the second miss, which glows a hint), hints to an
   * accepted plan, Try another, then Keep this plan.
   */
  async function commonGroundThreePlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          room: [...g.room],
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          accepted: g.accepted,
        };
      });
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 30 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    const plan = async (a, d, r) => {
      await dragToCell('drawing', a);
      await dragToCell('drums', d);
      await dragToCell('reading', r);
      assert.deepEqual(
        await page.evaluate(() => ['drawing', 'drums', 'reading'].map((p) => neo.scene.game.room.indexOf(p))),
        [a, d, r],
      );
    };
    const visit = () => page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 768, height: 1024 });
    await launch('common-ground', 4, 'Mia', 'grownup');
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => neo.scene.game.room.length), 9);
    await plan(4, 8, 0);
    await visit();
    await page.waitForTimeout(400);
    let s = await state();
    assert.equal(s.misses, 1, 'an easel off the window row is one miss');
    await plan(1, 3, 5);
    await visit();
    await page.waitForTimeout(400);
    s = await state();
    assert.deepEqual(
      [s.misses, s.accepted],
      [1, false],
      'all three wishes block the way: shown, not counted',
    );
    await screenshot('common-ground-three-clash');
    await plan(0, 2, 6);
    await visit();
    await page.waitForFunction(() => neo.scene.game.hint !== null, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual(
      [s.misses, s.hints],
      [2, 1],
      'the chair on the door blocks the way; the second miss glows a hint',
    );
    for (let i = 0; i < 4 && s.hint; i++) {
      await dragToCell(s.hint.piece, s.hint.cell);
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
    }
    await visit();
    await page.waitForFunction(() => neo.scene.game.accepted, null, { timeout: 15000 });
    await screenshot('common-ground-three-accepted');
    await page.evaluate(() => kit.tapOn(neo.scene.game.again));
    await page.waitForTimeout(300);
    assert.equal((await state()).accepted, false, 'Try another is free');
    await visit();
    await page.waitForFunction(() => neo.scene.game.accepted, null, { timeout: 15000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.keep));
    await finished('common-ground');
    const r = await page.evaluate(() => {
      const h = kit.store.stats('common-ground').history.at(-1);
      return [h.level, h.misses];
    });
    assert.deepEqual(r, [4, 2], 'level 4 with two misses is saved');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Common Ground 4: window miss, three-wish clash not a miss, blocked way, hints, accepted plan, Try another, Keep passed',
    );
  }

  /**
   * Common Ground level 5 (school), in portrait: dimmed tray bounce (0 misses), free Ask on a confirmed card (0 misses),
   * Real need on a guess (1 miss), Phase 1 hint, resolving Phase 1, Phase 2 path miss (2nd miss triggers hint), then ok Visit.
   */
  async function commonGroundGuessPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          order: [...g.state.order],
          guesses: { ...g.state.guesses },
          resolved: { ...g.state.resolved },
          selected: g.state.selected,
          room: [...g.room],
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          needVisible: g.needBtn.visible,
          askVisible: g.askBtn.visible,
          goVisible: g.go.visible,
          pieceAlpha: g.pieces[0].node.alpha,
        };
      });
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 30 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    const selectCard = (piece) =>
      page.evaluate((piece) => {
        const card = neo.scene.game.cards.find((c) => c.piece === piece);
        kit.tapOn(card.root);
      }, piece);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 768, height: 1024 });
    await launch('common-ground', 5, 'Mia', 'school');
    await page.waitForTimeout(700);
    let s = await state();
    assert.deepEqual([s.needVisible, s.askVisible, s.goVisible], [true, true, false]);
    assert.ok(s.pieceAlpha < 0.6, 'tray pieces start dimmed in Phase 1');
    await screenshot('common-ground-guess-portrait');

    // Dragging a dimmed tray piece in Phase 1 bounces back with 0 misses.
    await dragToCell('drawing', 0);
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.misses, 0, 'Phase 1 tray drag gives 0 misses');
    assert.ok(
      s.room.every((x) => x === null),
      'Phase 1 tray piece stays off the floor',
    );

    // Free Ask on a confirmed card: 0 misses, card remains unresolved.
    const realPiece = s.order.find((p) => !s.guesses[p]);
    await selectCard(realPiece);
    await page.waitForTimeout(150);
    await page.evaluate(() => kit.tapOn(neo.scene.game.askBtn));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.misses, 0, 'Ask first on a confirmed card is free');
    assert.equal(s.resolved[realPiece], false, 'confirmed card still needs Real need');

    // Real need on a guess: 1 miss.
    const guessPiece = s.order.find((p) => s.guesses[p]);
    await selectCard(guessPiece);
    await page.waitForTimeout(150);
    await page.evaluate(() => kit.tapOn(neo.scene.game.needBtn));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.misses, 1, 'Real need on a guess is 1 miss');
    assert.equal(s.resolved[guessPiece], false);

    // Ask for a hint in Phase 1.
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(200);
    s = await state();
    assert.equal(s.hints, 1);
    assert.equal(s.hint?.phase, 1);

    // Resolve all cards properly.
    for (const p of s.order) {
      s = await state();
      if (s.resolved[p]) continue;
      await selectCard(p);
      await page.waitForTimeout(150);
      if (s.guesses[p]) await page.evaluate(() => kit.tapOn(neo.scene.game.askBtn));
      else await page.evaluate(() => kit.tapOn(neo.scene.game.needBtn));
      await page.waitForTimeout(250);
    }
    s = await state();
    assert.deepEqual([s.needVisible, s.askVisible, s.goVisible], [false, false, true]);
    assert.equal(s.pieceAlpha, 1, 'tray brightens in Phase 2');

    // Phase 2 path miss (chair on door 6): 2nd miss triggers hint.
    await dragToCell('drawing', 0);
    await dragToCell('drums', 2);
    await dragToCell('reading', 6);
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.waitForFunction(() => neo.scene.game.hint !== null, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.misses, s.hints], [2, 2], 'blocked path is 2nd miss and triggers 2nd hint');

    // Accepted plan (0, 8, 2) -> Visit finishes round.
    await dragToCell('drawing', 0);
    await dragToCell('drums', 8);
    await dragToCell('reading', 2);
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await finished('common-ground');
    const saved = await page.evaluate(() => {
      const h = kit.store.stats('common-ground').history.at(-1);
      return [h.level, h.misses, h.hints];
    });
    assert.deepEqual(saved, [5, 2, 2], 'level 5 misses and hints are saved');
    await page.setViewportSize({ width: 1024, height: 768 });
    log('Common Ground 5: tray bounce, free Ask, guess miss, Phase 1 hint, path miss, and ok Visit passed');
  }

  /**
   * Common Ground level 6 (school), Will it all fit?, on a 390 × 844 phone: rounds until one room fits and two cannot. A
   * room that fits: Won't fit is a miss, a hint glows a move, the accepted plan finishes. A room that cannot: a failed Visit
   * is free, Won't fit shows the conflict, a friend outside the clash is refused (a miss), a clashing friend leaves, and
   * the other two are arranged; once with the porch and once with Later.
   */
  async function commonGroundFitPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          case: g.s.case,
          claimed: g.s.claimed,
          ending: g.s.ending,
          out: g.s.out,
          room: [...g.s.room],
          order: [...g.visit.order],
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          wont: g.wontBtn.visible,
          porch: g.porchBtn.visible,
          later: g.laterBtn.visible,
          go: g.go.visible,
        };
      });
    const plan = (c, out) =>
      page.evaluate(
        async ([c, out]) => {
          const { accepted6 } = await import('/src/games/common-ground/logic6.ts');
          return accepted6(c, out)[0];
        },
        [c, out],
      );
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 30 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    const tap = (what) => page.evaluate((what) => kit.tapOn(neo.scene.game[what]), what);
    const tapCard = (piece) =>
      page.evaluate((piece) => kit.tapOn(neo.scene.game.cards.find((c) => c.piece === piece).root), piece);
    const PIECES = ['drawing', 'drums', 'reading'];
    const arrange = async (c, out) => {
      const cells = await plan(c, out);
      for (const [i, piece] of PIECES.entries()) if (cells[i] >= 0) await dragToCell(piece, cells[i]);
    };
    const saved = () =>
      page.evaluate(() => {
        const h = kit.store.stats('common-ground').history.at(-1);
        return [h.level, h.misses, h.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const done = { fit: false, porch: false, later: false };
    for (let round = 0; round < 10 && !(done.fit && done.porch && done.later); round++) {
      await launch('common-ground', 6, 'Mia', 'school');
      await page.waitForTimeout(700);
      let s = await state();
      assert.deepEqual([s.wont, s.go, s.porch, s.later], [true, true, false, false]);
      const fits = s.case.startsWith('F');
      if (fits && done.fit) continue;
      if (fits) {
        await tap('wontBtn');
        await page.waitForTimeout(300);
        s = await state();
        assert.deepEqual(
          [s.misses, s.claimed, s.wont],
          [1, 'wrong', false],
          "Won't fit in a room that fits is one miss",
        );
        await page.evaluate(() => neo.scene.game.askForHint());
        await page.waitForTimeout(200);
        s = await state();
        assert.deepEqual([s.hints, s.hint?.kind], [1, 'move']);
        await arrange(s.case, null);
        await tap('go');
        await finished('common-ground');
        assert.deepEqual(await saved(), [6, 1, 1], 'fit round: one miss and one hint saved');
        done.fit = true;
        log(`Common Ground 6: ${s.case} fits, a wrong Won't fit, a hint, and the plan passed`);
        continue;
      }
      const ending = done.porch ? 'later' : 'porch';
      // A full room that cannot keep every need: Visit is free before the claim.
      await dragToCell('drawing', 1);
      await dragToCell('drums', 7);
      await dragToCell('reading', 2);
      await tap('go');
      await page.waitForTimeout(400);
      s = await state();
      assert.equal(s.misses, 0, 'a failed Visit before Won’t fit is free');
      await tap('wontBtn');
      await page.waitForTimeout(300);
      s = await state();
      assert.deepEqual([s.claimed, s.wont, s.porch, s.later, s.go], ['right', false, true, true, false]);
      if (!done.porch) await screenshot('common-ground-fit-portrait');
      await tap(ending === 'porch' ? 'porchBtn' : 'laterBtn');
      await page.waitForTimeout(200);
      const clash = { W1: PIECES, W2: ['drawing', 'reading'], W3: ['drawing', 'drums'] }[s.case];
      const bystander = PIECES.find((p) => !clash.includes(p));
      let misses = 0;
      if (bystander) {
        await tapCard(bystander);
        await page.waitForTimeout(300);
        s = await state();
        misses = 1;
        assert.deepEqual([s.misses, s.out], [1, null], 'a friend outside the clash is refused with a miss');
      }
      const leaving = clash[clash.length - 1];
      await tapCard(leaving);
      await page.waitForTimeout(400);
      s = await state();
      assert.deepEqual([s.out, s.ending, s.go], [leaving, ending, true]);
      assert.ok(!s.room.includes(leaving), 'the friend out’s piece left the floor');
      await arrange(s.case, leaving);
      await tap('go');
      await finished('common-ground');
      assert.deepEqual(await saved(), [6, misses, 0]);
      done[ending] = true;
      log(
        `Common Ground 6: ${s.case} cannot fit, free Visit, conflict, ${ending} with ${leaving} out passed`,
      );
    }
    assert.deepEqual(done, { fit: true, porch: true, later: true }, 'played a fitting room and both endings');
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  /**
   * Common Ground level 7, Now by the door, in portrait: cushion and basket side by side by the visit's fixture, a right first
   * Visit, the change to the other wall, a Visit with the cushion still by the old wall (one miss), Help (one hint: the cushion
   * across from the basket), that move, Undo back to the preview, the move again, then Visit: the basket never moved.
   */
  async function commonGroundDoorPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          room: [...g.room],
          phase: g.phase,
          fixture: g.fixture,
          first: g.visit.fixture,
          walls: { window: g.fixtureNodes.get('window').alpha, door: g.fixtureNodes.get('door').alpha },
          misses: g.t.misses,
          hints: g.t.hints,
          hint: g.hint,
          stack: g.stack.length,
        };
      });
    const dragToCell = (piece, cell) =>
      page.evaluate(
        async ([piece, cell]) => {
          const g = neo.scene.game;
          const node = g.pieces.find((p) => p.piece === piece).node;
          const c = g.layout.cells[cell];
          const p = node.parent.toGlobal({ x: c.x, y: c.y });
          await kit.dragTo(node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
        },
        [piece, cell],
      );
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('common-ground', 7, 'Mia', 'school');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    const { first } = await state();
    const row = first === 'window' ? 0 : 1;
    const across = (1 - row) * 3;
    await dragToCell('cushion', row * 3 + 1);
    await dragToCell('basket', row * 3);
    await page.waitForTimeout(300);
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.waitForFunction(() => neo.scene.game.phase === 2, null, { timeout: 8000 });
    let s = await state();
    assert.equal(s.fixture, first === 'window' ? 'door' : 'window', 'the friend now wants the other wall');
    assert.equal(s.misses, 0, 'a right first Visit is no miss');
    assert.equal(s.walls[s.fixture], 1, 'the wanted wall is drawn in full colour');
    assert.ok(s.walls[s.first] < 1, 'the old wall is drawn soft');
    await page.waitForTimeout(400);
    await screenshot('common-ground-door-portrait');
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await page.waitForTimeout(500);
    s = await state();
    assert.equal(s.misses, 1, 'Visit with the cushion by the old wall is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Help is one hint');
    assert.deepEqual(
      [s.hint.piece, s.hint.cell],
      ['cushion', across],
      'the glow moves only the cushion, across from the basket',
    );
    await dragToCell('cushion', across);
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.stack, 1, 'one move since the change');
    await page.evaluate(() => kit.tapOn(neo.scene.game.undoBtn));
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.room[row * 3 + 1], 'cushion', 'Undo puts the cushion back on its old place');
    assert.equal(s.stack, 0);
    await dragToCell('cushion', across);
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.room[row * 3], 'basket', 'the basket stayed');
    await page.evaluate(() => kit.tapOn(neo.scene.game.go));
    await finished('common-ground');
    const r = await page.evaluate(() => {
      const h = kit.store.stats('common-ground').history.at(-1);
      return [h.misses, h.hints, h.level];
    });
    assert.deepEqual(r.slice(0, 2), [1, 1], 'one miss and one hint across both Visits are saved');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Common Ground 7: fixture change, old-wall miss, Help, Undo, cushion-only revision, saved score passed',
    );
  }

  return {
    commonGroundPlay,
    commonGroundChangePlay,
    commonGroundTwoPlay,
    commonGroundThreePlay,
    commonGroundGuessPlay,
    commonGroundFitPlay,
    commonGroundDoorPlay,
  };
}
