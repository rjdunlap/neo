import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  async function shadowPlayPlay() {
    const id = 'shadow-play';
    const portrait = { width: 390, height: 625 };
    const landscape = { width: 625, height: 390 };
    await ready();
    const pointOf = (expression) =>
      page.evaluate((expression) => {
        const node = Function(`return (${expression})`)();
        const area = node.hitArea;
        const p = area
          ? node.toGlobal({ x: area.x + (area.width ?? 0) / 2, y: area.y + (area.height ?? 0) / 2 })
          : node.getGlobalPosition();
        return { x: p.x, y: p.y };
      }, expression);
    const tap = async (expression) => {
      const { x, y } = await pointOf(expression);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(145);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          counts: { ...g.counts },
          marks: g.arr.map((p) => p.mark),
          turns: g.arr.map((p) => p.turned),
          targets: g.board.solution.map((p) => p.turned),
          order: g.arr.map((p) => `${p.cutout.shape}${p.cutout.w}${p.cutout.h}`),
          selected: g.selectedChip,
          diagnostic: g.diagnostics.find((t) => t.visible)?.text,
          solution: g.board.solution.map((p) => p.mark),
          cutouts: g.board.solution.map((p) => `${p.cutout.shape}${p.cutout.w}${p.cutout.h}`),
          hint: g.hint,
          wrong: g.wrong && { rail: g.wrong.rail, fault: g.wrong.fault },
          lit: g.lit,
          at: g.at,
          busy: g.busy,
        };
      });
    /** Where a mark sits on a rail, on the page, at the foot of the row (clear of the handle's cut-out). */
    const markPoint = (rail, mark, numbers = false) =>
      page.evaluate(
        ({ rail, mark, numbers }) => {
          const g = neo.scene.game;
          const r = g.layout.rails[rail];
          const p = g.root.toGlobal({
            x: r.lampX + ((r.screenX - r.lampX) * mark) / 12,
            y: numbers ? g.railLine(r).numbers : r.row.y,
          });
          return { x: p.x, y: p.y };
        },
        { rail, mark, numbers },
      );
    /** Taps a rail at a mark: the row, or the handle when it covers that mark. */
    const tapMark = async (rail, mark) => {
      const { x, y } = await markPoint(rail, mark, true);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(160);
    };
    /** Drags a rail's handle to a mark with a real pointer, in steps. */
    const slide = async (rail, mark) => {
      const from = await pointOf(`neo.scene.game.handles[${rail}].node`);
      const to = await markPoint(rail, mark);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      for (let i = 1; i <= 6; i++) {
        await page.mouse.move(from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y - from.y) * i) / 6);
        await page.waitForTimeout(20);
      }
      await page.mouse.up();
      await page.waitForTimeout(160);
    };
    const light = () => tap('neo.scene.game.lightButton.node');
    const help = () => tap('neo.scene.game.helpButton.node');
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const landOpen = async (level, band = 'grownup') => {
      // The classic map still asks for landscape. An upright round can then rotate into portrait.
      await page.setViewportSize(landscape);
      await page.evaluate(
        ({ id, level, band }) => {
          kit.store.entry.birth = null;
          kit.store.entry.startBand = kit.store.data.profile.band = band;
          kit.store.data.settings.showWords = true;
          kit.store.stats(id).pinned = level;
          neo.go.land('lantern-lake');
        },
        { id, level, band },
      );
      await scene('LandScene');
      while (await page.evaluate((id) => !neo.scene.showing.some(({ mod }) => mod.id === id), id)) {
        const { current, more } = await page.evaluate(() => ({
          current: neo.scene.page,
          more: neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
        }));
        assert.equal(more, true, 'Shadow Play should appear on a later page of Lantern Lake');
        await page.evaluate(() => neo.scene.turnPage(1));
        await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
        await page.waitForTimeout(300);
      }
      const landPage = await page.evaluate(() => neo.scene.page);
      await tap("neo.scene.showing.find(({ mod }) => mod.id === 'shadow-play').node");
      await scene('GameScene');
      await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
      assert.equal(await page.evaluate(() => neo.scene.level), level);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      return landPage;
    };
    const back = async (landPage) => {
      await page.waitForFunction(() => neo.scene.after?.home);
      await tap('neo.scene.after.home');
      await scene('LandScene');
      assert.deepEqual(await page.evaluate(() => [neo.scene.land.id, neo.scene.page]), [
        'lantern-lake',
        landPage,
      ]);
    };
    const lastRound = () =>
      page.evaluate((id) => {
        const { misses, hints, level } = kit.store.stats(id).history.at(-1);
        return { misses, hints, level };
      }, id);

    const turn = (rail) => tap(`neo.scene.game.handles[${rail}].node`);
    const chip = (rail) => tap(`neo.scene.game.chips[${rail}]`);
    const placeMarksAndTurns = async () => {
      const before = await state();
      for (const [rail, mark] of before.solution.entries()) {
        if (before.marks[rail] !== mark) await tapMark(rail, mark);
        if (before.turns[rail] !== before.targets[rail]) await turn(rail);
      }
      const after = await state();
      assert.deepEqual(after.marks, before.solution);
      assert.deepEqual(after.turns, before.targets);
    };

    // School: a tap on a handle steps it one mark nearer the lamp, 6 → 4 → 3 → 2 → 6.
    const stepTo = async (rail, mark) => {
      const order = [6, 4, 3, 2];
      for (let i = 0; i < 4 && (await state()).marks[rail] !== mark; i++) {
        const from = (await state()).marks[rail];
        await turn(rail);
        const to = (await state()).marks[rail];
        assert.equal(
          to,
          order[(order.indexOf(from) + 1) % 4],
          `a handle tap steps ${from} one mark nearer the lamp`,
        );
      }
      assert.equal((await state()).marks[rail], mark);
    };
    // Level 8: the two lamps take turns, so the shadow hops. One wrong Light, Help, then the set board finishes.
    const levelEight = async () => {
      const had = await stickers();
      let st;
      const eighthPage = await landOpen(8);
      assert.deepEqual(await page.evaluate(() => neo.scene.game.lampLight()), [0, 0]);
      await light();
      st = await state();
      assert.equal(st.lit, true);
      assert.ok(st.wrong, 'a wrong hopping shadow names a rail');
      assert.deepEqual(await page.evaluate(() => neo.scene.game.lampLight()), [1, 0]);
      await page.waitForTimeout(1800);
      assert.deepEqual(
        await page.evaluate(() => neo.scene.game.lampLight()),
        [0, 1],
        'the right lamp takes its turn',
      );
      await screenshot('shadow-play-level-8-wrong-portrait');
      await help();
      await help();
      st = await state();
      assert.deepEqual(st.counts, { misses: 1, hints: 1 });
      assert.ok(st.hint);
      await placeMarksAndTurns();
      assert.deepEqual(
        await page.evaluate(() => neo.scene.game.lampLight()),
        [0, 0],
        'a move puts both lamps out',
      );
      await light();
      await finished(id);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 8 });
      assert.equal(await stickers(), had + 1);
      await back(eighthPage);
    };
    // Level 9: a picture made of its own three pieces. One wrong Light, Help, then the set picture comes alive.
    const levelNine = async () => {
      const had = await stickers();
      const ninthPage = await landOpen(9);
      let st = await state();
      const picture = await page.evaluate(() => neo.scene.game.board.picture);
      assert.ok(['boat', 'duck', 'whale', 'snail', 'camel'].includes(picture));
      assert.equal(await page.evaluate(() => neo.scene.game.chips.some((c) => c.visible)), false);
      await light();
      st = await state();
      assert.ok(st.wrong, 'a wrong picture names a rail');
      await help();
      await help();
      st = await state();
      assert.deepEqual(st.counts, { misses: 1, hints: 1 });
      assert.ok(st.hint);
      await placeMarksAndTurns();
      await light();
      await page.waitForFunction(() => neo.scene.game.actor !== null);
      await page.waitForTimeout(900);
      await screenshot(`shadow-play-level-9-${picture}-alive-portrait`);
      await finished(id);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 9 });
      assert.equal(await stickers(), had + 1);
      await back(ninthPage);
    };
    // Level 10 (school): two lit pictures, face-on. The first is set by handle taps and comes alive by itself; Help once
    // on the second, a turn sideways and back, then it finishes with one sticker.
    const levelTen = async () => {
      const had = await stickers();
      const tenthPage = await landOpen(10, 'school');
      let st = await state();
      assert.equal(st.lit, true);
      assert.equal(await page.evaluate(() => neo.scene.game.lightButton.node.visible), false);
      const first = await page.evaluate(() => neo.scene.game.board.picture);
      assert.ok(['boat', 'duck', 'whale', 'snail', 'camel'].includes(first));
      assert.ok(st.targets.every((t) => !t));
      for (const rail of [0, 1, 2]) await stepTo(rail, st.solution[rail]);
      await page.waitForFunction(() => neo.scene.game.actor !== null);
      await page.waitForTimeout(900);
      await screenshot(`shadow-play-level-10-${first}-alive-portrait`);
      await page.waitForFunction(() => neo.scene.game.at === 1 && !neo.scene.game.busy, null, {
        timeout: 15000,
      });
      assert.equal(await page.evaluate(() => neo.scene.game.actor), null);
      const second = await page.evaluate(() => neo.scene.game.board.picture);
      assert.notEqual(second, first, 'the round’s two pictures differ');
      await help();
      await help();
      st = await state();
      assert.deepEqual(st.counts, { misses: 0, hints: 1 });
      assert.equal(st.hint.kind, 'mark');
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => !neo.view.upright);
      assert.deepEqual((await state()).marks, st.marks);
      await screenshot(`shadow-play-level-10-${second}-sideways`);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      for (const rail of [0, 1, 2]) await stepTo(rail, st.solution[rail]);
      await finished(id);
      assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 10 });
      assert.equal(await stickers(), had + 1);
      await back(tenthPage);
    };
    if (process.env.SHADOWPLAY_ONLY === '10') {
      await levelTen();
      log(
        'Shadow Play level 10: two lit pictures by handle taps, the first comes alive, Help counted once, rotation, one sticker, return passed',
      );
      return;
    }
    if (process.env.SHADOWPLAY_ONLY === '9') {
      await levelNine();
      log(
        'Shadow Play level 9: a picture, wrong Light and Help counted once, comes alive, one sticker, return passed',
      );
      return;
    }
    if (process.env.SHADOWPLAY_ONLY === '8') {
      await levelEight();
      log(
        'Shadow Play level 8: lamps taking turns, wrong Light and Help counted once, one sticker, return passed',
      );
      return;
    }

    const before = await stickers();
    const firstPage = await landOpen(1);
    let s = await state();
    assert.equal(s.lit, true);
    assert.equal(await page.evaluate(() => neo.scene.game.lightButton.node.visible), false);
    // Level 1: the lamp is lit and each of the two boards finishes by itself. The first cut-out is dragged, the rest tapped.
    for (const board of [0, 1]) {
      await page.waitForFunction((board) => neo.scene.game.at === board && !neo.scene.game.busy, board);
      s = await state();
      assert.ok(s.marks.every((mark, rail) => mark !== s.solution[rail]));
      await slide(0, s.solution[0]);
      assert.equal((await state()).marks[0], s.solution[0]);
      await tapMark(1, s.solution[1]);
      await tapMark(2, s.solution[2]);
    }
    await finished(id);
    assert.equal(await stickers(), before + 1);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    await back(firstPage);

    const secondPage = await landOpen(2);
    s = await state();
    assert.equal(s.lit, false);
    // Light on the opening (wrong) arrangement: one miss, the real shadow and the first rail named.
    await light();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.equal(s.lit, true);
    assert.equal(s.wrong.rail, 0);
    assert.equal(s.wrong.fault, s.marks[0] < s.solution[0] ? 'tall' : 'short');
    await screenshot('shadow-play-level-2-portrait');
    // The same arrangement lit again replays the explanation, free.
    await light();
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
    await help();
    await help();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });
    assert.deepEqual(s.hint, { rail: 0, kind: 'mark', mark: s.solution[0] });
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    const turned = await state();
    assert.deepEqual(turned.marks, s.marks);
    assert.deepEqual(turned.hint, s.hint);
    assert.deepEqual(turned.cutouts, s.cutouts);
    await screenshot('shadow-play-level-2-sideways');
    // Following the hint moves the first cut-out and puts the lamp out.
    await slide(0, s.hint.mark);
    s = await state();
    assert.equal(s.marks[0], s.solution[0]);
    assert.equal(s.lit, false);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await tapMark(1, s.solution[1]);
    await slide(2, s.solution[2]);
    assert.deepEqual((await state()).marks, s.solution);
    await light();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 2 });
    assert.equal(await stickers(), before + 2);
    await back(secondPage);
    const thirdPage = await landOpen(3);
    const cancelled = await state();
    const grab = await pointOf('neo.scene.game.handles[0].node');
    const target = await markPoint(0, cancelled.solution[0]);
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [grab] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [target] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await touch.detach();
    await page.waitForTimeout(160);
    assert.deepEqual((await state()).marks, cancelled.marks);
    assert.deepEqual((await state()).turns, cancelled.turns);
    const neighbour = { 2: 3, 3: 2, 4: 3, 6: 4 }[cancelled.marks[0]];
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    await tapMark(0, neighbour);
    assert.equal((await state()).marks[0], neighbour);
    assert.deepEqual((await state()).turns, cancelled.turns);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await placeMarksAndTurns();
    await light();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 3 });
    assert.equal(await stickers(), before + 3);
    await back(thirdPage);

    const fourthPage = await landOpen(4);
    const initial = await state();
    const first = initial.order.findIndex((c, rail) => c !== initial.cutouts[rail]);
    const other = initial.order.indexOf(initial.cutouts[first]);
    assert.ok(first >= 0 && other >= 0 && first !== other);
    const unrelated = [0, 1, 2].find((rail) => rail !== first && rail !== other);
    await chip(unrelated);
    assert.equal((await state()).selected, unrelated);
    await chip(unrelated);
    assert.equal((await state()).selected, null);
    await light();
    assert.equal((await state()).lit, true);
    assert.match((await state()).diagnostic, /→/);
    await light();
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
    // Set any earlier rail's mark so Help asks for the first swap, then select a chip outside that pair.
    for (let rail = 0; rail < first; rail++) {
      await tapMark(rail, initial.solution[rail]);
      if (initial.targets[rail]) await turn(rail);
    }
    await chip(unrelated);
    await help();
    await help();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });
    assert.deepEqual(s.hint, { rail: first, kind: 'swap', from: other });
    assert.equal(s.selected, null);
    await turn(other);
    const beforeSwap = await state();
    await chip(other);
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    assert.equal((await state()).selected, other);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await chip(first);
    s = await state();
    assert.equal(s.order[first], initial.cutouts[first]);
    assert.equal(s.marks[first], beforeSwap.marks[other]);
    assert.equal(s.turns[first], true);
    assert.equal(s.selected, null);
    await screenshot('shadow-play-level-4-portrait');
    for (let rail = first + 1; rail < 3; rail++) {
      s = await state();
      if (s.order[rail] === s.cutouts[rail]) continue;
      await chip(s.order.indexOf(s.cutouts[rail]));
      await chip(rail);
    }
    await placeMarksAndTurns();
    await light();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 4 });
    assert.equal(await stickers(), before + 4);
    await back(fourthPage);

    // Level 5: two lamps. One wrong Light names a rail, Help shows one step, then the set board finishes.
    const fifthPage = await landOpen(5);
    await light();
    s = await state();
    assert.equal(s.lit, true);
    assert.ok(s.wrong, 'a wrong two-lamp shadow names a rail');
    assert.match(s.diagnostic, /→/);
    await screenshot('shadow-play-level-5-wrong-portrait');
    await help();
    await help();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });
    assert.ok(s.hint);
    await placeMarksAndTurns();
    await light();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 5 });
    assert.equal(await stickers(), before + 5);
    await back(fifthPage);

    // School (levels 6–7): the lamp lit, 100-wide handles, and a tap on a handle steps it one mark nearer the lamp.
    const handleWidths = () =>
      page.evaluate(() => neo.scene.game.layout.rails.map((r) => [r.handle.w, r.chip.w]));
    const sixthPage = await landOpen(6, 'school');
    s = await state();
    assert.equal(s.lit, true);
    assert.equal(await page.evaluate(() => neo.scene.game.lightButton.node.visible), false);
    assert.deepEqual(await handleWidths(), [
      [100, 100],
      [100, 100],
      [100, 100],
    ]);
    for (const board of [0, 1]) {
      await page.waitForFunction((board) => neo.scene.game.at === board && !neo.scene.game.busy, board);
      s = await state();
      assert.ok(s.turns.every((t) => !t) && s.targets.every((t) => !t));
      await slide(0, s.solution[0]);
      await stepTo(1, s.solution[1]);
      await stepTo(2, s.solution[2]);
    }
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 6 });
    assert.equal(await stickers(), before + 6);
    await back(sixthPage);

    const seventhPage = await landOpen(7, 'school');
    await help();
    await help();
    s = await state();
    assert.deepEqual(s.counts, { misses: 0, hints: 1 });
    assert.deepEqual(s.hint, { rail: 0, kind: 'mark', mark: s.solution[0] });
    await screenshot('shadow-play-level-7-school-portrait');
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    const sideways = await state();
    assert.deepEqual(sideways.marks, s.marks);
    assert.deepEqual(sideways.hint, s.hint);
    assert.deepEqual(await handleWidths(), [
      [100, 52],
      [100, 52],
      [100, 52],
    ]);
    await screenshot('shadow-play-level-7-school-sideways');
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    for (const board of [0, 1]) {
      await page.waitForFunction((board) => neo.scene.game.at === board && !neo.scene.game.busy, board);
      s = await state();
      for (const rail of [0, 1, 2])
        if (s.marks[rail] !== s.solution[rail]) await stepTo(rail, s.solution[rail]);
    }
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 7 });
    assert.equal(await stickers(), before + 7);
    await back(seventhPage);
    await levelEight();
    await levelNine();
    await levelTen();
    log(
      'Shadow Play: levels 1–5, 8 and 9 from Lantern Lake at 390×625 with captions, turns, swaps carrying settings, wrong Light and Help counted once, rotation, one sticker per round and return passed; school levels 6–7 and 10 lit, with handle taps stepping, Help counted once, rotation and one sticker each',
    );
  }

  return { shadowPlayPlay };
}
