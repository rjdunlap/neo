import assert from 'node:assert/strict';

/**
 * Word Kitchen by touch: level 1 with a letter before an order (free), a letter neither food needs (one miss), MILE spelled
 * for LIME (a find, free) and one swap making LIME, the back arrow taking LIME apart (free), a shown hint, then the round's
 * own next moves to the served order; level 3 on a phone held upright: the order the letters cannot make chosen first,
 * stuck after its first food (free), then the round's own next moves to the other order (no miss, no hint); level 4
 * (grown-up) on the phone: the first order's listed second food strands the other order (free), the back arrow takes it
 * apart, and the round's own next moves serve both orders (no miss, no hint).
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function wordKitchenPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () =>
      page.waitForFunction(() => !neo.scene.game?.state.busy || neo.scene.game.state.finished, null, {
        timeout: 20000,
      });
    const tapNode = async (m) => {
      await ready();
      await page.evaluate((m) => {
        const g = neo.scene.game;
        const n =
          'order' in m
            ? g.cards[m.order]
            : 'tile' in m
              ? g.tiles[m.tile]
              : 'tray' in m
                ? g.slots[m.tray]
                : g.backBtn;
        kit.tapOn(n);
      }, m);
      await page.waitForTimeout(200);
    };
    const spell = async (word) => {
      for (const letter of word) {
        const i = await page.evaluate((letter) => {
          const r = neo.scene.game.round;
          return r.rack.findIndex((l, j) => l === letter && !r.used(j));
        }, letter);
        assert.ok(i >= 0, `a free ${letter} on the rack`);
        await tapNode({ tile: i });
      }
    };
    /** Follows the round's own next moves (as the hint would) until the order is served. */
    const playOut = async () => {
      for (let k = 0; k < 80; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        await tapNode(s.next);
      }
      throw new Error('the order was never served');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('word-kitchen').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: launched until the LIME board comes up (two boards a level).
    let s;
    for (let tries = 0; tries < 12; tries++) {
      await launch('word-kitchen', 1, 'Mia', 'school');
      s = await state();
      if (s.orders.some((o) => o.includes('LIME'))) break;
    }
    assert.equal(s.level, 1);
    assert.ok(
      s.orders.some((o) => o.includes('LIME')),
      'the LIME board came up',
    );
    assert.deepEqual(s.servable, [true, true], 'level 1 can make either order');
    await tapNode({ tile: 0 });
    assert.equal((await state()).misses, 0, 'a letter before an order is free');
    const lime = s.orders.findIndex((o) => o.includes('LIME'));
    await tapNode({ order: lime });
    s = await state();
    assert.equal(s.chosen, lime);
    assert.ok(s.wrong !== null, 'a letter neither food needs');
    await tapNode({ tile: s.wrong });
    s = await state();
    assert.equal(s.misses, 1, 'a letter neither food needs is one miss');
    assert.equal(s.spelled, '', 'and stays on the rack');
    await spell('MILE');
    s = await state();
    assert.equal(s.spelled, 'MILE');
    assert.deepEqual(s.found, ['MILE'], 'MILE is a find');
    await screenshot('word-kitchen-1-mile');
    await tapNode({ tray: 0 });
    assert.equal((await state()).lifted, 0, 'the first tray tap lifts M');
    await tapNode({ tray: 2 });
    s = await state();
    assert.deepEqual(s.made, ['LIME'], 'swapping M and L makes LIME');
    assert.equal(s.spelled, '');
    await tapNode({ back: true });
    s = await state();
    assert.deepEqual(s.made, [], 'the back arrow takes LIME apart');
    assert.equal(s.misses, 1, 'finding, swapping and undoing are free');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    await playOut();
    await finished('word-kitchen');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('word-kitchen', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    await screenshot('word-kitchen-3-start-phone');
    const bad = s.servable.indexOf(false);
    assert.ok(bad >= 0, 'level 3 has an order the letters cannot make');
    await tapNode({ order: bad });
    const first = s.orders[bad].split('+')[0];
    await spell(first);
    s = await state();
    assert.deepEqual(s.made, [first], `${first} is made`);
    assert.deepEqual(s.next, { order: 1 - bad }, 'the next move is the other order');
    await screenshot('word-kitchen-3-stuck-phone');
    await playOut();
    await finished('word-kitchen');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('word-kitchen').history.length), 2);

    // Level 4 (grown-up) on the phone: both orders from one rack. Each order's listed second food takes a letter the
    // other order needs, so making it is stuck (free); the back arrow takes it apart and the next moves use the swaps.
    await launch('word-kitchen', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.ok(s.both && s.swaps.length === 2, 'two orders, each with a swap');
    await screenshot('word-kitchen-4-start-phone');
    await tapNode({ order: 0 });
    const [food, trap] = s.orders[0].split('+');
    await spell(food);
    await spell(trap);
    s = await state();
    assert.deepEqual(s.made, [food, trap], `${food} and ${trap} are made`);
    assert.deepEqual(s.plated, [true, false], 'the first order is plated');
    assert.equal(s.chosen, 1, 'and the counter moves to the other order');
    assert.deepEqual(s.next, { back: true }, 'but too few letters are left, so the hint takes food back');
    assert.equal(s.misses, 0, 'a stranding food is free');
    await screenshot('word-kitchen-4-stuck-phone');
    await tapNode({ back: true });
    s = await state();
    assert.deepEqual(s.made, [food], `the back arrow takes ${trap} apart`);
    assert.equal(s.chosen, 0, 'and goes back to its order');
    let plated = false;
    for (let k = 0; k < 80; k++) {
      await ready();
      const now = await state();
      if (now.finished) break;
      if (!plated && now.plated[0] && !now.plated[1] && now.made.length === 3) {
        plated = true;
        await screenshot('word-kitchen-4-plated-phone');
      }
      await tapNode(now.next);
    }
    assert.ok(plated, 'one order was plated before the other was finished');
    await finished('word-kitchen');
    assert.deepEqual(await score(), [0, 0], 'level 4 saved no miss, no hint');
  }
  return { wordKitchenPlay };
}
