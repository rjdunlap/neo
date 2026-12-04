import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  const id = 'row-together';
  const upright = { width: 390, height: 844 };
  const waitForTrip = (index) =>
    page.waitForFunction((i) => neo.scene.game.tripIndex === i && neo.scene.game.phase === 'rowing', index, {
      timeout: 18000,
    });
  const padTap = async (side) => {
    const at = await page.evaluate((side) => {
      const { x, y } = neo.scene.game.pads[side].toGlobal({ x: 0, y: 0 });
      return { x, y };
    }, side);
    await page.touchscreen.tap(at.x, at.y);
  };
  const berth = () => page.evaluate(() => neo.scene.game.trip.berth);
  const stickers = () =>
    page.evaluate((key) => kit.store.data.stickers.filter((s) => s.game === key).length, id);
  const round = () =>
    page.evaluate((key) => {
      const { misses, hints, level } = kit.store.stats(key).history.at(-1);
      return { misses, hints, level };
    }, id);

  async function rowTogetherPlay() {
    await page.setViewportSize(upright);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.coplayHints = false;
    });
    const before = await stickers();

    await launch(id, 1);
    await waitForTrip(0);
    assert.equal(await page.evaluate(() => neo.view.upright), true);
    // Tap an empty patch away from both the drawn river and raft.
    await page.waitForTimeout(450);
    await page.touchscreen.tap(350, 580);
    await page.waitForFunction(() => neo.scene.game.state.rowed, null, { timeout: 2000 });
    assert.equal(await page.evaluate(() => neo.scene.game.state.heading), 0);
    await waitForTrip(1);
    assert.equal(await page.evaluate(() => neo.scene.game.state.rowed), false);
    await finished(id); // Watch the current finish the second trip.
    assert.deepEqual(await round(), { level: 1, misses: 0, hints: 0 });
    assert.equal(await stickers(), before + 1);

    await launch(id, 2, 'Mia', 'toddler');
    await waitForTrip(0);
    await page.waitForTimeout(450);
    await padTap('left');
    await padTap('right');
    await page.waitForFunction(() => neo.scene.game.note === 2);
    assert.equal(await page.evaluate(() => neo.scene.game.state.heading), 0);
    await page.waitForFunction(() => neo.scene.game.state.petActive);
    await padTap('right');
    await page.waitForFunction(() => neo.scene.game.note === 4);
    assert.equal(await page.evaluate(() => neo.scene.game.state.heading), 0);
    await waitForTrip(1);
    await finished(id);
    assert.deepEqual(await round(), { level: 2, misses: 0, hints: 0 });
    assert.equal(await stickers(), before + 2);

    await launch(id, 3);
    await waitForTrip(0);
    await page.waitForTimeout(450);
    for (let i = 0; i < 2; i++) {
      // The oar at the jetty's side turns away. One touch is sufficient to count this assisted docking.
      await padTap(await berth());
      await page.waitForFunction(() => neo.scene.game.state.phase === 'drifting', null, { timeout: 12000 });
      assert.equal(await page.evaluate(() => neo.scene.game.score.misses), i + 1);
      await waitForTrip(i + 1);
    }
    const help = await page.evaluate(() => {
      const g = neo.scene.game;
      return { side: g.glowSide, visible: g.glow.visible, hints: g.score.hints, misses: g.score.misses };
    });
    assert.deepEqual(help, {
      side: (await berth()) === 'right' ? 'left' : 'right',
      visible: true,
      hints: 1,
      misses: 2,
    });
    await screenshot('row-together-portrait');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => !neo.view.upright);
    for (let i = 0; i < 2; i++) {
      const side = (await berth()) === 'right' ? 'left' : 'right';
      for (let j = 0; j < 5; j++) {
        await padTap(side);
        await page.waitForTimeout(690);
      }
      await page.waitForFunction(() => neo.scene.game.phase === 'delivered', null, { timeout: 12000 });
      assert.equal(await page.evaluate(() => neo.scene.game.state.direct), true);
      if (i === 0) await waitForTrip(3);
    }
    await finished(id);
    assert.deepEqual(await round(), { level: 3, misses: 2, hints: 2 });
    assert.equal(await stickers(), before + 3);
    log(
      'Row Together: free watching, both oars, pet fallback, two misses and two glows, rotation and three stickers',
    );
  }
  return { rowTogetherPlay };
}
