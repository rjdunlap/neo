import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  async function rollTablePlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('roll-table').history.at(-1);
        return [r.misses, r.hints];
      });
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          done: g.t.done,
          hints: g.hints,
          finishing: g.finishing,
          ghost: !!g.ghostShot,
          turned: g.table.rotation !== 0,
        };
      });
    // Ready: nothing rolling, the last roll scored, or the round is ending.
    const ready = () =>
      page.waitForFunction(
        () => {
          const g = neo.scene.game;
          return g.finishing || (!g.t.rolling && g.resting < 0);
        },
        null,
        { timeout: 20000 },
      );
    // Press the ball and pull back along a shot (angle from straight up, pull in table units), then let go: a real pointer.
    const pull = (shot) =>
      page.evaluate(async (s) => {
        const g = neo.scene.game;
        const from = g.table.toGlobal({ x: 200, y: 540 });
        const to = g.table.toGlobal({
          x: 200 - Math.sin(s.angle) * s.pull,
          y: 540 + Math.cos(s.angle) * s.pull,
        });
        await kit.drag(kit.line([from.x, from.y], [to.x, to.y], 10));
      }, shot);
    const playOn = async (limit) => {
      for (let i = 0; i < limit; i++) {
        await ready();
        if ((await state()).finishing) return;
        await pull(await page.evaluate(() => neo.scene.game.hintShot()));
      }
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1 sideways: a soft roll off to the side knocks nothing and costs nothing, a Hint pressed during it shows after it; then the hint rule clears the pins.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(600);
    await launch('roll-table', 1, 'Mia', 'school');
    await ready();
    assert.equal((await state()).turned, true, 'the table is drawn turned when the screen is sideways');
    await screenshot('roll-table-sideways');
    await pull({ angle: -1.2, pull: 40 });
    await page.waitForFunction(() => neo.scene.game.t.rolling || neo.scene.game.resting >= 0, null, {
      timeout: 5000,
    });
    // Hint pressed while the ball is still rolling: counted now, and the ghost shows once the table is ready.
    await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
    assert.equal((await state()).hints, 1, 'a Hint pressed mid-roll counts one');
    await ready();
    let s = await state();
    assert.equal(s.done, 0, 'a soft roll to the side knocks nothing');
    assert.equal(s.hints, 1, 'a missed roll is free');
    assert.equal(s.ghost, true, 'the ghost pull shows after the roll');
    await playOn(10);
    await finished('roll-table');
    assert.deepEqual(await score(), [0, 1], 'level 1 saved 0 misses, 1 hint');

    // Level 3 on a phone held upright: one Hint, then pot all three.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('roll-table', 3, 'Mia', 'school');
    await ready();
    assert.equal((await state()).turned, false, 'upright, the table is drawn as it is');
    await page.evaluate(() => kit.tapOn(neo.scene.game.hint));
    s = await state();
    assert.equal(s.hints, 1, 'Hint counts one');
    assert.equal(s.ghost, true, 'the ghost pull shows');
    await screenshot('roll-table-portrait');
    await playOn(10);
    await finished('roll-table');
    assert.deepEqual(await score(), [0, 1], 'level 3 saved 0 misses, 1 hint');
  }
  return { rollTablePlay };
}
