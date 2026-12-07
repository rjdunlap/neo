import assert from 'node:assert/strict';

// Box Balance levels 1–2 on Lantern Lake, upright at 390 × 625 with captions: level 1 played by its shortest moves,
// level 2 taken into a dead end, Help lighting Back, then Help followed to the finish through a rotation; level 4's three
// seesaws; level 5 played to a Double by its shortest moves, then Help to the finish.
export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  const id = 'box-balance';
  const portrait = { width: 390, height: 625 };
  const landscape = { width: 625, height: 390 };

  async function tapAt(path) {
    const at = await page.evaluate((path) => {
      const node = Function(`return (${path})`)();
      const { x, y } = node.toGlobal({ x: 0, y: 0 });
      return { x, y };
    }, path);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(160);
  }

  const game = 'neo.scene.game';
  const state = () =>
    page.evaluate(() => {
      const g = neo.scene.game;
      return {
        pos: g.pos,
        moves: g.history.length,
        armed: g.armed,
        hint: g.hint,
        note: g.noteText,
        score: g.score,
        best: g.best,
        done: g.done,
      };
    });
  const stickers = () =>
    page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
  const lastRound = () =>
    page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);

  /** Tap the controls that make `move`, as a player would. */
  async function play(move) {
    if (move.kind === 'share') return tapAt(`${game}.shares[${move.seesaw}].node`);
    if (move.kind === 'double') return tapAt(`${game}.doubles[${move.seesaw}].node`);
    if (move.kind === 'same') {
      const i = await page.evaluate(
        async ({ s, pile }) => {
          const { piles } = await import('/src/games/box-balance/logic.ts');
          return piles(neo.scene.game.pos.seesaws[s][0]).indexOf(pile);
        },
        { s: move.seesaw, pile: move.pile },
      );
      return tapAt(`${game}.trays[${move.seesaw}][0].piles[${i}].node`);
    }
    await tapAt(`${game}.trays[${move.from}][${move.side}].strip.node`);
    assert.deepEqual((await state()).armed, { seesaw: move.from, side: move.side });
    await tapAt(`${game}.trays[${move.into}][${move.intoSide}].strip.node`);
  }

  async function open(level) {
    await page.setViewportSize(landscape);
    await page.evaluate(
      ({ id, level }) => {
        kit.store.entry.birth = null;
        kit.store.entry.startBand = kit.store.data.profile.band = 'grownup';
        kit.store.stats(id).pinned = level;
        kit.store.data.settings.showWords = true;
        kit.store.data.settings.howToCards = false;
        neo.go.explore('places');
      },
      { id, level },
    );
    await scene('MapScene');
    await tapAt("neo.scene.lands.find(({ def }) => def.id === 'lantern-lake').node");
    await scene('LandScene');
    for (let i = 0; i < 12; i++) {
      const selection = await page.evaluate(
        (id) => ({
          found: neo.scene.showing.some(({ mod }) => mod.id === id),
          page: neo.scene.page,
          more: neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
        }),
        id,
      );
      if (selection.found) break;
      assert.equal(selection.more, true);
      await page.evaluate(() => neo.scene.turnPage(1));
      await page.waitForFunction((p) => neo.scene.page !== p, selection.page);
    }
    await tapAt(`neo.scene.showing.find(({ mod }) => mod.id === '${id}').node`);
    await scene('GameScene');
    await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
    assert.equal(await page.evaluate(() => neo.scene.level), level);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
  }

  async function leave() {
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => neo.scene.after?.home);
    await tapAt('neo.scene.after.home');
    await scene('LandScene');
  }

  /** The moves from here to a dead end, up to five deep, or null. */
  const deadEndPath = () =>
    page.evaluate(async () => {
      const { apply, moves, positionKey, solve } = await import('/src/games/box-balance/logic.ts');
      const seen = new Set();
      const walk = (pos, depth) => {
        for (const move of moves(pos)) {
          const next = apply(pos, move);
          const key = positionKey(next);
          if (seen.has(key)) continue;
          seen.add(key);
          if (!solve(next)) return [move];
          if (depth > 1) {
            const rest = walk(next, depth - 1);
            if (rest) return [move, ...rest];
          }
        }
        return null;
      };
      return walk(neo.scene.game.pos, 5);
    });

  /** Moves from here to a swap of a tray with at least two piles, up to four deep, or null. */
  const twoPileSwapPath = () =>
    page.evaluate(async () => {
      const { apply, moves, piles, positionKey, solve } = await import('/src/games/box-balance/logic.ts');
      const seen = new Set();
      const walk = (pos, depth) => {
        for (const move of moves(pos)) {
          if (move.kind === 'swap' && piles(pos.seesaws[move.from][move.side]).length >= 2) {
            if (solve(apply(pos, move))) return [move];
          }
          if (depth <= 1) continue;
          const next = apply(pos, move);
          const key = positionKey(next);
          if (seen.has(key) || !solve(next)) continue;
          seen.add(key);
          const rest = walk(next, depth - 1);
          if (rest) return [move, ...rest];
        }
        return null;
      };
      return walk(neo.scene.game.pos, 4);
    });

  /** Ask for Help and make the move it shows (Back included); true once a hint was followed. */
  async function followHelp() {
    await tapAt(`${game}.buttons[2].node`);
    const { hint, note } = await state();
    assert.ok(hint, 'Help shows a move');
    assert.ok(note.length > 0);
    if (hint.kind === 'back') await tapAt(`${game}.buttons[0].node`);
    else await play(hint);
    return hint;
  }

  async function boxBalancePlay() {
    await ready();
    const before = await stickers();

    // Level 1: the shortest finish, three moves, no help.
    await open(1);
    const l1 = await state();
    assert.equal(l1.best, 3);
    for (let i = 0; i < 6 && !(await state()).done; i++) {
      const move = await page.evaluate(async () => {
        const { hintFor } = await import('/src/games/box-balance/logic.ts');
        return hintFor(neo.scene.game.pos);
      });
      await play(move);
    }
    assert.equal((await state()).moves, 3);
    assert.match((await state()).note, /the fewest there is/);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    assert.equal(await stickers(), before + 1);
    await leave();

    // Level 2: a dead end, Back from Help, then Help to the finish through a rotation.
    await open(2);
    const path = await deadEndPath();
    if (path) {
      for (const move of path) await play(move);
      const hint = await followHelp();
      assert.equal(hint.kind, 'back');
      log(`dead end after ${path.length} moves; Help lit Back`);
    } else {
      log('no dead end within five moves of this case; Help from the start instead');
    }
    let shot = false;
    let rotated = false;
    for (let i = 0; i < 20 && !(await state()).done; i++) {
      await followHelp();
      const now = await state();
      if (!shot && now.pos.found[0] && !now.done) {
        await screenshot('box-balance-portrait');
        shot = true;
      }
      if (!rotated && now.moves >= 2 && !now.done) {
        await page.setViewportSize(landscape);
        await page.waitForFunction(() => !neo.view.upright);
        const sideways = await state();
        assert.deepEqual(sideways.pos, now.pos, 'the piles and tags survive rotation');
        assert.equal(sideways.moves, now.moves);
        await page.setViewportSize(portrait);
        await page.waitForFunction(() => neo.view.upright);
        rotated = true;
      }
    }
    assert.ok((await state()).done, 'Help finishes the round');
    assert.ok(rotated);
    await finished(id);
    const round = await lastRound();
    assert.equal(round.misses, 0);
    assert.ok(round.hints >= 1);
    assert.equal(round.level, 2);
    assert.equal(await stickers(), before + 2);
    await leave();

    // Level 4: three seesaws and three letters, one two-pile group swap, one hint and an upright screenshot.
    await open(4);
    const start4 = await state();
    assert.equal(start4.pos.seesaws.length, 3);
    assert.equal(start4.pos.found.length, 3);
    await screenshot('box-balance-three-seesaws');
    const swapPath = await twoPileSwapPath();
    if (swapPath) {
      for (const move of swapPath) await play(move);
      log(`level 4: swapped a two-pile group in ${swapPath.length} moves`);
    } else {
      log('level 4: no two-pile swap within four moves; playing with Help');
    }
    await followHelp();
    for (let i = 0; i < 24 && !(await state()).done; i++) await followHelp();
    assert.ok((await state()).done, 'Help finishes level 4');
    await finished(id);
    const round4 = await lastRound();
    assert.equal(round4.misses, 0);
    assert.ok(round4.hints >= 1);
    assert.equal(round4.level, 4);
    assert.equal(await stickers(), before + 3);
    await leave();

    // Level 5: the shortest finish's moves up to and including its Double, a screenshot, then Help to the finish.
    await open(5);
    const start5 = await state();
    assert.equal(start5.pos.seesaws.length, 2);
    assert.ok(start5.best >= 6 && start5.best <= 9, `level 5 fewest ${start5.best}`);
    assert.equal(await page.evaluate(() => neo.scene.game.doubles.length), 2);
    let doubled = null;
    for (let i = 0; i < 9 && !doubled; i++) {
      const move = await page.evaluate(async () => {
        const { hintFor, optionsFor } = await import('/src/games/box-balance/logic.ts');
        return hintFor(neo.scene.game.pos, optionsFor(5));
      });
      const before5 = (await state()).pos;
      await play(move);
      if (move.kind === 'double') doubled = { move, before5 };
    }
    assert.ok(doubled, 'the shortest finish uses Double');
    const after5 = (await state()).pos;
    doubled.before5.seesaws[doubled.move.seesaw].forEach((t, side) => {
      const now = after5.seesaws[doubled.move.seesaw][side];
      assert.equal(now.blocks, 2 * t.blocks);
      assert.deepEqual(
        now.boxes,
        t.boxes.map((n) => 2 * n),
      );
    });
    await page.waitForTimeout(600);
    await screenshot('box-balance-double');
    for (let i = 0; i < 12 && !(await state()).done; i++) await followHelp();
    assert.ok((await state()).done, 'Help finishes level 5');
    await finished(id);
    const round5 = await lastRound();
    assert.equal(round5.misses, 0);
    assert.ok(round5.hints >= 1);
    assert.equal(round5.level, 5);
    assert.equal(await stickers(), before + 4);
    await leave();
  }
  return { boxBalancePlay };
}
