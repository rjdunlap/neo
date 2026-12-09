import assert from 'node:assert/strict';

/** Toy Drawer levels 1, 3, 4, 5 (a toy dropped on the built-in box bounces) and 6 (the L-shaped boot; a tap on the toy in its corner reaches that toy) and 7 (a pair of boots; a tap on the boot tucked into the other's corner reaches it): a toy dropped nowhere floats home, Close drawer early is a nudge, one hint, the drawer packed with real drags and taps, 0 misses, one hint. */
export function createSuite({ page, launch, finished, screenshot, log }) {
  async function toyDrawerPlay() {
    const settle = () => page.waitForTimeout(350);
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('toy-drawer').history.at(-1);
        return [r.misses, r.hints];
      });
    /** Does the ghost finger's next gesture with real pointer events; false when there is none. */
    const act = async () => {
      const did = await page.evaluate(async () => {
        const g = neo.scene.game;
        const it = g.autotouch();
        if (!it) return false;
        const k = neo.view.scale;
        const at = (s) => {
          const p = s.on.getGlobalPosition();
          return { x: p.x + (s.x ?? 0) * k, y: p.y + (s.y ?? 0) * k };
        };
        if (it.tap) {
          const p = at(it.tap);
          kit.tap(p.x, p.y);
        } else if (it.drag) {
          const a = at(it.drag);
          const b = at(it.to);
          await kit.drag(kit.line([a.x, a.y], [b.x, b.y + 40 * k], 12));
        }
        return true;
      });
      await page.waitForTimeout(450);
      return did;
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          at: { ...g.state.at },
          turns: { ...g.state.turns },
          hinted: g.hinted,
          done: g.done,
          ghost: !!g.ghost,
        };
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    /**
     * Level 7: a pair of boots. Turn the other boot by hand, ask the hand once, pack with the ghost finger in a drawer
     * where one boot tucks into the other's corner (the 3 × 4 and 4 × 3 three-toy drawers always do), then a tap on
     * the inner boot's cell in the outer boot's corner selects the inner boot.
     */
    async function level7() {
      let tucked = null;
      for (let tries = 0; tries < 12 && !tucked; tries++) {
        await launch('toy-drawer', 7, 'Mia', 'school');
        await settle();
        const kinds = await page.evaluate(() => neo.scene.game.puzzle.toys.map((t) => t.kind));
        assert.ok(kinds.includes('boot') && kinds.includes('pairBoot'), 'a pair of boots waits in the tray');
        if (kinds.length !== 3) continue;
        await page.evaluate(() => kit.tapOn(neo.scene.game.pieces.find((p) => p.id === 'pairBoot').node));
        await settle();
        await page.evaluate(() => kit.tapOn(neo.scene.game.turn));
        await settle();
        assert.equal((await state()).turns.pairBoot, 1, 'the other boot turned in the tray');
        await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
        await settle();
        assert.ok(
          await page.evaluate(() => !!neo.scene.game.ghost || !!neo.scene.game.pulse),
          'the hand helps',
        );
        let n = 0;
        while (
          !(await page.evaluate(() =>
            neo.scene.game.puzzle.toys.every((t) => neo.scene.game.state.at[t.id]),
          )) &&
          n++ < 30
        ) {
          if (!(await act())) break;
        }
        tucked = await page.evaluate(async () => {
          const { cellsAt, sizeAt } = await import('/src/games/toy-drawer/logic.ts');
          const g = neo.scene.game;
          for (const [outer, inner] of [
            ['boot', 'pairBoot'],
            ['pairBoot', 'boot'],
          ]) {
            const at = g.state.at[outer];
            const t = g.state.turns[outer];
            const own = new Set(cellsAt(outer, t, at).map((c) => c.join()));
            const theirs = new Set(
              cellsAt(inner, g.state.turns[inner], g.state.at[inner]).map((c) => c.join()),
            );
            const { w, h } = sizeAt(outer, t);
            for (let r = 0; r < h; r++)
              for (let c = 0; c < w; c++) {
                const cell = [at[0] + r, at[1] + c];
                if (!own.has(cell.join()) && theirs.has(cell.join())) return { inner, cell };
              }
          }
          return null;
        });
      }
      assert.ok(tucked, "one boot is tucked into the other boot's corner");
      await page.evaluate(({ cell }) => {
        const g = neo.scene.game;
        const o = g.bg.getGlobalPosition();
        const d = g.layout.drawer;
        const k = neo.view.scale;
        kit.tap(o.x + (d.x + (cell[1] + 0.5) * 120) * k, o.y + (d.y + (cell[0] + 0.5) * 120) * k);
      }, tucked);
      await settle();
      assert.equal(
        await page.evaluate(() => neo.scene.game.selected),
        tucked.inner,
        'the tap reached the inner boot',
      );
      await screenshot('toy-drawer-7-packed');
      let n = 0;
      while (!(await state()).done && n++ < 30) {
        if (!(await act())) break;
      }
      await finished('toy-drawer');
      assert.deepEqual(await score(), [0, 1], 'level 7: no misses, one hint');
    }
    const only = (process.env.TOY_LEVELS ?? '').split(',').filter(Boolean);
    if (only.length && only.every((l) => l === '7')) {
      await level7();
      await launch('toy-drawer', 7, 'Mia', 'school');
      await page.setViewportSize({ width: 768, height: 1024 });
      await settle();
      await screenshot('toy-drawer-7-portrait');
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        "Toy Drawer 7 (TOY_LEVELS=7): the other boot turned by hand, one hint, a tap on the inner boot in the outer boot's corner selects it, 0/1, portrait screenshot, passed",
      );
      return;
    }

    // Level 1: drop a toy on nothing (it floats home), ask the hand once, press Close early (a nudge), then pack with real drags.
    await launch('toy-drawer', 1, 'Mia', 'preschool');
    await settle();
    const first = await page.evaluate(() => neo.scene.game.pieces.length);
    assert.ok(first >= 3, 'three toys wait in the tray');
    await page.evaluate(async () => {
      const g = neo.scene.game;
      const p = g.pieces[0].node.getGlobalPosition();
      const k = neo.view.scale;
      await kit.drag(kit.line([p.x, p.y], [p.x, p.y + 330 * k], 10));
    });
    await settle();
    let s = await state();
    assert.deepEqual(s.at, {}, 'a toy dropped on nothing is not placed');
    await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
    await settle();
    s = await state();
    assert.ok(s.hinted && s.ghost, 'the hand shows a ghost where a toy fits');
    await page.evaluate(() => kit.tapOn(neo.scene.game.close));
    await settle();
    assert.equal((await state()).done, false, 'Close drawer early only nudges');
    let guard = 0;
    while (!(await state()).done && guard++ < 20) {
      if (!(await act())) break;
    }
    await screenshot('toy-drawer-1-landscape');
    await finished('toy-drawer');
    assert.deepEqual(await score(), [0, 1], 'level 1: no misses, one hint');

    // Level 3: a toy has to be turned; the ghost finger taps it, taps Turn, drags it in; no help.
    await launch('toy-drawer', 3, 'Mia', 'prek');
    await settle();
    guard = 0;
    while (!(await state()).done && guard++ < 30) {
      if (!(await act())) break;
    }
    s = await state();
    assert.ok(
      Object.values(s.turns).some((t) => t % 2 === 1),
      'a toy was turned to fit',
    );
    await finished('toy-drawer');
    assert.deepEqual(await score(), [0, 0], 'level 3: no misses, no hints');

    // Level 4: three toys already in the drawer, the fourth has no place; one hint names a toy to take out; Start over restores the opening arrangement.
    await launch('toy-drawer', 4, 'Mia', 'school');
    await settle();
    s = await state();
    const opening = Object.keys(s.at).filter((k) => s.at[k]).length;
    assert.equal(opening, 3, 'three toys start in the drawer');
    await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
    await settle();
    assert.ok(await page.evaluate(() => !!neo.scene.game.pulse), 'the hand names a placed toy to take out');
    assert.ok((await state()).hinted, 'asking counts as one hint');
    // Take one toy out, then Start over: the opening arrangement comes back.
    await page.evaluate(async () => {
      const g = neo.scene.game;
      const id = g.pulse;
      const p = g.pieces.find((q) => q.id === id).node.getGlobalPosition();
      const t = g.layout.tray;
      const k = neo.view.scale;
      const to = g.tray.getGlobalPosition();
      await kit.drag(
        kit.line([p.x, p.y], [to.x + (t.x + t.w / 2) * k, to.y + (t.y + t.h / 2) * k + 40 * k], 12),
      );
    });
    await settle();
    assert.ok(Object.values((await state()).at).filter(Boolean).length <= 2, 'a toy came out');
    await page.evaluate(() => kit.tapOn(neo.scene.game.again));
    await settle();
    assert.equal(
      Object.values((await state()).at).filter(Boolean).length,
      3,
      'Start over restores the opening three',
    );
    guard = 0;
    while (!(await state()).done && guard++ < 30) {
      if (!(await act())) break;
    }
    await finished('toy-drawer');
    assert.deepEqual(await score(), [0, 1], 'level 4: no misses, one hint');

    // Level 5: a drawer with a built-in box. A toy dropped on the box bounces (its cells flash), one hint never ghosts
    // over it, and the drawer packs around it.
    await launch('toy-drawer', 5, 'Mia', 'school');
    await settle();
    assert.ok(
      await page.evaluate(() => neo.scene.game.puzzle.blocked?.length > 0),
      'the drawer has a fixture',
    );
    // A toy and a spot over the fixture where it has no place within one cell (checked with the drag preview).
    const target = await page.evaluate(() => {
      const g = neo.scene.game;
      const d = g.layout.drawer;
      for (const p of [...g.pieces].reverse())
        for (const [r, c] of g.puzzle.blocked)
          for (const [dr, dc] of [
            [0.5, 0.5],
            [0, 0],
            [1, 1],
            [0, 1],
            [1, 0],
          ]) {
            const x = d.x + (c + dc) * 120;
            const y = d.y + (r + dr) * 120;
            g.moveOver(p, x, y);
            const none = g.preview === null;
            g.preview = null;
            if (none) return { id: p.id, x, y };
          }
      return null;
    });
    assert.ok(target, 'some toy has no place on the fixture');
    await page.evaluate(async ({ id, x, y }) => {
      const g = neo.scene.game;
      const p = g.pieces.find((q) => q.id === id).node.getGlobalPosition();
      const o = g.bg.getGlobalPosition();
      const k = neo.view.scale;
      await kit.drag(kit.line([p.x, p.y], [o.x + x * k, o.y + (y + 40) * k], 12));
    }, target);
    await settle();
    s = await state();
    assert.equal(s.at[target.id], undefined, 'a toy dropped on the fixture is not placed');
    assert.ok(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return (
          !!g.flash && g.flash.cells.some(([r, c]) => g.puzzle.blocked.some(([a, b]) => a === r && b === c))
        );
      }),
      'the fixture cells flash with the full ones',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
    await settle();
    assert.ok(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return (
          (!!g.ghost || !!g.pulse) &&
          !(g.ghost ?? []).some(([r, c]) => g.puzzle.blocked.some(([a, b]) => a === r && b === c))
        );
      }),
      'the hand helps and never ghosts over the fixture',
    );
    guard = 0;
    while (!(await state()).done && guard++ < 30) {
      if (!(await act())) break;
    }
    await finished('toy-drawer');
    assert.deepEqual(await score(), [0, 1], 'level 5: no misses, one hint');

    // Level 6: the rain boot, an L. Turn it by hand, ask the hand once, pack with the ghost finger; then a tap on the
    // toy tucked into the boot's corner selects that toy, not the boot.
    /**
     * A lone boot placement no packing keeps (solve moves the boot), or null. With `apply`, the boot is left there.
     * About a quarter of level-6 drawers have none (every lone boot spot can be finished), so the level is relaunched
     * until one does; the search must not depend on which drawer Math.random dealt (bug hunt 2026-12-08).
     */
    const misplacement = (id, apply) =>
      page.evaluate(
        async ([id, apply]) => {
          const { solve, legal, emptyState } = await import('/src/games/toy-drawer/logic.ts');
          const g = neo.scene.game;
          const p = g.puzzle;
          for (let turns = 0; turns < 4; turns++)
            for (let r = 0; r < p.rows; r++)
              for (let c = 0; c < p.cols; c++) {
                const s = emptyState(p);
                s.turns[id] = turns;
                if (!legal(p, s, id, turns, [r, c])) continue;
                s.at[id] = [r, c];
                const sol = solve(p, s);
                if (sol && (sol.at[id][0] !== r || sol.at[id][1] !== c || sol.turns[id] !== turns)) {
                  if (apply) {
                    g.state = s;
                    for (const q of g.pieces) g.rebuild(q);
                    g.refresh(false);
                  }
                  return { r, c, turns };
                }
              }
          return null;
        },
        [id, apply],
      );
    let bootId;
    for (let tries = 0; tries < 12; tries++) {
      await launch('toy-drawer', 6, 'Mia', 'school');
      await settle();
      bootId = await page.evaluate(() => neo.scene.game.puzzle.toys.find((t) => t.kind === 'boot')?.id);
      assert.ok(bootId, 'a rain boot waits in the tray');
      if (await misplacement(bootId, false)) break;
    }
    await page.evaluate((id) => kit.tapOn(neo.scene.game.pieces.find((p) => p.id === id).node), bootId);
    await settle();
    await page.evaluate(() => kit.tapOn(neo.scene.game.turn));
    await settle();
    assert.equal((await state()).turns[bootId], 1, 'the boot turned in the tray');
    await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
    await settle();
    assert.ok(await page.evaluate(() => !!neo.scene.game.ghost || !!neo.scene.game.pulse), 'the hand helps');
    guard = 0;
    while (
      !(await page.evaluate(() => neo.scene.game.puzzle.toys.every((t) => neo.scene.game.state.at[t.id]))) &&
      guard++ < 30
    ) {
      if (!(await act())) break;
    }
    const corner = await page.evaluate(async (id) => {
      const { footprint, cellsAt, sizeAt } = await import('/src/games/toy-drawer/logic.ts');
      const g = neo.scene.game;
      const at = g.state.at[id];
      const t = g.state.turns[id];
      const own = new Set(cellsAt('boot', t, at).map((c) => c.join()));
      const { w, h } = sizeAt('boot', t);
      for (let r = 0; r < h; r++)
        for (let c = 0; c < w; c++) {
          const cell = [at[0] + r, at[1] + c];
          if (own.has(cell.join())) continue;
          const toy = g.puzzle.toys.find(
            (x) =>
              x.id !== id &&
              g.state.at[x.id] &&
              cellsAt(x.kind, g.state.turns[x.id], g.state.at[x.id]).some((q) => q.join() === cell.join()),
          );
          if (toy) return { toy: toy.id, cell, cells: footprint('boot', t).length };
        }
      return null;
    }, bootId);
    assert.ok(corner, "a toy is tucked into the boot's corner");
    await page.evaluate(({ cell }) => {
      const g = neo.scene.game;
      const o = g.bg.getGlobalPosition();
      const d = g.layout.drawer;
      const k = neo.view.scale;
      kit.tap(o.x + (d.x + (cell[1] + 0.5) * 120) * k, o.y + (d.y + (cell[0] + 0.5) * 120) * k);
    }, corner);
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.selected),
      corner.toy,
      'the tap reached the toy in the corner',
    );
    await screenshot('toy-drawer-6-packed');
    // A boot left where no packing keeps it: the ghost finger grabs it over its own cells and takes it out.
    await page.evaluate(() => kit.tapOn(neo.scene.game.undo));
    await settle();
    const misplaced = await misplacement(bootId, true);
    assert.ok(misplaced, 'some lone boot placement cannot be kept');
    await settle();
    await act();
    await settle();
    assert.equal((await state()).at[bootId], undefined, 'the ghost finger took the misplaced boot out');
    guard = 0;
    while (!(await state()).done && guard++ < 30) {
      if (!(await act())) break;
    }
    await finished('toy-drawer');
    assert.deepEqual(await score(), [0, 1], 'level 6: no misses, one hint');
    await level7();

    // Level 3, 5 and 6 held upright.
    await launch('toy-drawer', 3, 'Mia', 'prek');
    await page.setViewportSize({ width: 768, height: 1024 });
    await settle();
    await screenshot('toy-drawer-3-portrait');
    await launch('toy-drawer', 5, 'Mia', 'school');
    await settle();
    await screenshot('toy-drawer-5-portrait');
    await launch('toy-drawer', 6, 'Mia', 'school');
    await settle();
    await screenshot('toy-drawer-6-portrait');
    await launch('toy-drawer', 7, 'Mia', 'school');
    await settle();
    await screenshot('toy-drawer-7-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Toy Drawer 1, 3, 4, 5, 6 and 7: a drop on nothing floats home, one hand hint, Close drawer early nudges, the drawer packed by real drags and taps (level 1 0/1, level 3 turned a toy 0/0, level 4 hint, take-out, Start over to the opening three, 0/1; level 5 a drop on the built-in box bounces and flashes it, the hint avoids it, 0/1; level 6 the boot turned by hand, a tap on the toy in its corner selects it, 0/1; level 7 the other boot turned by hand, a tap on the inner boot selects it, 0/1), portrait screenshots at 3, 5, 6 and 7, passed',
    );
  }
  return { toyDrawerPlay };
}
