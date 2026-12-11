import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  const id = 'harbor-orders';
  const portrait = { width: 390, height: 625 };
  const landscape = { width: 625, height: 390 };

  async function tap(path) {
    const at = await page.evaluate((path) => {
      const node = Function(`return (${path})`)();
      const { x, y } = node.toGlobal({ x: 0, y: 0 });
      return { x, y };
    }, path);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(145);
  }

  const tapButton = (i) => tap(`neo.scene.game.buttons[${i}].node`);
  const tapSquare = (i, j) => tap(`neo.scene.game.squares[${i}][${j}].node`);
  const state = () =>
    page.evaluate(() => {
      const { board, plan, credit, hint, noteText } = neo.scene.game;
      return { ...board, plan, score: credit.score, hint, noteText };
    });
  const stickers = () =>
    page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
  const lastRound = () =>
    page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);

  async function open(level, band = 'grownup') {
    await page.setViewportSize(landscape);
    await page.evaluate(
      ({ id, level, band }) => {
        kit.store.entry.birth = null;
        kit.store.entry.startBand = kit.store.data.profile.band = band;
        kit.store.stats(id).pinned = level;
        kit.store.data.settings.showWords = true;
        kit.store.data.settings.howToCards = false;
        neo.go.explore('places');
      },
      { id, level, band },
    );
    await scene('MapScene');
    await tap("neo.scene.lands.find(({ def }) => def.id === 'lantern-lake').node");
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
    const landPage = await page.evaluate(() => neo.scene.page);
    await tap("neo.scene.showing.find(({ mod }) => mod.id === 'harbor-orders').node");
    await scene('GameScene');
    await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
    assert.equal(await page.evaluate(() => neo.scene.level), level);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    return landPage;
  }

  const sum = (counts) => counts.reduce((a, b) => a + b, 0);

  async function playRow(i, counts, first = 0) {
    const row = (await state()).plan[i].slice(first);
    const goods = counts.length;
    const wanted = counts.flatMap((n, good) => Array(n).fill(good));
    // Filled squares cannot go back to a closed door, so assign those squares first.
    const spots = row.map((_, j) => j).sort((a, b) => Number(row[a] === null) - Number(row[b] === null));
    assert.ok(row.filter((g) => g !== null).length <= wanted.length);
    for (const [k, j] of spots.slice(0, wanted.length).entries()) {
      // A tap steps a closed door to crates, then through the board's goods in turn.
      const now = row[j];
      const taps = now === null ? 1 + wanted[k] : (wanted[k] - now + goods) % goods;
      for (let t = 0; t < taps; t++) await tapSquare(i, j + first);
      assert.equal((await state()).plan[i][j + first], wanted[k]);
    }
  }

  async function fullPlan() {
    const { solution } = await state();
    const target = solution.plans.find((plan) => plan.every((row) => sum(row) === solution.mornings));
    assert.ok(target);
    for (const [i, row] of target.entries()) await playRow(i, row);
  }

  async function back(landPage) {
    // The parent map and land still use landscape.
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => neo.scene.after?.home);
    await tap('neo.scene.after.home');
    await scene('LandScene');
    assert.deepEqual(await page.evaluate(() => [neo.scene.land.id, neo.scene.page]), [
      'lantern-lake',
      landPage,
    ]);
  }

  async function levelSix() {
    // Level 6, Two boats: a send with the early boat short, one with a morning to spare, one Help, then finish.
    const p6 = await open(6);
    const board6 = await state();
    assert.ok(board6.order.early);
    const fewest6 = board6.solution.mornings;
    const best6 = board6.solution.plans[0];
    // Two-part counts: [first crates, first boats, later crates, later boats].
    const rowOf = (c) => [c[0] ? 0 : 1, ...Array(c[2]).fill(0), ...Array(c[3]).fill(1)];
    async function setRow(i, wanted) {
      for (const [j, good] of wanted.entries()) {
        for (let t = 0; t < 3 && (await state()).plan[i][j] !== good; t++) await tapSquare(i, j);
        assert.equal((await state()).plan[i][j], good);
      }
    }
    for (let n = 1; n < fewest6; n++) await tapButton(1);
    // Every workshop's first morning on the good the best plan makes later: the totals can fill, the early boat cannot.
    const trap = best6.map((c) => {
      const row = rowOf(c);
      return [row[0] === 0 ? 1 : 0, ...row.slice(1)];
    });
    for (const [i, row] of trap.entries()) await setRow(i, row);
    await tapButton(3);
    const short6 = await state();
    assert.equal(short6.score.misses, 0);
    await screenshot('harbor-orders-level-6-portrait');
    for (const [i, c] of best6.entries()) await setRow(i, rowOf(c));
    await tapButton(1);
    await tapButton(3);
    assert.deepEqual((await state()).score, { misses: 0, hints: 0 });
    assert.match((await state()).noteText, /Could it take fewer mornings\?/);
    await tapButton(2);
    assert.equal((await state()).hint.kind, 'remove');
    await tapButton(0);
    await tapButton(2);
    assert.equal((await state()).hint.kind, 'send');
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    await screenshot('harbor-orders-level-6-landscape');
    await tapButton(3);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 6 });
    await back(p6);
    log(
      `Harbor Orders level 6: early-boat short send (${short6.noteText}), a spare-morning question, Help, two-boat finish.`,
    );
  }

  async function levelSeven() {
    // Level 7, Four workshops: one send with a morning to spare, one hint, then the finish.
    const p7 = await open(7);
    const board7 = await state();
    assert.equal(board7.plan.length, 4);
    assert.equal(board7.order.wanted.length, 2);
    assert.equal(board7.solution.mornings, 3);
    for (let n = 1; n <= 3; n++) await tapButton(1);
    const target7 = board7.solution.plans.find((plan) => plan.every((row) => sum(row) === 3));
    assert.ok(target7);
    for (const [i, row] of target7.entries()) await playRow(i, row, 1);
    await tapButton(3);
    assert.deepEqual((await state()).score, { misses: 0, hints: 0 });
    assert.match((await state()).noteText, /Could it take fewer mornings\?/);
    await tapButton(2);
    assert.equal((await state()).hint.kind, 'remove');
    await screenshot('harbor-orders-level-7-portrait');
    await tapButton(0);
    const full = () =>
      page.evaluate(() => {
        const { made, board } = neo.scene.game;
        return made.every((n, i) => n >= board.order.wanted[i]);
      });
    let guard = 0;
    while (!(await full())) {
      assert.ok(++guard <= 4);
      const now = await state();
      const row = target7.findIndex((counts, i) => {
        const have = counts.map(() => 0);
        for (const g of now.plan[i]) if (g !== null) have[g]++;
        return have.some((n, g) => n !== counts[g]);
      });
      await playRow(row, target7[row]);
    }
    await tapButton(3);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 7 });
    await back(p7);
    log('Harbor Orders level 7: four workshops, a spare-morning question, Help, and the finish.');
  }

  async function harborOrdersPlay() {
    await ready();
    // HARBOR_ONLY=6 or 7 plays only that level.
    if (process.env.HARBOR_ONLY === '6') return levelSix();
    if (process.env.HARBOR_ONLY === '7') return levelSeven();
    const before = await stickers();
    const p1 = await open(1);
    assert.equal(await page.evaluate(() => neo.scene.game.buttons[1].node.visible), false);
    await tapButton(3);
    assert.match((await state()).noteText, /still needs/);
    await fullPlan();
    await tapButton(3);
    await finished(id);
    assert.equal(await stickers(), before + 1);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    await back(p1);

    const p2 = await open(2);
    const shortest = (await state()).solution.mornings;
    for (let n = 1; n <= shortest; n++) await tapButton(1);
    // Start the filling work in the second column, so shortening the plan takes away some work.
    const target = (await state()).solution.plans.find((plan) => plan.every((row) => sum(row) === shortest));
    assert.ok(target);
    for (const [i, row] of target.entries()) await playRow(i, row, 1);
    await tapButton(3);
    assert.deepEqual((await state()).score, { misses: 0, hints: 0 });
    assert.match((await state()).noteText, /Could it take fewer mornings\?/);
    assert.doesNotMatch((await state()).noteText, /mornings are enough/);
    await tapButton(3);
    assert.deepEqual((await state()).score, { misses: 0, hints: 0 });
    assert.match((await state()).noteText, /Could it take fewer mornings\?/);
    await tapSquare(0, 0);
    await tapButton(3);
    assert.deepEqual((await state()).score, { misses: 1, hints: 0 });
    assert.match((await state()).noteText, new RegExp(`${shortest} mornings are enough`));

    await tapButton(2);
    assert.equal((await state()).hint.kind, 'remove');
    await screenshot('harbor-orders-level-2-portrait');
    const beforeTurn = await state();
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    assert.deepEqual((await state()).plan, beforeTurn.plan);
    await tapButton(0);
    let rowHints = 0;
    await tapButton(2);
    let hint = (await state()).hint;
    while (hint.kind === 'row') {
      assert.ok(++rowHints <= 2);
      await playRow(hint.row, hint.counts);
      await tapButton(2);
      hint = (await state()).hint;
    }
    assert.ok(rowHints >= 1);
    assert.equal(hint.kind, 'send');
    await tapButton(3);
    await finished(id);
    assert.equal(await stickers(), before + 2);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1 + rowHints, level: 2 });
    await back(p2);

    // Level 4: three workshops and three goods, one spare-mornings send and one hint.
    const p4 = await open(4);
    const board4 = await state();
    assert.equal(board4.plan.length, 3);
    assert.equal(board4.order.wanted.length, 3);
    const fewest4 = board4.solution.mornings;
    for (let n = 1; n <= fewest4; n++) await tapButton(1);
    const target4 = board4.solution.plans.find((plan) => plan.every((row) => sum(row) === fewest4));
    assert.ok(target4);
    for (const [i, row] of target4.entries()) await playRow(i, row, 1);
    assert.ok((await state()).plan.flat().includes(2), 'a square shows lanterns');
    await screenshot('harbor-orders-level-4-portrait');
    await tapButton(3);
    assert.deepEqual((await state()).score, { misses: 0, hints: 0 });
    assert.match((await state()).noteText, /Could it take fewer mornings\?/);
    await tapButton(2);
    assert.equal((await state()).hint.kind, 'remove');
    assert.deepEqual((await state()).score, { misses: 0, hints: 1 });
    await tapButton(0);
    // Taking the last morning away removes some of the plan's work; set each row the plan still needs.
    const full = () =>
      page.evaluate(() => {
        const { made, board } = neo.scene.game;
        return made.every((n, i) => n >= board.order.wanted[i]);
      });
    let guard = 0;
    while (!(await full())) {
      assert.ok(++guard <= 3);
      const now = await state();
      const row = target4.findIndex((counts, i) => {
        const have = counts.map(() => 0);
        for (const g of now.plan[i]) if (g !== null) have[g]++;
        return have.some((n, g) => n !== counts[g]);
      });
      await playRow(row, target4[row]);
    }
    await tapButton(3);
    await finished(id);
    assert.equal(await stickers(), before + 3);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 4 });
    await back(p4);

    // Level 5, the school form: three given mornings, no morning buttons, a free short send, one Help, rotation.
    const p5 = await open(5, 'school');
    const board5 = await state();
    assert.equal(board5.solution.mornings, 3);
    assert.deepEqual(
      board5.plan.map((row) => row.length),
      [3, 3],
    );
    assert.deepEqual(await page.evaluate(() => neo.scene.game.buttons.map((b) => b.node.visible)), [
      false,
      false,
      true,
      true,
    ]);
    await tapButton(3);
    assert.match((await state()).noteText, /still needs/);
    await tapButton(2);
    const hint5 = (await state()).hint;
    assert.equal(hint5.kind, 'row');
    await playRow(hint5.row, hint5.counts);
    await screenshot('harbor-orders-level-5-portrait');
    const beforeTurn5 = await state();
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    assert.deepEqual((await state()).plan, beforeTurn5.plan);
    await tapButton(2);
    let hint5b = (await state()).hint;
    let more = 0;
    while (hint5b.kind === 'row') {
      assert.ok(++more <= 1, 'two row hints reach a full plan');
      await playRow(hint5b.row, hint5b.counts);
      await tapButton(2);
      hint5b = (await state()).hint;
    }
    assert.equal(hint5b.kind, 'send');
    await tapButton(3);
    await finished(id);
    assert.equal(await stickers(), before + 4);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1 + more, level: 5 });
    await back(p5);
    await levelSix();
    await levelSeven();
    log(
      'Harbor Orders: Lantern Lake, fixed and open boards, free short check, spare morning, repeated send, Help, rotation, a three-good level 4 board with a spare send and a hint, a school level 5 board with given mornings, level 6 two boats, level 7 four workshops, and one sticker each.',
    );
  }

  return { harborOrdersPlay };
}
