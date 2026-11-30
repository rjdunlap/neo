import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  const id = 'pollinator-post';

  async function pollinatorPostPlay() {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.showWords = true;
    });
    const begin = await page.evaluate(() => kit.store.data.stickers.length);
    const tap = async (name, index = null) => {
      const point = await page.evaluate(
        ({ name, index }) => {
          const node = index === null ? neo.scene.game[name] : neo.scene.game[name][index];
          const p = node.toGlobal(
            name === 'skip' ? { x: neo.view.w / 2, y: neo.view.h / 2 } : { x: 0, y: 0 },
          );
          return { x: p.x, y: p.y };
        },
        { name, index },
      );
      await page.touchscreen.tap(point.x, point.y);
    };
    const idle = () => page.waitForFunction(() => !neo.scene.game.busy);
    const state = () =>
      page.evaluate(() => {
        const { round } = neo.scene.game;
        return {
          source: round.source,
          partner: round.partner,
          wrong: round.flowers.find(({ id }) => id !== round.source && id !== round.partner)?.id,
          helped: [...round.trip.helped],
          plans: round.planHelped.map((r) => r?.length ?? 0),
          winningPlan: round.winningPlan,
          count: [round.counts.misses, round.counts.hints],
        };
      });
    const result = async (level, misses, hints) => {
      await finished(id);
      const saved = await page.evaluate((id) => {
        const h = kit.store.stats(id).history.at(-1);
        return [h.misses, h.hints, kit.store.data.stickers.length];
      }, id);
      assert.deepEqual(saved, [misses, hints, begin + level]);
    };

    await launch(id, 1);
    assert.equal(await page.evaluate(() => !!neo.view.upright), true);
    await tap('flowers', 1);
    await idle();
    await tap('flowers', 0);
    await idle();
    assert.deepEqual((await state()).helped, [0], 'the second flower gets the pollen');
    await tap('hive');
    await page.waitForFunction(() => neo.scene.game.skip.visible);
    await tap('skip');
    await result(1, 0, 0);

    await launch(id, 2);
    await idle();
    const { wrong, partner } = await state();
    await tap('flowers', wrong);
    await idle();
    assert.deepEqual((await state()).count, [1, 0]);
    assert.deepEqual((await state()).helped, [], 'a mismatched flower gives a sip without gaining a ring');
    await screenshot('pollinator-post-key-portrait');
    await tap('flowers', wrong);
    await idle();
    assert.deepEqual((await state()).count, [1, 0], 'revisiting the same flower is free');
    await tap('flowers', partner);
    await result(2, 1, 0);

    await page.setViewportSize({ width: 390, height: 625 });
    await launch(id, 3);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    await page.waitForFunction(() => neo.scene.game.round.activePlan === 0);
    await page.setViewportSize({ width: 844, height: 390 });
    await idle();
    assert.equal(await page.evaluate(() => !!neo.view.upright), false);
    assert.ok((await state()).plans[0] > 0, 'the hint played the first trail through rotation');
    assert.deepEqual((await state()).count, [0, 1]);
    await page.setViewportSize({ width: 390, height: 625 });
    await page.waitForFunction(() => neo.view.upright === true);
    await tap('runs', 1);
    await idle();
    const compare = await state();
    assert.equal(compare.plans[compare.winningPlan], 2);
    assert.equal(compare.plans[1 - compare.winningPlan], 1);
    await tap('choices', compare.winningPlan);
    await result(3, 0, 1);
    log(
      'Pollinator Post 1–3: compatible pollen, free repeat, hinted flight through rotation, comparison and three stickers',
    );
  }

  return { pollinatorPostPlay };
}
