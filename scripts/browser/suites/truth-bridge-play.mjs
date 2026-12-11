import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  async function truthBridgePlay() {
    const id = 'truth-bridge';
    const portrait = { width: 390, height: 625 };
    const landscape = { width: 625, height: 390 };
    await ready();
    const tap = async (expression) => {
      const { x, y } = await page.evaluate((expression) => {
        const node = Function(`return (${expression})`)();
        const area = node.hitArea;
        const p = area
          ? node.toGlobal({ x: area.x + (area.width ?? 0) / 2, y: area.y + (area.height ?? 0) / 2 })
          : node.getGlobalPosition();
        return { x: p.x, y: p.y };
      }, expression);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(145);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          counts: { ...g.counts },
          marks: [...g.marks],
          solution: [...g.board.solution.kinds],
          plank: g.plank,
          sound: g.board.solution.plank,
          plankMissing: g.plankMissing,
          seats: [...g.board.seats],
          hint: g.hint,
          wrong: g.wrong,
          blank: g.blank,
          at: g.at,
          busy: g.busy,
          status: g.status.text,
        };
      });
    const seat = (i) => tap(`neo.scene.game.seats[${i}].node`);
    const cross = () => tap('neo.scene.game.crossButton.node');
    const help = () => tap('neo.scene.game.helpButton.node');
    /** Taps an islander until their mark is `kind`. */
    const mark = async (i, kind) => {
      for (let n = 0; n < 4 && (await state()).marks[i] !== kind; n++) await seat(i);
      assert.equal((await state()).marks[i], kind);
    };
    const flip = (kind) => (kind === 'straight' ? 'topsy' : 'straight');
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const landOpen = async (level, band = 'grownup') => {
      // The classic map still asks for landscape. An upright round can then rotate into portrait.
      await page.setViewportSize(landscape);
      await page.evaluate(
        ({ id, level, band }) => {
          kit.store.entry.birth = null;
          kit.store.entry.startBand = kit.store.data.profile.band = band;
          kit.store.data.settings.showWords = true;
          kit.store.stats(id).pinned = level;
          neo.go.land('lantern-lake');
        },
        { id, level, band },
      );
      await scene('LandScene');
      while (await page.evaluate((id) => !neo.scene.showing.some(({ mod }) => mod.id === id), id)) {
        const { current, more } = await page.evaluate(() => ({
          current: neo.scene.page,
          more: neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
        }));
        assert.equal(more, true, 'Truth Bridge should appear on a later page of Lantern Lake');
        await page.evaluate(() => neo.scene.turnPage(1));
        await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
        await page.waitForTimeout(300);
      }
      const landPage = await page.evaluate(() => neo.scene.page);
      await tap("neo.scene.showing.find(({ mod }) => mod.id === 'truth-bridge').node");
      await scene('GameScene');
      await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
      assert.equal(await page.evaluate(() => neo.scene.level), level);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      return landPage;
    };
    const back = async (landPage) => {
      await page.waitForFunction(() => neo.scene.after?.home);
      await tap('neo.scene.after.home');
      await scene('LandScene');
      assert.deepEqual(await page.evaluate(() => [neo.scene.land.id, neo.scene.page]), [
        'lantern-lake',
        landPage,
      ]);
    };
    const lastRound = () =>
      page.evaluate((id) => {
        const { misses, hints, level } = kit.store.stats(id).history.at(-1);
        return { misses, hints, level };
      }, id);

    if (process.env.TRUTH_BRIDGE_BATCH === '2') return advancedLevels();
    if (process.env.TRUTH_BRIDGE_BATCH === 'school') return schoolLevels();
    if (process.env.TRUTH_BRIDGE_BATCH === 'either') return eitherLevel();
    if (process.env.TRUTH_BRIDGE_BATCH === 'ask') return askLevel();
    const before = await stickers();
    const firstPage = await landOpen(1);
    // Cross on blank marks names the first islander, free.
    let s = await state();
    assert.equal(s.seats.length, 2);
    await cross();
    s = await state();
    assert.equal(s.blank, 0);
    assert.match(s.status, /^Mark \w+ first\.$/);
    assert.deepEqual(s.counts, { misses: 0, hints: 0 });
    // Tapping a bubble re-reads its sentence and changes nothing.
    await tap('neo.scene.game.bubbles[1].node');
    assert.deepEqual((await state()).marks, [null, null]);
    for (const board of [0, 1]) {
      await page.waitForFunction((board) => neo.scene.game.at === board && !neo.scene.game.busy, board);
      s = await state();
      for (const i of [0, 1]) await mark(i, s.solution[i]);
      await cross();
    }
    await finished(id);
    assert.equal(await stickers(), before + 1);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    await back(firstPage);

    const secondPage = await landOpen(2);
    s = await state();
    assert.equal(s.seats.length, 3);
    const wrongMarks = [flip(s.solution[0]), s.solution[1], s.solution[2]];
    for (const i of [0, 1, 2]) await mark(i, wrongMarks[i]);
    await cross();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.notEqual(s.wrong, null);
    assert.match(s.status, /is marked (Straight|Topsy), so these words/);
    // The same marks again replay the explanation, free.
    await cross();
    assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
    await help();
    await help();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });
    assert.equal(s.hint.seat, 0);
    assert.equal(s.hint.kind, s.solution[0]);
    await screenshot('truth-bridge-level-2-portrait');
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    const turned = await state();
    assert.deepEqual(turned.marks, wrongMarks);
    assert.deepEqual(turned.hint, s.hint);
    assert.deepEqual(turned.seats, s.seats);
    await screenshot('truth-bridge-level-2-sideways');
    await mark(0, s.hint.kind);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    assert.deepEqual((await state()).marks, s.solution);
    await cross();
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 2 });
    assert.equal(await stickers(), before + 2);
    await back(secondPage);
    log(
      'Truth Bridge: both levels from Lantern Lake at 390×625 with captions, a blank Cross, a wrong Cross counted once, Help counted once, rotation, one sticker per round and return passed',
    );
    await advancedLevels();
    await schoolLevels();

    async function schoolLevels() {
      const startStickers = await stickers();
      const s1Page = await landOpen(1, 'school');
      assert.equal(await page.evaluate(() => neo.scene.band), 'school');
      for (const board of [0, 1]) {
        await page.waitForFunction((board) => neo.scene.game.at === board && !neo.scene.game.busy, board);
        const s1 = await state();
        for (let i = 0; i < s1.seats.length; i++) await mark(i, s1.solution[i]);
        await cross();
      }
      await finished(id);
      assert.equal(await stickers(), startStickers + 1);
      assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
      await back(s1Page);

      const s2Page = await landOpen(2, 'school');
      assert.equal(await page.evaluate(() => neo.scene.band), 'school');
      const s2 = await state();
      assert.equal(s2.seats.length, 3);
      assert.equal(s2.sound, null);
      const wrongMarks = [flip(s2.solution[0]), s2.solution[1], s2.solution[2]];
      for (const i of [0, 1, 2]) await mark(i, wrongMarks[i]);
      await cross();
      assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
      await help();
      const helped = await state();
      assert.deepEqual(helped.counts, { misses: 1, hints: 1 });
      assert.equal(helped.hint.suppose, undefined);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => neo.view.upright);
      await screenshot('truth-bridge-school-level-2-portrait');
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      await mark(helped.hint.seat, helped.hint.kind);
      await cross();
      await finished(id);
      assert.equal(await stickers(), startStickers + 2);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 2 });
      await back(s2Page);
      log(
        'Truth Bridge school opening: levels 1–2 from Lantern Lake (wrong Cross, Help, 390×844 capture, one sticker each) passed',
      );
    }

    async function advancedLevels() {
      const afterEntry = await stickers();
      const thirdPage = await landOpen(3);
      let supposed = false;
      for (let i = 0; i < 3; i++) {
        await help();
        const { hint, status } = await state();
        assert.ok(hint);
        if (hint.suppose) {
          assert.match(status, /^Try .* Then .* can’t fit/);
          supposed = true;
        }
        await mark(hint.seat, hint.kind);
      }
      assert.equal(supposed, true);
      await cross();
      await finished(id);
      assert.equal(await stickers(), afterEntry + 1);
      await back(thirdPage);

      const fourthPage = await landOpen(4);
      const { solution, sound } = await state();
      const planks = ['left', 'middle', 'right'];
      const selectPlank = (plank) => tap(`neo.scene.game.planks[${planks.indexOf(plank)}].node`);
      for (const [i, kind] of solution.entries()) await mark(i, kind);
      await cross();
      assert.equal((await state()).plankMissing, true);
      assert.deepEqual((await state()).counts, { misses: 0, hints: 0 });
      const wrongPlank = planks.find((plank) => plank !== sound);
      await selectPlank(wrongPlank);
      await selectPlank(wrongPlank);
      assert.equal((await state()).plank, null);
      await selectPlank(wrongPlank);
      await cross();
      await cross();
      const wrong = await state();
      assert.deepEqual(wrong.counts, { misses: 1, hints: 0 });
      assert.match(wrong.status, /is marked (Straight|Topsy), so these words/);
      assert.equal(await page.evaluate(() => neo.scene.game.board.pattern[neo.scene.game.wrong].k), 'plank');
      await help();
      await help();
      const helped = await state();
      assert.equal(helped.hint.plank, sound);
      assert.deepEqual(helped.counts, { misses: 1, hints: 1 });
      await screenshot('truth-bridge-level-4-portrait');
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => !neo.view.upright);
      assert.equal((await state()).plank, wrongPlank);
      assert.deepEqual((await state()).hint, helped.hint);
      await selectPlank(sound);
      await cross();
      await page.waitForFunction(() => neo.scene.game.crossing);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      await finished(id);
      assert.equal(await stickers(), afterEntry + 2);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 4 });
      await back(fourthPage);
      log(
        'Truth Bridge: levels 3–4 from Lantern Lake, supposition and plank hints, one counted wrong plank, rotation and one sticker per round passed',
      );
    }

    /** Level 5, Either way: one Straight, one Topsy and one Either. */
    async function eitherLevel() {
      const before = await stickers();
      const fifthPage = await landOpen(5);
      const { solution } = await state();
      assert.deepEqual([...solution].sort(), ['either', 'straight', 'topsy']);
      // Tapping cycles blank, Straight, Topsy, Either, blank.
      for (const kind of ['straight', 'topsy', 'either', null]) {
        await seat(0);
        assert.equal((await state()).marks[0], kind);
      }
      // Three Either marks would fit every sentence, so Cross asks for one of each: one counted miss, free to repeat.
      for (const i of [0, 1, 2]) await mark(i, 'either');
      await cross();
      let s = await state();
      assert.equal(s.status, 'One speaks straight, one is Topsy, and one goes either way.');
      assert.equal(s.wrong, null);
      assert.deepEqual(s.counts, { misses: 1, hints: 0 });
      await cross();
      assert.deepEqual((await state()).counts, { misses: 1, hints: 0 });
      // A wrong one-of-each marking names a Straight or Topsy speaker whose words do not fit.
      const orders = [
        ['straight', 'topsy', 'either'],
        ['straight', 'either', 'topsy'],
        ['topsy', 'straight', 'either'],
        ['topsy', 'either', 'straight'],
        ['either', 'straight', 'topsy'],
        ['either', 'topsy', 'straight'],
      ];
      const wrongOrder = orders.find((o) => o.join() !== solution.join());
      for (const [i, kind] of wrongOrder.entries()) await mark(i, kind);
      await cross();
      s = await state();
      assert.equal(s.counts.misses, 2);
      assert.ok(s.wrong !== null && wrongOrder[s.wrong] !== 'either');
      assert.match(s.status, /is marked (Straight|Topsy), so these words/);
      await help();
      s = await state();
      assert.ok(s.hint && 'seat' in s.hint && !s.hint.suppose);
      await screenshot('truth-bridge-level-5-portrait');
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => !neo.view.upright);
      await screenshot('truth-bridge-level-5-sideways');
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      for (let n = 0; n < 3; n++) {
        await help();
        const { hint } = await state();
        if (!hint) break;
        await mark(hint.seat, hint.kind);
      }
      assert.deepEqual((await state()).marks, solution);
      await cross();
      await finished(id);
      assert.equal(await stickers(), before + 1);
      assert.equal((await lastRound()).level, 5);
      assert.equal((await lastRound()).misses, 2);
      await back(fifthPage);
      log(
        'Truth Bridge level 5: cycle with Either, one-of-each miss, wrong marking, Help, rotate, one sticker passed',
      );
    }

    /** Level 6, Ask a question: two ways fit; one question that splits them, then marks. */
    async function askLevel() {
      const g = 'neo.scene.game';
      const before = await stickers();
      const sixthPage = await landOpen(6);
      const ask = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          return {
            counts: { ...g.counts },
            question: g.question,
            asker: g.asker,
            asked: g.asked,
            askHint: g.askHint,
            other: [...g.board.other.kinds],
            solution: [...g.board.solution.kinds],
            marks: [...g.marks],
            wrongAnswer: g.wrongAnswer,
            hint: g.hint,
            status: g.status.text,
            button: g.crossButton.text.text,
          };
        });
      const ids = ['others-same', 'one-straight', 'all-straight'];
      const question = (q) => tap(`${g}.questions[${ids.indexOf(q)}].node`);
      // The same reply rule as logic.ts: Yes when the question is so for a straight speaker, or not so for a Topsy one.
      const reply = (q, seat, kinds) => {
        const others = kinds.filter((_, i) => i !== seat);
        const so =
          q === 'others-same'
            ? others[0] === others[1]
            : q === 'one-straight'
              ? kinds.filter((k) => k === 'straight').length === 1
              : kinds.every((k) => k === 'straight');
        return so === (kinds[seat] === 'straight');
      };
      let s = await ask();
      assert.equal(s.button, 'Ask');
      // Ask with nothing chosen names what is missing, free.
      await cross();
      s = await ask();
      assert.equal(s.status, 'Choose a question first.');
      assert.deepEqual(s.counts, { misses: 0, hints: 0 });
      // A question that gets the same answer both ways is not spent: one miss, free to repeat.
      const trap = ids
        .flatMap((q) => [0, 1, 2].map((seat) => ({ q, seat })))
        .find(({ q, seat }) => reply(q, seat, s.solution) === reply(q, seat, s.other));
      await question(trap.q);
      await seat(trap.seat);
      await cross();
      s = await ask();
      assert.equal(s.asked, null);
      assert.match(s.status, /^Both ways still fit\. \w+ would say “(Yes|No)” either way\.$/);
      assert.deepEqual(s.counts, { misses: 1, hints: 0 });
      await cross();
      assert.deepEqual((await ask()).counts, { misses: 1, hints: 0 });
      // Help names a question and islander that split the two ways.
      await help();
      s = await ask();
      assert.ok(s.askHint);
      assert.notEqual(
        reply(s.askHint.q, s.askHint.seat, s.solution),
        reply(s.askHint.q, s.askHint.seat, s.other),
      );
      assert.match(s.status, /^Ask \w+: “.+\?”$/);
      assert.deepEqual(s.counts, { misses: 1, hints: 1 });
      const { q, seat: asker } = s.askHint;
      if (s.question !== q) await question(q);
      if ((await ask()).asker !== asker) await seat(asker);
      await cross();
      s = await ask();
      assert.deepEqual(s.asked, { q, seat: asker, answer: reply(q, asker, s.solution) });
      assert.match(s.status, /answered “(Yes|No)\.” Now mark who is who\.$/);
      assert.equal(s.button, 'Cross');
      // The other way fits every sentence; only the answer rules it out.
      for (const [i, kind] of s.other.entries()) await mark(i, kind);
      await cross();
      s = await ask();
      assert.equal(s.wrongAnswer, true);
      assert.match(
        s.status,
        /is marked (Straight|Topsy) and answered “(Yes|No)\.” With these marks, \w+ would say/,
      );
      assert.equal(s.counts.misses, 2);
      await screenshot('truth-bridge-level-6-portrait');
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => !neo.view.upright);
      await screenshot('truth-bridge-level-6-sideways');
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      for (let n = 0; n < 4; n++) {
        await help();
        const { hint } = await ask();
        if (!hint) break;
        await mark(hint.seat, hint.kind);
      }
      assert.deepEqual((await ask()).marks, s.solution);
      await cross();
      await finished(id);
      assert.equal(await stickers(), before + 1);
      assert.equal((await lastRound()).level, 6);
      assert.equal((await lastRound()).misses, 2);
      await back(sixthPage);
      log(
        'Truth Bridge level 6: blank Ask, a same-both-ways question counted once and not spent, Help before asking, a split question answered and pinned, the other way refused by the answer, rotate, one sticker passed',
      );
    }
  }

  return { truthBridgePlay };
}
