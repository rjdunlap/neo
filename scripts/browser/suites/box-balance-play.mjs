import assert from 'node:assert/strict';

// Box Balance levels 1–2 on Lantern Lake, upright at 390 × 625 with captions: level 1 played by its shortest moves,
// level 2 taken into a dead end, Help lighting Back, then Help followed to the finish through a rotation; level 4's three
// seesaws; level 5 played to a Double by its shortest moves, then Help to the finish; level 6's four seesaws on the
// sliding board, dragged by a finger to bring a lit tray into view; level 7's Same on both, a row of numbers opened and
// cancelled, then a put through it. BOXBALANCE_ONLY=6 runs just one level.
export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  const id = 'box-balance';
  const portrait = { width: 390, height: 625 };
  const landscape = { width: 625, height: 390 };

  const only = Number(process.env.BOXBALANCE_ONLY) || 0;
  const runs = (level) => !only || only === level;

  /** On a sliding board, drag the board until the node at `path` is well inside the window; how many drags it took. */
  async function bringIntoView(path) {
    for (let drags = 0; drags < 4; drags++) {
      const at = await page.evaluate((path) => {
        const g = neo.scene?.game;
        const w = g?.L?.slide;
        const node = Function(`return (${path})`)();
        if (!w || node.parent !== g.board) return null;
        const y = node.toGlobal({ x: 0, y: 0 }).y;
        const top = g.root.toGlobal({ x: 0, y: w.top }).y;
        const bottom = g.root.toGlobal({ x: 0, y: w.bottom }).y;
        const x = g.root.toGlobal({ x: neo.view.w / 2, y: 0 }).x;
        return { y, top, bottom, x, margin: (bottom - top) * 0.15 };
      }, path);
      if (!at || (at.y > at.top + at.margin && at.y < at.bottom - at.margin)) return drags;
      const mid = (at.top + at.bottom) / 2;
      const dy = Math.max(-(at.bottom - at.top) * 0.8, Math.min((at.bottom - at.top) * 0.8, mid - at.y));
      const from = dy > 0 ? at.top + at.margin : at.bottom - at.margin;
      await page.mouse.move(at.x, from);
      await page.mouse.down();
      for (let i = 1; i <= 6; i++) await page.mouse.move(at.x, from + (dy * i) / 6);
      await page.mouse.up();
      await page.waitForTimeout(120);
    }
    return 4;
  }

  async function tapAt(path) {
    await bringIntoView(path);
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
    if (move.kind === 'put') {
      if ((await page.evaluate(() => neo.scene.game.row)) !== move.seesaw)
        await tapAt(`${game}.puts[${move.seesaw}].node`);
      assert.equal(await page.evaluate(() => neo.scene.game.row), move.seesaw, 'the row of numbers opens');
      return tapAt(`${game}.tiles[${move.n - 1}].node`);
    }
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

    if (runs(1)) await levelOne(before);
    if (runs(2)) await levelTwo(before);
    if (runs(4)) await levelFour(before);
    if (runs(5)) await levelFive(before);
    if (runs(6)) await levelSix();
    if (runs(7)) await levelSeven();
  }

  async function levelOne(before) {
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
  }

  async function levelTwo(before) {
    before -= runs(1) ? 0 : 1;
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
  }

  async function levelFour(before) {
    before -= runs(1) ? 0 : 2;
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
  }

  async function levelFive(before) {
    before -= runs(1) ? 0 : 3;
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

  // Level 6: four seesaws on the 390 × 625 captioned phone, where the board slides. The shortest finish's moves, with a
  // finger dragging the board whenever a control or a lit tray is out of view; one Help; a screenshot with two tags.
  async function levelSix() {
    const before = await stickers();
    await open(6);
    const start6 = await state();
    assert.equal(start6.pos.seesaws.length, 4);
    assert.equal(start6.pos.found.length, 4);
    assert.ok(start6.best >= 8 && start6.best <= 10, `level 6 fewest ${start6.best}`);
    const slide = await page.evaluate(() => neo.scene.game.L.slide);
    assert.ok(slide && slide.maxY > 0, 'the board slides on the short captioned phone');
    let dragsForLit = 0;
    let shot = false;
    let helped = false;
    for (let i = 0; i < 14 && !(await state()).done; i++) {
      if (!helped && i === 2) {
        await followHelp();
        helped = true;
        continue;
      }
      const move = await page.evaluate(async () => {
        const { hintFor } = await import('/src/games/box-balance/logic.ts');
        return hintFor(neo.scene.game.pos);
      });
      if (move.kind === 'swap') {
        if (!dragsForLit) {
          // Slide so the tray to tap shows and the lit tray does not, when the window allows it, as a player might.
          await page.evaluate((move) => {
            const g = neo.scene.game;
            const w = g.L.slide;
            const from = g.L.seesaws[move.from].trays[move.side].strip;
            const into = g.L.seesaws[move.into].trays[move.intoSide].strip;
            const slid = into.y > from.y ? from.y - from.h - w.top : from.y + from.h - w.bottom;
            g.slideTo(slid);
          }, move);
        }
        await tapAt(`${game}.trays[${move.from}][${move.side}].strip.node`);
        assert.deepEqual((await state()).armed, { seesaw: move.from, side: move.side });
        // The lit tray: drag it into view if the window does not show it; the swap stays armed through the drag.
        if (!dragsForLit) {
          const ringed = await page.evaluate(() => neo.scene.game.edgeLit);
          log(`level 6: edge strips ringed ${JSON.stringify(ringed)} before the drag`);
          await screenshot('box-balance-lit-out-of-view');
        }
        const drags = await bringIntoView(`${game}.trays[${move.into}][${move.intoSide}].strip.node`);
        if (drags) {
          dragsForLit++;
          assert.deepEqual(
            (await state()).armed,
            { seesaw: move.from, side: move.side },
            'a drag keeps the swap',
          );
        }
        await tapAt(`${game}.trays[${move.into}][${move.intoSide}].strip.node`);
      } else await play(move);
      const now = await state();
      if (!shot && now.pos.found.filter(Boolean).length >= 2 && !now.done) {
        await page.waitForTimeout(300);
        await screenshot('box-balance-four-seesaws');
        shot = true;
      }
    }
    const end = await state();
    assert.ok(end.done, 'level 6 finishes');
    log(
      `level 6: ${end.moves} moves (fewest ${end.best}); ${dragsForLit} drags to bring a lit tray into view`,
    );
    assert.ok(shot);
    await finished(id);
    const round6 = await lastRound();
    assert.equal(round6.misses, 0);
    assert.ok(round6.hints >= 1);
    assert.equal(round6.level, 6);
    assert.equal(await stickers(), before + 1);
    await leave();
  }
  // Level 7: Same on both on the 390 × 625 captioned phone. A row of numbers opened and cancelled (free), then the shortest
  // finish's moves through its put, a screenshot with the row open, one Help, and Help to the finish.
  async function levelSeven() {
    const before = await stickers();
    await open(7);
    const start7 = await state();
    assert.equal(start7.pos.seesaws.length, 2);
    assert.ok(start7.best >= 6 && start7.best <= 9, `level 7 fewest ${start7.best}`);
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.puts.length, neo.scene.game.doubles.length]),
      [2, 0],
    );
    // Open the first seesaw's row and close it by tapping outside the tiles: no move, nothing counted.
    await tapAt(`${game}.puts[0].node`);
    assert.equal(await page.evaluate(() => neo.scene.game.row), 0);
    const outside = await page.evaluate(() => {
      const g = neo.scene.game;
      const s = g.L.seesaws[1].share;
      return g.root.toGlobal({ x: s.x, y: s.y });
    });
    await page.touchscreen.tap(outside.x, outside.y);
    await page.waitForTimeout(160);
    const cancelled = await state();
    assert.equal(await page.evaluate(() => neo.scene.game.row), null, 'a tap outside closes the row');
    assert.equal(cancelled.moves, 0);
    assert.deepEqual(cancelled.pos, start7.pos);
    let put = null;
    for (let i = 0; i < 9 && !put; i++) {
      const move = await page.evaluate(async () => {
        const { hintFor, optionsFor } = await import('/src/games/box-balance/logic.ts');
        return hintFor(neo.scene.game.pos, optionsFor(7));
      });
      const before7 = (await state()).pos;
      if (move.kind === 'put') {
        await tapAt(`${game}.puts[${move.seesaw}].node`);
        await page.waitForTimeout(200);
        await screenshot('box-balance-same-on-both-row');
        await tapAt(`${game}.tiles[${move.n - 1}].node`);
        put = { move, before7 };
      } else await play(move);
    }
    assert.ok(put, 'the shortest finish uses a put');
    const after7 = (await state()).pos;
    put.before7.seesaws[put.move.seesaw].forEach((t, side) => {
      const now = after7.seesaws[put.move.seesaw][side];
      assert.equal(now.blocks, t.blocks + put.move.n);
      assert.deepEqual(now.boxes, t.boxes);
    });
    log(`level 7: put ${put.move.n} on seesaw ${put.move.seesaw + 1}`);
    await page.waitForTimeout(500);
    for (let i = 0; i < 12 && !(await state()).done; i++) await followHelp();
    const end = await state();
    assert.ok(end.done, 'Help finishes level 7');
    await finished(id);
    const round7 = await lastRound();
    assert.equal(round7.misses, 0);
    assert.ok(round7.hints >= 1);
    assert.equal(round7.level, 7);
    assert.equal(await stickers(), before + 1);
    await leave();
  }
  return { boxBalancePlay };
}
