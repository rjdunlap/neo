import assert from 'node:assert/strict';

/**
 * Word Hop by touch: level 1 with a tap on a word that changes two letters (one miss), a valid hop off the shortest way
 * and Jump onto it (free), a shown hint, then the round's own next moves to the friend; level 3 on a phone held upright:
 * the planned hops to the rest ledge, the next part, then the friend (no miss, no hint); the grown-up rung upright:
 * level 4 with a wrong tap, the longer way's first hop kept by a hint, and the friend reached one hop over the shortest;
 * level 6 in the fewest hops through both parts.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function wordHopPlay() {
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
          kit.tapOn(what === 'jump' ? g.jumpBtn : what === 'back' ? g.backBtn : g.spots[i]);
        },
        [what, i],
      );
      await page.waitForTimeout(250);
    };
    const tapMove = async (m) => {
      if ('spot' in m) await tapNode('spot', m.spot);
      else if ('back' in m) await tapNode('back');
      else await tapNode('jump');
    };
    /** Follows the round's own next moves (as the hint would) until the frog reaches its friend. */
    const playOut = async (onPart) => {
      for (let k = 0; k < 40; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (onPart) await onPart(s);
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        await tapMove(s.next);
      }
      throw new Error('the frog never reached its friend');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('word-hop').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: the next hops are shown.
    await launch('word-hop', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    await tapNode('jump');
    assert.equal((await state()).misses, 0, 'Jump with nothing planned only nudges');
    assert.ok(s.wrong !== null, 'a platform two letters away');
    await tapNode('spot', s.wrong);
    s = await state();
    assert.equal(s.misses, 1, 'a word that changes two letters is one miss');
    assert.deepEqual(s.route, [], 'and is not planned');
    // A valid hop off the shortest way, and Jump onto it: free.
    const off = await page.evaluate(() => {
      const r = neo.scene.game.round;
      const best = r.nextMove().spot;
      return r.reachable().find((j) => j !== best);
    });
    assert.ok(off !== undefined, 'a second one-letter hop to try');
    await tapNode('spot', off);
    assert.equal((await state()).route.length, 1, 'a one-letter hop is planned');
    await screenshot('word-hop-1-planned');
    await tapNode('jump');
    await ready();
    s = await state();
    assert.equal(s.route.length, 0);
    assert.equal(s.misses, 1, 'hopping off the shortest way is free');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    await playOut();
    await finished('word-hop');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright: two parts with a rest ledge.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('word-hop', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    assert.equal(s.parts, 2);
    await screenshot('word-hop-3-start-phone');
    let shotLedge = false;
    await playOut(async (now) => {
      if (now.part === 1 && !shotLedge) {
        shotLedge = true;
        assert.equal(now.frog, s.words.at(-1), 'the next part starts on the rest ledge');
        await screenshot('word-hop-3-ledge-phone');
      }
    });
    assert.ok(shotLedge, 'the climb went through the rest ledge');
    await finished('word-hop');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('word-hop').history.length), 2);

    // The grown-up rung, upright: level 4 has two ways up, one shorter.
    await launch('word-hop', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.ok(s.wrong !== null, 'a platform two letters away');
    await tapNode('spot', s.wrong);
    assert.equal((await state()).misses, 1, 'a word that changes two letters is one miss');
    // The first hop of the longer way: every first hop reaches the friend, so the hint carries on from it.
    const longer = await page.evaluate(() => {
      const r = neo.scene.game.round;
      const best = r.nextMove().spot;
      return r.reachable().find((j) => j !== best);
    });
    await tapNode('spot', longer);
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Show a hint counts one');
    assert.ok(s.next && 'spot' in s.next, 'the hint goes on from the longer way rather than taking it back');
    await screenshot('word-hop-4-longer-phone');
    await playOut();
    s = await state();
    assert.equal(s.hops, s.shortest + 1, 'the longer way took one hop more than the shortest');
    await finished('word-hop');
    assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');

    // Level 6: two parts, each climbed the shortest way.
    await launch('word-hop', 6, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.parts, 2);
    await playOut();
    s = await state();
    assert.equal(s.hops, s.shortest, 'the fewest hops through both parts');
    await screenshot('word-hop-6-friend-phone');
    await finished('word-hop');
    assert.deepEqual(await score(), [0, 0], 'level 6 saved no miss, no hint');
  }
  return { wordHopPlay };
}
