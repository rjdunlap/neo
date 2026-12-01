import assert from 'node:assert/strict';

/**
 * Observatory Files on a touch phone held upright: school's level 1 with one wrong claim and a shown hint, then the
 * grown-ups' level 2 through Can't tell, a free unhelpful question and the deciding one.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function observatoryFilesPlay() {
    const id = 'observatory-files';
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const r = g.round;
        return {
          stage: r.stage,
          open: r.open.length,
          misses: r.misses,
          hints: r.hints,
          glowing: r.glowing,
          h: g.h,
          view: g.view,
          survivors: r.survivors(),
          upright: neo.view.upright,
        };
      });
    const tap = async (what, i) => {
      await page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 20000 });
      await page.evaluate(
        ([what, i]) => {
          const g = neo.scene.game;
          kit.tapOn(i === undefined ? g[what].node : g[what][i].node);
        },
        [what, i],
      );
      await page.waitForTimeout(350);
    };
    const score = () =>
      page.evaluate((id) => {
        const r = kit.store.stats(id).history.at(-1);
        return [r.misses, r.hints];
      }, id);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);

    // Level 1, the worked case, at school's top.
    await launch(id, 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.upright, true, 'a touch phone held upright lays the case out upright');
    assert.deepEqual([s.stage, s.open, s.h, s.view], ['claim', 1, 0, 'dock']);
    await tap('on');
    await tap('on');
    await tap('hilltop');
    s = await state();
    assert.deepEqual([s.h, s.view, s.misses], [2, 'hilltop', 0], 'turning and switching are free');
    await tap('notches', 2);
    await tap('claim');
    s = await state();
    assert.deepEqual([s.misses, s.open], [1, 1], 'C claimed is one miss against record 1');
    await tap('notches', 0);
    await tap('claim');
    assert.equal((await state()).misses, 1, 'A while B also fits is free');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows Can’t tell and counts one');
    await screenshot('observatory-files-1-hint');
    await tap('cant');
    s = await state();
    assert.deepEqual([s.open, s.survivors], [2, [0]], 'Can’t tell opens record 2, which leaves A');
    await tap('claim');
    await finished(id);
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 2, the open case, for grown-ups.
    await launch(id, 2, 'Mia', 'grownup');
    s = await state();
    assert.deepEqual([s.stage, s.open, s.survivors], ['claim', 2, [0, 1]]);
    await tap('cant');
    s = await state();
    assert.deepEqual([s.stage, s.misses], ['ask', 0], 'a right Can’t tell is free and brings the questions');
    await tap('questions', 2);
    assert.deepEqual(
      [(await state()).stage, (await state()).misses],
      ['ask', 0],
      'the Zigzag question is free and decides nothing',
    );
    await screenshot('observatory-files-2-questions');
    await tap('questions', 0);
    s = await state();
    assert.deepEqual([s.stage, s.open, s.survivors], ['claim', 3, [1]], 'the Ladder answer leaves E');
    await tap('notches', 1);
    await tap('claim');
    await finished(id);
    assert.deepEqual(await score(), [0, 0], 'level 2 saved no misses, no hints');
  }
  return { observatoryFilesPlay };
}
