import assert from 'node:assert/strict';

export function createSuite({ page, finished, screenshot, launch }) {
  /** Sum Crates by touch: level 1 with a full wrong stack (one miss), the same stack again (free), a changed wrong stack (second miss, one glow hint), a requested hint, then the finish; level 3 with a hint and the answer. `SUMCRATES_ONLY=upright` runs the 390×844 phone check (touch context, crates sized, a screenshot of each level); `SUMCRATES_ONLY=little` plays level 5, the little crates, upright (a free sign tap, one wrong full stack, one hint, the finish); `SUMCRATES_ONLY=twoways` plays level 6, five two ways, upright (a free sign tap, one wrong full stack, a hint on a 5, the finish). */
  async function sumCratesPlay() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    const wait = (ms = 150) => page.waitForTimeout(ms);
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.misses,
          hints: g.hints,
          fill: g.fill.slice(),
          solution: g.board.solution.slice(),
          finished: g.finished,
          selected: g.selected,
        };
      });
    /** Tap a crate, then a tray fruit: the fruit goes in. */
    const put = async (at, v) => {
      await page.evaluate((at) => kit.tapOn(neo.scene.game.crates[at]), at);
      await wait();
      await page.evaluate((v) => kit.tapOn(neo.scene.game.tray[v - 1]), v);
      await wait();
    };
    const crateList = (s) => s.solution.map((v, at) => (v > 0 ? at : -1)).filter((at) => at >= 0);

    /** The level on an upright 390 × 844 phone: upright view, crates of 100 units or more (level 3: 64), one screenshot. */
    const upright = async (level) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('sum-crates', level);
      await wait(400);
      const [up, cell] = await page.evaluate(() => [neo.view.upright, neo.scene.game.cell]);
      assert.equal(up, true);
      assert.ok(cell >= (level >= 3 ? 64 : 100), `crates are ${cell} units`);
      await screenshot(`sum-crates-portrait-${level}`);
      await page.setViewportSize({ width: 1024, height: 768 });
    };

    if (process.env.SUMCRATES_ONLY === 'little') {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('sum-crates', 5);
      await wait(400);
      let s = await state();
      const crates = crateList(s);
      assert.ok(crates.length >= 3 && crates.length <= 4, `level 5 has ${crates.length} crates`);
      const look = await page.evaluate(() => ({
        cell: neo.scene.game.cell,
        signs: neo.scene.game.signs.length,
        lines: neo.scene.game.board.lines.length,
        tray: neo.scene.game.tray.length,
      }));
      assert.ok(look.cell >= 120, `crates are ${look.cell} units`);
      assert.equal(look.signs, look.lines, 'every line has a sign to tap');
      assert.equal(look.tray, 4, 'fruit 1 to 4');
      await page.evaluate(() => kit.tapOn(neo.scene.game.signs[0]));
      await wait();
      assert.equal((await state()).misses, 0, 'a sign tap is free');
      await screenshot('sum-crates-portrait-5');
      // A wrong full stack: every crate one fruit up (4 wraps to 1) is one miss.
      for (const at of crates) await put(at, (s.solution[at] % 4) + 1);
      s = await state();
      assert.equal(s.misses, 1, 'a full wrong stack is one miss');
      await screenshot('sum-crates-portrait-5-wrong');
      await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
      await wait(200);
      assert.equal((await state()).hints, 1, 'a requested hint is counted once');
      for (const at of crates) {
        s = await state();
        if (s.fill[at] !== s.solution[at]) await put(at, s.solution[at]);
      }
      await wait(300);
      assert.equal((await state()).finished, true);
      await finished('sum-crates');
      await page.setViewportSize({ width: 1024, height: 768 });
      return;
    }

    if (process.env.SUMCRATES_ONLY === 'twoways') {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('sum-crates', 6);
      await wait(400);
      let s = await state();
      const crates = crateList(s);
      assert.ok(crates.length >= 4 && crates.length <= 5, `level 6 has ${crates.length} crates`);
      const look = await page.evaluate(() => ({
        upright: neo.view.upright,
        cell: neo.scene.game.cell,
        signs: neo.scene.game.signs.length,
        lines: neo.scene.game.board.lines.length,
        hasFive: neo.scene.game.board.lines.some((l) => l.sum === 5),
        tray: neo.scene.game.tray.length,
      }));
      assert.equal(look.upright, true);
      assert.ok(look.cell >= 120, `crates are ${look.cell} units`);
      assert.equal(look.signs, look.lines, 'every line has a sign to tap');
      assert.equal(look.hasFive, true, 'level 6 has at least one 5 sign');
      assert.equal(look.tray, 4, 'fruit 1 to 4');
      await page.evaluate(() => kit.tapOn(neo.scene.game.signs[0]));
      await wait();
      assert.equal((await state()).misses, 0, 'a sign tap is free');
      await screenshot('sum-crates-portrait-6');
      // A wrong full stack: every crate one fruit up (4 wraps to 1) is one miss.
      for (const at of crates) await put(at, (s.solution[at] % 4) + 1);
      s = await state();
      assert.equal(s.misses, 1, 'a full wrong stack is one miss');
      // Clear wrong crates so the hint settles a crate rather than removing one, and advance until a 5 line is hinted if any.
      for (const at of crates) {
        await page.evaluate((at) => kit.tapOn(neo.scene.game.crates[at]), at);
        await wait(80);
      }
      for (let guard = 0; guard < crates.length; guard++) {
        const next = await page.evaluate(async () => {
          const { hintFor } = await import('/src/games/sum-crates/logic.ts');
          const g = neo.scene.game;
          const h = hintFor(g.board, g.fill);
          if (!h || h.kind !== 'place') return null;
          return { cell: h.cell, sum: g.board.lines[h.line].sum, val: g.board.solution[h.cell] };
        });
        if (!next || next.sum === 5) break;
        await put(next.cell, next.val);
      }
      await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
      await wait(200);
      assert.equal((await state()).hints, 1, 'a requested hint is counted once');
      for (const at of crates) {
        s = await state();
        if (s.fill[at] !== s.solution[at]) await put(at, s.solution[at]);
      }
      await wait(300);
      assert.equal((await state()).finished, true);
      await finished('sum-crates');
      await page.setViewportSize({ width: 1024, height: 768 });
      return;
    }

    if (process.env.SUMCRATES_ONLY === 'upright') {
      await upright(1);
      await upright(3);
      await upright(4);
      return;
    }

    // Level 1: two lines cross.
    await launch('sum-crates', 1);
    await wait(400);
    let s = await state();
    const crates = crateList(s);
    assert.ok(crates.length >= 4 && crates.length <= 5, `level 1 has ${crates.length} crates`);
    const wrong = new Map(crates.map((at) => [at, (s.solution[at] % 5) + 1]));
    for (const [at, v] of wrong) await put(at, v);
    s = await state();
    assert.equal(s.fill.filter((v) => v > 0).length, crates.length);
    assert.equal(s.misses, 1, 'a full wrong stack is one miss');
    // Lift one fruit and put the same one back: the identical stack judged again is free.
    const first = crates[0];
    await put(first, wrong.get(first));
    assert.equal((await state()).misses, 1, 'the same full stack judged again is free');
    // Change one crate to another wrong fruit: judged again (second miss, the glow hint comes by itself).
    const other = (wrong.get(first) % 5) + 1;
    const keep = s.solution[first];
    const alt = other === keep ? (other % 5) + 1 : other;
    await put(first, alt);
    s = await state();
    assert.equal(s.misses, 2, 'a changed full wrong stack is judged again');
    assert.equal(s.hints, 1, 'two misses bring one glow hint');
    await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
    await wait(200);
    assert.equal((await state()).hints, 2, 'a requested hint is counted once');
    for (const at of crates) {
      s = await state();
      if (s.fill[at] !== s.solution[at]) await put(at, s.solution[at]);
    }
    await wait(300);
    assert.equal((await state()).finished, true);
    await finished('sum-crates');

    // Level 3: the grown-up level, five rows and fruit up to 9; the answer in two taps a crate, no misses.
    await launch('sum-crates', 3);
    await wait(400);
    s = await state();
    const crates3 = crateList(s);
    assert.equal(crates3.length, 10);
    await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
    await wait(200);
    assert.equal((await state()).hints, 1);
    for (const at of crates3) await put(at, s.solution[at]);
    await wait(300);
    s = await state();
    assert.equal(s.finished, true);
    assert.equal(s.misses, 0);
    await finished('sum-crates');

    // Level 4: the big stack, 13 or 14 crates from the audited list, played upright with the answer.
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('sum-crates', 4);
    await wait(400);
    s = await state();
    const crates4 = crateList(s);
    assert.ok(crates4.length >= 13 && crates4.length <= 14, `level 4 has ${crates4.length} crates`);
    await screenshot('sum-crates-portrait-4');
    for (const at of crates4) await put(at, s.solution[at]);
    await wait(300);
    s = await state();
    assert.equal(s.finished, true);
    assert.equal(s.misses, 0);
    await finished('sum-crates');
    await page.setViewportSize({ width: 1024, height: 768 });
  }
  return { sumCratesPlay };
}
