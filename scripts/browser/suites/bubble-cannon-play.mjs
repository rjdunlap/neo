import assert from 'node:assert/strict';

// Bubble Cannon upright on a 390 × 844 touch phone: level 1 played by the solver's aims, then level 3 with two shots that
// stick touching none of their colour (two misses, then the glow: one hint), finished by the solver; level 4 (the bunch
// boards) played by the solver; level 5 held on a bounced aim (the path stops at the post and the landing ghost hides),
// let go, then finished by the solver. One sticker a round. Level 6 (Fewest shots, a grown-up): two shots touching none of
// their colour light the glow, Start this board again restores the board and the count, then the reference player's aims
// finish both boards on par. BUBBLE_FROM=6 starts at level 6 (levels 1–5 unchanged). BUBBLE_LETGO=1 plays only the
// let-go regression: level 2's first board swapped for one with row 5 full edge to edge, where every aim drifts away; one
// shot and the beam lets go (both friends to the pool, one hint, no miss), then the solver finishes board two.
export function createSuite({ page, launch, finished, screenshot }) {
  const id = 'bubble-cannon';
  const idle = () =>
    page.waitForFunction(() => neo.scene.game && (!neo.scene.game.busy || neo.scene.game.finished), null, {
      timeout: 20000,
    });

  /** The page point 300 units from the cannon along `angle`. */
  const aimPoint = (angle) =>
    page.evaluate(async (angle) => {
      const { CANNON } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      const rad = (angle * Math.PI) / 180;
      const p = g.board.toGlobal({ x: CANNON.x + 300 * Math.cos(rad), y: CANNON.y - 300 * Math.sin(rad) });
      const rect = document.querySelector('canvas').getBoundingClientRect();
      return {
        x: rect.left + (p.x * rect.width) / neo.pixi.screen.width,
        y: rect.top + (p.y * rect.height) / neo.pixi.screen.height,
      };
    }, angle);

  /** Tap the board 300 units from the cannon along `angle`, as a quick tap that fires toward it. */
  async function tapAim(angle) {
    const at = await aimPoint(angle);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(150);
    await idle();
  }

  /** The solver's aim for what the cannon holds now. */
  const best = () =>
    page.evaluate(async () => {
      const { solve } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      return solve(g.state, g.load);
    });

  /**
   * An aim whose bubble sticks touching none of its colour (a miss), or null: the middle of the widest such stretch, so a
   * tap's rounding cannot carry it over an edge into a different cell.
   */
  const offColour = () =>
    page.evaluate(async () => {
      const { AIMS, AIM_STEP, runs, shoot } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      const off = (a) => {
        const s = shoot(g.state, g.load, a);
        return !s.popped.length && !s.drifted && !s.touchedOwn && !!s.cell;
      };
      const best = runs(off).sort((u, v) => v.width - u.width)[0];
      if (!best) return null;
      const mid = Math.round((best.from + best.to) / 2 / AIM_STEP) * AIM_STEP;
      return AIMS.includes(mid) && off(mid) ? mid : best.from;
    });

  const lastRound = () =>
    page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);

  async function playOut() {
    for (let i = 0; i < 40 && !(await page.evaluate(() => neo.scene.game.finished)); i++) {
      const a = await best();
      assert.notEqual(a, null, 'the solver always has a working aim');
      await tapAim(a);
    }
  }

  /** Level 6: the reference player's aim for what the cannon holds now. */
  const parBest = () =>
    page.evaluate(async () => {
      const { parAim } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      return parAim(g.state, g.load);
    });

  async function fewestShots() {
    await launch(id, 6, 'Mia', 'grownup');
    await page.waitForFunction(() => neo.view.upright && neo.scene.game);
    await idle();
    await page.waitForTimeout(600);
    // Record what the pet says at each board's end.
    await page.evaluate(() => {
      const ctx = neo.scene.game.ctx;
      const say = ctx.say.bind(ctx);
      window.__parSaid = [];
      ctx.say = (line, vars) => {
        if (line === 'bubble-cannon.par-board') window.__parSaid.push(vars);
        return say(line, vars);
      };
    });
    const tally = () => page.evaluate(() => neo.scene.game.tally.text);
    const par = await page.evaluate(() => neo.scene.game.rounds.map((r) => r.par.par));
    assert.equal(await tally(), `Shots 0 · par ${par[0]}`);
    await screenshot('bubble-cannon-6-portrait');
    const drawn = await page.evaluate(() => JSON.stringify(neo.scene.game.state));
    for (let k = 0; k < 2; k++) {
      const a = await offColour();
      assert.notEqual(a, null, 'a shot that touches none of its colour exists');
      await tapAim(a);
    }
    assert.equal(await tally(), `Shots 2 · par ${par[0]}`);
    assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'two misses light the glow');
    await screenshot('bubble-cannon-6-glow');
    // Start this board again: the board as drawn and the count from 0; the hint still counts once.
    const button = await page.evaluate(() => {
      const p = neo.scene.game.restartButton.toGlobal({ x: 0, y: 0 });
      const rect = document.querySelector('canvas').getBoundingClientRect();
      return {
        x: rect.left + (p.x * rect.width) / neo.pixi.screen.width,
        y: rect.top + (p.y * rect.height) / neo.pixi.screen.height,
      };
    });
    await page.touchscreen.tap(button.x, button.y);
    await page.waitForTimeout(150);
    await idle();
    assert.equal(await tally(), `Shots 0 · par ${par[0]}`);
    assert.equal(
      await page.evaluate(() => JSON.stringify(neo.scene.game.state)),
      drawn,
      'the board as drawn',
    );
    for (let i = 0; i < 30 && !(await page.evaluate(() => neo.scene.game.finished)); i++) {
      const a = await parBest();
      assert.notEqual(a, null, 'the reference player always has a wide aim');
      await tapAim(a);
    }
    await finished(id);
    const said = await page.evaluate(() => window.__parSaid);
    assert.deepEqual(
      said,
      par.map((p) => ({ shots: p, par: p })),
      'the reference aims finish each board on par',
    );
    assert.deepEqual(await lastRound(), { misses: 2, hints: 1, level: 6 });
  }

  async function letGoPlay() {
    await launch(id, 2);
    await page.waitForFunction(() => neo.view.upright && neo.scene.game);
    await idle();
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      const { parseBoard } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      g.rounds[0].board = parseBoard([
        'R B Y R B Y R',
        'G . . Bd . Y',
        'Y . . R . . B',
        'B . Gc . . R',
        'R . . Y . . G',
        'Y B R G Y B',
      ]);
      g.showBoard(0);
      const ctx = g.ctx;
      const say = ctx.say.bind(ctx);
      window.__said = [];
      ctx.say = (line, vars) => {
        window.__said.push(line);
        return say(line, vars);
      };
    });
    await screenshot('bubble-cannon-letgo-jammed');
    await tapAim(90);
    await page.waitForFunction(() => neo.scene.game.index === 1 || neo.scene.game.finished, null, {
      timeout: 20000,
    });
    const said = await page.evaluate(() => window.__said);
    assert.ok(said.includes('bubble-cannon.let-go'), 'the pet says the beam lets go');
    assert.ok(!said.includes('bubble-cannon.rainbow'), 'no useless rainbow is loaded');
    assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'letting go counts one hint');
    await idle();
    await screenshot('bubble-cannon-letgo-next');
    await playOut();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 2 });
  }

  /** Level 7, Stone bubbles, at school: one shot that sticks against a stone (a miss, the stone line), one asked-for hint. */
  async function stonePlay() {
    await launch(id, 7, 'Mia', 'school');
    await page.waitForFunction(() => neo.view.upright && neo.scene.game);
    await idle();
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const ctx = neo.scene.game.ctx;
      const say = ctx.say.bind(ctx);
      window.__said = [];
      ctx.say = (line, vars) => {
        window.__said.push(line);
        return say(line, vars);
      };
    });
    assert.equal(
      await page.evaluate(
        () => neo.scene.game.state.cells.flat().filter((x) => x?.colour === 'stone').length,
      ),
      8,
      'the authored board hangs eight stones',
    );
    await screenshot('bubble-cannon-7-portrait');
    // A shot that sticks touching a stone and none of its colour.
    const a = await page.evaluate(async () => {
      const { AIMS, at, neighbours, shoot } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      const ok = (a) => {
        const s = shoot(g.state, g.load, a);
        return (
          !s.popped.length &&
          !s.touchedOwn &&
          !!s.cell &&
          neighbours(s.cell.r, s.cell.c).some((n) => at(g.state, n)?.colour === 'stone')
        );
      };
      const hits = AIMS.filter(ok);
      // The middle of the run, so a tap's rounding stays inside it.
      return hits.length ? hits[Math.floor(hits.length / 2)] : null;
    });
    assert.notEqual(a, null, 'a shot that sticks against a stone exists');
    await tapAim(a);
    assert.ok(
      await page.evaluate(() => window.__said.includes('bubble-cannon.stone')),
      'the pet names the stone',
    );
    assert.equal(await page.evaluate(() => neo.scene.game.misses), 1, 'sticking against a stone is a miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'the asked-for hint counts once');
    await screenshot('bubble-cannon-7-hint');
    await playOut();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 7 });
  }

  async function bubbleCannonPlay() {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    if (process.env.BUBBLE_LETGO) return letGoPlay();
    if (Number(process.env.BUBBLE_FROM ?? 1) >= 7) return stonePlay();
    if (Number(process.env.BUBBLE_FROM ?? 1) >= 6) return fewestShots();
    await launch(id, 1);
    await page.waitForFunction(() => neo.view.upright && neo.scene.game);
    await idle();
    await page.waitForTimeout(600);
    await screenshot('bubble-cannon-1-portrait');
    await playOut();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });

    await launch(id, 3);
    await idle();
    await page.waitForTimeout(600);
    await screenshot('bubble-cannon-3-portrait');
    for (let k = 0; k < 2; k++) {
      const a = await offColour();
      assert.notEqual(a, null, 'a shot that touches none of its colour exists');
      await tapAim(a);
    }
    assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'two misses light the glow');
    await screenshot('bubble-cannon-3-glow');
    await playOut();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 2, hints: 1, level: 3 });

    await launch(id, 4);
    await idle();
    await page.waitForTimeout(600);
    await screenshot('bubble-cannon-4-portrait');
    assert.equal(
      await page.evaluate(() => neo.scene.game.rounds[0].necks.length),
      2,
      'two bunches hang by their necks',
    );
    await playOut();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 4 });

    await launch(id, 5);
    await idle();
    await page.waitForTimeout(600);
    // Hold on an aim that bounces: the path stops at the post with an arrow, and no landing ghost shows.
    const bounced = await page.evaluate(async () => {
      const { AIMS, trace } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      return AIMS.find((a) => a > 120 && trace(g.state, a).bounces > 0) ?? null;
    });
    assert.notEqual(bounced, null, 'an aim that bounces exists');
    const at = await aimPoint(bounced);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.waitForTimeout(250);
    const held = await page.evaluate(() => {
      const g = neo.scene.game;
      return { aiming: !!g.aiming, ghost: g.ghost.children.length, bounces: g.preview?.path.bounces ?? 0 };
    });
    assert.ok(held.aiming && held.bounces > 0, 'the press aims along a bounced path');
    assert.equal(held.ghost, 0, 'a bounced aim hides its landing');
    await screenshot('bubble-cannon-5-guess');
    await page.mouse.up();
    await page.waitForTimeout(150);
    await idle();
    await playOut();
    await finished(id);
    assert.equal((await lastRound()).level, 5);

    await fewestShots();
    await stonePlay();
  }
  return { bubbleCannonPlay };
}
