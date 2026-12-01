import assert from 'node:assert/strict';

/** Sample Safari by touch: level 1 with one wrong stamp and a shown hint, then level 3 on a phone through the fix step. */
export function createSuite({ page, launch, finished, screenshot }) {
  async function sampleSafariPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () => page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 20000 });
    const tap = async (what, key) => {
      await ready();
      await page.evaluate(
        ([what, key]) => {
          const g = neo.scene.game;
          kit.tapOn(what === 'chip' ? g.chips[key] : g[what][key]);
        },
        [what, key],
      );
      await page.waitForTimeout(300);
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('sample-safari').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: one side, two claims about it.
    await launch('sample-safari', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.phase, 'look');
    assert.equal(s.openWindows.length, 1, 'level 1 offers only its side');
    await tap('windows', s.openWindows[0]);
    await ready();
    s = await state();
    assert.equal(s.phase, 'stamp');
    assert.notEqual(s.answer, 'cant', 'one look settles level 1');
    await tap('stamps', s.answer === 'yes' ? 'no' : 'yes');
    assert.equal((await state()).misses, 1, 'a wrong stamp is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'Show a hint counts one');
    await screenshot('sample-safari-1-hint');
    await tap('stamps', s.answer);
    s = await state();
    await tap('stamps', s.answer);
    await finished('sample-safari');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright: Pip's claim, look on, fix the note.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('sample-safari', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.phase, 'stamp', "Pip's look is already made");
    assert.equal(s.answer, 'cant');
    await tap('stamps', 'cant');
    s = await state();
    assert.deepEqual([s.phase, s.misses], ['look', 0], "a right Can't tell yet is free");
    await tap('windows', 'path');
    await ready();
    assert.equal((await state()).answer, 'cant', "Pip's side and the path still can't tell");
    await tap('stamps', 'cant');
    s = await state();
    await tap('windows', s.openWindows[0]);
    await ready();
    assert.equal((await state()).answer, 'no', 'both sides: six and six');
    await tap('stamps', 'no');
    await ready();
    s = await state();
    assert.equal(s.phase, 'fix');
    await screenshot('sample-safari-3-fix');
    const wrong = s.trueChips.indexOf(false);
    await tap('chip', wrong);
    assert.equal((await state()).misses, 1, 'a false note is a miss');
    await tap('chip', s.trueChips.indexOf(true));
    await finished('sample-safari');
    assert.deepEqual(await score(), [1, 0], 'level 3 saved 1 miss, 0 hints');
  }
  return { sampleSafariPlay };
}
