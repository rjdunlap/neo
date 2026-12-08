import assert from 'node:assert/strict';

/**
 * Observatory Files on a touch phone held upright: school's level 1 with one wrong claim and a shown hint, then the
 * grown-ups' level 2 through Can't tell, a free unhelpful question and the deciding one; then level 3, the season file,
 * with a wrong claim on I, a free "no" question, a shown hint on the one helpful question, and G; then level 4, the
 * cluster file, with the age arrows stopping at 0 and 7, a wrong claim on J, a free Look closer, a shown hint on the
 * middle star, and K; then level 5, the two-view file, with the dust arrows stopping at 0 and 7, switching to infrared,
 * a wrong claim on O, the unhelpful eye look, a shown hint on the infrared look at the heart, and M; then level 6, the
 * new file, a seeded case played the same way: a wrong claim on its outlier, an unhelpful question, a shown hint, and
 * the truth; then level 7, the new worked case, a seeded file with drawing 2 face down: a wrong claim on its outlier,
 * a shown hint on Can't tell, drawing 2 turned over, and the truth; then levels 8 and 9, a seeded cluster file and a
 * seeded two-view file played as level 6 is.
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function observatoryFilesPlay() {
    const id = 'observatory-files';
    const only = process.env.OBSERVATORY_LEVEL ? Number(process.env.OBSERVATORY_LEVEL) : 0;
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
          inside: g.inside,
          light: g.light,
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
    if (!only || only === 1) {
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
    }

    // Level 2, the open case, for grown-ups.
    if (!only || only === 2) {
      await launch(id, 2, 'Mia', 'grownup');
      let s = await state();
      assert.deepEqual([s.stage, s.open, s.survivors], ['claim', 2, [0, 1]]);
      await tap('cant');
      s = await state();
      assert.deepEqual(
        [s.stage, s.misses],
        ['ask', 0],
        'a right Can’t tell is free and brings the questions',
      );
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

    // Level 3, the season file, for grown-ups.
    if (!only || only === 3) {
      await launch(id, 3, 'Mia', 'grownup');
      let s = await state();
      assert.deepEqual(
        [s.stage, s.open, s.survivors],
        ['claim', 2, [0, 1]],
        'both records open; G and H fit',
      );
      await tap('notches', 2);
      await tap('claim');
      s = await state();
      assert.deepEqual([s.misses, s.h, s.view], [1, 5, 'hilltop'], 'I is one miss against the Ladder record');
      await tap('cant');
      assert.equal((await state()).stage, 'ask', 'Can’t tell is right while G and H fit');
      await tap('questions', 2);
      s = await state();
      assert.deepEqual(
        [s.stage, s.misses, s.open],
        ['ask', 1, 2],
        'the Ladder question is answered no and is free',
      );
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows the Zigzag question');
      await screenshot('observatory-files-3-hint');
      await tap('questions', 1);
      s = await state();
      assert.deepEqual([s.stage, s.open, s.survivors], ['claim', 3, [0]], 'the Zigzag answer leaves G');
      await tap('notches', 0);
      await tap('claim');
      await finished(id);
      assert.deepEqual(await score(), [1, 1], 'level 3 saved 1 miss, 1 hint');
    }

    // Level 4, the cluster file, for grown-ups: the dial sets an age that does not wrap.
    if (!only || only === 4) {
      await launch(id, 4, 'Mia', 'grownup');
      let s = await state();
      assert.deepEqual(
        [s.stage, s.open, s.h, s.survivors],
        ['claim', 2, 0, [1, 2]],
        'both snapshots open; K and L fit',
      );
      const tappable = await page.evaluate(() => {
        const g = neo.scene.game;
        return [
          g.dock.node.eventMode,
          g.hilltop.node.eventMode,
          !!g.legend,
          g.land.context.instructions.length,
        ];
      });
      assert.deepEqual(
        tappable,
        ['none', 'none', true, 0],
        'the legend replaces the viewpoints, and no land is drawn',
      );
      await tap('back');
      assert.equal((await state()).h, 0, 'the back arrow stops at the youngest age');
      for (let k = 0; k < 8; k++) await tap('on');
      assert.equal((await state()).h, 7, 'the on arrow stops at the oldest age');
      await tap('notches', 0);
      s = await state();
      assert.equal(s.h, 2, 'jumping to J goes straight to age 2');
      await tap('claim');
      s = await state();
      assert.deepEqual([s.misses, s.stage], [1, 'claim'], 'J is one miss against the big-star snapshot');
      await tap('cant');
      assert.equal((await state()).stage, 'ask', 'Can’t tell is right while K and L fit');
      await tap('questions', 0);
      s = await state();
      assert.deepEqual(
        [s.stage, s.misses, s.open],
        ['ask', 1, 2],
        'looking closer at a big star is free and decides nothing',
      );
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows the middle star');
      await screenshot('observatory-files-4-hint');
      await tap('questions', 1);
      s = await state();
      assert.deepEqual([s.stage, s.open, s.survivors], ['claim', 3, [1]], 'the middle stars steady leaves K');
      await tap('notches', 1);
      await tap('claim');
      await finished(id);
      assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');
    }

    // Level 5, the two-view file, for grown-ups: dust dial does not wrap, eye/infrared view buttons stay live.
    if (!only || only === 5) {
      await launch(id, 5, 'Mia', 'grownup');
      let s = await state();
      assert.deepEqual(
        [s.stage, s.open, s.h, s.light, s.inside, s.survivors],
        ['claim', 2, 0, 'visible', false, [0, 1]],
        'both photos open; M and N fit',
      );
      const viewButtons = await page.evaluate(() => {
        const g = neo.scene.game;
        return [
          g.dock.node.eventMode,
          g.hilltop.node.eventMode,
          !!g.legend,
          g.land.context.instructions.length,
        ];
      });
      assert.deepEqual(
        viewButtons,
        ['static', 'static', false, 0],
        'eye and infrared buttons are tappable, and no land is drawn',
      );
      await tap('back');
      assert.equal((await state()).h, 0, 'the back arrow stops at thin dust (0)');
      for (let k = 0; k < 8; k++) await tap('on');
      assert.equal((await state()).h, 7, 'the on arrow stops at thick dust (7)');
      await tap('notches', 0);
      await tap('hilltop');
      s = await state();
      assert.deepEqual(
        [s.h, s.inside, s.light],
        [4, true, 'infrared'],
        'infrared switches view without changing M',
      );
      await screenshot('observatory-files-5-infrared');
      await tap('notches', 2);
      await tap('claim');
      s = await state();
      assert.deepEqual([s.misses, s.stage], [1, 'claim'], 'O is one miss against the middle-star photo');
      await tap('cant');
      assert.equal((await state()).stage, 'ask', 'Can’t tell is right while M and N fit');
      await tap('questions', 0);
      s = await state();
      assert.deepEqual(
        [s.stage, s.misses, s.open],
        ['ask', 1, 2],
        'looking with eyes at the cloud heart is free and decides nothing',
      );
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows the infrared look at the heart');
      await tap('questions', 1);
      s = await state();
      assert.deepEqual([s.stage, s.open, s.survivors], ['claim', 3, [0]], 'infrared at the heart leaves M');
      await tap('notches', 0);
      await tap('claim');
      await finished(id);
      assert.deepEqual(await score(), [1, 1], 'level 5 saved 1 miss, 1 hint');
    }

    // Level 6, the new file: a seeded sky-chart case, so the letters are read from the round.
    if (!only || only === 6) {
      await launch(id, 6, 'Mia', 'grownup');
      let s = await state();
      const file = await page.evaluate(() => {
        const c = neo.scene.game.round.c;
        return { level: c.level, letters: c.letters, answer: c.answer, questions: c.questions.length };
      });
      assert.deepEqual(
        [file.level, file.letters, file.questions, s.stage, s.open, s.survivors.length],
        [6, ['P', 'Q', 'R'], 3, 'claim', 2, 2],
        'a seeded file: P, Q and R, both drawings open, two fit',
      );
      const outlier = [0, 1, 2].find((i) => !s.survivors.includes(i));
      await tap('notches', outlier);
      await tap('claim');
      assert.equal((await state()).misses, 1, 'the outlier is one miss against drawing 2');
      await tap('cant');
      assert.equal((await state()).stage, 'ask', 'Can’t tell is right while two fit');
      const helpful = await page.evaluate(() => neo.scene.game.round.hintAction().q);
      await tap('questions', helpful === 0 ? 1 : 0);
      s = await state();
      assert.deepEqual(
        [s.stage, s.misses, s.open],
        ['ask', 1, 2],
        'an unhelpful question is answered and free',
      );
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows the one helpful question');
      await screenshot('observatory-files-6-hint');
      await tap('questions', helpful);
      s = await state();
      assert.deepEqual(
        [s.stage, s.open, s.survivors],
        ['claim', 3, [file.answer]],
        'its answer leaves the truth',
      );
      await tap('notches', file.answer);
      await tap('claim');
      await finished(id);
      assert.deepEqual(await score(), [1, 1], 'level 6 saved 1 miss, 1 hint');
    }

    // Level 7, the new worked case: a seeded file with one drawing open and one face down.
    if (!only || only === 7) {
      await launch(id, 7, 'Mia', 'grownup');
      let s = await state();
      const file = await page.evaluate(() => {
        const c = neo.scene.game.round.c;
        return { level: c.level, letters: c.letters, answer: c.answer, questions: c.questions.length };
      });
      assert.deepEqual(
        [file.level, file.letters, file.questions, s.stage, s.open, s.survivors.length],
        [7, ['U', 'V', 'W'], 0, 'claim', 1, 2],
        'a seeded worked file: U, V and W, drawing 1 open, two fit',
      );
      const outlier = [0, 1, 2].find((i) => !s.survivors.includes(i));
      await tap('notches', outlier);
      await tap('claim');
      s = await state();
      assert.deepEqual([s.misses, s.open], [1, 1], 'the outlier is one miss against drawing 1');
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows Can’t tell and counts one');
      await screenshot('observatory-files-7-hint');
      await tap('cant');
      s = await state();
      assert.deepEqual(
        [s.stage, s.open, s.survivors],
        ['claim', 2, [file.answer]],
        'Can’t tell turns drawing 2 over, and it leaves the truth',
      );
      await screenshot('observatory-files-7-turned');
      await tap('notches', file.answer);
      await tap('claim');
      await finished(id);
      assert.deepEqual(await score(), [1, 1], 'level 7 saved 1 miss, 1 hint');
    }

    // Levels 8 and 9, the new cluster and two-view files: seeded, so the letters and answer are read from the round.
    for (const [level, kind, letters] of [
      [8, 'cluster', ['S', 'T', 'U']],
      [9, 'cloud', ['X', 'Y', 'Z']],
    ]) {
      if (only && only !== level) continue;
      await launch(id, level, 'Mia', 'grownup');
      let s = await state();
      const file = await page.evaluate(() => {
        const c = neo.scene.game.round.c;
        return {
          level: c.level,
          kind: c.kind,
          letters: c.letters,
          answer: c.answer,
          questions: c.questions.length,
        };
      });
      assert.deepEqual(
        [file.level, file.kind, file.letters, file.questions, s.stage, s.open, s.survivors.length],
        [level, kind, letters, 3, 'claim', 2, 2],
        `a seeded ${kind} file: ${letters.join(', ')}, both records open, two fit`,
      );
      const outlier = [0, 1, 2].find((i) => !s.survivors.includes(i));
      await tap('notches', outlier);
      await tap('claim');
      assert.equal((await state()).misses, 1, 'the outlier is one miss against record 2');
      await tap('cant');
      assert.equal((await state()).stage, 'ask', 'Can’t tell is right while two fit');
      const helpful = await page.evaluate(() => neo.scene.game.round.hintAction().q);
      await tap('questions', helpful === 0 ? 1 : 0);
      s = await state();
      assert.deepEqual([s.stage, s.misses, s.open], ['ask', 1, 2], 'an unhelpful look is answered and free');
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.deepEqual([s.hints, s.glowing], [1, true], 'Show a hint glows the one helpful look');
      await screenshot(`observatory-files-${level}-hint`);
      await tap('questions', helpful);
      s = await state();
      assert.deepEqual(
        [s.stage, s.open, s.survivors],
        ['claim', 3, [file.answer]],
        'its answer leaves the truth',
      );
      await tap('notches', file.answer);
      await tap('claim');
      await finished(id);
      assert.deepEqual(await score(), [1, 1], `level ${level} saved 1 miss, 1 hint`);
    }
  }
  return { observatoryFilesPlay };
}
