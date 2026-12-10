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

    // Level 4, None here: one wrong flower, one fly on beside a partner, then the right taps at all three patches.
    await page.setViewportSize({ width: 390, height: 844 });
    await launch(id, 4);
    let tried = false;
    let flewWrong = false;
    let shot = false;
    for (let p = 0; p < 3; p++) {
      await page.waitForFunction((p) => neo.scene.game.round.patch === p && !neo.scene.game.busy, p);
      const patch = await page.evaluate(() => {
        const r = neo.scene.game.round;
        return {
          partner: r.partner,
          wrong: r.flowers.find(({ id }) => id > 0 && id !== r.partner).id,
          misses: r.counts.misses,
        };
      });
      if (!tried) {
        tried = true;
        await tap('flowers', patch.wrong);
        await idle();
        const after = await page.evaluate(() => neo.scene.game.round.counts.misses);
        assert.equal(after, patch.misses + 1, 'a flower of another kind counts one miss');
        assert.equal(await page.evaluate(() => neo.scene.game.round.patchEnded), false);
      }
      if (patch.partner === undefined) {
        if (!shot) {
          shot = true;
          await screenshot('pollinator-post-none-here-portrait');
        }
        await tap('flyOn');
      } else {
        if (!flewWrong) {
          flewWrong = true;
          const before = await page.evaluate(() => neo.scene.game.round.counts.misses);
          await tap('flyOn');
          await idle();
          assert.equal(await page.evaluate(() => neo.scene.game.round.counts.misses), before + 1);
          assert.equal(
            await page.evaluate(() => neo.scene.game.round.patch),
            p,
            'fly on beside a partner stays',
          );
        }
        await tap('flowers', patch.partner);
      }
    }
    await page.waitForFunction(() => neo.scene.game.skip.visible);
    const counts = await page.evaluate(() => [
      neo.scene.game.round.counts.misses,
      neo.scene.game.round.counts.hints,
    ]);
    assert.ok(counts[0] >= 1 && counts[0] <= 2, `level 4 misses ${counts}`);
    await tap('skip');
    await result(4, ...counts);
    log('Pollinator Post 4: wrong flower, fly on beside a partner, fly on with none here, fourth sticker');

    // Level 5, Guess first: a free guess-step hint, a trail tap that waits for the guess, a guess on the hopping bee,
    // both runs, one wrong choice, then the right one.
    await launch(id, 5);
    await idle();
    assert.equal(await page.evaluate(() => neo.scene.game.round.awaitingGuess), true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    await page.waitForFunction(() => neo.scene.game.guessHint && !neo.scene.game.busy);
    assert.deepEqual((await state()).count, [0, 0], 'the guess-step hint is free');
    await tap('runs', 0);
    await idle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.round.activePlan),
      undefined,
      'trails wait for a guess',
    );
    const hopping = 1 - (await state()).winningPlan;
    await tap('choices', 1 - hopping);
    await tap('choices', hopping);
    assert.equal(await page.evaluate(() => neo.scene.game.round.guessed), hopping, 'the guess can move');
    await screenshot('pollinator-post-guess-first-portrait');
    await tap('runs', 0);
    await idle();
    await tap('runs', 1);
    await idle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.round.guessed),
      hopping,
      'the guess is fixed after a run',
    );
    await tap('choices', hopping);
    await idle();
    assert.deepEqual((await state()).count, [1, 0], 'choosing the bee with fewer marks is one miss');
    await tap('choices', 1 - hopping);
    await page.waitForFunction(() => neo.scene.game.skip.visible);
    await tap('skip');
    await result(5, 1, 0);
    log('Pollinator Post 5: free guess-step hint, guess moved then fixed, one miss, fifth sticker');

    // Level 6, Three kinds at once: the free bee tap, one requested hint in an all-fit patch, and in a one-left-out
    // patch an early leaf arrow, then the left-out flower, then the fitting flowers and the leaf arrow.
    await launch(id, 6);
    await idle();
    await tap('bee');
    assert.deepEqual((await state()).count, [0, 0], 'tapping the perched bee is free');
    let hinted = false;
    let leftOut = false;
    for (let p = 0; p < 3; p++) {
      await page.waitForFunction((p) => neo.scene.game.round.patch === p && !neo.scene.game.busy, p);
      const patch = await page.evaluate(() => {
        const r = neo.scene.game.round;
        const { left, fitting } = r.kindsPatches[r.patch];
        return {
          fitting: [...fitting],
          wrong: r.flowers.find(({ id, kind }) => id >= 3 && kind === left)?.id,
        };
      });
      const before = (await state()).count;
      if (patch.wrong !== undefined && !leftOut) {
        leftOut = true;
        await tap('flyOn');
        await idle();
        assert.equal(await page.evaluate(() => neo.scene.game.round.patch), p, 'an early leaf arrow stays');
        await tap('flowers', patch.wrong);
        await idle();
        assert.deepEqual(
          (await state()).count,
          [before[0] + 2, before[1] + 1],
          'early leaf arrow and left-out flower, then the glow after two misses (one hint)',
        );
        await tap('flowers', patch.fitting[0]);
        await idle();
        await tap('flowers', patch.fitting[1]);
        await idle();
        assert.equal((await state()).helped.length, 2, 'two rings in a one-left-out patch');
        await screenshot('pollinator-post-three-kinds-portrait');
        await tap('flyOn');
        continue;
      }
      if (patch.wrong === undefined && !hinted) {
        hinted = true;
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
        await page.waitForFunction(() => neo.scene.game.flowerHint !== undefined && !neo.scene.game.busy);
        assert.equal(await page.evaluate(() => neo.scene.game.flowerHint), patch.fitting[0]);
        assert.deepEqual((await state()).count, [before[0], before[1] + 1], 'a requested hint counts one');
      }
      for (const flower of patch.fitting) {
        await tap('flowers', flower);
        await idle();
      }
      await tap('flyOn');
    }
    await page.waitForFunction(() => neo.scene.game.skip.visible);
    assert.ok(hinted && leftOut, 'level 6 deals both patch types');
    await tap('skip');
    await result(6, 2, 2);
    log(
      'Pollinator Post 6: free bee tap, one requested hint, glow after two misses, early leaf arrow and left-out flower, sixth sticker',
    );
  }

  return { pollinatorPostPlay };
}
