import assert from 'node:assert/strict';

// Orbit Garden levels 1–3 on an upright phone: free wrong tosses, one hint, finish and a sticker each.
// ORBIT_LEVELS=3 plays level 3 alone (four buttons, two hoops).
export function createSuite({ page, launch, finished, screenshot }) {
  async function orbitGardenPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          upright: neo.view.upright,
          phase: g.phase,
          garden: g.garden,
          target: g.plan.gardens[g.garden]?.target,
          glowing: g.glowing,
          score: [g.score.misses, g.score.hints],
          flowers: g.flowerSpots.length,
          stickers: kit.store.data.stickers.length,
        };
      });
    const ready = () =>
      page.waitForFunction(() => neo.scene.game?.phase === 'ready', null, { timeout: 15000 });
    const toss = async (name) => {
      await ready();
      const point = await page.evaluate((name) => {
        const { node } = neo.scene.game.buttons.find((b) => b.toss === name);
        const p = node.toGlobal({ x: 0, y: 0 });
        const canvas = document.querySelector('canvas').getBoundingClientRect();
        return { x: p.x + canvas.left, y: p.y + canvas.top };
      }, name);
      await page.touchscreen.tap(point.x, point.y);
      await page.waitForTimeout(150);
    };
    const savedScore = () =>
      page.evaluate(() => {
        const round = kit.store.stats('orbit-garden').history.at(-1);
        return [round.misses, round.hints];
      });

    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    if (process.env.ORBIT_LEVELS === '3') return levelThree();
    await launch('orbit-garden', 1, 'Mia', 'school');
    await page.waitForFunction(() => neo.view.upright === true, null, { timeout: 5000 }).catch(() => {});
    const first = await state();
    assert.equal(first.upright, true);
    await toss('soft');
    assert.equal((await state()).phase, 'flying');
    await toss('hard');
    let s = await state();
    assert.equal(s.flowers, 1, 'the soft toss landed and grew a flower');
    assert.deepEqual(s.score, [0, 0], 'a landing and a leaving are free tries');
    await screenshot('orbit-garden-1-upright');
    await toss('middle');
    await finished('orbit-garden');
    assert.deepEqual(await savedScore(), [0, 0]);
    assert.equal((await state()).stickers, first.stickers + 1);

    await launch('orbit-garden', 2, 'Mia', 'school');
    s = await state();
    // A wrong toss in the first garden: the loop misses the hoop, freely.
    const wrong = ['dip', 'middleDip', 'round'].find((t) => t !== s.target);
    await toss(wrong);
    await ready();
    assert.deepEqual((await state()).score, [0, 0], 'a loop that misses the hoop is free');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.glowing, s.target, 'the hint glows the finishing toss');
    assert.deepEqual(s.score, [0, 1]);
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.deepEqual((await state()).score, [0, 1], 'one hint per garden');
    for (let garden = 0; garden < 3; garden++) {
      await ready();
      s = await state();
      assert.equal(s.garden, garden);
      await toss(s.target);
      if (garden === 1) {
        await page.waitForFunction(() => neo.scene.game.phase === 'cheer', null, { timeout: 15000 });
        await screenshot('orbit-garden-2-upright');
      }
    }
    await finished('orbit-garden');
    assert.deepEqual(await savedScore(), [0, 1]);
    assert.equal((await state()).stickers, first.stickers + 2);
    await levelThree();

    async function levelThree() {
      const before = (await page.evaluate(() => kit.store.data.stickers.length)) ?? 0;
      await launch('orbit-garden', 3, 'Mia', 'school');
      await page.waitForFunction(() => neo.view.upright === true, null, { timeout: 5000 }).catch(() => {});
      const buttons = await page.evaluate(() => neo.scene.game.buttons.map((b) => b.toss));
      assert.deepEqual(
        buttons,
        ['lowDip', 'middleDip', 'highDip', 'round'],
        'four toss buttons in speed order',
      );
      const hoops = await page.evaluate(() => neo.scene.game.plan.gardens.map((g) => g.hoops.length));
      assert.deepEqual(hoops, [2, 2], 'two gardens of two hoops');
      // A free wrong toss: the first button is never the finisher, and it dips inside.
      await toss('lowDip');
      await ready();
      assert.deepEqual((await state()).score, [0, 0], 'a loop that misses a hoop is free');
      await page.evaluate(() => neo.scene.game.askForHint());
      let t = await state();
      assert.equal(t.glowing, t.target, 'the hint glows the toss through both hoops');
      assert.deepEqual(t.score, [0, 1]);
      for (let garden = 0; garden < 2; garden++) {
        await ready();
        t = await state();
        assert.equal(t.garden, garden);
        if (garden === 1) await screenshot('orbit-garden-3-upright');
        await toss(t.target);
      }
      await finished('orbit-garden');
      assert.deepEqual(await savedScore(), [0, 1]);
      assert.equal((await state()).stickers, before + 1);
    }
  }
  return { orbitGardenPlay };
}
