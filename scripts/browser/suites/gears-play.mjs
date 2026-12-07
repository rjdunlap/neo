import assert from 'node:assert/strict';

export function createSuite({ page, log, scene, tap, screenshot, launch, finished }) {
  /** Gear Garden (GEARS_ONLY=4 for level 4 alone): level 1 with a Turn-back, a tap on the garden, an uncounted Show a hint, a tap during the bloom and three blooms (0/0); level 3 opening B, a short drop that glides home, a requested hint (the gear goes in, one hint), a portrait screenshot of board B, then every case mended (0/1); level 4 on an upright phone: the first case's three-gear machine, mended, a free Turn-back the wrong way, a portrait screenshot, a hint that turns the sign's way, then every case (0/1). */
  async function gearsPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('gear-garden').history.at(-1);
        return [r.misses, r.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(200);
      await page.waitForFunction(
        () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.anim),
        null,
        { timeout: 25000 },
      );
      await page.waitForTimeout(150);
    };
    /** Tap the machine face below its centre (clear of a gear in the middle socket). */
    const tapFace = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const f = g.layoutNow.face;
        const p = g.face.toGlobal({ x: f.x + f.w / 2, y: f.y + f.h / 2 + g.layoutNow.r * 0.9 });
        kit.tap(p.x, p.y);
      });
    const gapGlobal = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const b = g.machine.spec.board;
        const s = b.sockets.find((k) => k.role === 'gap');
        const l = g.layoutNow;
        return g.face.toGlobal({ x: l.origin.x + s.x * l.r, y: l.origin.y + s.y * l.r });
      });
    const playOut = async () => {
      for (let i = 0; i < 80; i++) {
        await settle();
        const state = await page.evaluate(() => {
          const g = neo.scene.game;
          return neo.scene.finished || g.finished
            ? 'done'
            : !g.machine
              ? 'choose'
              : g.machine.hasGap && !g.machine.looseIn
                ? 'place'
                : g.autotouch()?.tap?.on === g.back
                  ? 'back'
                  : 'turn';
        });
        if (state === 'done') break;
        if (state === 'choose') await page.evaluate(() => kit.tapOn(neo.scene.game.panels[0]));
        else if (state === 'place') {
          const to = await gapGlobal();
          await page.evaluate((to) => kit.dragTo(neo.scene.game.loose, to), to);
        } else if (state === 'back') await page.evaluate(() => kit.tapOn(neo.scene.game.back));
        else await tapFace();
      }
    };
    const only4 = process.env.GEARS_ONLY === '4';
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    if (!only4) await levels1and3();
    await level4();
    log(
      `Gear Garden ${only4 ? '' : '1, 3 and '}4: ${only4 ? '' : 'face tap, Turn-back, garden tap, uncounted hint, bloom tap, blooms, B opened, short drop home, still flower, requested hint, '}level 4 sign on the choice and board, a free opposite turn, a hint that turns the right way, upright phone screenshot, saved scores passed`,
    );

    async function level4() {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('gear-garden', 4);
      await settle();
      assert.equal(
        await page.evaluate(() => neo.scene.game.panels.length),
        2,
        'level 4 opens on two machines to choose from',
      );
      await page.evaluate(() => kit.tapOn(neo.scene.game.panels[0]));
      await settle();
      assert.deepEqual(
        await page.evaluate(() => [
          neo.scene.game.machine.spec.board.sockets.length,
          neo.scene.game.machine.spec.want,
        ]),
        [3, 1],
        'the first case opens the three-gear machine first, asking for clockwise',
      );
      const gap = await gapGlobal();
      await page.evaluate((to) => kit.dragTo(neo.scene.game.loose, to), gap);
      await settle();
      // Three gears and a clockwise sign: Turn-back sends the flower the other way, a free try.
      await page.evaluate(() => kit.tapOn(neo.scene.game.back));
      await settle();
      assert.deepEqual(
        await page.evaluate(() => [
          neo.scene.game.machine.progress,
          neo.scene.game.arrows.children.length,
          neo.scene.game.tally.hints,
        ]),
        [0, 2, 0],
        'an opposite turn moves the flower (two arrows) without bloom or a hint',
      );
      await screenshot('gear-garden-4-phone-portrait');
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.machine.progress, neo.scene.game.tally.hints]),
        [1, 1],
        'Show a hint turns the flower the way its sign asks and counts one',
      );
      await playOut();
      await finished('gear-garden');
      assert.deepEqual(await score(), [0, 1]);
      await page.setViewportSize({ width: 1024, height: 768 });
    }

    async function levels1and3() {
      await launch('gear-garden', 1);
      await settle();
      await tapFace();
      await settle();
      assert.equal(
        await page.evaluate(() => neo.scene.game.machine.progress),
        1,
        'a tap on the face turns the flower a quarter',
      );
      await page.evaluate(() => kit.tapOn(neo.scene.game.back));
      await settle();
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.machine.progress, neo.scene.game.machine.turns[0]]),
        [2, 0],
        'Turn-back turns back and still counts',
      );
      // Lap's level: a tap on the garden beside the machine turns it too.
      await page.evaluate(() => kit.tap(40, window.innerHeight / 2));
      await settle();
      assert.equal(
        await page.evaluate(() => neo.scene.game.machine.progress),
        3,
        'a tap on the garden beside the machine turns the handle',
      );
      // Show a hint turns the handle once and counts nothing at lap; a tap during the bloom rings.
      await page.evaluate(() => neo.scene.game.askForHint());
      await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 5000 });
      await page.evaluate(() => kit.tap(40, window.innerHeight / 2));
      assert.deepEqual(
        await page.evaluate(() => [
          neo.scene.game.machine.bloomed,
          neo.scene.game.heldAt > 0,
          neo.scene.game.tally.hints,
        ]),
        [true, true, 0],
        'Show a hint blooms the flower without a hint, and a tap during the bloom is answered',
      );
      await playOut();
      await finished('gear-garden');
      assert.deepEqual(await score(), [0, 0]);
      await launch('gear-garden', 3);
      await settle();
      await page.evaluate(() => kit.tapOn(neo.scene.game.panels[1]));
      await settle();
      assert.equal(
        await page.evaluate(() => neo.scene.game.machine.spec.board.sockets.length),
        4,
        'panel B opens the four-gear machine',
      );
      const gap = await gapGlobal();
      await page.evaluate((to) => kit.dragTo(neo.scene.game.loose, { x: to.x, y: to.y - 400 }), gap);
      await page.waitForTimeout(700);
      assert.equal(
        await page.evaluate(() => neo.scene.game.machine.looseIn),
        false,
        'a drop away from the gap glides home',
      );
      await tapFace();
      await settle();
      assert.equal(
        await page.evaluate(() => neo.scene.game.machine.progress),
        0,
        'a broken machine leaves the flower still',
      );
      await page.evaluate(() => neo.scene.game.askForHint());
      await page.waitForTimeout(900);
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.machine.looseIn, neo.scene.game.tally.hints]),
        [true, 1],
        'Show a hint puts the gear in and counts one',
      );
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(800);
      await tapFace();
      await settle();
      await screenshot('gear-garden-3-portrait');
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(400);
      await playOut();
      await finished('gear-garden');
      assert.deepEqual(await score(), [0, 1]);
    }
  }

  return { gearsPlay };
}
