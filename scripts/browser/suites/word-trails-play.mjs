import assert from 'node:assert/strict';

/**
 * Word Trails by touch: level 1 with a third rack letter refused until a map letter is in the word, crossings that lay fine
 * but do not reach until no word is left (the walk then counts one miss), a shown hint, then the round's own next moves
 * (the back arrow first) to the friend; level 3 on a phone held upright: up through the trail, across the new word, Go
 * (no miss, no hint). Grown-up: level 6 upright played clean to both friends, then level 4 sideways with the trap word (it
 * reaches one friend and spends a letter the other needs: the walk counts one miss), a hint, and the back arrow first.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function wordTrailsPlay() {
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
          const n =
            what === 'go' ? g.go : what === 'undo' ? g.undo : what === 'cells' ? g.cells.get(i) : g[what][i];
          kit.tapOn(n);
        },
        [what, i],
      );
      await page.waitForTimeout(250);
    };
    const freeTile = (ch) =>
      page.evaluate(
        (ch) => neo.scene.game.round.plan.rack.findIndex((l, t) => l === ch && neo.scene.game.round.free(t)),
        ch,
      );
    /** Spells a word with its map letter tapped in place. */
    const spell = async (word, cell, at) => {
      for (let i = 0; i < word.length; i++) {
        if (i === at) {
          await tapNode('cells', `${cell[0]},${cell[1]}`);
          continue;
        }
        const t = await freeTile(word[i]);
        assert.ok(t >= 0, `a free ${word[i]} for ${word}`);
        await tapNode('tiles', t);
      }
    };
    /** Follows the round's own next moves (as the hint would) until the frog reaches its friend. */
    const playOut = async () => {
      for (let k = 0; k < 30; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        const m = s.next;
        if ('tile' in m) await tapNode('tiles', m.tile);
        else if ('cell' in m) await tapNode('cells', `${m.cell[0]},${m.cell[1]}`);
        else if ('word' in m) await tapNode('wordSlots', m.word);
        else if ('undo' in m) await tapNode('undo');
        else await tapNode('go');
      }
      throw new Error('the trail never reached the friend');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('word-trails').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: one crossing to the friend.
    await launch('word-trails', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    for (const t of [0, 1, 2]) await tapNode('tiles', t);
    s = await state();
    assert.equal(s.line.length, 2, 'the third letter waits for a letter on the map');
    await tapNode('wordSlots', 0);
    assert.equal((await state()).line, '', 'tapping the word line gives the letters back');
    // Lay crossings that do not reach until no word is left; each walk before that is free.
    let laid = 0;
    for (let d = (await state()).decoy; d; d = (await state()).decoy) {
      await spell(d.word, d.cell, d.at);
      laid++;
      if ((await state()).decoy) {
        await tapNode('go');
        await ready();
        assert.equal((await state()).misses, 0, 'a short walk with a word still to lay is free');
      }
    }
    assert.ok(laid >= 1, 'a crossing that does not reach was laid');
    await screenshot('word-trails-1-short');
    await tapNode('go');
    await ready();
    s = await state();
    assert.equal(s.misses, 1, 'a short walk with no word left to lay is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    assert.ok('undo' in (await state()).next, 'the hint starts with the back arrow');
    await playOut();
    await finished('word-trails');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright: two crossings.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('word-trails', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    await screenshot('word-trails-3-start-phone');
    for (let k = 0; k < 4; k++) {
      const m = (await state()).next;
      if ('tile' in m) await tapNode('tiles', m.tile);
      else if ('cell' in m) await tapNode('cells', `${m.cell[0]},${m.cell[1]}`);
    }
    s = await state();
    assert.equal(s.laid.length, 1, 'the first word is up through the trail');
    await screenshot('word-trails-3-first-word-phone');
    await playOut();
    await finished('word-trails');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    s = await page.evaluate(() => kit.store.stats('word-trails').history.length);
    assert.equal(s, 2);

    // Grown-up level 6 on a phone held upright: two friends, four words.
    await launch('word-trails', 6, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 6);
    assert.equal(s.friends.length, 2);
    await screenshot('word-trails-6-start-phone');
    await playOut();
    await finished('word-trails');
    assert.deepEqual(await score(), [0, 0], 'level 6 saved no miss, no hint');

    // Grown-up level 4 sideways: the trap word reaches one friend and spends a letter the other needs.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(600);
    await launch('word-trails', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    const trap = s.decoy;
    await spell(trap.word, trap.cell, trap.at);
    s = await state();
    assert.equal(s.laid.length, 1, `${trap.word} was laid`);
    assert.ok('undo' in s.next, `after ${trap.word} the next move is the back arrow`);
    for (let d = s.decoy; d; d = (await state()).decoy) await spell(d.word, d.cell, d.at);
    await screenshot('word-trails-4-trap');
    await tapNode('go');
    await ready();
    s = await state();
    assert.equal(s.misses, 1, 'a walk that reaches one friend with no word left for the other is one miss');
    assert.equal(s.finished, false);
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    await playOut();
    await finished('word-trails');
    assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');
  }
  return { wordTrailsPlay };
}
