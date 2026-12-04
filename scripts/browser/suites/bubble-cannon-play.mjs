import assert from 'node:assert/strict';

// Bubble Cannon upright on a 390 × 844 touch phone: level 1 played by the solver's aims, then level 3 with two shots that
// stick touching none of their colour (two misses, then the glow: one hint), finished by the solver. One sticker a round.
export function createSuite({ page, launch, finished, screenshot }) {
  const id = 'bubble-cannon';
  const idle = () =>
    page.waitForFunction(() => neo.scene.game && (!neo.scene.game.busy || neo.scene.game.finished), null, {
      timeout: 20000,
    });

  /** Tap the board 300 units from the cannon along `angle`, as a quick tap that fires toward it. */
  async function tapAim(angle) {
    const at = await page.evaluate(async (angle) => {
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

  /** An aim whose bubble sticks touching none of its colour (a miss), or null. */
  const offColour = () =>
    page.evaluate(async () => {
      const { AIMS, shoot } = await import('/src/games/bubble-cannon/logic.ts');
      const g = neo.scene.game;
      return (
        AIMS.find((a) => {
          const s = shoot(g.state, g.load, a);
          return !s.popped.length && !s.drifted && !s.touchedOwn && s.cell;
        }) ?? null
      );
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

  async function bubbleCannonPlay() {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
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
  }
  return { bubbleCannonPlay };
}
