import assert from 'node:assert/strict';

/**
 * Word Stack by touch: level 1 with a non-word (free), a short word that tips at Go (one miss), a shown hint, then the
 * round's own next moves across; level 3 on a phone held upright: the round's own next moves to a bridge that holds
 * (no miss, no hint).
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function wordStackPlay() {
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
          kit.tapOn(
            what === 'go' ? g.goBtn : what === 'back' ? g.backBtn : what === 'make' ? g.makeBtn : g.tiles[i],
          );
        },
        [what, i],
      );
      await page.waitForTimeout(200);
    };
    const tapMove = async (m) => {
      if ('tile' in m) await tapNode('tile', m.tile);
      else if ('make' in m) await tapNode('make');
      else if ('back' in m) await tapNode('back');
      else await tapNode('go');
    };
    /** Spells a word from the rack's free tiles. */
    const spell = async (word) => {
      for (const ch of word) {
        const i = await page.evaluate((ch) => {
          const r = neo.scene.game.round;
          return [...r.rack].findIndex((c, k) => c === ch && r.free(k));
        }, ch);
        assert.ok(i >= 0, `a free ${ch}`);
        await tapNode('tile', i);
      }
    };
    /** Follows the round's own next moves (as the hint would) until the frog crosses. */
    const playOut = async () => {
      for (let k = 0; k < 60; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        await tapMove(s.next);
      }
      throw new Error('the frog never crossed');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('word-stack').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: one gap.
    await launch('word-stack', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    await tapNode('go');
    assert.equal((await state()).misses, 0, 'Go with no blocks only nudges');
    // Three rack letters that are not a word: free, and they stay in the tray.
    const junk = s.rack.slice(1, 3) + s.rack[0];
    await spell(junk);
    await tapNode('make');
    s = await state();
    assert.equal(s.tray, junk);
    assert.deepEqual(s.words, [], 'a non-word makes no block');
    for (let i = 0; i < 3; i++) await tapNode('back');
    assert.equal((await state()).tray, '', 'the back arrow gives the letters back');
    // A short word that tips: one miss, and its letters come back.
    assert.ok(s.wrong, 'a word too short to span the gap');
    await spell(s.wrong);
    await tapNode('make');
    assert.deepEqual((await state()).words, [s.wrong]);
    await screenshot('word-stack-1-short-block');
    await tapNode('go');
    await ready();
    s = await state();
    assert.equal(s.misses, 1, 'a block that tips is one miss');
    assert.deepEqual(s.words, [], 'and comes back');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    await playOut();
    await finished('word-stack');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright: two posts.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('word-stack', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    assert.equal(s.posts.length, 2);
    await screenshot('word-stack-3-start-phone');
    let shot = false;
    for (let k = 0; k < 60; k++) {
      await ready();
      const now = await state();
      if (now.finished) break;
      if (!shot && now.next && 'go' in now.next) {
        shot = true;
        await screenshot('word-stack-3-bridge-phone');
      }
      await tapMove(now.next);
    }
    assert.ok(shot, 'the bridge was built before Go');
    await finished('word-stack');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('word-stack').history.length), 2);
  }
  return { wordStackPlay };
}
