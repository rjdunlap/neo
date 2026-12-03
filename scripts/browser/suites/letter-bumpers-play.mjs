import assert from 'node:assert/strict';

/**
 * Letter Bumpers by touch: level 1 with a shot that catches nothing new twice (two misses, the second lights a hint),
 * a shown hint, then the round's own next moves until the sign lights; level 3 on a phone held upright: two family
 * words by the round's next moves (no miss, no hint); then the grown-up rung upright: level 4's two signs with two
 * misses and the hint they light, and level 5 played out with no miss.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function letterBumpersPlay() {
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
            what === 'shoot'
              ? g.shootBtn
              : what === 'left'
                ? g.leftBtn
                : what === 'right'
                  ? g.rightBtn
                  : g.pads[i],
          );
        },
        [what, i],
      );
      await page.waitForTimeout(250);
    };
    const tapMove = async (m) => {
      if ('pad' in m) await tapNode('pad', m.pad);
      else if ('tilt' in m) await tapNode(m.tilt < 0 ? 'left' : 'right');
      else await tapNode('shoot');
    };
    /** Aims at a shot by touch: the pad, then the tilt arrows. */
    const aim = async (shot) => {
      await tapNode('pad', shot.pad);
      for (let k = 0; k < 6; k++) {
        const s = await state();
        if (s.tilt === shot.tilt) return;
        await tapNode(s.tilt < shot.tilt ? 'right' : 'left');
      }
    };
    /** Follows the round's own next moves (as the hint would) until the sign lights. */
    const playOut = async () => {
      for (let k = 0; k < 60; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        await tapMove(s.next);
      }
      throw new Error('the sign never lit');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('letter-bumpers').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: the whole path is shown.
    await launch('letter-bumpers', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    assert.ok(s.wrong, 'a shot that catches nothing new');
    await aim(s.wrong);
    s = await state();
    assert.deepEqual([s.pad, s.tilt], [s.wrong.pad, s.wrong.tilt], 'aimed by touch');
    assert.equal(s.misses, 0, 'aiming is free');
    await screenshot('letter-bumpers-1-aimed');
    await tapNode('shoot');
    await ready();
    assert.equal((await state()).misses, 1, 'a shot that brings nothing new is one miss');
    await tapNode('shoot');
    await ready();
    s = await state();
    assert.equal(s.misses, 2);
    assert.equal(s.hints, 1, 'the second miss lights a hint');
    await playOut();
    await finished('letter-bumpers');
    assert.deepEqual(await score(), [2, 1], 'level 1 saved 2 misses, 1 hint');

    // Level 3 on a phone held upright: a word family, two words.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('letter-bumpers', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    assert.ok(s.target.startsWith('_'), 'a family');
    await screenshot('letter-bumpers-3-start-phone');
    await playOut();
    s = await state();
    assert.equal(s.made.length, 2, 'two family words');
    await finished('letter-bumpers');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('letter-bumpers').history.length), 2);

    // The grown-up rung, upright: level 4 has two signs, either one finishes. Two shots that bring nothing new, then
    // the round's own next moves.
    await launch('letter-bumpers', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.equal(s.second.length, 3, 'a second sign');
    assert.ok(s.wrong, 'a shot that catches nothing new');
    await aim(s.wrong);
    await tapNode('shoot');
    await ready();
    await tapNode('shoot');
    await ready();
    s = await state();
    assert.deepEqual([s.misses, s.hints], [2, 1], 'the second miss lights a hint');
    await playOut();
    s = await state();
    assert.notEqual(s.winner, null, 'a sign lit');
    await finished('letter-bumpers');
    assert.deepEqual(await score(), [2, 1], 'level 4 saved 2 misses, 1 hint');

    // Level 5: each sign needs a bank; played out with no miss.
    await launch('letter-bumpers', 5, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 5);
    await screenshot('letter-bumpers-5-two-signs-phone');
    await playOut();
    s = await state();
    assert.notEqual(s.winner, null, 'a sign lit');
    const sign = s.winner === 0 ? s.tray : s.second;
    assert.ok(sign.every(Boolean), 'the winning sign is spelled');
    await screenshot('letter-bumpers-5-lit-phone');
    await finished('letter-bumpers');
    assert.deepEqual(await score(), [0, 0], 'level 5 saved no miss, no hint');
  }
  return { letterBumpersPlay };
}
