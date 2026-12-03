import assert from 'node:assert/strict';

/**
 * Rhyme Rally by touch: level 1 with a card that does not rhyme played twice (two misses, the second lights a hint), a
 * drum tap that is never judged, then the round's own next moves through both verses and the whole song; level 3 on a
 * phone held upright: a first-line ending chosen, then the round's own next moves (no miss, no hint); then the grown-up
 * rung upright: level 4's whole lines, one that does not fit played twice (two misses, a hint), then played out.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function rhymeRallyPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () =>
      page.waitForFunction(() => !neo.scene.game?.state.busy || neo.scene.game.state.finished, null, {
        timeout: 30000,
      });
    const tapNode = async (what, i = 0) => {
      await ready();
      await page.evaluate(
        ([what, i]) => {
          const g = neo.scene.game;
          const node =
            what === 'lead'
              ? g.leadNodes[i]
              : what === 'card'
                ? g.cardNodes[i]
                : what === 'play'
                  ? g.playNode
                  : what === 'next'
                    ? g.nextNode
                    : g.drumNode;
          kit.tapOn(node);
        },
        [what, i],
      );
      await page.waitForTimeout(250);
    };
    const tapMove = async (m) => {
      if ('lead' in m) await tapNode('lead', m.lead);
      else if ('card' in m) await tapNode('card', m.card);
      else if ('play' in m) await tapNode('play');
      else await tapNode('next');
    };
    /** Follows the round's own next moves (as the hint would) until the song is done. */
    const playOut = async () => {
      for (let k = 0; k < 40; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        await tapMove(s.next);
      }
      throw new Error('the song never finished');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('rhyme-rally').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: one picture of three rhymes.
    await launch('rhyme-rally', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    assert.equal(s.cards.length, 3);
    for (let i = 0; i < s.cards.length; i++) await tapNode('card', i);
    s = await state();
    assert.equal(s.heard[0].length, 3, 'every card heard in the line');
    assert.equal(s.misses, 0, 'listening is free');
    await tapNode('card', s.wrong);
    await tapNode('drum');
    await screenshot('rhyme-rally-1-wrong-chosen');
    await tapNode('play');
    await ready();
    assert.equal((await state()).misses, 1, 'Play with a card that does not rhyme is one miss');
    await tapNode('play');
    await ready();
    s = await state();
    assert.equal(s.misses, 2);
    assert.equal(s.hints, 1, 'the second miss lights a hint');
    assert.ok(s.drums >= 1, 'the drum plays');
    await playOut();
    await finished('rhyme-rally');
    assert.deepEqual(await score(), [2, 1], 'level 1 saved 2 misses, 1 hint');

    // Level 3 on a phone held upright: her verse, either first-line ending.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('rhyme-rally', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    assert.equal(s.leadEnds.length, 2, 'two endings for the first line');
    assert.equal(s.lead, null);
    await tapNode('lead', 1);
    s = await state();
    assert.equal(s.lead, s.leadEnds[1], 'the second ending chosen by touch');
    await screenshot('rhyme-rally-3-start-phone');
    await playOut();
    s = await state();
    assert.ok(
      s.rhymed.every((r) => r.length >= 1),
      'both verses rhymed',
    );
    await finished('rhyme-rally');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('rhyme-rally').history.length), 2);

    // The grown-up rung, upright: three whole lines for the blank; one rhymes and keeps the beat.
    await launch('rhyme-rally', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.equal(s.cards.length, 3);
    assert.ok(
      s.cards.every((c) => c.split(' ').length >= 3),
      'the cards are whole lines',
    );
    await tapNode('card', s.wrong);
    await screenshot('rhyme-rally-4-wrong-line-phone');
    await tapNode('play');
    await ready();
    await tapNode('play');
    await ready();
    s = await state();
    assert.deepEqual([s.misses, s.hints], [2, 1], 'the second miss lights a hint');
    assert.ok(s.next && 'card' in s.next && s.next.card !== s.wrong, 'the hint points at another line');
    await playOut();
    await finished('rhyme-rally');
    assert.deepEqual(await score(), [2, 1], 'level 4 saved 2 misses, 1 hint');
  }
  return { rhymeRallyPlay };
}
