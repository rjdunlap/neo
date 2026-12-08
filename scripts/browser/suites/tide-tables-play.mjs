import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  async function tideTablesPlay() {
    const id = 'tide-tables';
    const portrait = { width: 390, height: 625 };
    const landscape = { width: 625, height: 390 };
    await ready();
    const tap = async (expression) => {
      const { x, y } = await page.evaluate((expression) => {
        const node = Function(`return (${expression})`)();
        const area = node.hitArea;
        const p = area
          ? node.toGlobal({ x: area.x + (area.width ?? 0) / 2, y: area.y + (area.height ?? 0) / 2 })
          : node.getGlobalPosition();
        return { x: p.x, y: p.y };
      }, expression);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(145);
    };
    const control = (what, i) => tap(`neo.scene.game.${what}[${i}].node`);
    const draft = () => page.evaluate(() => neo.scene.game.draft);
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          counts: g.counts,
          hint: g.hint,
          selected: g.selected,
          row: g.activeRow,
          completed: g.completed,
        };
      });
    const put = async (job, row) => {
      if ((await state()).selected !== job) await control('jobs', job);
      await control('rows', row);
    };
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const landOpen = async (level, variant, count = 2) => {
      // The classic map still asks for landscape. An upright round can then rotate into portrait.
      await page.setViewportSize(landscape);
      await page.evaluate(
        async ({ id, level, variant, count }) => {
          const { Rng } = await import('/src/engine/random.ts');
          const boards = Array.from({ length: count }, (_, i) => i);
          let seed = 1;
          while (new Rng(seed).pick(boards) !== variant) seed++;
          const previous = Math.random;
          window.restoreTideRandom = () => {
            Math.random = previous;
          };
          Math.random = () => seed / 2 ** 31;
          kit.store.entry.birth = null;
          kit.store.entry.startBand = kit.store.data.profile.band = 'grownup';
          kit.store.data.settings.showWords = true;
          kit.store.stats(id).pinned = level;
          neo.go.land('lantern-lake');
        },
        { id, level, variant, count },
      );
      try {
        await scene('LandScene');
        while (await page.evaluate((id) => !neo.scene.showing.some(({ mod }) => mod.id === id), id)) {
          const { current, more } = await page.evaluate(() => ({
            current: neo.scene.page,
            more: neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
          }));
          assert.equal(more, true, 'Tide Tables should appear on a later page of Lantern Lake');
          await page.evaluate(() => neo.scene.turnPage(1));
          await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
          await page.waitForTimeout(300);
        }
        const landPage = await page.evaluate(() => neo.scene.page);
        await tap("neo.scene.showing.find(({ mod }) => mod.id === 'tide-tables').node");
        await scene('GameScene');
        await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
        assert.equal(await page.evaluate(() => neo.scene.level), level);
        await page.setViewportSize(portrait);
        await page.waitForFunction(() => neo.view.upright);
        assert.equal(await page.evaluate(() => neo.scene.game.board.times[0]), variant ? '07:30' : '07:00');
        return landPage;
      } finally {
        await page.evaluate(() => {
          window.restoreTideRandom?.();
          delete window.restoreTideRandom;
        });
      }
    };
    const back = async (landPage) => {
      await page.waitForFunction(() => neo.scene.after?.home);
      await tap('neo.scene.after.home');
      await scene('LandScene');
      assert.deepEqual(await page.evaluate(() => [neo.scene.land.id, neo.scene.page]), [
        'lantern-lake',
        landPage,
      ]);
    };

    const before = await stickers();
    const firstPage = await landOpen(1, 0);
    await control('actions', 2);
    assert.deepEqual((await state()).counts, { misses: 0, hints: 0 });
    await put(0, 2);
    await control('rows', 2);
    assert.equal((await state()).selected, 0);
    await put(1, 1);
    await put(2, 0);
    await control('actions', 2);
    await finished(id);
    assert.equal(await stickers(), before + 1);
    assert.deepEqual((await state()).completed, [0, 1, 2]);
    await back(firstPage);

    const secondPage = await landOpen(2, 1);
    await put(0, 0);
    await put(1, 3);
    await put(2, 1);
    await control('actions', 2);
    assert.match(await page.evaluate(() => neo.scene.game.status.text), /after 19:30/);
    await control('actions', 2);
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });

    // Swap the occupied rows in two moves, then undo both drafts to restore the original conflict.
    await put(2, 3);
    assert.deepEqual(await draft(), [0, null, 3]);
    await put(1, 2);
    await control('actions', 2);
    assert.deepEqual((await state()).counts, { misses: 2, hints: 1 });
    assert.deepEqual((await state()).hint, { job: 1, row: 1 });
    await control('actions', 0);
    assert.deepEqual(await draft(), [0, null, 3]);
    await control('actions', 0);
    assert.deepEqual(await draft(), [0, 3, 1]);
    await control('actions', 2);
    assert.deepEqual((await state()).counts, { misses: 2, hints: 1 });

    await control('actions', 1);
    await control('actions', 1);
    const hint = await state();
    assert.deepEqual(hint.counts, { misses: 2, hints: 2 });
    assert.deepEqual(hint.hint, { job: 1, row: 1 });
    await screenshot('tide-tables-level-2-portrait');
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    assert.deepEqual(await draft(), [0, 3, 1]);
    assert.deepEqual((await state()).hint, hint.hint);
    await put(hint.hint.job, hint.hint.row);
    assert.deepEqual(await draft(), [0, 1, null]);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await put(2, 3);
    await control('actions', 2);
    await control('actions', 2);
    await finished(id);
    assert.deepEqual((await state()).completed, [0, 1, 3]);
    assert.deepEqual(
      await page.evaluate((id) => {
        const { misses, hints, level } = kit.store.stats(id).history.at(-1);
        return { misses, hints, level };
      }, id),
      { misses: 2, hints: 2, level: 2 },
    );
    assert.equal(await stickers(), before + 2);
    await back(secondPage);

    // Level 3, board A: six rows and the shell walk. The highest water floats the boat but leaves no picnic time
    // before the shells; the picnic after the shells is an order miss, then hints lead to the one fitting plan.
    const thirdPage = await landOpen(3, 0, 3);
    assert.equal(await page.evaluate(() => neo.scene.game.rows.length), 6);
    assert.equal(await page.evaluate(() => neo.scene.game.jobs.length), 4);
    await put(0, 4);
    await put(1, 2);
    await put(3, 3);
    await put(2, 5);
    await control('actions', 2);
    assert.match(await page.evaluate(() => neo.scene.game.status.text), /before 13:00/);
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
    await put(3, 0);
    await control('actions', 2);
    assert.match(await page.evaluate(() => neo.scene.game.status.text), /falling tide/);
    assert.deepEqual((await state()).counts, { misses: 2, hints: 1 });
    await screenshot('tide-tables-level-3-portrait');
    for (let step = 0; step < 4; step++) {
      const next = (await state()).hint;
      if (!next) break;
      await put(next.job, next.row);
      await control('actions', 1);
    }
    assert.deepEqual(await draft(), [4, 1, 2, 3]);
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    await screenshot('tide-tables-level-3-landscape');
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await control('actions', 2);
    await finished(id);
    assert.deepEqual((await state()).completed, [1, 2, 3, 4]);
    assert.equal(await stickers(), before + 3);
    await back(thirdPage);

    // Level 4, board A: two harbors (starts at Gull Point). Checking at Gull Point explains why no plan fits there;
    // switching harbors keeps placements and counts as a distinct miss; Undo restores the harbor; Help points to Reed Bay.
    const fourthPage = await landOpen(4, 0, 2);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => neo.view.upright);
    assert.equal(await page.evaluate(() => neo.scene.game.harbors.length), 2);
    assert.equal(await page.evaluate(() => neo.scene.game.harbor), 0);
    await put(0, 0);
    await put(1, 2);
    await put(2, 1);
    await control('actions', 2);
    assert.match(await page.evaluate(() => neo.scene.game.status.text), /No plan fits at Gull Point/);
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
    await screenshot('tide-tables-level-4a-portrait');
    await control('harbors', 1);
    assert.equal(await page.evaluate(() => neo.scene.game.harbor), 1);
    assert.deepEqual(await draft(), [0, 2, 1]);
    await control('actions', 2);
    assert.deepEqual((await state()).counts, { misses: 2, hints: 1 });
    await control('actions', 0);
    assert.equal(await page.evaluate(() => neo.scene.game.harbor), 0);
    await control('actions', 1);
    assert.equal(await page.evaluate(() => neo.scene.game.hintHarbor), 1);
    await control('harbors', 1);
    await put(0, 1);
    await put(1, 3);
    await put(2, 0);
    await control('actions', 2);
    await finished(id);
    assert.deepEqual((await state()).completed, [0, 1, 3]);
    assert.equal(await stickers(), before + 4);
    await back(fourthPage);

    // Level 4, board B at 390x844: capture screenshot and verify Gull Point's single fitting plan completes.
    const fourthBPage = await landOpen(4, 1, 2);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => neo.view.upright);
    await screenshot('tide-tables-level-4b-portrait');
    await put(0, 0);
    await put(1, 2);
    await put(2, 3);
    await control('actions', 2);
    await finished(id);
    assert.equal(await stickers(), before + 5);
    await back(fourthBPage);

    // Level 5, board A at 390x844: last week's plan starts on the board. Checking it unchanged is a miss explained
    // with today's height; a fitting plan that moves all three jobs is a second miss (hint due); hints lead to the
    // two-change swap, then the round finishes.
    const fifthPage = await landOpen(5, 0, 2);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => neo.view.upright);
    assert.deepEqual(await draft(), [3, 2, 0]);
    const counterText = () => page.evaluate(() => neo.scene.game.counter.text);
    assert.equal(await counterText(), 'Changed: 0 of 2');
    await screenshot('tide-tables-level-5a-portrait');
    await control('actions', 2);
    assert.match(await page.evaluate(() => neo.scene.game.status.text), /19:00 is 3\.0 m today/);
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
    await put(0, 2);
    await put(1, 0);
    await put(2, 1);
    assert.deepEqual(await draft(), [2, 0, 1]);
    assert.equal(await counterText(), 'Changed: 3 of 2');
    await control('actions', 2);
    assert.match(await page.evaluate(() => neo.scene.game.status.text), /changes all 3 jobs/);
    assert.deepEqual((await state()).counts, { misses: 2, hints: 1 });
    for (let step = 0; step < 3; step++) {
      const next = (await state()).hint;
      if (!next) break;
      await put(next.job, next.row);
      await control('actions', 1);
    }
    assert.deepEqual(await draft(), [2, 3, 0]);
    assert.equal(await counterText(), 'Changed: 2 of 2');
    await control('actions', 2);
    await finished(id);
    assert.equal(await stickers(), before + 6);
    await back(fifthPage);

    // Level 5, board B: move the boat to 15:30, then the picnic to 19:30, two changes.
    const fifthBPage = await landOpen(5, 1, 2);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => neo.view.upright);
    assert.deepEqual(await draft(), [0, 1, 2]);
    await put(1, 2);
    assert.deepEqual(await draft(), [0, 2, null]);
    await put(2, 3);
    assert.equal(await counterText(), 'Changed: 2 of 2');
    await screenshot('tide-tables-level-5b-portrait');
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    await screenshot('tide-tables-level-5b-landscape');
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await control('actions', 2);
    await finished(id);
    assert.equal(await stickers(), before + 7);
    await back(fifthBPage);
    log(
      "Tide Tables: all five levels from Lantern Lake, two-harbor comparison, last week's plan with the changes counter, occupied-row readout, misses, hint glow, undo, rotation, one sticker per round and return passed",
    );
  }

  return { tideTablesPlay };
}
