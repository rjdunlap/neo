import assert from 'node:assert/strict';

export function createSuite({ page, log, scene, tap, screenshot, launch, finished }) {
  /** Food Web Workshop: level 1 with an extra arrow (one miss), Undo and the right web; level 2's turn and a portrait screenshot; level 3 with one requested hint. */
  async function foodWebPlay() {
    const idle = () => page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 30000 });
    const link = (from, to) =>
      page.evaluate(
        async ([from, to]) => {
          const g = neo.scene.game;
          const a = g.stations.find((st) => st.organism === from),
            b = g.stations.find((st) => st.organism === to);
          await kit.dragTo(a.badge, b.node.getGlobalPosition(), 12);
          await kit.sleep(650);
        },
        [from, to],
      );
    const arrows = () => page.evaluate(() => neo.scene.game.s.arrows.map((a) => `${a.from}>${a.to}`).sort());
    const records = () => page.evaluate(() => neo.scene.game.cards.map((c) => [c.record.from, c.record.to]));
    const result = (id) =>
      page.evaluate((id) => {
        const r = kit.store.stats(id).history.at(-1);
        return [r.misses, r.hints];
      }, 'food-web-workshop');

    const anotherFood = async () => {
      const id = 'food-web-workshop';
      await page.setViewportSize({ width: 390, height: 625 });
      await page.evaluate(() => (kit.store.data.settings.showWords = true));
      await launch(id, 4);
      await idle();
      await page.waitForFunction(() => neo.scene.caption.visible);
      assert.ok(
        await page.evaluate(() => {
          const { game, caption } = neo.scene;
          const words = caption.getBounds();
          return game.stations.at(-1).badge.getBounds().maxY < words.minY;
        }),
        'the spoken prompt clears the bottom badge on a short phone',
      );
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(350);
      const stickers = await page.evaluate(() => kit.store.data.stickers.length);
      const cards = await records();
      const expected = cards.map((card) => card.join('>')).sort();
      assert.equal(cards.length, 3);
      assert.equal(cards[0][1], cards[1][1], 'two cards feed the same eater');
      assert.equal(await page.evaluate(() => neo.scene.game.stations.length), 4);
      assert.ok(
        await page.evaluate(() => neo.scene.game.ctx.view.upright),
        'phone uses the upright game view',
      );
      const extra = await page.evaluate(() => {
        const g = neo.scene.game;
        const pairs = g.stations.flatMap((a, i) =>
          g.stations.slice(i + 1).map((b) => [a.organism, b.organism]),
        );
        return pairs.find(([from, to]) =>
          g.cards.every(
            ({ record }) =>
              !(from === record.from && to === record.to) && !(to === record.from && from === record.to),
          ),
        );
      });
      for (const card of [...cards].reverse()) await link(...card);
      await link(...extra);
      assert.equal((await arrows()).length, 4);
      await tap('neo.scene.game.showButton');
      await idle();
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.s.misses, neo.scene.finished]), [1, false]);
      await tap('neo.scene.game.undoButton');
      assert.deepEqual(await arrows(), expected);
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(350);
      assert.deepEqual(await arrows(), expected, 'the completed web survives rotation');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(450);
      await screenshot('food-web-workshop-4-portrait');
      await tap('neo.scene.game.showButton');
      await finished(id);
      assert.deepEqual(await result(), [1, 0]);
      assert.equal(await page.evaluate(() => kit.store.data.stickers.length), stickers + 1);
      log(
        'Food Web Workshop 4: two foods, reverse card order, extra arrow miss, Undo, rotation and one sticker passed',
      );
    };
    if (process.env.FOOD_WEB_LEVELS === '4') return anotherFood();

    /** Level 6, Meadow Plans: one Try of each week, one failed Show our plan, one hint, then every food patch placed. */
    const meadowPlans = async () => {
      const id = 'food-web-workshop';
      await page.setViewportSize({ width: 390, height: 844 });
      await launch(id, 6);
      await idle();
      const stickers = await page.evaluate(() => kit.store.data.stickers.length);
      const state = () =>
        page.evaluate(() => [neo.scene.game.s.misses, neo.scene.game.s.hints, neo.scene.finished]);
      await tap('neo.scene.game.tryDry');
      await page.waitForTimeout(1200);
      await tap('neo.scene.game.tryMowing');
      await page.waitForTimeout(1200);
      await screenshot('food-web-workshop-6-portrait');
      assert.deepEqual(await state(), [0, 0, false], 'Try is free');
      await tap('neo.scene.game.showButton');
      await idle();
      assert.deepEqual(await state(), [1, 0, false], 'a start that passes one week is one miss');
      await page.evaluate(() => neo.scene.game.askForHint());
      await page.waitForTimeout(700);
      assert.deepEqual(await state(), [1, 1, false]);
      const food = ['clover-lawn', 'dandelion-bank', 'long-grass', 'log-pile'];
      for (let i = 0; i < 4; i++) {
        const move = await page.evaluate((food) => {
          const g = neo.scene.game;
          const card = food.find((f) => !g.s.spaces.includes(f));
          const space = g.s.spaces.findIndex((f) => !food.includes(f));
          return card ? [card, space] : null;
        }, food);
        if (!move) break;
        await page.evaluate(async ([card, space]) => {
          const g = neo.scene.game;
          const node = g.cards.find((c) => c.id === card).node;
          const p = g.L.spaces[space];
          await kit.dragTo(node, g.slots.toGlobal(p), 12);
          await kit.sleep(650);
        }, move);
      }
      assert.deepEqual(
        await page.evaluate((food) => food.every((f) => neo.scene.game.s.spaces.includes(f)), food),
        true,
        'every food patch is on the meadow',
      );
      await tap('neo.scene.game.showButton');
      await finished(id);
      assert.deepEqual(await result(), [1, 1]);
      assert.equal(await page.evaluate(() => kit.store.data.stickers.length), stickers + 1);
      log(
        'Food Web Workshop 6: Try both weeks, one failed plan, one hint, every food patch, one sticker passed',
      );
    };
    if (process.env.FOOD_WEB_LEVELS === '6') return meadowPlans();

    await launch('food-web-workshop', 1);
    await idle();
    const [r1, r2] = await records();
    await tap('neo.scene.game.cards[0].node');
    await page.waitForTimeout(400);
    await link(...r1);
    await link(...r2);
    // An arrow on no card: from the top eater back to the plant.
    await link(r2[1], r1[0]);
    assert.equal((await arrows()).length, 3);
    await tap('neo.scene.game.showButton');
    await idle();
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.s.misses, neo.scene.finished]),
      [1, false],
      'a wrong web is one miss',
    );
    await tap('neo.scene.game.undoButton');
    await page.waitForTimeout(300);
    assert.deepEqual(await arrows(), [r1.join('>'), r2.join('>')].sort(), 'Undo takes back the extra arrow');
    await tap('neo.scene.game.showButton');
    await finished('food-web-workshop');
    assert.deepEqual(await result(), [1, 0]);
    log('Food Web Workshop 1: real drags, extra arrow miss, Undo and a matching web passed');

    await launch('food-web-workshop', 2);
    await idle();
    const rev = await page.evaluate(() => {
      const g = neo.scene.game;
      const r = g.cards.find((c) => c.record.id === g.s.round.reversed).record;
      return [r.from, r.to];
    });
    await link(...rev);
    assert.ok((await arrows()).includes(rev.join('>')), 'dragging the food onto the eater turns the arrow');
    assert.equal((await arrows()).length, 2);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);
    assert.ok(
      await page.evaluate(() => {
        const g = neo.scene.game;
        const k = g.ctx.stage.worldTransform.a;
        return [
          ...g.cards.map((c) => c.node),
          ...g.stations.map((s) => s.badge),
          g.showButton,
          g.undoButton,
        ].every((n) => Math.min(n.getBounds().width, n.getBounds().height) / k >= 100);
      }),
      'every target stays at least 100 logical units in portrait',
    );
    await screenshot('food-web-workshop-2-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(450);
    await tap('neo.scene.game.showButton');
    await finished('food-web-workshop');
    assert.deepEqual(await result(), [0, 0]);
    log('Food Web Workshop 2: the turned arrow, portrait targets and a clean finish passed');

    await launch('food-web-workshop', 3);
    await idle();
    const [b1, b2] = await records();
    assert.equal(b1[0], b2[0], 'level 3 branches from one food');
    await link(...b1);
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(500);
    assert.deepEqual(await arrows(), [b1.join('>'), b2.join('>')].sort(), 'the hint draws the missing arrow');
    await tap('neo.scene.game.showButton');
    await finished('food-web-workshop');
    assert.deepEqual(await result(), [0, 1]);
    log('Food Web Workshop 3: branching arrows, one counted hint and the finish passed');
    await anotherFood();
  }

  return { foodWebPlay };
}
