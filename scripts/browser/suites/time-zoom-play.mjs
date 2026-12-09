import assert from 'node:assert/strict';

/**
 * Time Zoom by touch (docs/definitions/time-zoom.md). Level 1 on a phone held upright: Zoom in with nothing lit counts
 * nothing, a wrong piece is one miss, Show a hint is one hint (twice still one), then real taps and a real drag, read
 * from the ghost finger's plan, finish the round (1 miss, 1 hint). Level 2 sideways: two cards on different paths, played
 * the same way with no mistakes (0/0), both dots on Earth's line at the end. Level 4 upright (docs/definitions/
 * time-zoom-closer-look.md): Iguanodon, one empty look (free), one hang outside the cut window, one hint, the deep view's
 * three overview lines in a screenshot. `TIMEZOOM_LEVELS=4` plays only level 4.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function timeZoomPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const r = g.round;
        return {
          step: r.step,
          lit: r.lit,
          right: r.right,
          at: r.at,
          cards: r.cards.length,
          misses: r.t.misses,
          hints: r.t.hints,
          done: r.done,
          busy: g.busy,
          dots: g.dots.length,
        };
      });
    const ready = () =>
      page.waitForFunction(() => neo.scene.finished || (neo.scene.game && !neo.scene.game.busy), null, {
        timeout: 30000,
      });
    /** A point on a display object as a canvas point in CSS pixels. */
    const cssOf = (fn) =>
      page.evaluate((src) => {
        const g = neo.scene.game;
        const [on, x, y] = new Function('g', `return ${src}`)(g);
        const p = on.toGlobal({ x: x ?? 0, y: y ?? 0 });
        const c = document.querySelector('canvas').getBoundingClientRect();
        return [(p.x * c.width) / neo.pixi.screen.width, (p.y * c.height) / neo.pixi.screen.height];
      }, fn);
    const tapAt = async (src) => {
      await ready();
      const [x, y] = await cssOf(src);
      await page.evaluate(([x, y]) => kit.tap(x, y), [x, y]);
      await page.waitForTimeout(250);
    };
    /** Does what the ghost finger would, with a real tap or drag. False when it has nothing to do yet. */
    const act = async () => {
      await ready();
      const kind = await page.evaluate(() => {
        const i = neo.scene.game?.autotouch?.();
        if (!i) return null;
        neo.__tz = i;
        return 'drag' in i ? 'drag' : 'tap';
      });
      if (!kind) return false;
      if (kind === 'tap') await tapAt('[neo.__tz.tap.on, neo.__tz.tap.x, neo.__tz.tap.y]');
      else {
        const a = await cssOf('[neo.__tz.drag.on, 0, 0]');
        const b = await cssOf('[neo.__tz.to.on, neo.__tz.to.x, neo.__tz.to.y]');
        await page.evaluate(([a, b]) => kit.drag(kit.line(a, b, 12)), [a, b]);
        await page.waitForTimeout(400);
        if (tapPlaced) {
          // A tap on a card already on the line names it and leaves it there (bug hunt 2026-12-08).
          tapPlaced = false;
          const where = () =>
            page.evaluate(() => {
              const g = neo.scene.game;
              return { placed: g.round.placed, x: Math.round(g.trayNode.x), y: Math.round(g.trayNode.y) };
            });
          const before = await where();
          assert.notEqual(before.placed, null, 'the drag placed the card');
          await tapAt('[g.trayNode, 0, 0]');
          await page.waitForTimeout(600);
          assert.deepEqual(await where(), before, 'a tap on a placed card keeps it on the line');
        }
      }
      return true;
    };
    let tapPlaced = false;
    const playOut = async (shotAtClose) => {
      for (let k = 0; k < 40; k++) {
        if (await page.evaluate(() => neo.scene.finished)) return;
        await ready();
        await page.waitForTimeout(shotAtClose ? 300 : 0);
        const s = await state();
        if (s.done) return;
        if (shotAtClose && s.step === 2) {
          await screenshot(shotAtClose);
          shotAtClose = null;
        }
        if (!(await act())) await page.waitForTimeout(400);
      }
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('time-zoom').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    const levels = (process.env.TIMEZOOM_LEVELS ?? '1,2,3,4').split(',');
    if (levels.includes('4')) await level4();
    if (levels.join() === '4') return;

    // Level 1, upright.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('time-zoom', 1, 'Mia', 'school');
    await page.waitForTimeout(800);
    let s = await state();
    assert.equal(s.step, 0);
    assert.equal(s.cards, 1);
    await tapAt('[g.button, 0, 0]');
    assert.equal((await state()).misses, 0, 'Zoom in with nothing lit counts nothing');
    const wrong = s.right === 0 ? 1 : 0;
    await tapAt(
      `[g.pieceNodes[${wrong}], g.pieceNodes[${wrong}].hitArea.x + g.pieceNodes[${wrong}].hitArea.width / 2, g.pieceNodes[${wrong}].hitArea.y + g.pieceNodes[${wrong}].hitArea.height / 2]`,
    );
    assert.equal((await state()).lit, wrong, 'a tap lights the piece');
    await tapAt('[g.button, 0, 0]');
    assert.equal((await state()).misses, 1, 'a wrong piece is one miss');
    await tapAt('[g.button, 0, 0]');
    assert.equal((await state()).misses, 1, 'the same wrong piece again counts nothing');
    await screenshot('time-zoom-1-earth-phone');
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts once per step');
    tapPlaced = true;
    await playOut('time-zoom-1-close-phone');
    await finished('time-zoom');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 2, sideways: two cards on different paths.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(600);
    await launch('time-zoom', 2, 'Mia', 'school');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.cards, 2);
    await screenshot('time-zoom-2-earth');
    await playOut('time-zoom-2-close');
    s = await state();
    assert.equal(s.dots, 2, "both cards are dots on Earth's line");
    assert.equal(await page.evaluate(() => neo.scene.game.trayNode), null, 'no card is left in the tray');
    await finished('time-zoom');
    assert.deepEqual(await score(), [0, 0], 'level 2 saved no miss, no hint');

    // Level 3, upright: three cards in the last billion; a wrong neighbour at the billion view, a hint, the finish stop.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('time-zoom', 3, 'Mia', 'school');
    await page.waitForTimeout(800);
    s = await state();
    assert.equal(s.cards, 3);
    // Every card opens the last billion first.
    await act();
    assert.equal((await state()).right, 4, "the first right piece is Earth's last billion");
    await act();
    await ready();
    s = await state();
    assert.equal(s.step, 1);
    const near = s.right === 0 ? 1 : s.right - 1;
    await tapAt(
      `[g.pieceNodes[${near}], g.pieceNodes[${near}].hitArea.x + g.pieceNodes[${near}].hitArea.width / 2, g.pieceNodes[${near}].hitArea.y + g.pieceNodes[${near}].hitArea.height / 2]`,
    );
    await tapAt('[g.button, 0, 0]');
    assert.equal((await state()).misses, 1, 'a wrong neighbour at the billion view is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint at the billion view');
    await screenshot('time-zoom-3-billion-phone');
    // Played out here rather than with playOut, whose wait for a calm game lasts past the finish stop.
    for (let k = 0; k < 40; k++) {
      await page.waitForFunction(() => neo.scene.game.round.done || !neo.scene.game.busy, null, {
        timeout: 30000,
      });
      if ((await state()).done) break;
      if (!(await act())) await page.waitForTimeout(400);
    }
    await page.waitForFunction(
      () =>
        neo.scene.finished ||
        (neo.scene.game.round.done && !neo.scene.game.anim && neo.scene.game.display.old === 1000),
      null,
      { timeout: 30000 },
    );
    if (!(await page.evaluate(() => neo.scene.finished))) await screenshot('time-zoom-3-finish-stop-phone');
    s = await state();
    assert.equal(s.dots, 3, 'three dots at the finish');
    await finished('time-zoom');
    assert.deepEqual(await score(), [1, 1], 'level 3 saved 1 miss, 1 hint');

    async function level4() {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await launch('time-zoom', 4, 'Mia', 'school');
      await page.waitForTimeout(800);
      // Iguanodon, so the cut bracket and its arrow show: swap the dealt card before any touch.
      await page.evaluate(() => {
        const g = neo.scene.game;
        for (let i = 0; g.round.card.id !== 'iguanodon'; i++) g.round.cards[0] = i;
        g.build();
      });
      for (let k = 0; k < 8 && (await state()).step < 2; k++) await act();
      await ready();
      let s = await state();
      assert.equal(s.step, 2, 'two judged zooms reach the close view');
      assert.equal(await page.evaluate(() => neo.scene.game.round.looking), true);
      // An empty look: 40 million years ago to now holds none of Iguanodon.
      await tapAt(
        '[g.pieceNodes[4], g.layoutNow.a.x, g.pieceNodes[4].hitArea.y + g.pieceNodes[4].hitArea.height / 2]',
      );
      await tapAt('[g.button, 0, 0]');
      await ready();
      s = await state();
      assert.equal(s.step, 3, 'any piece opens');
      assert.equal(await page.evaluate(() => neo.scene.game.round.empty), true);
      await tapAt('[g.button, 0, 0]');
      assert.equal((await state()).misses, 0, 'an empty look and its Hang it count nothing');
      await tapAt('[g.backBtn, 0, 0]');
      await ready();
      s = await state();
      assert.equal(s.step, 2, 'Back out returns to the close view');
      assert.equal(s.lit, 4, 'with the piece she came from lit');
      // The ghost finger opens 160 to 120 million years ago.
      await act();
      await act();
      await ready();
      assert.deepEqual(
        await page.evaluate(() => neo.scene.game.round.span),
        { old: 160, young: 120 },
        'the piece holding the middle of the window',
      );
      // A real drag to 157 million years ago, outside the cut window (142 to 120): one miss.
      const from = await cssOf('[g.trayNode, 0, 0]');
      const to = await cssOf(
        '[neo.scene.game.board, g.layoutNow.a.x + 105, g.layoutNow.a.y + (3 / 40) * (g.layoutNow.b.y - g.layoutNow.a.y)]',
      );
      await page.evaluate(([a, b]) => kit.drag(kit.line(a, b, 12)), [from, to]);
      await page.waitForTimeout(400);
      const placed = await page.evaluate(() => neo.scene.game.round.placed);
      assert.ok(placed > 142, `placed outside the window (${placed})`);
      await tapAt('[g.button, 0, 0]');
      assert.equal((await state()).misses, 1, 'a hang outside the cut window is one miss');
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.equal((await state()).hints, 1, 'Show a hint at the deep view');
      await page.waitForTimeout(400);
      await screenshot('time-zoom-4-deep-phone');
      // The ghost finger's drag and Hang it, then the cut bracket with its arrow at the 120 end.
      for (let k = 0; k < 6 && !(await page.evaluate(() => neo.scene.game.hungNow)); k++) await act();
      await page.waitForFunction(() => neo.scene.game.hungNow, null, { timeout: 10000 });
      await page.waitForTimeout(600);
      await screenshot('time-zoom-4-hung-phone');
      await playOut(null);
      await finished('time-zoom');
      assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');
    }
  }
  return { timeZoomPlay };
}
