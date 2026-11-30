import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, ready, scene, tap, screenshot, launch, finished }) {
  /** Things she made: stamped, finger-painted and pixel pictures and a free song are kept explicitly, shown, swapped, and reloaded. */
  async function creationsRoom() {
    await page.evaluate(() => {
      kit.store.data.stickers = [];
      kit.store.data.creations = {
        picture: { current: null, previous: null },
        tune: { current: null, previous: null },
      };
    });
    const stampPicture = async (points) => {
      await launch('stamp-studio', 4);
      await page.waitForTimeout(600);
      for (const [x, y] of points) {
        await page.mouse.click(x, y);
        await page.waitForTimeout(150);
      }
      assert.equal(await page.evaluate(() => neo.scene.game.stamps.length), points.length);
      await tap('neo.scene.game.finish');
      await page.waitForFunction(() => !!neo.scene.after, null, { timeout: 25000 });
      await page.waitForTimeout(800);
    };
    const state = () =>
      page.evaluate(() =>
        JSON.parse(JSON.stringify({ c: kit.store.data.creations, stickers: kit.store.data.stickers.length })),
      );
    // A first picture: offered, not kept until she says so.
    await stampPicture([
      [400, 300],
      [600, 420],
      [500, 520],
    ]);
    assert.ok(
      await page.evaluate(() => !!neo.scene.after.keep),
      'a stamped picture is offered for the treehouse',
    );
    assert.equal((await state()).c.picture.current, null, 'nothing is kept until she says so');
    await screenshot('creations-offer');
    await tap('neo.scene.after.keep');
    await page.waitForTimeout(300);
    let now = await state();
    assert.equal(now.c.picture.current.stamps.length, 3);
    assert.equal(now.c.picture.previous, null);
    assert.equal(now.stickers, 1);
    await page.waitForTimeout(500);
    await tap('neo.scene.after.keep');
    await page.waitForTimeout(200);
    assert.deepEqual((await state()).c, now.c, 'a second tap changes nothing');
    // Since RW08's cutover the root's `room` is creature play (`PlayScene`): its board draws her kept picture and its
    // plaque plays her kept tune, as the island treehouse's did, each with the treehouse's bring-back and take-down
    // buttons over it (the treehouse's tidy did not come to the root).
    const board = () =>
      page.evaluate(async () => {
        if (neo.scene.constructor.name !== 'PlayScene') {
          neo.go.room();
          await kit.until(() => neo.scene.constructor.name === 'PlayScene', 10000);
        }
        const picture = kit.store.data.creations.picture.current;
        const medium = picture && ('marks' in picture ? 'paint' : 'pixels' in picture ? 'pixels' : 'stamps');
        const count =
          picture &&
          ('marks' in picture
            ? picture.marks.length
            : 'pixels' in picture
              ? picture.pixels.length
              : picture.stamps.length);
        return { medium, count, drawn: neo.scene.board.children.length > 0 };
      });
    /** Tapping the board admires it: the board pulses. */
    const admire = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.board));
      await page.waitForFunction(() => neo.scene.board.scale.x > 1.02, null, { timeout: 5000 });
      await page.waitForFunction(() => neo.scene.board.scale.x === 1, null, { timeout: 5000 });
    };
    assert.deepEqual(await board(), { medium: 'stamps', count: 3, drawn: true });
    await screenshot('creations-room-picture');
    await admire();
    // A second picture takes its place; the first is kept as the earlier one, and the hook over the board brings it back.
    await stampPicture([
      [420, 330],
      [560, 450],
    ]);
    await tap('neo.scene.after.keep');
    await page.waitForTimeout(300);
    now = await state();
    assert.deepEqual([now.c.picture.current.stamps.length, now.c.picture.previous.stamps.length], [2, 3]);
    assert.deepEqual(await board(), { medium: 'stamps', count: 2, drawn: true });
    // Over the board, a 100-unit hook brings back the earlier picture (and swaps back if asked again), and a cross
    // takes the one on show down, still restorable. The tune has nothing kept yet, so its pair stays hidden.
    const controls = () =>
      page.evaluate(() =>
        ['undoPicture', 'takePicture', 'undoTune', 'takeTune'].map((k) => {
          const b = neo.scene[k];
          return b.visible ? b.radius * 2 : 0;
        }),
      );
    const big = (sizes) => sizes.map((w) => (w ? w >= 100 : 0));
    assert.deepEqual(
      big(await controls()),
      [true, true, 0, 0],
      'the picture can come back or down; no tune yet',
    );
    const press = async (k) => {
      await page.evaluate((key) => kit.tapOn(neo.scene[key]), k);
      await page.waitForTimeout(450);
    };
    // The board helper has just walked into creature play; let the transition settle before pressing.
    await page.waitForTimeout(900);
    await press('undoPicture');
    assert.deepEqual(
      await board(),
      { medium: 'stamps', count: 3, drawn: true },
      'the earlier picture is back',
    );
    now = await state();
    assert.deepEqual([now.c.picture.current.stamps.length, now.c.picture.previous.stamps.length], [3, 2]);
    await screenshot('creations-room-brought-back');
    await press('undoPicture');
    assert.deepEqual(await board(), { medium: 'stamps', count: 2, drawn: true }, 'asking again swaps back');
    await press('takePicture');
    now = await state();
    assert.equal(now.c.picture.current, null, 'taken down');
    assert.equal(now.c.picture.previous.stamps.length, 2, 'and still restorable');
    assert.deepEqual(big(await controls()), [true, 0, 0, 0], 'an empty board offers only the hook');
    await screenshot('creations-room-taken-down');
    await press('undoPicture');
    now = await state();
    assert.deepEqual([now.c.picture.current.stamps.length, now.c.picture.previous], [2, null]);
    assert.deepEqual(await board(), { medium: 'stamps', count: 2, drawn: true }, 'the hook hangs it again');
    // A free song: lit jellies are the tune. Four notes and some toggling; a copied song would offer nothing (a rule test covers that).
    await launch('song-maker', 1);
    await page.waitForTimeout(800);
    const bead = (col, row) =>
      `neo.scene.game.beads.find((b) => b.note.col === ${col} && b.note.row === ${row})`;
    for (const [c, r] of [
      [0, 0],
      [1, 2],
      [2, 1],
      [3, 0],
    ]) {
      await tap(bead(c, r));
      await page.waitForTimeout(200);
    }
    for (let i = 0; i < 8; i++) {
      await tap(bead(0, 1));
      await page.waitForTimeout(200);
    }
    await page.waitForFunction(() => !!neo.scene.after, null, { timeout: 40000 });
    await page.waitForTimeout(800);
    assert.ok(await page.evaluate(() => !!neo.scene.after.keep), 'a free song is offered for the treehouse');
    await tap('neo.scene.after.keep');
    await page.waitForTimeout(300);
    now = await state();
    assert.deepEqual(now.c.tune.current.notes, [
      { col: 0, row: 0 },
      { col: 1, row: 2 },
      { col: 2, row: 1 },
      { col: 3, row: 0 },
    ]);
    assert.equal(now.stickers, 3, 'one sticker per round, kept or not');
    // Creature play: the plaque plays her one song, and her friend sings along until it ends.
    await page.evaluate(() => neo.go.room());
    await scene('PlayScene');
    await page.waitForTimeout(600);
    await screenshot('creations-room-both');
    await page.evaluate(() => kit.tapOn(neo.scene.plaque));
    await page.waitForFunction(() => neo.scene.singing, null, { timeout: 5000 });
    await page.waitForFunction(() => !neo.scene.singing, null, { timeout: 20000 });

    // A free Rainbow Fingers painting shares the picture board with stamped pictures. It is stored as bounded,
    // normalized marks, not a bitmap; guided coloring levels intentionally offer no creation.
    await launch('rainbow-fingers', 1);
    await page.waitForTimeout(700);
    await page.evaluate(async () => {
      const paper = neo.scene.game.paper;
      const at = (x, y) => {
        const p = paper.toGlobal({ x, y });
        return [p.x, p.y];
      };
      await kit.drag(kit.line(at(140, 170), at(820, 470), 90), 1, 5);
      await kit.drag(kit.line(at(820, 180), at(220, 550), 90), 1, 5);
      const bloom = at(500, 300);
      kit.tap(bloom[0], bloom[1]);
    });
    await page.waitForFunction(() => neo.scene.game.frameButton.visible, null, { timeout: 30000 });
    await page.waitForTimeout(600);
    await tap('neo.scene.game.frameButton');
    await page.waitForFunction(() => !!neo.scene.after, null, { timeout: 25000 });
    await page.waitForTimeout(700);
    assert.ok(
      await page.evaluate(() => !!neo.scene.after.keep),
      'a free finger painting is offered for the treehouse',
    );
    assert.equal(
      (await state()).c.picture.current.stamps.length,
      2,
      'the painting is not kept until she says so',
    );
    await tap('neo.scene.after.keep');
    await page.waitForTimeout(300);
    now = await state();
    assert.ok(
      now.c.picture.current.marks.length >= 3 && now.c.picture.current.marks.length <= 320,
      'the painting is a bounded list of marks',
    );
    assert.equal(now.c.picture.previous.stamps.length, 2, 'the stamped picture is kept as the earlier one');
    assert.equal(now.stickers, 4, 'the painting round still gives exactly one sticker');
    let shown = await board();
    assert.deepEqual(
      { medium: shown.medium, count: shown.count > 2, drawn: shown.drawn },
      { medium: 'paint', count: true, drawn: true },
    );
    await screenshot('creations-room-painting');
    await admire();

    // Pixel Pictures offers the last design she completed in the round. It is a small code-drawn grid and uses the
    // same bounded visual slot, so the painting is kept as the earlier one.
    await launch('pixel-pictures', 1);
    await page.waitForTimeout(600);
    const tapPixel = async (x, y) => {
      await page.evaluate(
        ({ x, y }) => {
          const g = neo.scene.game;
          const p = g.board.toGlobal({ x: x * 100 + 50, y: y * 100 + 50 });
          kit.tap(p.x, p.y);
        },
        { x, y },
      );
      await page.waitForTimeout(110);
    };
    const pixelCount = await page.evaluate(() => neo.scene.game.pictures.length);
    for (let n = 0; n < pixelCount; n++) {
      await page.waitForFunction((n) => neo.scene.game.index === n && !neo.scene.game.busy, n, {
        timeout: 20000,
      });
      const todo = await page.evaluate(() =>
        neo.scene.game.target
          .flatMap((row, y) => row.map((color, x) => ({ x, y, color })))
          .filter((p) => p.color),
      );
      for (const pixel of todo) await tapPixel(pixel.x, pixel.y);
      await page.waitForFunction((n) => neo.scene.game.index > n || neo.scene.game.finished, n, {
        timeout: 20000,
      });
    }
    await page.waitForFunction(() => !!neo.scene.after, null, { timeout: 25000 });
    await page.waitForTimeout(700);
    assert.ok(
      await page.evaluate(() => !!neo.scene.after.keep),
      'a completed pixel picture is offered for the treehouse',
    );
    assert.ok(
      (await state()).c.picture.current.marks.length >= 3,
      'the pixel picture is not kept until she says so',
    );
    await tap('neo.scene.after.keep');
    await page.waitForTimeout(300);
    now = await state();
    assert.equal(now.c.picture.current.size, 4);
    assert.ok(
      now.c.picture.current.pixels.length > 0 && now.c.picture.current.pixels.length <= 16,
      'the pixel picture is a bounded grid',
    );
    assert.ok(now.c.picture.previous.marks.length >= 3, 'the painting is kept as the earlier one');
    assert.equal(now.stickers, 5, 'the pixel round still gives exactly one sticker');
    shown = await board();
    assert.deepEqual(
      { medium: shown.medium, count: shown.count > 0, drawn: shown.drawn },
      { medium: 'pixels', count: true, drawn: true },
    );
    await screenshot('creations-room-pixels');
    await admire();
    // A reload keeps it all, and creature play draws it again.
    await page.evaluate(() => kit.store.flush());
    await page.waitForTimeout(400);
    await page.reload();
    await ready();
    await page.evaluate(() => neo.go.room());
    await scene('PlayScene');
    await page.waitForTimeout(600);
    assert.deepEqual((await state()).c, now.c);
    assert.equal((await board()).drawn, true);
    // Portrait: the board, the plaque, the basket and the books stay clear of each other.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    const clear = await page.evaluate(() => {
      const boxes = [neo.scene.board, neo.scene.plaque, neo.scene.basket, neo.scene.books].map((o) =>
        o.getBounds(),
      );
      return boxes.every((a, i) =>
        boxes.every(
          (b, j) =>
            i === j ||
            a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y,
        ),
      );
    });
    assert.ok(clear, 'the board, plaque, basket and books do not overlap');
    await screenshot('creations-room-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    assert.deepEqual(errors, []);
    log(
      'Creations: stamped pictures, a free Rainbow Fingers painting, a completed Pixel Picture and a free song are offered after their rounds and kept only on request (one sticker each), each new picture keeping the last as the earlier one; creature play draws all three visual media on its board, admires the picture, brings back the earlier picture, swaps back, takes it down and hangs it again, and sings the song; a reload keeps everything; the board, plaque, basket and books stay clear in portrait',
    );
  }

  return { creationsRoom };
}
