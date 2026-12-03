import assert from 'node:assert/strict';

/**
 * Rainbreak by touch: level 1 with a free preview rain, the wrong helpers on the circles (one miss), a shown hint, then
 * the next moves to a clear path; level 3 on a phone held upright: FAN spends the only A, it comes back, and the round
 * clears with NET and DAM (no miss, no hint). Grown-up: level 4 with the right helpers at the wrong heights (the bottom
 * path stays dry, the bridge does not: one miss) and a hint, then level 6 upright played clean.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function rainbreakPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () =>
      page.waitForFunction(() => !neo.scene.game?.state.busy || neo.scene.game.state.finished, null, {
        timeout: 20000,
      });
    const tapNode = async (what, i = 0) => {
      await ready();
      await page.evaluate(
        ([what, i]) => {
          const g = neo.scene.game;
          kit.tapOn(what === 'cloud' ? g.cloud : g[what][i]);
        },
        [what, i],
      );
      await page.waitForTimeout(250);
    };
    /** Taps a free rack tile for each letter. */
    const spell = async (word) => {
      for (const ch of word) {
        const t = await page.evaluate(
          (ch) =>
            neo.scene.game.round.plan.rack.findIndex((l, t) => l === ch && neo.scene.game.round.free(t)),
          ch,
        );
        assert.ok(t >= 0, `a free ${ch} for ${word}`);
        await tapNode('tiles', t);
      }
    };
    const circleFor = (s, threat) => s.spots.findIndex((lane) => s.lanes[lane] === threat);
    /** Follows the round's own next moves (as the hint would) until the path clears. */
    const playOut = async () => {
      for (let k = 0; k < 40; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        const m = s.next;
        if ('tile' in m) await tapNode('tiles', m.tile);
        else if ('word' in m) await tapNode('wordSlots', m.word);
        else if ('held' in m) await tapNode('wordSlots', 1);
        else if ('spot' in m) await tapNode('spots', m.spot);
        else if ('placed' in m) await tapNode('spots', m.placed);
        else await tapNode('cloud');
      }
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('rainbreak').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: water and leaves.
    await launch('rainbreak', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    await tapNode('cloud');
    await ready();
    assert.equal((await state()).misses, 0, 'a rain with empty circles is a free look');
    await spell('NET');
    s = await state();
    assert.equal(s.held, 'net', 'three letters make a helper');
    await tapNode('spots', circleFor(s, 'water'));
    await spell('DAM');
    await tapNode('spots', circleFor(s, 'leaves'));
    s = await state();
    assert.deepEqual(s.placed.filter(Boolean).sort(), ['dam', 'net']);
    await tapNode('cloud');
    await ready();
    assert.equal((await state()).misses, 1, 'a full rain that floods the path is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Show a hint counts one');
    await screenshot('rainbreak-1-hint');
    await playOut();
    await finished('rainbreak');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright: only one A.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('rainbreak', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    await spell('FAN');
    s = await state();
    await tapNode('spots', circleFor(s, 'leaves'));
    const noA = await page.evaluate(() =>
      neo.scene.game.round.plan.rack.every((l, t) => l !== 'A' || !neo.scene.game.round.free(t)),
    );
    assert.ok(noA, 'the fan spent the only A');
    await screenshot('rainbreak-3-one-a');
    await playOut();
    await finished('rainbreak');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');

    // Grown-up level 4, sideways: the bridge crosses the stream, so the dam belongs up high.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(600);
    await launch('rainbreak', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.equal(s.rows.length, 3);
    const water = s.lanes.indexOf('water');
    const high = s.spots.findIndex((lane, i) => lane === water && s.rows[i] === 'high');
    const low = s.spots.findIndex((lane, i) => lane === water && s.rows[i] === 'low');
    const other = [0, 1, 2].find((i) => i !== high && i !== low);
    // FAN up high and DAM down low: the bottom path stays dry, the bridge gets wet.
    await spell('FAN');
    await tapNode('spots', high);
    await spell('DAM');
    await tapNode('spots', low);
    await spell('NET');
    await tapNode('spots', other);
    await tapNode('cloud');
    await ready();
    s = await state();
    assert.equal(s.misses, 1, 'a full rain that wets the bridge is one miss');
    assert.equal(s.finished, false);
    await screenshot('rainbreak-4-bridge-wet');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    await playOut();
    await finished('rainbreak');
    assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');

    // Grown-up level 6 on a phone held upright: two leaf lanes under the bridge.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('rainbreak', 6, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 6);
    await screenshot('rainbreak-6-upright');
    await playOut();
    await finished('rainbreak');
    assert.deepEqual(await score(), [0, 0], 'level 6 saved no miss, no hint');
  }
  return { rainbreakPlay };
}
