import assert from 'node:assert/strict';

/**
 * Life Story Lab by touch: level 1 slides the ribbon to the chrysalis, looks back, takes one hint to the butterfly and
 * taps the basket (0 misses, 1 hint); level 2 on a phone held upright snaps all four stages, one twice (0/0); level 3 on
 * the same phone taps off every change once, finds the wings on the butterfly, takes Show me for its new shape, then finds
 * both changes of the second pair on the earlier picture (0 misses, 1 hint); level 4, still upright, snaps the
 * grasshopper's three stages, taps off the pair once, finds the wings, takes Show me for its size, taps a wrong card twice
 * (two free nudges), takes Show me for the chrysalis and taps the nymph (0 misses, 2 hints). `LIFE_FROM=4` starts there.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function lifeStoryLabPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('life-story-lab').history.at(-1);
        return [r.misses, r.hints];
      });
    const idle = () =>
      page.waitForFunction(
        () => {
          const g = neo.scene.game;
          return g && g.layout && !g.busy && Math.abs(g.target - g.shown) < 1e-3;
        },
        null,
        { timeout: 15000 },
      );
    /** Drags the handle from where it is to moment `t` along the ribbon, through real touches. */
    const slideTo = async (t) => {
      const path = await page.evaluate((t) => {
        const g = neo.scene.game;
        const r = g.layout.ribbon;
        const at = (u) => g.ribbonHit.toGlobal({ x: r.x0 + (r.x1 - r.x0) * u, y: r.y });
        const a = at(g.shown);
        const b = at(t);
        return kit.line([a.x, a.y], [b.x, b.y], 16);
      }, t);
      await page.evaluate((path) => kit.drag(path, 1, 30), path);
      await idle();
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          t: g.shown,
          stage: g.state.stage,
          reached: [...g.state.reached],
          snaps: [...g.state.snaps.keys()],
          hints: g.state.hints,
          basket: g.button.visible,
        };
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    if (Number(process.env.LIFE_FROM ?? 1) >= 4) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      return levelFour();
    }

    // Level 1: slide to the chrysalis, look back, a hint to the butterfly, then the basket.
    await launch('life-story-lab', 1, 'Mia', 'preschool');
    await idle();
    let s = await state();
    assert.deepEqual([s.stage, s.basket], ['egg', false], 'starts at the egg with no basket');
    await slideTo(0.65);
    s = await state();
    assert.equal(s.stage, 'chrysalis');
    assert.deepEqual(s.reached, ['egg', 'caterpillar', 'chrysalis']);
    assert.equal(s.basket, false, 'no basket before the butterfly');
    await slideTo(0.35);
    s = await state();
    assert.equal(s.stage, 'caterpillar', 'sliding back looks back');
    assert.equal(s.reached.length, 3, 'looking back un-reaches nothing');
    await page.evaluate(() => neo.scene.game.askForHint());
    await idle();
    s = await state();
    assert.deepEqual(
      [s.stage, s.hints, s.basket],
      ['butterfly', 1, true],
      'the hint glides to the butterfly',
    );
    await screenshot('life-story-lab-1-butterfly');
    await page.evaluate(() => kit.tapOn(neo.scene.game.button));
    await finished('life-story-lab');
    assert.deepEqual(await score(), [0, 1], 'level 1 saved 0 misses, 1 hint');

    // Level 2 on a phone held upright: a snapshot of each stage, the caterpillar twice.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('life-story-lab', 2, 'Mia', 'preschool');
    await idle();
    const snap = () => page.evaluate(() => kit.tapOn(neo.scene.game.button));
    await snap();
    for (const t of [0.25, 0.5, 0.7, 0.95]) {
      await slideTo(t);
      await snap();
      await page.waitForTimeout(150);
    }
    // The caterpillar was snapped at 0.25 and again at 0.5: one slot, the later picture.
    s = await state();
    assert.deepEqual(s.snaps.sort(), ['butterfly', 'caterpillar', 'chrysalis', 'egg']);
    await screenshot('life-story-lab-2-strip');
    await finished('life-story-lab');
    assert.deepEqual(await score(), [0, 0], 'level 2 saved 0 misses, 0 hints');

    // Level 3, still upright: what changed?
    await launch('life-story-lab', 3, 'Mia', 'school');
    await idle();
    /** Taps frame `f` (0 before, 1 after) at a point in its own 360 × 300 units. */
    const tapFrame = (f, x, y) =>
      page.evaluate(
        ([f, x, y]) => {
          const p = neo.scene.game.frames[f].toGlobal({ x, y });
          kit.tap(p.x, p.y);
        },
        [f, x, y],
      );
    const look = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          pair: g.state.pair.id,
          index: g.state.pairIndex,
          found: [...g.state.found],
          hints: g.state.hints,
        };
      });
    let c = await look();
    assert.deepEqual(
      [c.pair, c.found],
      ['caterpillar-butterfly', []],
      'the first pair is caterpillar → butterfly',
    );
    await tapFrame(1, -150, 135);
    await page.waitForTimeout(250);
    c = await look();
    assert.deepEqual([c.found, c.hints], [[], 0], 'a tap on nothing that changed counts nothing');
    await tapFrame(1, -121, -20);
    await page.waitForTimeout(250);
    c = await look();
    assert.deepEqual(c.found, ['wings'], 'the wings on the butterfly');
    await screenshot('life-story-lab-3-wings');
    await page.evaluate(() => kit.tapOn(neo.scene.game.button));
    await page.waitForFunction(() => neo.scene.game.state.pairIndex === 1 && !neo.scene.game.busy, null, {
      timeout: 15000,
    });
    c = await look();
    assert.equal(c.hints, 1, 'Show me counted one hint');
    assert.notEqual(c.pair, 'caterpillar-butterfly');
    const boxes = await page.evaluate(() => neo.scene.game.state.pair.changes.map((ch) => ch.boxes[0]));
    for (const [x0, y0, x1, y1] of boxes) {
      await tapFrame(0, (x0 + x1) / 2, (y0 + y1) / 2);
      await page.waitForTimeout(250);
    }
    await finished('life-story-lab');
    assert.deepEqual(await score(), [0, 1], 'level 3 saved 0 misses, 1 hint');
    await levelFour();

    // Level 4: the grasshopper's three stages, nymph → adult, then the butterfly's and grasshopper's rows.
    async function levelFour() {
      await launch('life-story-lab', 4, 'Mia', 'school');
      await idle();
      const tapIn = (f, x, y) =>
        page.evaluate(
          ([f, x, y]) => {
            const p = neo.scene.game.frames[f].toGlobal({ x, y });
            kit.tap(p.x, p.y);
          },
          [f, x, y],
        );
      const phase = () => page.evaluate(() => neo.scene.game.state.phase);
      const calm = (want) =>
        page.waitForFunction((want) => neo.scene.game.state.phase === want && !neo.scene.game.busy, want, {
          timeout: 15000,
        });
      assert.equal(await phase(), 'ribbon');
      for (const t of [0.1, 0.46, 0.88]) {
        if (t > 0.1) await slideTo(t);
        if (t === 0.46) await screenshot('life-story-lab-4-nymph');
        await page.evaluate(() => kit.tapOn(neo.scene.game.button));
        await page.waitForTimeout(150);
      }
      const snaps = await page.evaluate(() => [...neo.scene.game.state.snaps.keys()]);
      assert.deepEqual(snaps.sort(), ['adult', 'egg', 'nymph'], 'three snapshots: egg, nymph, adult');
      await calm('comparePair');
      await tapIn(1, 150, -130);
      await page.waitForTimeout(250);
      await tapIn(1, -40, -90);
      await page.waitForTimeout(250);
      let found = await page.evaluate(() => [...neo.scene.game.state.found]);
      assert.deepEqual(found, ['wings'], 'the wings on the adult, after a tap on nothing');
      await screenshot('life-story-lab-4-pair');
      await page.evaluate(() => kit.tapOn(neo.scene.game.button));
      await calm('compareStrips');
      const tapCard = (species, stage) =>
        page.evaluate(
          ([species, stage]) => {
            const c = neo.scene.game.cards.find((c) => c.card.species === species && c.card.stage === stage);
            kit.tapOn(c.view);
          },
          [species, stage],
        );
      await tapCard('monarch', 'butterfly');
      await page.waitForTimeout(300);
      await tapCard('hopper', 'egg');
      await page.waitForTimeout(300);
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.state.stripStep, neo.scene.game.state.hints]),
        [0, 1],
        'wrong cards only nudge',
      );
      await screenshot('life-story-lab-4-rows');
      await page.evaluate(() => kit.tapOn(neo.scene.game.button));
      await page.waitForFunction(() => neo.scene.game.state.stripStep === 1 && !neo.scene.game.busy, null, {
        timeout: 15000,
      });
      await tapCard('hopper', 'nymph');
      await finished('life-story-lab');
      assert.deepEqual(await score(), [0, 2], 'level 4 saved 0 misses, 2 hints');
    }
  }
  return { lifeStoryLabPlay };
}
