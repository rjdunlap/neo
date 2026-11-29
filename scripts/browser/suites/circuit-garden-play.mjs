import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function circuitGardenPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('circuit-garden').history.at(-1);
        return [r.misses, r.hints];
      });
    const seen = () => page.evaluate(() => ({ ...neo.scene.game.seen }));
    const settle = () => page.waitForTimeout(250);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    if (process.env.CIRCUIT_LEVELS === '4') return contrastPlay(score, settle);
    // CIRCUIT_LEVELS=5 plays only the lantern workshop.
    if (process.env.CIRCUIT_LEVELS === '5') return workshopPlay(score, settle);
    // CIRCUIT_LEVELS=6 plays only the covered box.
    if (process.env.CIRCUIT_LEVELS === '6') return mysteryPlay(score, settle);

    // Level 1: an early tick is free; drag the piece in, see it light, put it back, Undo brings it back, then Done.
    await launch('circuit-garden', 1, 'Mia', 'school');
    await page.waitForFunction(() => neo.scene.game?.seen.off === true, null, { timeout: 8000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.doneButton));
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.finished), false, 'an early tick does not finish');
    await screenshot('circuit-garden-1-landscape');
    await page.evaluate(async () => {
      const g = neo.scene.game,
        t = g.targets.get('return');
      await kit.dragTo(g.pieces[0].node, t.getGlobalPosition(), 12);
    });
    await page.waitForFunction(() => neo.scene.game.seen.on === true, null, { timeout: 4000 });
    assert.equal(
      await page.evaluate(() => neo.scene.game.isLit),
      true,
      'the return piece lights the lantern',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.backButton));
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.isLit),
      false,
      'putting the piece back opens the loop',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.undoButton));
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.pieces[0].at), 'return', 'Undo refits the piece');
    await page.evaluate(() => kit.tapOn(neo.scene.game.doneButton));
    await finished('circuit-garden');
    assert.deepEqual(await score(), [0, 0], 'level 1 saved 0 misses, 0 hints');

    // Level 1 by tap-then-tap with Show me twice: one hint, counted once.
    await launch('circuit-garden', 1, 'Mia', 'school');
    await page.waitForFunction(() => neo.scene.game?.seen.off === true, null, { timeout: 8000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.helpButton));
    await page.waitForFunction(() => neo.scene.game.seen.on === true, null, { timeout: 4000 });
    await page.waitForTimeout(500);
    await page.evaluate(() => kit.tapOn(neo.scene.game.helpButton));
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.tally.count),
      1,
      'a second Show me with nothing new adds no hint',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.doneButton));
    await finished('circuit-garden');
    assert.deepEqual(await score(), [0, 1], 'level 1 with help saved 0 misses, 1 hint');

    // Level 2 in portrait: the switch, an early tick, Show me for the off state, then Done.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await launch('circuit-garden', 2, 'Mia', 'prek');
    await page.waitForFunction(() => neo.scene.game?.seen.off === true, null, { timeout: 8000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.switchNode));
    await page.waitForFunction(() => neo.scene.game.seen.on === true, null, { timeout: 4000 });
    assert.deepEqual(await seen(), { on: true, off: true }, 'starting off and one flip shows both');
    await screenshot('circuit-garden-2-portrait');
    await page.evaluate(() => kit.tapOn(neo.scene.game.helpButton));
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.tally.count),
      0,
      'Show me with both seen only points at the tick',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.doneButton));
    await finished('circuit-garden');
    assert.deepEqual(await score(), [0, 0], 'level 2 saved 0 misses, 0 hints');

    // Level 2 again: Show me twice shows on, then nothing new; the lantern stays on at the finish.
    await launch('circuit-garden', 2, 'Mia', 'prek');
    await page.waitForFunction(() => neo.scene.game?.seen.off === true, null, { timeout: 8000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.helpButton));
    await page.waitForFunction(() => neo.scene.game.seen.on === true, null, { timeout: 4000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.doneButton));
    await finished('circuit-garden');
    assert.deepEqual(await score(), [0, 1], 'level 2 with help saved 0 misses, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      'Circuit Garden 1 and 2: level 1 early tick free, drag lights, put back, Undo, Done 0/0; Show me twice 0/1; level 2 portrait switch shows both, Show me only points, Done 0/0; Show me then Done 0/1; passed',
    );
    await workshopPlay(score, settle);
  }

  async function contrastPlay(score, settle) {
    await page.setViewportSize({ width: 390, height: 625 });
    await launch('circuit-garden', 4, 'Mia', 'grownup');
    const tap = async (control, index = 0) => {
      const p = await page.evaluate(
        ({ control, index }) => {
          const game = neo.scene.game;
          const target =
            control === 'board'
              ? game.boards[index].tile.node
              : control === 'toggle'
                ? game.toggles[index].node
                : control === 'row'
                  ? game.rowNodes[index].node
                  : game[control];
          const at = target.getGlobalPosition();
          const canvas = document.querySelector('canvas').getBoundingClientRect();
          return { x: canvas.left + at.x, y: canvas.top + at.y };
        },
        { control, index },
      );
      await page.touchscreen.tap(p.x, p.y);
      await settle();
    };
    const read = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          row: g.row,
          seen: [...g.seen],
          lights: g.boards.map((b) => b.bright.visible),
          misses: g.misses,
          hints: g.tally.count,
          selected: g.selected,
          checked: g.checked,
          glow: g.glowBoard,
        };
      });
    const { right, parallel, stickers } = await page.evaluate(() => {
      const { round } = neo.scene.game;
      return {
        right: round.boards.indexOf(round.brief === 'either' ? 'parallel' : 'series'),
        parallel: round.boards.indexOf('parallel'),
        stickers: kit.store.data.stickers.length,
      };
    });
    const wrong = 1 - right;
    const oneLit = [parallel === 0, parallel === 1];
    assert.deepEqual((await read()).lights, [false, false]);
    await tap('doneButton');
    await tap('board', wrong);
    await tap('checkButton');
    assert.equal((await read()).misses, 0, 'an early Check with no distinguishing test is free');
    await tap('helpButton');
    assert.deepEqual((await read()).lights, oneLit, 'Help shows the difference with only A closed');
    await tap('toggle', 1);
    assert.deepEqual((await read()).lights, [true, true], 'with both closed both boards light');
    await tap('toggle', 0);
    assert.deepEqual((await read()).lights, oneLit, 'with only B closed the same board lights');
    await tap('row', 0);
    assert.deepEqual((await read()).seen, [true, true, true, true]);
    assert.deepEqual((await read()).lights, [false, false], 'an evidence card replays its switch state');
    await tap('checkButton');
    assert.equal((await read()).row, 1, 'wrong Check sets both boards to the counterexample');
    await settle(); // RoundButton suppresses an immediate repeat press.
    await tap('checkButton');
    assert.equal((await read()).glow, right, 'two misses glow the matching board');
    await tap('helpButton');
    assert.equal((await read()).hints, 2, 'repeating the board hint adds nothing');
    await screenshot('circuit-garden-4-portrait');

    await page.setViewportSize({ width: 625, height: 390 });
    await settle();
    assert.equal((await read()).glow, right, 'the hint survives rotation');
    await tap('board', right);
    await tap('checkButton');
    assert.equal((await read()).checked, true);
    await tap('board', wrong);
    assert.equal((await read()).checked, false, 'changing the board requires another Check');
    await tap('board', right);
    await tap('checkButton');
    await tap('doneButton');
    await finished('circuit-garden');
    assert.deepEqual(await score(), [2, 2]);
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), stickers + 1);
    log(
      'Circuit Garden 4: synchronized switches, all four tests, free early Check, counterexample and hint, revision after rotation and one sticker',
    );
  }

  /** Level 6, Find a useful test, on a short upright phone: free tests and Checks, Help, one contradicting Check, the solve. */
  async function mysteryPlay(score, settle) {
    await page.setViewportSize({ width: 390, height: 625 });
    await page.waitForTimeout(600);
    await launch('circuit-garden', 6, 'Mia', 'grownup');
    await page.waitForFunction(() => neo.scene.game?.evidence !== undefined, null, { timeout: 8000 });
    const tap = async (control, index = 0) => {
      const p = await page.evaluate(
        ({ control, index }) => {
          const game = neo.scene.game;
          const target =
            control === 'board'
              ? game.boards[index].tile.node
              : control === 'toggle'
                ? game.toggles[index].node
                : game[control];
          const at = target.getGlobalPosition();
          const canvas = document.querySelector('canvas').getBoundingClientRect();
          return { x: canvas.left + at.x, y: canvas.top + at.y };
        },
        { control, index },
      );
      await page.touchscreen.tap(p.x, p.y);
      await settle();
    };
    const read = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          row: g.row,
          evidence: [...g.evidence],
          misses: g.misses,
          hints: g.tally.count,
          selected: g.selected,
          checked: g.checked,
          glow: g.glowBoard,
        };
      });
    const { right, stickers } = await page.evaluate(() => {
      const { round } = neo.scene.game;
      return { right: round.candidates.indexOf(round.secret), stickers: kit.store.data.stickers.length };
    });
    const wrong = 1 - right;
    await tap('checkButton');
    assert.equal((await read()).misses, 0, 'a Check before any test is free');
    // Both switches closed: both circuits light, so the test tells nothing.
    await tap('toggle', 0);
    await tap('toggle', 1);
    assert.equal((await read()).row, 3);
    assert.deepEqual((await read()).evidence, [null, null, null, null], 'flipping switches records nothing');
    await tap('testButton');
    assert.deepEqual((await read()).evidence, [null, null, null, true], 'Test records the box');
    await tap('board', wrong);
    await tap('checkButton');
    assert.equal((await read()).misses, 0, 'a Check after an uninformative test is free');
    await tap('helpButton');
    let s = await read();
    assert.deepEqual(
      [s.row, s.hints, s.evidence[1]],
      [1, 1, null],
      'Help sets A alone but leaves Test to her',
    );
    await tap('testButton');
    assert.notEqual((await read()).evidence[1], null);
    await settle(); // RoundButton suppresses an immediate repeat press.
    await tap('checkButton');
    s = await read();
    assert.deepEqual([s.misses, s.checked], [1, false], 'the circuit the log rules out is one miss');
    await tap('helpButton');
    await settle();
    await tap('helpButton');
    s = await read();
    assert.deepEqual([s.glow, s.hints], [right, 2], 'Help glows the survivor, counted once');
    await screenshot('circuit-garden-6-portrait');
    await tap('board', right);
    await tap('checkButton');
    assert.equal((await read()).checked, true);
    await tap('doneButton');
    await finished('circuit-garden');
    assert.deepEqual(await score(), [1, 2]);
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), stickers + 1);
    log(
      'Circuit Garden 6: free early and uninformative Checks, Help sets a useful test, a ruled-out pick is one miss, the survivor glows, one sticker',
    );
  }

  /** Level 5, Build for either friend, held upright: series and always-on wrong Checks, the glow, Help, a valid build. */
  async function workshopPlay(score, settle) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('circuit-garden', 5, 'Mia', 'school');
    await page.waitForFunction(() => neo.scene.game?.placement !== undefined && neo.scene.game.layout, null, {
      timeout: 8000,
    });
    const drag = (id, slot) =>
      page.evaluate(
        async ([id, slot]) => {
          const g = neo.scene.game;
          const p = g.pieces.find((x) => x.id === id);
          await kit.dragTo(p.node, g.sockets.get(slot).getGlobalPosition(), 12);
        },
        [id, slot],
      );
    const tap = (name) => page.evaluate((n) => kit.tapOn(neo.scene.game[n]), name);
    const game = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.misses,
          hints: g.tally.count,
          row: g.row,
          checked: g.checked,
          lit: g.isLit,
          placement: { ...g.placement },
        };
      });
    // An early tick is free.
    await tap('doneButton');
    await settle();
    assert.equal((await game()).misses, 0, 'an early tick is not a miss');
    // Series: A and B on the top branch, a wire below. The Check fails at A alone.
    await drag('A', 'topLeft');
    await drag('B', 'topRight');
    await drag('W1', 'botLeft');
    await settle();
    await tap('checkButton');
    await settle();
    let s = await game();
    assert.deepEqual(
      [s.misses, s.row, s.lit],
      [1, 1, false],
      'a series board fails first at A alone, lantern off',
    );
    // Trying a test row is free and keeps the count.
    await page.evaluate(() => kit.tapOn(neo.scene.game.rowNodes[3]));
    await settle();
    s = await game();
    assert.deepEqual(
      [s.misses, s.row, s.lit],
      [1, 3, true],
      'both closed lights the series board; trying it is free',
    );
    // Always on: drag B down onto the wire's socket (they swap), then the other wire beside it.
    await drag('B', 'botLeft');
    await drag('W2', 'botRight');
    await drag('W1', 'topRight');
    await settle();
    s = await game();
    assert.deepEqual(
      s.placement,
      { topLeft: 'A', topRight: 'W1', botLeft: 'B', botRight: 'W2' },
      'swaps and moves',
    );
    // Rearrange through the scene's own moves into the always-on board: both wires on the bottom.
    await page.evaluate(() => {
      const g = neo.scene.game;
      g.move('B', null);
      g.move('W1', 'botLeft');
      g.move('A', 'topLeft');
      g.move('W2', 'botRight');
    });
    await settle();
    await drag('B', 'topRight');
    await settle();
    assert.equal((await game()).placement.topRight, 'B', 'B joins A on the top branch');
    await tap('checkButton');
    await settle();
    s = await game();
    assert.deepEqual([s.misses, s.row, s.lit], [2, 0, true], 'two plain wires keep it on with both open');
    assert.equal(s.hints, 1, 'the second wrong Check glows the next edit: one hint');
    await screenshot('circuit-garden-5-portrait-fault');
    // Help carries the glowing edit (counted once with the glow), then more help until the board passes.
    for (let i = 0; i < 4; i++) {
      await tap('helpButton');
      await settle();
    }
    s = await game();
    await tap('checkButton');
    await settle();
    s = await game();
    assert.equal(s.checked, true, 'the helped board passes all four tests');
    assert.equal(s.misses, 2);
    const hints = s.hints;
    await tap('doneButton');
    await finished('circuit-garden');
    assert.deepEqual(await score(), [2, hints], `level 5 saved 2 misses, ${hints} hints`);

    // A clean build by tap-then-tap: no misses, no hints.
    await launch('circuit-garden', 5, 'Mia', 'grownup');
    await page.waitForFunction(() => neo.scene.game?.placement !== undefined, null, { timeout: 8000 });
    for (const [id, slot] of [
      ['W1', 'topLeft'],
      ['B', 'topRight'],
      ['A', 'botLeft'],
      ['W2', 'botRight'],
    ])
      await page.evaluate(
        ([id, slot]) => {
          const g = neo.scene.game;
          kit.tapOn(g.pieces.find((x) => x.id === id).node);
          kit.tapOn(g.sockets.get(slot));
        },
        [id, slot],
      );
    await settle();
    await tap('checkButton');
    await settle();
    assert.equal((await game()).checked, true, 'B on top, A below, wires on the other sides: also right');
    await screenshot('circuit-garden-5-portrait-solved');
    await tap('doneButton');
    await finished('circuit-garden');
    assert.deepEqual(await score(), [0, 0], 'level 5 clean build saved 0 misses, 0 hints');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      'Circuit Garden 5: early tick free; series Check fails at A alone; test rows free; swap by drag; always-on Check fails at both open with the glow hint; Help to a passing board; grown-up tap-tap build of a different routing 0/0; passed',
    );
  }
  return { circuitGardenPlay };
}
