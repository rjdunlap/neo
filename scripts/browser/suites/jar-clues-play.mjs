import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  async function jarCluesPlay() {
    const id = 'jar-clues';
    const portrait = { width: 390, height: 625 };
    const landscape = { width: 625, height: 390 };
    await ready();
    const tapAt = async ({ x, y }) => {
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(145);
    };
    const tapNode = async (expression) => {
      const at = await page.evaluate((expression) => {
        const node = Function(`return (${expression})`)();
        const area = node.hitArea;
        const p = area
          ? node.toGlobal({ x: area.x + (area.width ?? 0) / 2, y: area.y + (area.height ?? 0) / 2 })
          : node.getGlobalPosition();
        return { x: p.x, y: p.y };
      }, expression);
      await tapAt(at);
    };
    const state = () => page.evaluate(() => ({ ...neo.scene.game.state }));
    /** A number's cell in page pixels. */
    const cellAt = (n) =>
      page.evaluate((n) => {
        const g = neo.scene.game;
        const s = g.spotOf(n);
        const p = s.on.toGlobal({ x: s.x, y: s.y });
        return { x: p.x, y: p.y };
      }, n);
    const tapNumber = async (n) => tapAt(await cellAt(n));
    /** A real sweep: a mouse stroke from the first number to the last, through each one between. */
    const sweep = async (ns) => {
      const first = await cellAt(ns[0]);
      await page.mouse.move(first.x, first.y);
      await page.mouse.down();
      for (const n of ns.slice(1)) {
        const p = await cellAt(n);
        await page.mouse.move(p.x, p.y, { steps: 3 });
      }
      await page.mouse.up();
      await page.waitForTimeout(120);
    };
    /** Make the board right for the clues shown, sweeping a row's runs as the ghost finger does. */
    const solveClue = async () => {
      for (let i = 0; i < 40; i++) {
        const { run, tab } = await page.evaluate(async () => {
          const logic = await import('/src/games/jar-clues/logic.ts');
          const g = neo.scene.game;
          const run = logic.sweepRun(g.board, g.shown, g.marks);
          // Level 7's paged board: turn to the half the run is on first.
          const half = run && run[0] > 50 ? 1 : 0;
          return { run, tab: run && g.state.paged && half !== g.page ? half : null };
        });
        if (!run) return;
        if (tab !== null) await tapNode(`neo.scene.game.tabs[${tab}]`);
        if (run.length === 1) await tapNumber(run[0]);
        else await sweep(run);
      }
      assert.fail('the board should hold within forty strokes');
    };
    const next = () => tapNode('neo.scene.game.next');
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const landOpen = async (level) => {
      // The classic map still asks for landscape. An upright round can then rotate into portrait.
      await page.setViewportSize(landscape);
      await page.evaluate(
        ({ id, level }) => {
          kit.store.entry.birth = null;
          kit.store.entry.startBand = kit.store.data.profile.band = 'grownup';
          kit.store.data.settings.showWords = true;
          kit.store.data.settings.howToCards = false;
          kit.store.stats(id).pinned = level;
          neo.go.land('lantern-lake');
        },
        { id, level },
      );
      await scene('LandScene');
      while (await page.evaluate((id) => !neo.scene.showing.some(({ mod }) => mod.id === id), id)) {
        const { current, more } = await page.evaluate(() => ({
          current: neo.scene.page,
          more: neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
        }));
        assert.equal(more, true, 'Jar Clues should appear on a later page of Lantern Lake');
        await page.evaluate(() => neo.scene.turnPage(1));
        await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
        await page.waitForTimeout(300);
      }
      const landPage = await page.evaluate(() => neo.scene.page);
      await tapNode("neo.scene.showing.find(({ mod }) => mod.id === 'jar-clues').node");
      await scene('GameScene');
      await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
      assert.equal(await page.evaluate(() => neo.scene.level), level);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      await page.waitForTimeout(300);
      return landPage;
    };
    const back = async (landPage) => {
      await page.waitForFunction(() => neo.scene.after?.home);
      await tapNode('neo.scene.after.home');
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
    /** Plant a guess, then each clue: make the board right and press Next clue; ends at the last look. */
    const throughClues = async (from, shotAtLast, atLast) => {
      for (let s = await state(); s.phase === 'clues'; s = await state()) {
        if (s.shown >= from) await solveClue();
        if (shotAtLast && s.shown === s.clues.length) {
          await page.waitForTimeout(300);
          await screenshot(shotAtLast);
        }
        if (atLast && s.shown === s.clues.length) await atLast();
        await next();
      }
      assert.equal((await state()).phase, 'last');
    };

    helpers = {
      landOpen,
      tapNumber,
      tapNode,
      next,
      state,
      solveClue,
      throughClues,
      finished,
      lastRound,
      back,
      stickers,
    };
    const before = await stickers();

    // JAR_LEVELS=6 plays only level 6, Half full? (a comma list; levels 1–4 always run together).
    const only = process.env.JAR_LEVELS?.split(',').map(Number);
    if (only?.includes(6)) await halfFull(before);
    if (only?.includes(7)) await boardTo100(await stickers());
    if (only && !only.some((l) => l <= 4)) return;

    // The capture strip: the jar at the upright strip's size, at pairs of counts nine apart (the smallest gap the
    // last look asks the eye to judge), with the ten line. The round is left unfinished.
    await landOpen(1);
    await page.evaluate(async () => {
      const Graphics = neo.scene.game.jarArt.constructor;
      const { drawJar, JAR_OUTER } = await import('/src/games/jar-clues/art.ts');
      const { pile } = await import('/src/engine/random.ts').then(async ({ Rng }) => {
        const logic = await import('/src/games/jar-clues/logic.ts');
        return { pile: (n) => logic.pile(n, new Rng(n * 7)) };
      });
      const g = new Graphics();
      g.label = 'capture';
      g.rect(0, 0, 768, 1240).fill(0xffffff);
      const k = Math.min(164 / JAR_OUTER.w, 244 / JAR_OUTER.h);
      [12, 21, 30, 42, 51, 60].forEach((n, i) =>
        drawJar(g, 130 + (i % 3) * 250, 170 + Math.floor(i / 3) * 330, k, pile(n), true),
      );
      neo.scene.game.ctx.stage.addChild(g);
    });
    await page.waitForTimeout(200);
    await screenshot('jar-clues-capture-nine-apart');
    await page.evaluate(() => neo.scene.game.ctx.stage.getChildByLabel('capture').destroy());

    // Level 1: First clue waits for a guess; plant one, move it, and play every clue right.
    const firstPage = await landOpen(1);
    let s = await state();
    assert.equal(s.level, 1);
    assert.equal(s.phase, 'guess');
    await next();
    assert.equal((await state()).phase, 'guess', 'First clue waits for a guess');
    await tapNumber(20);
    await tapNumber(30);
    s = await state();
    assert.equal(s.guess, 30);
    assert.deepEqual(s.crossed, [], 'a guess crosses nothing off');
    await next();
    s = await state();
    assert.equal(s.shown, 1);
    await throughClues(1);
    s = await state();
    assert.deepEqual([s.misses, s.hints], [0, 0]);
    await tapNode(`neo.scene.game.cards[${s.last.indexOf(s.count)}]`);
    await finished(id);
    assert.equal(await stickers(), before + 1);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    await back(firstPage);

    // Level 2: Next clue with a ruled-out number standing is one miss; the same board again is free.
    const secondPage = await landOpen(2);
    await tapNumber(25);
    await next();
    s = await state();
    assert.equal(s.shown, 1);
    assert.ok(s.wrong.length > 0, 'the first clue rules something out');
    await next();
    s = await state();
    assert.equal(s.misses, 1, 'a board that does not hold is one miss');
    assert.equal(s.fault, s.wrong[0], 'the explanation lights the lowest wrong number');
    assert.match(s.note, new RegExp(`^${s.fault} is still standing\\. The clue says `));
    await page.waitForTimeout(400);
    await next();
    s = await state();
    assert.equal(s.misses, 1, 'the same board again is not counted again');
    // Help: one hint for the lowest row; follow it by tapping the lit numbers.
    await tapNode('neo.scene.game.help');
    s = await state();
    assert.equal(s.hints, 1);
    assert.ok(s.hint.lit.length > 0);
    await page.waitForTimeout(300);
    await screenshot('jar-clues-level-2-hint-portrait');
    for (const n of s.hint.lit) await tapNumber(n);
    s = await state();
    assert.ok(
      s.wrong.every((n) => Math.floor((n - 1) / 10) !== s.hint.row),
      'following the hint leaves its row right',
    );
    // Rotating keeps the board, the guess, the clue and the counts.
    const { note: _n, ...kept } = s;
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    const { note: _m, ...side } = await state();
    assert.deepEqual(side, kept, 'rotating keeps the board');
    await screenshot('jar-clues-level-2-sideways');
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await page.waitForTimeout(300);
    await solveClue();
    await next();
    await throughClues(2, 'jar-clues-level-2-last-clue-portrait');
    s = await state();
    await screenshot('jar-clues-level-2-last-look-portrait');
    // Choose a card that is not the count: a judgement, never a miss.
    const other = s.last.findIndex((n) => n !== s.count);
    await tapNode(`neo.scene.game.cards[${other}]`);
    await finished(id);
    s = await state();
    assert.equal(s.chosen, s.last[other]);
    assert.match(s.note, new RegExp(`The jar holds ${s.count}\\.`));
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 2 });
    assert.equal(await stickers(), before + 2);
    await back(secondPage);

    // Level 3: a jar with no ten line and at least one multiple, not-a-multiple, prime or square clue. Leave that clue's
    // ruled-out numbers standing and press Next clue: one miss, explained in that clue's own terms; then one hint.
    const thirdPage = await landOpen(3);
    await tapNumber(30);
    await next();
    const newAt = await page.evaluate(() =>
      neo.scene.game.board.clues.findIndex((c) => ['multiple', 'notmultiple', 'special'].includes(c.kind)),
    );
    assert.ok(newAt >= 0, 'a level-3 board has a multiple, not-a-multiple, prime or square clue');
    for (s = await state(); s.shown < newAt + 1; s = await state()) {
      await solveClue();
      await next();
    }
    s = await state();
    assert.ok(s.wrong.length > 0, 'the new clue rules something out');
    await page.waitForTimeout(300);
    await screenshot('jar-clues-level-3-new-clue-portrait');
    await next();
    s = await state();
    assert.equal(s.misses, 1, 'a board that does not hold is one miss');
    const why = await page.evaluate((n) => {
      const g = neo.scene.game;
      return g.board.clues[g.shown - 1].fails(n);
    }, s.fault);
    assert.ok(s.note.startsWith(`${s.fault} is still standing.`) && s.note.includes(why), s.note);
    await tapNode('neo.scene.game.help');
    s = await state();
    assert.equal(s.hints, 1);
    for (const n of s.hint.lit) await tapNumber(n);
    await solveClue();
    await next();
    await throughClues(newAt + 2);
    s = await state();
    assert.equal(s.level, 3);
    await tapNode(`neo.scene.game.cards[${s.last.indexOf(s.count)}]`);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 3 });
    assert.equal(await stickers(), before + 3);
    await back(thirdPage);

    // Level 4: a plain jar and one one-of-two clue. Play right up to it, leave its ruled-out numbers standing and press
    // Next clue (one miss, explained as both true or neither), then take one hint and finish.
    const fourthPage = await landOpen(4);
    await tapNumber(30);
    await next();
    const pairAt = await page.evaluate(() => neo.scene.game.board.clues.findIndex((c) => c.pair));
    assert.ok(pairAt >= 0, 'a level-4 board has a one-of-two clue');
    assert.equal(await page.evaluate(() => neo.scene.game.board.clues.filter((c) => c.pair).length), 1);
    for (s = await state(); s.shown < pairAt + 1; s = await state()) {
      await solveClue();
      await next();
    }
    s = await state();
    assert.match(s.clues[s.shown - 1], /^Exactly one of these is true: /);
    await page.waitForTimeout(300);
    await screenshot('jar-clues-level-4-one-of-two-portrait');
    assert.ok(s.wrong.length > 0, 'the one-of-two clue rules something out');
    await next();
    s = await state();
    assert.equal(s.misses, 1, 'a board that does not hold is one miss');
    assert.match(s.note, /: (both are true|neither is true), and the clue says exactly one\.$/);
    await page.waitForTimeout(300);
    await tapNode('neo.scene.game.help');
    s = await state();
    assert.equal(s.hints, 1);
    for (const n of s.hint.lit) await tapNumber(n);
    await solveClue();
    await next();
    // At the last clue the earlier clues (one of them a long one-of-two) stay readable: old ones give way to "…".
    await throughClues(pairAt + 2, 'jar-clues-level-4-last-clue-portrait', async () => {
      const scale = await page.evaluate(() => neo.scene.game.note.scale.x);
      assert.ok(scale >= 0.9, `the earlier clues are drawn at ${scale}, below 0.9`);
    });
    s = await state();
    assert.equal(s.level, 4);
    await tapNode(`neo.scene.game.cards[${s.last.indexOf(s.count)}]`);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 4 });
    assert.equal(await stickers(), before + 4);
    await back(fourthPage);
    log(
      'Jar Clues: levels 1 to 4 from Lantern Lake at 390×625 with captions; First clue waiting for a guess, the guess moved free, level 1 swept clean; level 2 a ruled-out number left standing counted once and rechecked free, Help counted once and followed, rotation keeping the board, a card that was not the count chosen with no miss; level 3 a wrong check on a multiple, prime or square clue explained in its own terms, one hint followed; level 4 a wrong check on the one-of-two clue explained as both or neither, one hint followed, the earlier clues readable at the last clue; one sticker per round and return passed',
    );
  }

  /**
   * Level 6, Half full?: a jar with a half mark and one picture clue. Play up to it, leave the half it rules out standing
   * and press Next clue (one miss, explained by the jar's reading), take one hint, rotate, and finish with one sticker.
   */
  async function halfFull(before) {
    const id = 'jar-clues';
    const {
      landOpen,
      tapNumber,
      tapNode,
      next,
      state,
      solveClue,
      throughClues,
      finished,
      lastRound,
      back,
      stickers,
    } = helpers;
    const sixthPage = await landOpen(6);
    await tapNumber(30);
    await next();
    const picAt = await page.evaluate(() =>
      neo.scene.game.board.clues.findIndex((c) => c.kind === 'picture'),
    );
    assert.ok(picAt >= 0, 'a level-6 board has a picture clue');
    assert.deepEqual(
      await page.evaluate(() =>
        neo.scene.game.board.clues
          .filter((c) => c.kind === 'range' || c.kind === 'picture')
          .map((c) => c.kind),
      ),
      ['picture'],
    );
    let s = await state();
    assert.ok(
      (s.count >= 6 && s.count <= 22) || (s.count >= 38 && s.count <= 60),
      `count ${s.count} is clear of the mark`,
    );
    for (s = await state(); s.shown < picAt + 1; s = await state()) {
      await solveClue();
      await next();
    }
    s = await state();
    assert.equal(s.clues[s.shown - 1], 'Look at the jar. Is it more or less than half full?');
    await page.waitForTimeout(300);
    await screenshot('jar-clues-level-6-picture-clue-portrait');
    assert.ok(s.wrong.length > 0, 'the picture clue rules something out');
    await next();
    s = await state();
    assert.equal(s.misses, 1, 'a board that does not hold is one miss');
    assert.match(
      s.note,
      /still standing\. (The pebbles stop (above|below) the half mark|30 would put the pebbles right on the half mark)/,
    );
    await tapNode('neo.scene.game.help');
    s = await state();
    assert.equal(s.hints, 1);
    assert.match(s.note, /^The jar is (more|less) than half full\. In this row /);
    for (const n of s.hint.lit) await tapNumber(n);
    // Rotate sideways and back: the board keeps its marks.
    const crossed = (await state()).crossed;
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(400);
    assert.deepEqual((await state()).crossed, crossed);
    await page.setViewportSize({ width: 390, height: 625 });
    await page.waitForTimeout(400);
    await solveClue();
    await next();
    await throughClues(picAt + 2, 'jar-clues-level-6-last-look-portrait');
    s = await state();
    assert.equal(s.level, 6);
    await tapNode(`neo.scene.game.cards[${s.last.indexOf(s.count)}]`);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 6 });
    assert.equal(await stickers(), before + 1);
    await back(sixthPage);
    log(
      "Jar Clues level 6, Half full?: from Lantern Lake at 390×625 with captions; one picture clue and no range clue, the count clear of the half mark; the half it rules out left standing counted one miss and explained by the jar; Help counted once with the jar's reading and followed; rotation kept the marks; one sticker and return passed",
    );
  }

  /**
   * Level 7, Board to 100, on the short captioned phone: the paged board. Flip a page by its tab, one wrong check, one
   * Help whose row is on the other half (the board turns to it by itself), rotate, finish with one sticker.
   */
  async function boardTo100(before) {
    const id = 'jar-clues';
    const {
      landOpen,
      tapNumber,
      tapNode,
      next,
      state,
      solveClue,
      throughClues,
      finished,
      lastRound,
      back,
      stickers,
    } = helpers;
    const at = await landOpen(7);
    let s = await state();
    assert.equal(s.level, 7);
    assert.equal(s.paged, true, 'the short captioned phone shows the paged board');
    assert.equal(s.page, 0);
    await tapNumber(50);
    await tapNode('neo.scene.game.tabs[1]');
    assert.equal((await state()).page, 1);
    await screenshot('jar-clues-level-7-paged-51-100-portrait');
    await tapNode('neo.scene.game.tabs[0]');
    assert.equal((await state()).page, 0);
    await next();
    s = await state();
    assert.equal(s.clues.length, 5);
    assert.ok(s.count >= 6 && s.count <= 99);
    // A wrong check: the first clue left undone.
    await next();
    s = await state();
    assert.equal(s.misses, 1, 'a board that does not hold is one miss');
    assert.match(s.note, /(still standing|is crossed off)\./);
    await solveClue();
    await next();
    // Find a clue that rules out numbers on both halves; put the low half right, show it, and ask for Help.
    let helped = false;
    for (s = await state(); s.phase === 'clues' && !helped; s = await state()) {
      if (s.wrong.some((n) => n <= 50) && s.wrong.some((n) => n > 50)) {
        for (let i = 0; i < 60; i++) {
          const low = (await state()).wrong.filter((n) => n <= 50);
          if (!low.length) break;
          if ((await state()).page !== 0) await tapNode('neo.scene.game.tabs[0]');
          await tapNumber(low[0]);
        }
        if ((await state()).page !== 0) await tapNode('neo.scene.game.tabs[0]');
        await tapNode('neo.scene.game.help');
        s = await state();
        assert.equal(s.hints, 1, JSON.stringify(s));
        assert.equal(s.page, 1, `Help on the other half turns the board to it: ${JSON.stringify(s)}`);
        assert.match(s.note, /^On 51 to 100: /);
        await page.waitForTimeout(300);
        await screenshot('jar-clues-level-7-help-other-half-portrait');
        helped = true;
      }
      await solveClue();
      if ((await state()).shown < s.clues.length) await next();
      else break;
    }
    assert.ok(helped, 'some clue rules out numbers on both halves');
    const crossed = (await state()).crossed;
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(400);
    assert.deepEqual((await state()).crossed, crossed);
    await page.setViewportSize({ width: 390, height: 625 });
    await page.waitForTimeout(400);
    s = await state();
    await throughClues(s.shown, 'jar-clues-level-7-last-look-portrait');
    s = await state();
    await tapNode(`neo.scene.game.cards[${s.last.indexOf(s.count)}]`);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 7 });
    assert.equal(await stickers(), before + 1);
    await back(at);
    log(
      'Jar Clues level 7, Board to 100: from Lantern Lake at 390×625 with captions, the paged board; tabs turned the page both ways; a wrong check counted one miss; Help on a row of the other half turned the board to it with "On 51 to 100"; rotation kept the marks; one sticker and return passed',
    );
  }

  let helpers;
  return { jarCluesPlay };
}
