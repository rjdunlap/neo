import assert from 'node:assert/strict';

/**
 * Workshop Cases on a touch phone held upright: school's level 1 with an inspected prototype, a free failing Try, a
 * counted failing Give (copying the first prototype), a repeat Give that is free, a Hint that installs a part, and the
 * passing Give; then the grown-ups' level 3 built straight to a three-part pass (no misses, the "two parts can do it" note).
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function workshopCasesPlay() {
    const id = 'workshop-cases';
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const r = g.round;
        return {
          id: r.c.id,
          bench: { ...r.bench },
          misses: r.misses,
          hints: r.hints,
          glowing: r.glowing,
          inspected: g.inspected,
          upright: neo.view.upright,
        };
      });
    const idle = () => page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 20000 });
    const tap = async (fn) => {
      await idle();
      await page.evaluate(fn);
      await page.waitForTimeout(300);
    };
    /** Lift a tray part, then tap a socket. */
    const put = async (part, socket) => {
      await tap(
        `(() => { const g = neo.scene.game; kit.tapOn(g.tray[g.round.tray.indexOf('${part}')].node); })()`,
      );
      await tap(`kit.tapOn(neo.scene.game.sockets['${socket}'].node)`);
    };
    const score = () =>
      page.evaluate((id) => {
        const r = kit.store.stats(id).history.at(-1);
        return [r.misses, r.hints];
      }, id);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);

    // Level 1, socket clash, at school.
    await launch(id, 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.upright, true, 'a touch phone held upright lays the case out upright');
    assert.ok(['1a', '1b'].includes(s.id), `a level 1 case (${s.id})`);
    await tap('kit.tapOn(neo.scene.game.rows[0].node)');
    assert.equal((await state()).inspected, 0, 'tapping a prototype row inspects it');
    const first = await page.evaluate(() => ({ ...neo.scene.game.round.rows[0].proto.gadget }));
    for (const [socket, part] of Object.entries(first)) await put(part, socket);
    s = await state();
    assert.deepEqual(s.bench, first, 'the first prototype is copied onto the bench');
    await tap('kit.tapOn(neo.scene.game.tryBtn.node)');
    await idle();
    assert.equal((await state()).misses, 0, 'a failing Try is free');
    await screenshot('workshop-cases-1-try');
    await tap('kit.tapOn(neo.scene.game.giveBtn.node)');
    await idle();
    assert.equal((await state()).misses, 1, 'a failing Give counts one miss');
    await tap('kit.tapOn(neo.scene.game.giveBtn.node)');
    await idle();
    assert.equal((await state()).misses, 1, 'giving the same failing cart again is free');
    await tap('kit.tapOn(neo.scene.game.hintBtn.node)');
    s = await state();
    assert.equal(s.hints, 1, 'Hint installs a part and counts one');
    assert.notDeepEqual(s.bench, first, 'the hint changed the bench');
    for (let i = 0; i < 3; i++) {
      const passes = await page.evaluate(() => neo.scene.game.round.hint() === null);
      if (passes) break;
      await tap('kit.tapOn(neo.scene.game.hintBtn.node)');
    }
    await tap('kit.tapOn(neo.scene.game.giveBtn.node)');
    await finished(id);
    const [m, h] = await score();
    assert.equal(m, 1, 'level 1 saved one miss');
    assert.ok(h >= 1 && h <= 3, `level 1 saved its hints (${h})`);

    // Level 3, fewest parts, for grown-ups: a three-part pass is a pass.
    await launch(id, 3, 'Mia', 'grownup');
    s = await state();
    assert.ok(['3a', '3b'].includes(s.id), `a level 3 case (${s.id})`);
    const three =
      s.id === '3a'
        ? { under: 'paddles', top: 'umbrella', front: 'lantern' }
        : { under: 'rollers', top: 'lid', front: 'lantern' };
    for (const [socket, part] of Object.entries(three)) await put(part, socket);
    await screenshot('workshop-cases-3-built');
    await tap('kit.tapOn(neo.scene.game.giveBtn.node)');
    await finished(id);
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no misses, no hints');
  }
  return { workshopCasesPlay };
}
