import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  // RAMP_LEVELS=6 (or 1,3) plays only those levels' sections.
  const only = process.env.RAMP_LEVELS?.split(',').map(Number);
  const want = (level) => !only || only.includes(level);
  async function drawARampPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('draw-a-ramp').history.at(-1);
        return [r.misses, r.hints];
      });
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          index: g.index,
          strokes: g.strokes.length,
          hint: !!g.hintStroke,
          run: !!g.run,
          busy: g.busy,
        };
      });
    const idle = (i) =>
      page.waitForFunction(
        (i) => neo.scene.game.index === i && !neo.scene.game.busy && !neo.scene.game.run,
        i,
        {
          timeout: 15000,
        },
      );
    // Drag a line along board points with a real pointer, as a finger would.
    const draw = (pts) =>
      page.evaluate(async (pts) => {
        const g = neo.scene.game;
        const globals = pts.map(([x, y]) => g.board.toGlobal({ x, y }));
        const path = [];
        for (let i = 1; i < globals.length; i++)
          path.push(...kit.line([globals[i - 1].x, globals[i - 1].y], [globals[i].x, globals[i].y], 14));
        await kit.drag(path);
      }, pts);
    const reference = () =>
      page.evaluate(() => neo.scene.game.puzzle.ref.map((s) => s.map((p) => [p.x, p.y])));
    const press = (name) => page.evaluate((n) => kit.tapOn(neo.scene.game.buttons[n]), name);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: Go with nothing drawn only nudges; the reference ramp pops the balloon, twice.
    if (want(1)) await level1();
    if (want(3)) await level3();
    if (want(4)) await level4();
    if (want(5)) await level5();
    if (want(6)) await level6();

    async function level1() {
      await launch('draw-a-ramp', 1, 'Mia', 'preschool');
      await idle(0);
      await press('go');
      assert.equal((await state()).run, false, 'Go with no ramp does not run');
      for (let i = 0; i < 2; i++) {
        await idle(i);
        for (const s of await reference()) await draw(s);
        await press('go');
        await page.waitForFunction((i) => neo.scene.game.index > i || neo.scene.game.done, i, {
          timeout: 20000,
        });
      }
      await finished('draw-a-ramp');
      assert.deepEqual(await score(), [0, 0], 'level 1 saved 0 misses, 0 hints');
    }

    async function level3() {
      // Level 3 in portrait: a flat ramp that misses is a free experiment, Hint counts once, then the two reference ramps.
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(600);
      await launch('draw-a-ramp', 3, 'Mia', 'prek');
      await idle(0);
      // Which of the three level 3 layouts (or its mirror) this round drew, by the balloon.
      console.log('draw-a-ramp level 3 balloon at', await page.evaluate(() => neo.scene.game.puzzle.goal));
      const [first] = await reference();
      await draw([
        [first[0][0], first[0][1] + 60],
        [first[1][0] - 120, first[1][1] + 60],
      ]);
      await press('go');
      await page.waitForFunction(() => !neo.scene.game.run && neo.scene.game.fails > 0, null, {
        timeout: 20000,
      });
      assert.equal((await state()).strokes, 1);
      await press('hint');
      assert.equal((await state()).hint, true, 'the dashed ramp shows');
      await screenshot('draw-a-ramp-3-portrait-hint');
      await press('clear');
      for (let i = 0; i < 2; i++) {
        await idle(i);
        for (const s of await reference()) await draw(s);
        await press('go');
        await page.waitForFunction((i) => neo.scene.game.index > i || neo.scene.game.done, i, {
          timeout: 20000,
        });
      }
      await finished('draw-a-ramp');
      assert.deepEqual(await score(), [0, 1], 'level 3 saved 0 misses, 1 hint');
    }

    async function level4() {
      await page.setViewportSize({ width: 768, height: 1024 });
      // Level 4 upright, two marbles: only the first marble's ramp pops its balloon and leaves the other marble to miss;
      // the popped balloon stays popped, the hint is the second marble's ramp, then both ramps pop both balloons.
      await launch('draw-a-ramp', 4, 'Mia', 'school');
      await idle(0);
      const balloons = () => page.evaluate(() => neo.scene.game.balloons.map((b) => b.visible));
      const [orange, blue] = await reference();
      await draw(orange);
      await press('go');
      await page.waitForFunction(() => !neo.scene.game.run && neo.scene.game.fails > 0, null, {
        timeout: 20000,
      });
      assert.deepEqual(await balloons(), [false, true], 'the orange balloon popped, the blue one waits');
      await press('hint');
      assert.equal((await state()).hint, true, 'the dashed ramp shows');
      const hinted = await page.evaluate(() => neo.scene.game.hintStroke.map((p) => [p.x, p.y]));
      assert.deepEqual(hinted, blue, "the hint is the blue marble's ramp");
      await screenshot('draw-a-ramp-4-portrait-one-missed-hint');
      await draw(blue);
      assert.deepEqual(await balloons(), [true, true], 'a changed design brings the balloon back');
      await press('go');
      await page.waitForFunction(() => neo.scene.game.index > 0, null, { timeout: 25000 });
      await idle(1);
      // A stray third ramp that blocks both dashed ones: Help and the ghost finger point at Clear, never at Go.
      const stray = await page.evaluate(async () => {
        const L = await import('/src/games/draw-a-ramp/logic.ts');
        const p = neo.scene.game.puzzle,
          ref = L.referenceStrokes(p);
        for (let y = 60; y < L.BOARD_H; y += 40)
          for (let x = 40; x < L.BOARD_W - 200; x += 40) {
            const s = L.sampleStroke(
              [
                { x, y },
                { x: x + 200, y: y + 80 },
              ],
              p,
            );
            const all = s && [...ref, s];
            if (all && !L.nextHintStroke(p, all) && !L.solves(p, all))
              return [
                [x, y],
                [x + 200, y + 80],
              ];
          }
        return null;
      });
      assert.ok(stray, 'some stray ramp blocks the dashed ones');
      for (const s of await reference()) await draw(s);
      await draw(stray);
      const blocked = await page.evaluate(() => {
        const g = neo.scene.game;
        return { strokes: g.strokes.length, clear: g.autotouch()?.tap?.on === g.buttons.clear };
      });
      assert.deepEqual(
        blocked,
        { strokes: 3, clear: true },
        'the ghost finger taps Clear when a stray ramp blocks',
      );
      await press('clear');
      for (const s of await reference()) await draw(s);
      await press('go');
      await page.waitForFunction(() => neo.scene.game.done, null, { timeout: 25000 });
      await finished('draw-a-ramp');
      assert.deepEqual(await score(), [0, 1], 'level 4 saved 0 misses, 1 hint');
    }

    async function level5() {
      await page.setViewportSize({ width: 768, height: 1024 });
      // Level 5 upright, up and over: a ramp starting too low falls short and settles in the dip, Hint shows the
      // diving-and-climbing curve, then both boards of the round pop cleanly.
      await launch('draw-a-ramp', 5, 'Mia', 'school');
      await idle(0);
      const p5 = await page.evaluate(() => ({
        start: neo.scene.game.puzzle.start,
        goal: neo.scene.game.puzzle.goal,
      }));
      const dir = Math.sign(p5.goal.x - p5.start.x);
      await draw([
        [p5.start.x + dir * 65, p5.start.y + 180],
        [(p5.start.x + p5.goal.x) / 2, 440],
      ]);
      await draw([
        [(p5.start.x + p5.goal.x) / 2, 440],
        [p5.goal.x - dir * 75, p5.goal.y + 30],
      ]);
      await press('go');
      await page.waitForFunction(() => !neo.scene.game.run && neo.scene.game.fails > 0, null, {
        timeout: 20000,
      });
      await press('hint');
      assert.equal((await state()).hint, true, 'the dashed curve shows');
      await screenshot('draw-a-ramp-5-portrait-hint');
      await press('clear');
      for (let i = 0; i < 2; i++) {
        await idle(i);
        for (const s of await reference()) await draw(s);
        await press('go');
        await page.waitForFunction((i) => neo.scene.game.index > i || neo.scene.game.done, i, {
          timeout: 25000,
        });
      }
      await finished('draw-a-ramp');
      assert.deepEqual(await score(), [0, 1], 'level 5 saved 0 misses, 1 hint');
    }

    // Level 6 upright at toddler, tip the slide: no drawing. A plank tipped up and a flat one both leave the marble
    // sitting (free experiments); after the second the handle eases down by itself (one hint), then Go pops; the second
    // board is tipped down by a real drag on the handle.
    async function level6() {
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(600);
      await launch('draw-a-ramp', 6, 'Mia', 'toddler');
      await idle(0);
      const tip = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          return {
            tilt: g.tilt,
            easeTo: g.easeTo,
            fails: g.fails,
            undo: g.buttons.undo.visible,
            input: g.input.eventMode,
          };
        });
      assert.deepEqual(
        { undo: (await tip()).undo, input: (await tip()).input },
        { undo: false, input: 'none' },
        'no drawing: Undo and Clear are gone and the board takes no strokes',
      );
      // Drag the handle from where it is to a board point, with a real pointer.
      const dragHandle = (to) =>
        page.evaluate(async ([x, y]) => {
          const g = neo.scene.game;
          const from = g.handle.getGlobalPosition();
          const end = g.board.toGlobal({ x, y });
          await kit.drag(kit.line([from.x, from.y], [end.x, end.y], 16));
        }, to);
      const pivot = await page.evaluate(() => neo.scene.game.puzzle.tip.pivot);
      const dir = await page.evaluate(() => neo.scene.game.puzzle.tip.dir);
      await dragHandle([pivot.x + dir * 200, pivot.y - 60]);
      assert.ok((await tip()).tilt < 0, 'dragging the handle up tips the plank up');
      await press('go');
      await page.waitForFunction(() => !neo.scene.game.run && neo.scene.game.fails === 1, null, {
        timeout: 20000,
      });
      await page.waitForTimeout(800);
      await dragHandle([pivot.x + dir * 220, pivot.y]);
      assert.equal((await tip()).tilt, 0, 'level with the pin is flat');
      await press('go');
      await page.waitForFunction(() => !neo.scene.game.run && neo.scene.game.fails === 2, null, {
        timeout: 20000,
      });
      await page.waitForFunction(() => neo.scene.game.easeTo !== null || neo.scene.game.tilt > 0, null, {
        timeout: 5000,
      });
      await page.waitForFunction(() => neo.scene.game.easeTo === null, null, { timeout: 5000 });
      assert.equal(
        (await tip()).tilt,
        await page.evaluate(() => neo.scene.game.puzzle.tip.ref),
        'after two runs that miss, the handle eases to a working angle',
      );
      await screenshot('draw-a-ramp-6-portrait-eased');
      await press('go');
      await page.waitForFunction(() => neo.scene.game.index > 0, null, { timeout: 20000 });
      await idle(1);
      const p2 = await page.evaluate(() => neo.scene.game.puzzle.tip);
      await dragHandle([p2.pivot.x + p2.dir * 200, p2.pivot.y + 120]);
      assert.ok((await tip()).tilt > 20, 'dragging the handle down tips the plank down');
      await press('go');
      await page.waitForFunction(() => neo.scene.game.done, null, { timeout: 20000 });
      await finished('draw-a-ramp');
      assert.deepEqual(await score(), [0, 1], 'level 6 saved 0 misses, 1 hint');
    }
  }
  return { drawARampPlay };
}
