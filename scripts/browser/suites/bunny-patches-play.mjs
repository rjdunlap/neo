import assert from 'node:assert/strict';

export function createSuite({ page, finished, screenshot, launch }) {
  /** Bunny Patches by touch: level 1 (pre-K, one bunny given) with a full wrong board (one miss, repeat judging free), a hint and the right bunnies; level 3 (school and grown-up) with paw marks, the lamp and the answer in two taps a square, an upright screenshot of each. */
  async function bunnyPatchesPlay() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    const tapCell = async (at) => {
      await page.evaluate((at) => kit.tapOn(neo.scene.game.cells[at]), at);
      await page.waitForTimeout(170);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.misses,
          hints: g.hints,
          bunnies: g.bunnies.slice(),
          n: g.board.n,
          finished: g.finished,
        };
      });
    const answer = () =>
      page.evaluate(() => neo.scene.game.board.solution.map((c, r) => r * neo.scene.game.board.n + c));

    /** The level on an upright 390 × 844 phone: upright view, squares of 100 units or more, one screenshot. */
    const upright = async (level) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('bunny-patches', level);
      await page.waitForTimeout(400);
      const [up, cell] = await page.evaluate(() => [neo.view.upright, neo.scene.game.cell]);
      assert.equal(up, true);
      assert.ok(cell >= (level >= 4 ? 64 : 100), `squares are ${cell} units`);
      await screenshot(`bunny-patches-portrait-${level}`);
      await page.setViewportSize({ width: 1024, height: 768 });
    };

    if (process.env.BUNNY_ONLY === 'upright') {
      await upright(1);
      await upright(3);
      await upright(4);
      return;
    }

    if (process.env.BUNNY_ONLY === 'par') {
      await page.setViewportSize({ width: 390, height: 625 });
      await launch('bunny-patches', 5);
      await page.waitForFunction(() => neo.scene.game?.meadow?.id === '01' && neo.view.upright);
      const initial = await page.evaluate(() => ({
        stickers: kit.store.data.stickers.length,
        shelf: kit.store.data.finishedMeadows,
        size: neo.scene.game.cell,
      }));
      assert.deepEqual(initial.shelf, {});
      assert.ok(initial.size >= 64, `compact phone cell size ${initial.size}`);
      const tap = async (target) => {
        await page.evaluate((target) => {
          const game = neo.scene.game;
          const node =
            target === 'hint'
              ? game.hintButton
              : game.shelf.root.children.find((child) => child.children.some((node) => node.text === target));
          if (!node) throw new Error(`missing button ${target}`);
          kit.tapOn(node);
        }, target);
        await page.waitForTimeout(170);
      };
      await tap('hint');
      const clue = await page.evaluate(() => neo.scene.game.glow);
      assert.equal(clue.cell, 22, 'first hint shows the forced B square');
      const { axis, lines, patches, crossedOut } = clue.reservations[0];
      assert.deepEqual(
        { axis, lines, patches, crossedOut },
        {
          axis: 'row',
          lines: [0, 1],
          patches: [2, 4],
          crossedOut: [7, 8, 14, 15],
        },
      );
      await page.setViewportSize({ width: 625, height: 390 });
      await page.waitForFunction(() => !neo.view.upright && neo.scene.game.cell === 64);
      assert.ok(await page.evaluate(() => neo.scene.place.band.w <= 464), 'caption fits to the left');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => neo.view.upright && neo.scene.game.cell === 80);
      await screenshot('bunny-patches-par-portrait');

      const solution = await answer();
      const wrongSquare = 0;
      const place = async (at) => {
        await tapCell(at);
        await tapCell(at);
      };
      await place(wrongSquare);
      for (const at of solution.slice(0, 7)) await place(at);
      assert.deepEqual(await state(), {
        misses: 1,
        hints: 1,
        bunnies: [wrongSquare, ...solution.slice(0, 7)],
        n: 8,
        finished: false,
      });
      await tap('hint');
      assert.deepEqual(await page.evaluate(() => neo.scene.game.glow), { kind: 'remove', cell: 0 });
      await tapCell(wrongSquare);
      await place(solution[7]);
      await finished('bunny-patches');
      assert.deepEqual(await page.evaluate(() => kit.store.data.finishedMeadows), { '01': 2 });
      assert.equal(await page.evaluate(() => kit.store.data.stickers.length), initial.stickers + 1);
      assert.match(await page.evaluate(() => neo.scene.meadowResult.text), /Hints 2.*Par 2/);

      await launch('bunny-patches', 5);
      await page.waitForFunction(() => neo.scene.game?.shelf?.root.visible);
      assert.equal(await page.evaluate(() => neo.scene.game.shelf.next.id), '02');
      await tap('Finished meadows');
      await screenshot('bunny-patches-finished-meadows');
      await tap('Meadow 01');
      assert.deepEqual(await state(), { misses: 0, hints: 0, bunnies: [], n: 8, finished: false });
      assert.deepEqual(await answer(), solution, 'the same numbered meadow reopens');
      for (const at of solution) await place(at);
      await finished('bunny-patches');
      assert.deepEqual(await page.evaluate(() => kit.store.data.finishedMeadows), { '01': 0 });
      assert.equal(await page.evaluate(() => kit.store.data.stickers.length), initial.stickers + 2);
      return;
    }

    // Level 1.
    await launch('bunny-patches', 1);
    await page.waitForTimeout(400);
    let s = await state();
    assert.equal(s.n, 4);
    assert.equal(s.bunnies.length, 1, 'the given bunny is already sitting');
    const given = s.bunnies[0];
    await tapCell(given);
    assert.deepEqual((await state()).bunnies, [given], 'the given bunny cannot be lifted');
    const ans = await answer();
    const wrong = await page.evaluate((ans) => {
      const g = neo.scene.game;
      return [...Array(16).keys()].filter((i) => !ans.includes(i) && i !== g.bunnies[0]).slice(0, 3);
    }, ans);
    for (const at of wrong) await tapCell(at);
    s = await state();
    assert.equal(s.bunnies.length, 4);
    assert.equal(s.misses, 1, 'a full wrong board is one miss');
    await tapCell(wrong[0]);
    await tapCell(wrong[0]);
    assert.equal((await state()).misses, 1, 'the same full board judged again is free');
    const other = await page.evaluate(
      (ans) => [...Array(16).keys()].find((i) => !ans.includes(i) && !neo.scene.game.bunnies.includes(i)),
      ans,
    );
    await tapCell(wrong[0]);
    await tapCell(other);
    assert.equal((await state()).misses, 2, 'a changed full board is judged again');
    await tapCell(other);
    await page.evaluate(() => kit.tapOn(neo.scene.game.hintButton));
    await page.waitForTimeout(200);
    assert.ok((await state()).hints >= 1);
    for (const at of wrong)
      await page
        .evaluate((at) => neo.scene.game.bunnies.includes(at) && kit.tapOn(neo.scene.game.cells[at]), at)
        .then(() => page.waitForTimeout(170));
    for (const at of ans) if (!(await state()).bunnies.includes(at)) await tapCell(at);
    await page.waitForTimeout(300);
    assert.equal((await state()).finished, true);
    await finished('bunny-patches');

    // Level 3: paw marks are free, the lamp is off until asked for.
    await launch('bunny-patches', 3);
    await page.waitForTimeout(400);
    const ans3 = await answer();
    await tapCell(0);
    assert.deepEqual((await state()).bunnies, [], 'one tap is a paw mark, not a bunny');
    await tapCell(0);
    assert.deepEqual((await state()).bunnies, [0], 'a second tap puts the bunny down');
    await tapCell(0);
    assert.deepEqual((await state()).bunnies, [], 'a third tap clears the square');
    for (const at of ans3) {
      await tapCell(at);
      await tapCell(at);
    }
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.finished, true);
    assert.equal(s.misses, 0);
    await finished('bunny-patches');

    // Level 4: the 7×7 grown-up meadow from the audited list, the answer in two taps a square.
    await launch('bunny-patches', 4);
    await page.waitForTimeout(400);
    assert.equal((await state()).n, 7);
    const ans4 = await answer();
    for (const at of ans4) {
      await tapCell(at);
      await tapCell(at);
    }
    await page.waitForTimeout(300);
    s = await state();
    assert.equal(s.finished, true);
    assert.equal(s.misses, 0);
    await finished('bunny-patches');
  }
  return { bunnyPatchesPlay };
}
