import assert from 'node:assert/strict';

/**
 * Sample Safari by touch: level 1 with one wrong stamp and a shown hint, level 3 on a phone through the fix step, then
 * level 4 on the phone (a wrong stamp, a wrong card, a hint to the doubled card, then the fix), then level 5 (an early
 * Yes, a hint, both sides and the Yes), then level 6 (an early No, a hint, the path and Can't tell yet, then Pip's
 * window again and the No).
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function sampleSafariPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () => page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 20000 });
    const tap = async (what, key) => {
      await ready();
      await page.evaluate(
        ([what, key]) => {
          const g = neo.scene.game;
          kit.tapOn(what === 'chip' ? g.chips[key] : what === 'card' ? g.cards[key].node : g[what][key]);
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

    // Level 4 on the phone: Pip looked everywhere but counted one path critter twice.
    await launch('sample-safari', 4, 'Mia', 'school');
    s = await state();
    assert.deepEqual(
      [s.phase, s.answer, s.looks.length],
      ['stamp', 'no', 3],
      'every card is seen; Pip is wrong',
    );
    await screenshot('sample-safari-4-report');
    await tap('stamps', 'yes');
    assert.equal((await state()).misses, 1, 'a wrong stamp is one miss');
    await tap('stamps', 'no');
    await ready();
    s = await state();
    assert.equal(s.phase, 'twice');
    const offPath = [0, 1, 2, 3, 8, 9, 10, 11].find((p) => p !== s.twice);
    await tap('card', offPath);
    s = await state();
    assert.deepEqual([s.phase, s.misses], ['twice', 2], 'a wrong card is one miss at step 2');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.deepEqual([s.hints, s.hint], [1, { card: s.twice }], 'the hint lights the doubled card');
    await screenshot('sample-safari-4-twice');
    await tap('card', s.twice);
    await ready();
    s = await state();
    assert.equal(s.phase, 'fix');
    assert.deepEqual(s.trueChips.filter(Boolean).length, 1);
    await tap('chip', s.trueChips.indexOf(true));
    await finished('sample-safari');
    assert.deepEqual(await score(), [2, 1], 'level 4 saved 2 misses, 1 hint');

    // Level 5 on the phone: Pip looked only along the path; the claim turns out true but needs both sides.
    await launch('sample-safari', 5, 'Mia', 'school');
    s = await state();
    assert.deepEqual(
      [s.phase, s.answer, s.looks],
      ['stamp', 'cant', ['path']],
      "Pip's path alone can't tell",
    );
    await screenshot('sample-safari-5-report');
    await tap('stamps', 'yes');
    assert.equal((await state()).misses, 1, 'an early Yes is one miss');
    await ready();
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.deepEqual([s.hints, s.hint], [1, { stamp: 'cant' }], "the hint lights Can't tell yet");
    await tap('stamps', 'cant');
    s = await state();
    assert.deepEqual([s.phase, s.misses, s.openWindows], ['look', 1, ['sun', 'shade']]);
    await tap('windows', 'sun');
    await ready();
    assert.equal((await state()).answer, 'cant', 'the path and one side still cannot tell');
    await tap('stamps', 'cant');
    await tap('windows', 'shade');
    await ready();
    assert.equal((await state()).answer, 'yes', 'every card seen: exactly half');
    await screenshot('sample-safari-5-yes');
    await tap('stamps', 'yes');
    await finished('sample-safari');
    assert.deepEqual(await score(), [1, 1], 'level 5 saved 1 miss, 1 hint');

    // Level 6 on the phone: a branch hid two of Pip's cards; the same window, offered again, shows all six.
    await launch('sample-safari', 6, 'Mia', 'school');
    s = await state();
    const pipSide = s.claim.startsWith('sun') ? 'sun' : 'shade';
    assert.deepEqual([s.phase, s.answer, s.looks, s.covered.length], ['stamp', 'cant', [pipSide], 2]);
    await screenshot('sample-safari-6-branch');
    await tap('stamps', 'no');
    assert.equal((await state()).misses, 1, 'an early No is one miss');
    await ready();
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.deepEqual([s.hints, s.hint], [1, { stamp: 'cant' }], "the hint lights Can't tell yet");
    await tap('stamps', 'cant');
    await ready();
    s = await state();
    assert.deepEqual(
      [s.phase, s.covered, s.openWindows],
      ['look', [], ['sun', 'shade', 'path']],
      "the branch moved and Pip's window is offered again",
    );
    await tap('windows', 'path');
    await ready();
    assert.equal((await state()).answer, 'cant', 'the path cannot show the two the branch hid');
    await tap('stamps', 'cant');
    await tap('windows', pipSide);
    await ready();
    assert.equal((await state()).answer, 'no', 'the whole side shows the odd one');
    await screenshot('sample-safari-6-no');
    await tap('stamps', 'no');
    await finished('sample-safari');
    assert.deepEqual(await score(), [1, 1], 'level 6 saved 1 miss, 1 hint');

    // Grown-up profile at level 3 with the caption on: one wrong stamp, one hint, through the fix step.
    await launch('sample-safari', 3, 'Mia', 'grownup');
    s = await state();
    assert.deepEqual([s.phase, s.answer], ['stamp', 'cant']);
    const captionShown = await page.evaluate(() => !!neo.scene.caption?.visible);
    assert.equal(captionShown, true, 'grownup shows the caption');
    await tap('stamps', 'yes');
    assert.equal((await state()).misses, 1, 'grownup wrong stamp is one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.deepEqual([s.hints, s.hint], [1, { stamp: 'cant' }], 'grownup hint lights Cant tell yet');
    await tap('stamps', 'cant');
    await ready();
    s = await state();
    await tap('windows', s.openWindows[0] === 'path' ? s.openWindows[1] : s.openWindows[0]);
    await ready();
    if ((await state()).answer === 'cant') {
      await tap('stamps', 'cant');
      s = await state();
      await tap('windows', s.openWindows[0]);
      await ready();
    }
    assert.equal((await state()).answer, 'no');
    await tap('stamps', 'no');
    await ready();
    s = await state();
    assert.equal(s.phase, 'fix');
    await tap('chip', s.trueChips.indexOf(true));
    await finished('sample-safari');
    assert.deepEqual(await score(), [1, 1], 'grownup level 3 saved 1 miss, 1 hint');
  }
  return { sampleSafariPlay };
}
