import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  async function sampleSafariPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const idle = () => page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('sample-safari').history.at(-1);
        return [r.misses, r.hints];
      });
    const tap = async (what, key) => {
      await page.evaluate(
        ([what, key]) => {
          const g = neo.scene.game;
          kit.tapOn(what === 'chip' ? g.chips[key].node : g[what][key].node);
        },
        [what, key],
      );
      await page.waitForTimeout(250);
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: one side offered; a wrong stamp, a hint, then both claims.
    await launch('sample-safari', 1, 'Mia', 'school');
    await idle();
    let s = await state();
    assert.equal(s.phase, 'look');
    assert.equal(s.open.length, 1, 'level 1 offers one window');
    await tap('windows', s.open[0]);
    await idle();
    s = await state();
    assert.equal(s.phase, 'stamp');
    assert.equal(s.seen.length, 6, 'the look lifts six cards');
    assert.notEqual(s.answer, 'cant', 'level 1 claims are settled by the look');
    await tap('stamps', s.answer === 'yes' ? 'no' : 'yes');
    s = await state();
    assert.deepEqual([s.misses, s.hints], [1, 0], 'a wrong stamp is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.deepEqual(s.glow, { kind: 'stamp', verdict: s.answer }, 'the hint lights the right stamp');
    assert.equal(s.hints, 1);
    await tap('stamps', s.answer);
    await idle();
    s = await state();
    assert.equal(s.phase, 'stamp', 'the second claim is about the side already seen');
    await tap('stamps', s.answer);
    await finished('sample-safari');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright: Pip's claim, the other side, then fix the note.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('sample-safari', 3, 'Mia', 'school');
    await idle();
    s = await state();
    assert.equal(s.phase, 'stamp', "Pip's look is already in");
    assert.equal(s.answer, 'cant');
    await tap('stamps', 'yes');
    assert.equal((await state()).misses, 1, "Yes from Pip's one side is a miss");
    await tap('stamps', 'cant');
    await idle();
    s = await state();
    assert.deepEqual(
      [s.phase, s.misses],
      ['look', 1],
      "a right Can't tell yet is free and brings the windows back",
    );
    const other = s.pip === 'sunny' ? 'shady' : 'sunny';
    await tap('windows', other);
    await idle();
    s = await state();
    assert.equal(s.answer, 'no', 'six and six: neither is most');
    await tap('stamps', 'no');
    await page.waitForFunction(
      () => neo.scene.game.state.phase === 'fix' && !neo.scene.game.state.busy,
      null,
      {
        timeout: 15000,
      },
    );
    s = await state();
    await screenshot('sample-safari-3-portrait');
    const wrong = [0, 1, 2].find((i) => !s.trueChips.includes(i));
    await tap('chip', wrong);
    assert.equal((await state()).misses, 2, 'a false note is a miss');
    await tap('chip', s.trueChips[0]);
    await finished('sample-safari');
    assert.deepEqual(await score(), [2, 0], 'level 3 saved 2 misses, 0 hints');
  }
  return { sampleSafariPlay };
}
