import assert from 'node:assert/strict';

/**
 * Zoom Walk by touch: level 1 drags the slider handle out a stop at a time to the Sun and taps it (0 misses, 0 hints);
 * level 3 on a phone held upright: a wrong card and the tick (one miss, the copies line up), Show a hint (one), then
 * the round's own help to the end (1 miss/1 hint).
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function zoomWalkPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () =>
      page.waitForFunction(() => !neo.scene.game?.state.busy || neo.scene.game.state.finished, null, {
        timeout: 30000,
      });
    /** A stage point as a canvas point in CSS pixels. */
    const css = (x, y) =>
      page.evaluate(
        ([x, y]) => {
          const g = neo.scene.game;
          const p = g.controls.parent.toGlobal({ x, y });
          const c = document.querySelector('canvas').getBoundingClientRect();
          return [(p.x * c.width) / neo.pixi.screen.width, (p.y * c.height) / neo.pixi.screen.height];
        },
        [x, y],
      );
    const tapBox = async (what) => {
      await ready();
      const b = await page.evaluate((w) => neo.scene.game.boxOf(w), what);
      assert.ok(b, `a box for ${what}`);
      const [x, y] = await css(b.x, b.y);
      await page.evaluate(([x, y]) => kit.tap(x, y), [x, y]);
      await page.waitForTimeout(250);
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('zoom-walk').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: slide out stop by stop with a real drag of the handle, then tap the Sun.
    await launch('zoom-walk', 1, 'Mia', 'school');
    await page.waitForTimeout(800);
    let s = await state();
    assert.equal(s.level, 1);
    assert.equal(s.stop, 1);
    await tapBox(7 - 6); // the ant: a name only
    for (let stop = 2; stop <= 7; stop++) {
      await ready();
      const h = await page.evaluate(() => neo.scene.game.boxOf('handle'));
      const to = await page.evaluate((st) => {
        const g = neo.scene.game;
        const l = g.l;
        return { x: l.track.x0 + ((l.track.x1 - l.track.x0) * (st - 1)) / 6, y: l.track.y };
      }, stop);
      const a = await css(h.x, h.y);
      const b = await css(to.x, to.y);
      await page.evaluate(([a, b]) => kit.drag(kit.line(a, b, 10)), [a, b]);
      await page.waitForTimeout(500);
      s = await state();
      assert.equal(s.stop, stop, `the handle rests at stop ${stop}`);
      if (stop === 3) await screenshot('zoom-walk-1-whale');
    }
    await page.waitForTimeout(400);
    await screenshot('zoom-walk-1-sun');
    assert.equal((await state()).finished, false, 'reaching the Sun alone does not finish');
    await tapBox(7);
    await finished('zoom-walk');
    assert.deepEqual(await score(), [0, 0], 'level 1 saved no miss, no hint');

    // Level 3 on a phone held upright.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('zoom-walk', 3, 'Mia', 'school');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.level, 3);
    assert.equal(s.pair, 5, 'the first pair is Moon and Earth');
    assert.equal(s.answer, 'few');
    await tapBox('check');
    assert.equal((await state()).misses, 0, 'the tick with no card picked only nudges');
    await tapBox('tens');
    assert.equal((await state()).pick, 'tens', 'picking a card is free');
    await tapBox('check');
    s = await state();
    assert.equal(s.misses, 1, 'a wrong tick is one miss');
    await page.waitForTimeout(900);
    await screenshot('zoom-walk-3-fit-phone');
    await ready();
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts once per pair');
    for (let k = 0; k < 20; k++) {
      await ready();
      s = await state();
      if (s.finished) break;
      if (s.pick === s.answer) await tapBox('check');
      else await tapBox(s.answer);
    }
    await finished('zoom-walk');
    assert.deepEqual(await score(), [1, 1], 'level 3 saved 1 miss, 1 hint');
  }
  return { zoomWalkPlay };
}
