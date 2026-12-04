import assert from 'node:assert/strict';

/**
 * Pack & Unpack by touch: level 1 with UN on an empty stop (free), Go with a stop left empty (free), PACK at the friend
 * (the cart stops there: one miss), a shown hint, then the round's own next moves to the delivered trip; level 3 on a
 * phone held upright: no card on the bridge, so the loose goods fall off (free), then the round's own next moves (REPACK
 * at the bridge) to delivery (no miss, no hint); level 4 (grown-up, upright): Go with no numbers (free), the stops
 * numbered in reading order (two taps each; the trip stops: one miss), a shown hint, then the hint's taps to delivery.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function packUnpackPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () =>
      page.waitForFunction(() => !neo.scene.game?.state.busy || neo.scene.game.state.finished, null, {
        timeout: 30000,
      });
    const tapNode = async (m) => {
      await ready();
      await page.evaluate((m) => {
        const g = neo.scene.game;
        const n =
          'stamp' in m
            ? g.stampBtns[g.round.plan.stamps.indexOf(m.stamp)]
            : 'slot' in m
              ? g.slots[m.slot]
              : g.goBtn;
        kit.tapOn(n);
      }, m);
      await page.waitForTimeout(200);
    };
    /** Follows the round's own next moves (as the hint would) until the trip delivers. */
    const playOut = async () => {
      for (let k = 0; k < 60; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        await tapNode(s.next);
      }
      throw new Error('the goods were never delivered');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('pack-unpack').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: two stops, PACK and UN.
    await launch('pack-unpack', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    assert.equal(s.stops.length, 2);
    assert.deepEqual(s.answer, ['PACK', 'UNPACK']);
    await tapNode({ stamp: 'UN' });
    await tapNode({ slot: 0 });
    s = await state();
    assert.deepEqual(s.cards, [null, null], 'a word part on an empty stop is not placed');
    await tapNode({ stamp: 'PACK' });
    await tapNode({ slot: 0 });
    await tapNode({ go: true });
    await ready();
    s = await state();
    assert.equal(s.trips, 1);
    assert.equal(s.misses, 0, 'a trip that stops at a stop with no card is free');
    await tapNode({ slot: s.wrong });
    s = await state();
    assert.deepEqual(s.cards, ['PACK', 'PACK']);
    await screenshot('pack-unpack-1-pack-pack');
    await tapNode({ go: true });
    await ready();
    s = await state();
    assert.equal(s.misses, 1, 'PACK at the friend stops the cart: one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Show a hint counts one');
    assert.deepEqual(s.next, { stamp: 'UN' }, 'the hint points at UN');
    await playOut();
    await finished('pack-unpack');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('pack-unpack', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    assert.deepEqual(s.stamps, ['PACK', 'UN', 'RE']);
    await screenshot('pack-unpack-3-start-phone');
    const bridge = s.stops.indexOf('bridge');
    assert.equal(s.answer[bridge], 'REPACK');
    // Every card but the bridge's.
    for (let i = 0; i < s.stops.length; i++) {
      if (i === bridge) continue;
      // A stamp already in hand is not tapped again (that would put it down).
      if ((await state()).stamp !== 'PACK') await tapNode({ stamp: 'PACK' });
      await tapNode({ slot: i });
      if (s.answer[i] === 'UNPACK') {
        await tapNode({ stamp: 'UN' });
        await tapNode({ slot: i });
      }
    }
    s = await state();
    assert.ok(
      s.cards.every((c, i) => (i === bridge ? c === null : c === s.answer[i])),
      'every stop but the bridge has its card: ' + JSON.stringify(s.cards),
    );
    await tapNode({ go: true });
    await page.waitForTimeout(2500);
    await screenshot('pack-unpack-3-trip-phone');
    await ready();
    s = await state();
    assert.equal(s.misses, 0, 'goods falling off at a bridge with no card are free');
    await playOut();
    await finished('pack-unpack');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('pack-unpack').history.length), 2);

    // Level 4, Which way round: the grown-up rung, still upright.
    await launch('pack-unpack', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.deepEqual(
      s.stops,
      ['orchard', 'market', 'bear', 'cat', 'dog', 'bench'],
      'the authored board first',
    );
    assert.equal(s.answers, 14);
    const tapRoute = async (m) => {
      await ready();
      await page.evaluate((m) => {
        const g = neo.scene.game;
        kit.tapOn('tile' in m ? g.tiles[m.tile] : g.goBtn);
      }, m);
      await page.waitForTimeout(200);
    };
    await tapRoute({ go: true });
    s = await state();
    assert.equal(s.trips + s.misses, 0, 'Go with no numbers is free');
    for (const i of s.wrongOrder) {
      await tapRoute({ tile: i });
      await tapRoute({ tile: i });
    }
    s = await state();
    assert.deepEqual(s.order, [0, 1, 2, 3, 4, 5], 'each tile numbers on its second tap');
    await screenshot('pack-unpack-4-numbered-phone');
    await tapRoute({ go: true });
    await page.waitForTimeout(2500);
    await screenshot('pack-unpack-4-trip-phone');
    await ready();
    s = await state();
    assert.equal(s.misses, 1, 'reading order stops the cart: one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Show a hint counts one');
    for (let k = 0; k < 40; k++) {
      await ready();
      s = await state();
      if (s.finished) break;
      await tapRoute(s.next);
    }
    await finished('pack-unpack');
    assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');
  }
  return { packUnpackPlay };
}
