import assert from 'node:assert/strict';

/**
 * Zoom Walk by touch: level 1 drags the slider handle out a stop at a time to the Sun and taps it (0 misses, 0 hints);
 * level 3 on a phone held upright: a wrong card and the tick (one miss, the copies line up), Show a hint (one), then
 * the round's own help to the end (1 miss/1 hint). Then upright, level 4 slides on from the Sun to all the galaxies
 * we can see and taps the last stop (0/0), and level 5 (grown-up) does a wrong tick, a hint and the help to the end
 * (1/1). Levels 6–7 (Small stops, upright): level 6 slides in from the ant to the tiny living thing, tapping the pond
 * swimmer on the way (stop 0) and the tiny thing to finish (0/0); level 7 does a wrong tick, a hint and the help to the
 * end over three pairs, the first the tiny thing across a red blood cell (1/1).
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

    // Level 4 upright: from the Sun out to the end of the walk with real drags, then tap the last stop.
    await launch('zoom-walk', 4, 'Mia', 'school');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.level, 4);
    assert.equal(s.stops, 10);
    assert.equal(s.stop, 7, 'level 4 starts at the Sun');
    for (let stop = 8; stop <= 10; stop++) {
      await ready();
      const h = await page.evaluate(() => neo.scene.game.boxOf('handle'));
      const to = await page.evaluate((st) => {
        const l = neo.scene.game.l;
        return { x: l.track.x0 + ((l.track.x1 - l.track.x0) * (st - 1)) / 9, y: l.track.y };
      }, stop);
      const a = await css(h.x, h.y);
      const b = await css(to.x, to.y);
      await page.evaluate(([a, b]) => kit.drag(kit.line(a, b, 10)), [a, b]);
      await page.waitForTimeout(500);
      s = await state();
      assert.equal(s.stop, stop, `the handle rests at stop ${stop}`);
      if (stop === 9) {
        await page.waitForTimeout(400);
        await screenshot('zoom-walk-4-galaxy-phone');
      }
    }
    assert.equal((await state()).finished, false, 'reaching the end alone does not finish');
    await tapBox(10);
    await finished('zoom-walk');
    assert.deepEqual(await score(), [0, 0], 'level 4 saved no miss, no hint');

    // Level 5 (grown-up) upright: five cards, the first pair the Sun and the planets' paths.
    await launch('zoom-walk', 5, 'Mia', 'grownup');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.level, 5);
    assert.equal(s.pair, 7, "the first pair is the Sun and the planets' paths");
    assert.equal(s.answer, 'thousands');
    await tapBox('millions');
    await tapBox('check');
    assert.equal((await state()).misses, 1, 'a wrong tick is one miss');
    await page.waitForTimeout(900);
    await screenshot('zoom-walk-5-cards-phone');
    await ready();
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts once per pair');
    const seen = new Set();
    for (let k = 0; k < 20; k++) {
      await ready();
      s = await state();
      if (s.finished) break;
      seen.add(s.pair);
      if (s.pick === s.answer) await tapBox('check');
      else await tapBox(s.answer);
    }
    await finished('zoom-walk');
    assert.equal(seen.size, 3, 'three pairs');
    assert.deepEqual(await score(), [1, 1], 'level 5 saved 1 miss, 1 hint');

    // Level 6 upright: from the ant in to the tiny living thing with real drags; tap the pond swimmer (stop 0) on the way.
    await launch('zoom-walk', 6, 'Mia', 'school');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.level, 6);
    assert.deepEqual(
      [s.stops, s.first, s.goal, s.stop],
      [10, -2, -2, 1],
      'level 6 starts at the ant, ten ticks from -2',
    );
    const tickOf = (st) =>
      page.evaluate((st) => {
        const l = neo.scene.game.l;
        return { x: l.track.x0 + ((l.track.x1 - l.track.x0) * (st - l.first)) / (l.stops - 1), y: l.track.y };
      }, st);
    for (let stop = 0; stop >= -2; stop--) {
      await ready();
      const h = await page.evaluate(() => neo.scene.game.boxOf('handle'));
      const to = await tickOf(stop);
      const a = await css(h.x, h.y);
      const b = await css(to.x, to.y);
      await page.evaluate(([a, b]) => kit.drag(kit.line(a, b, 10)), [a, b]);
      await page.waitForTimeout(500);
      s = await state();
      assert.equal(s.stop, stop, `the handle rests at stop ${stop}`);
      if (stop === 0) {
        await tapBox(0); // the pond swimmer: its name, then the comparison
        await page.waitForTimeout(300);
      }
      if (stop === -1) {
        await page.waitForTimeout(400);
        await screenshot('zoom-walk-6-cell-phone');
      }
    }
    assert.equal((await state()).finished, false, 'reaching the tiny thing alone does not finish');
    await tapBox(-2);
    await finished('zoom-walk');
    assert.deepEqual(await score(), [0, 0], 'level 6 saved no miss, no hint');

    // Level 7 upright: the tiny thing across a red blood cell first (a few), then two more pairs.
    await launch('zoom-walk', 7, 'Mia', 'school');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.level, 7);
    assert.equal(s.pair, -2, 'the first pair is the tiny thing and the red blood cell');
    assert.equal(s.answer, 'few');
    assert.equal(s.stop, -1, 'the handle starts at the red blood cell');
    await tapBox('tens');
    await tapBox('check');
    assert.equal((await state()).misses, 1, 'a wrong tick is one miss');
    await page.waitForTimeout(900);
    await screenshot('zoom-walk-7-fit-phone');
    await ready();
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts once per pair');
    const asked = [];
    for (let k = 0; k < 20; k++) {
      await ready();
      s = await state();
      if (s.finished) break;
      if (asked.at(-1) !== s.pair) asked.push(s.pair);
      if (s.pick === s.answer) await tapBox('check');
      else await tapBox(s.answer);
    }
    await finished('zoom-walk');
    assert.equal(asked.length, 3, 'three pairs');
    assert.ok([-1, 0].includes(asked[1]), 'the second pair is below the ant');
    assert.ok(asked[2] >= 1, 'the third pair is from the ant up');
    assert.deepEqual(await score(), [1, 1], 'level 7 saved 1 miss, 1 hint');
  }
  return { zoomWalkPlay };
}
