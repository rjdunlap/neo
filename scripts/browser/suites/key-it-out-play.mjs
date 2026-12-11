import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  /** `school`: only level 5, the school form, from a school-age profile (BROWSER_SUITE=keyitout5). */
  async function keyItOutPlay(school = false) {
    const id = 'key-it-out';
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
    const settled = () =>
      page.waitForFunction(() => ['play', 'done'].includes(neo.scene.game.state.phase), null, {
        timeout: 15000,
      });
    /** Choose sketch `i` with real taps: the Sketches tab when the Key page is open upright, then its cell. */
    const choose = async (i) => {
      const s = await state();
      if (s.chosen === i) return;
      const upright = await page.evaluate(() => neo.view.upright);
      if (upright && s.tab !== 'sketches') await tapNode('neo.scene.game.sketchesTab');
      await tapNode(`neo.scene.game.cells[${i}]`);
      assert.equal((await state()).chosen, i);
    };
    /** A real tap on the Key page: a question (`end` 'question') or a branch end, slid into view first. */
    const tapKey = async (t) => {
      if ((await state()).tab !== 'key' && (await page.evaluate(() => neo.view.upright)))
        await tapNode('neo.scene.game.keyTab');
      const at = await page.evaluate((t) => {
        const g = neo.scene.game;
        const p = g.key.toGlobal(g.keySpot(t));
        return { x: p.x, y: p.y };
      }, t);
      await page.waitForTimeout(60);
      await tapAt(at);
    };
    /**
     * Give `name` to the chosen sketch by tapping the branch end that ends in it. At level 6 a name in the entry needs the
     * entry open (its branch end first), and any other name the key (the entry's back arrow first).
     */
    const giveName = async (name) => {
      const turn = await page.evaluate((name) => {
        const g = neo.scene.game;
        const e = g.key.entry;
        if (!e) return null;
        const at = name === e.one || name === e.other;
        if (at && !g.entryOpen) return g.key.entryEnd();
        if (!at && g.entryOpen) return { q: e.q, end: 'back' };
        return null;
      }, name);
      if (turn) await tapKey(turn);
      const t = await page.evaluate((name) => neo.scene.game.nameEnd(name), name);
      await tapKey(t);
    };
    const name = async (i, n) => {
      await choose(i);
      await giveName(n);
      await settled();
    };
    /** The game's own hint, read from the page without counting it. */
    const nextStep = () =>
      page.evaluate(async () => {
        const logic = await import('/src/games/key-it-out/logic.ts');
        const g = neo.scene.game;
        const h = logic.hint(g.board, g.page);
        return h && { sketch: h.sketch, name: h.name };
      });
    const playOut = async () => {
      for (let i = 0; i < 12; i++) {
        await settled();
        if ((await state()).phase === 'done') return;
        const step = await nextStep();
        if (!step) return;
        await name(step.sketch, step.name);
      }
      assert.fail('The page should fill within twelve namings');
    };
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
        assert.equal(more, true, 'Key It Out should appear on a later page of Lantern Lake');
        await page.evaluate(() => neo.scene.turnPage(1));
        await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
        await page.waitForTimeout(300);
      }
      const landPage = await page.evaluate(() => neo.scene.page);
      await tapNode("neo.scene.showing.find(({ mod }) => mod.id === 'key-it-out').node");
      await scene('GameScene');
      await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
      assert.equal(await page.evaluate(() => neo.scene.level), level);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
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

    const before = await stickers();
    if (school) {
      // KEYITOUT_ONLY=5 or 6 plays one school level.
      const only = process.env.KEYITOUT_ONLY;
      if (only !== '6') await schoolPlay();
      if (only !== '5') await entryPlay();
      return;
    }

    /**
     * Level 6 *Read the entry*: the key prints two questions and its last branch opens the written entry. Fill a page that
     * is wrong at the entry (one miss, the entry opens with the line lit), rotate with the entry open, lift and refill
     * (free), Help, then finish with one sticker.
     */
    async function entryPlay() {
      const had = await stickers();
      const landPage = await landOpen(6, 'school');
      let s = await state();
      assert.equal(s.level, 6);
      const e = await page.evaluate(() => {
        const g = neo.scene.game;
        return { ...g.key.entry, rows: g.key.count, end: g.key.entryEnd() };
      });
      assert.equal(e.rows, 2, 'the key prints two questions');
      assert.ok(e.end, 'a branch ends in the entry');
      // A full page with no two right whose first fault is at the entry.
      const wrong = await page.evaluate(async (q) => {
        const logic = await import('/src/games/key-it-out/logic.ts');
        const g = neo.scene.game;
        const ans = g.board.sketches.map((x) => x.name);
        const perms = (xs) =>
          xs.length < 2
            ? [xs]
            : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));
        for (const names of perms(ans)) {
          if (names.filter((n, i) => n === ans[i]).length > 1) continue;
          const f = logic.fault(g.board, { names, stamped: names.map(() => false) });
          if (f && f.kind === 'key' && f.q === q) return names;
        }
        return null;
      }, e.q);
      let smallest = 0;
      if (wrong) {
        for (let i = 0; i < 4; i++) await name(i, wrong[i]);
        s = await state();
        assert.equal(s.misses, 1, 'a full wrong page is one miss');
        assert.equal(s.entry, true, 'a fault at the entry opens it');
        assert.match(s.note, /The entry says \w+ is the (one with|other one)/);
        smallest = await page.evaluate(() => {
          const g = neo.scene.game;
          const q = g.key.entry.q;
          return Math.min(
            ...['back', 'yes', 'no'].map((end) => g.key.boxOf({ q, end })).map((b) => Math.min(b.w, b.h)),
          );
        });
        assert.ok(smallest >= 100, `smallest entry target ${smallest}`);
        await page.waitForTimeout(300);
        await screenshot('key-it-out-level-6-entry-fault-portrait');
        // Rotate with the entry open: it stays open with the page.
        const { tab: _t, ...kept } = s;
        await page.setViewportSize(landscape);
        await page.waitForFunction(() => !neo.view.upright);
        const { tab: _u, ...side } = await state();
        assert.deepEqual(side, kept, 'rotating keeps the page and the open entry');
        await page.waitForTimeout(300);
        await screenshot('key-it-out-level-6-entry-sideways');
        await page.setViewportSize(portrait);
        await page.waitForFunction(() => neo.view.upright);
        // Revise: lift the explained name and give it back, free.
        const again = s.chosen;
        await tapNode('neo.scene.game.plate');
        assert.equal((await state()).names[again], null);
        await giveName(wrong[again]);
        await settled();
        assert.equal((await state()).misses, 1, 'the same full page is not counted again');
      } else
        log(
          'Key It Out level 6: this board has no wrong page whose first fault is at the entry; skipped that part',
        );
      // Help, then play it out by the hints, through the entry and back.
      await tapNode('neo.scene.game.help');
      s = await state();
      assert.equal(s.hints, 1);
      await playOut();
      await finished(id);
      s = await state();
      assert.deepEqual(s.names, s.answer);
      assert.deepEqual(await lastRound(), { misses: wrong ? 1 : 0, hints: 1, level: 6 });
      assert.equal(await stickers(), had + 1);
      await back(landPage);
      log(
        `Key It Out level 6 (school) at 390×625 with captions: a two-row key ending in the entry, ${wrong ? `a full page wrong at the entry counted once with the entry opened and the line lit (targets at least ${smallest} units), rotation keeping the open entry, lift and refill free, ` : ''}Help, play-out through the entry, one sticker and return passed`,
      );
    }

    /**
     * Level 5 from a school-age profile: four sketches, three questions, stamps in pairs, 100-unit targets. Name one right,
     * rotate with the page partly filled, fill the rest wrong (one miss), lift and refill (free), Help, then finish.
     */
    async function schoolPlay() {
      const landPage = await landOpen(5, 'school');
      let s = await state();
      assert.equal(s.level, 5);
      assert.equal(s.names.length, 4);
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.board.key.length, neo.scene.game.board.guide.length]),
        [3, 4],
      );
      // Every target at least 100 units: the key's question and branch ends, the tabs, Help and the plate.
      const smallest = await page.evaluate(() => {
        const g = neo.scene.game;
        const L = g.L;
        const boxes = [L.plate, L.tabs.key, L.tabs.help, L.tabs.sketches, L.prev, L.next];
        for (let q = 0; q < 3; q++)
          for (const end of ['question', 'yes', 'no']) boxes.push(g.key.boxOf({ q, end }));
        return Math.min(...boxes.map((b) => Math.min(b.w, b.h)));
      });
      assert.ok(smallest >= 100, `smallest target ${smallest}`);
      const answer = s.answer;
      await choose(0);
      await tapKey({ q: 0, end: 'question' });
      await name(0, answer[0]);
      s = await state();
      assert.deepEqual(s.stamped, [false, false, false, false], 'one right name is not stamped');
      await page.waitForTimeout(300);
      await screenshot('key-it-out-level-5-key-portrait');
      // Rotate with the page partly filled: the names, chosen sketch and counts stay.
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => !neo.view.upright);
      const { tab: _t, ...kept } = s;
      const { tab: _u, ...side } = await state();
      assert.deepEqual(side, kept, 'rotating keeps the partly filled page');
      assert.equal(
        await page.evaluate(() => neo.scene.game.prev.visible),
        false,
        'sideways the grid chooses, no arrows',
      );
      await page.waitForTimeout(300);
      await screenshot('key-it-out-level-5-sideways');
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      // The other three each take the next one's name: one right in all, so nothing stamps and the full page is judged.
      const wrong = [answer[0], answer[2], answer[3], answer[1]];
      for (let i = 1; i < 4; i++) await name(i, wrong[i]);
      s = await state();
      assert.deepEqual(s.names, wrong);
      assert.equal(s.misses, 1, 'a full wrong page is one miss');
      assert.match(s.note, /^Sketch \d+ is named \w+\. The key reaches/);
      // Revise: lift the explained name and give it back, the same page again, free.
      const again = s.chosen;
      await tapNode('neo.scene.game.plate');
      assert.equal((await state()).names[again], null);
      await giveName(wrong[again]);
      await settled();
      assert.equal((await state()).misses, 1, 'the same full page is not counted again');
      // Help: one hint; following it makes two right, and the warden stamps those two.
      await tapNode('neo.scene.game.help');
      s = await state();
      assert.equal(s.hints, 1);
      assert.match(s.note, /Name sketch \d+ \w+\.$/);
      await giveName(s.hint.name);
      await settled();
      s = await state();
      assert.equal(s.stamped.filter(Boolean).length, 2, 'two right names are stamped together');
      await playOut();
      await finished(id);
      s = await state();
      assert.deepEqual(s.names, s.answer);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 5 });
      assert.equal(await stickers(), before + 1);
      await back(landPage);
      log(
        `Key It Out level 5 (school) from Lantern Lake page ${landPage + 1} at 390×625 with captions: four sketches and a three-question key, every target at least ${smallest} units, rotation with a partly filled page (no arrows sideways), a full wrong page counted once and refilled free, Help, two stamped together, one sticker and return passed`,
      );
    }

    // Level 1: read the key from question 1, follow a branch, then name all six; two stampings, no misses.
    const firstPage = await landOpen(1);
    let s = await state();
    assert.equal(s.level, 1);
    assert.equal(s.names.length, 6);
    await choose(1);
    assert.equal((await state()).tab, 'key', 'choosing a sketch upright opens the key');
    await tapKey({ q: 0, end: 'question' });
    const branch = await page.evaluate(() => {
      const g = neo.scene.game;
      const q = g.board.key[0];
      return ['yes', 'no'].find((e) => 'q' in q[e]);
    });
    if (branch) {
      await tapKey({ q: 0, end: branch });
      s = await state();
      assert.equal(
        s.names.every((n) => n === null),
        true,
        'following a branch names nothing',
      );
    }
    await page.waitForTimeout(300);
    await screenshot('key-it-out-level-1-key-portrait');
    // The capture strip: each part's three values on an otherwise fixed creature, then the four hidden forms.
    await page.evaluate(async () => {
      // The game's own Graphics class, so the strip uses the page's one Pixi.
      const Graphics = neo.scene.game.cellArt.constructor;
      const { drawSketch } = await import('/src/games/key-it-out/art.ts');
      const { LOOKS } = await import('/src/games/key-it-out/logic.ts');
      const g = new Graphics();
      g.label = 'capture';
      g.rect(0, 0, 768, 1240).fill(0xffffff);
      const base = [0, 0, 0, 0];
      for (let p = 0; p < 4; p++)
        for (let v = 0; v < 3; v++) {
          const look = base.slice();
          look[p] = v;
          drawSketch(
            g,
            LOOKS[look[0] * 27 + look[1] * 9 + look[2] * 3 + look[3]],
            [],
            0,
            140 + v * 245,
            130 + p * 220,
            0.75,
            false,
          );
        }
      for (let p = 0; p < 4; p++) drawSketch(g, LOOKS[40], [p], 0, 105 + p * 185, 1010, 0.62, false);
      neo.scene.game.ctx.stage.addChild(g);
    });
    await page.waitForTimeout(200);
    await screenshot('key-it-out-capture-strip');
    await page.evaluate(() => neo.scene.game.ctx.stage.getChildByLabel('capture').destroy());
    await playOut();
    await finished(id);
    s = await state();
    assert.deepEqual(s.names, s.answer);
    assert.equal(await stickers(), before + 1);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    await back(firstPage);

    // Level 2: fill the page with no right name, so nothing is stamped and the full page is judged.
    const secondPage = await landOpen(2);
    s = await state();
    assert.equal(s.level, 2);
    const answer = s.answer;
    const wrong = answer.map((_, i) => answer[(i + 1) % answer.length]);
    for (let i = 0; i < answer.length; i++) await name(i, wrong[i]);
    s = await state();
    assert.deepEqual(s.names, wrong);
    assert.equal(s.misses, 1, 'a full wrong page is one miss');
    assert.notEqual(s.fault, null);
    assert.match(s.note, /^Sketch \d+ is named \w+\. The key reaches/);
    // Lift a name and put it back: the same page again replays the explanation, free.
    const again = s.chosen;
    await tapNode('neo.scene.game.plate');
    assert.equal((await state()).names[again], null);
    await giveName(wrong[again]);
    await settled();
    s = await state();
    assert.deepEqual(s.names, wrong);
    assert.equal(s.misses, 1, 'the same full page is not counted again');
    // Help: one hint, counted once; asked again on the same page, free.
    await tapNode('neo.scene.game.help');
    await tapNode('neo.scene.game.help');
    s = await state();
    assert.equal(s.hints, 1);
    assert.equal(s.chosen, s.hint.sketch);
    assert.equal(s.tab, 'key');
    assert.match(s.note, /Name sketch \d+ \w+\.$/);
    await page.waitForTimeout(300);
    await screenshot('key-it-out-level-2-hint-portrait');
    // Rotating keeps the page, the chosen sketch, the hint and the counts.
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    const { tab: _tab, ...kept } = s;
    const { tab: _sideTab, ...side } = await state();
    assert.deepEqual(side, kept, 'rotating keeps the page, the chosen sketch and the hint');
    await screenshot('key-it-out-level-2-sideways');
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    // Follow the hint, then name the rest.
    await giveName(s.hint.name);
    await settled();
    assert.equal((await state()).names[s.hint.sketch], s.hint.name);
    await playOut();
    await finished(id);
    s = await state();
    assert.deepEqual(s.names, s.answer);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 2 });
    assert.equal(await stickers(), before + 2);
    await back(secondPage);

    // Level 4: twelve names in the guide, notes and the Table page.
    const fourthPage = await landOpen(4);
    s = await state();
    assert.equal(s.level, 4);
    assert.equal(s.names.length, 9);
    assert.equal(await page.evaluate(() => neo.scene.game.board.guide.length), 12);
    await choose(0);
    await tapNode('neo.scene.game.tableTab');
    assert.equal((await state()).tab, 'table');
    /** A real tap on the Table page: a row's name (`cell` -1) or one of its cells, slid into view first. */
    const tapTable = async (t) => {
      if ((await state()).tab !== 'table') await tapNode('neo.scene.game.tableTab');
      const at = await page.evaluate((t) => {
        const g = neo.scene.game;
        const p = g.table.toGlobal(g.tableSpot(t));
        return { x: p.x, y: p.y };
      }, t);
      await page.waitForTimeout(60);
      await tapAt(at);
    };
    // A cell speaks and names nothing; a row's name names the chosen sketch, and the plate lifts it off again.
    await tapTable({ row: 0, cell: 1 });
    assert.equal(
      (await state()).names.every((n) => n === null),
      true,
      'a table cell names nothing',
    );
    const firstName = await page.evaluate(() => neo.scene.game.board.guide[0].name);
    await tapTable({ row: 0, cell: -1 });
    await settled();
    assert.equal((await state()).names[0], firstName, 'a table name names the chosen sketch');
    await page.waitForTimeout(300);
    await screenshot('key-it-out-level-4-table-portrait');
    await tapNode('neo.scene.game.plate');
    assert.equal((await state()).names[0], null);
    // A full wrong page with no right name, built so that sketch 1's name is one its note rules out, when the board has one.
    const plan = await page.evaluate(async () => {
      const logic = await import('/src/games/key-it-out/logic.ts');
      const b = neo.scene.game.board;
      const answer = b.sketches.map((x) => x.name);
      const names = answer.map((_, i) => answer[(i + 1) % answer.length]);
      for (const c of b.guide) {
        const n = c.name;
        if (n === answer[0] || !logic.keyFits(b, 0, n) || logic.fits(b, 0, n)) continue;
        const at = names.indexOf(n);
        if (at >= 0) names[at] = names[0];
        names[0] = n;
        break;
      }
      const page = { names, stamped: names.map(() => false) };
      return { names, right: logic.rightOpen(b, page).length, kind: logic.fault(b, page)?.kind };
    });
    assert.ok(plan.right <= 2);
    for (let i = 0; i < plan.names.length; i++) await name(i, plan.names[i]);
    s = await state();
    assert.deepEqual(s.names, plan.names);
    assert.equal(s.misses, 1, 'a full wrong page is one miss');
    assert.match(s.note, /^Sketch \d+ is named \w+\. The (key reaches|table says)/);
    if (plan.kind === 'table') {
      assert.equal(s.tab, 'table', 'a note the table disagrees with opens the Table page');
      assert.notEqual(s.tableFault, null);
      await page.waitForTimeout(300);
      await screenshot('key-it-out-level-4-table-fault-portrait');
    }
    // An unused name replacing a wrong one keeps the page full: a revision of a judged page, not judged again.
    const swap = await page.evaluate(() => {
      const g = neo.scene.game;
      const { names } = g.page;
      const answer = g.board.sketches.map((x) => x.name);
      const unused = g.board.guide.map((c) => c.name).filter((n) => !names.includes(n));
      for (let i = 0; i < names.length; i++)
        for (const n of unused) if (names[i] !== answer[i] && n !== answer[i]) return { i, n };
      return null;
    });
    await name(swap.i, swap.n);
    s = await state();
    assert.equal(s.names[swap.i], swap.n);
    assert.equal(s.names.includes(null), false, 'the page is still full');
    assert.equal(s.misses, 1, 'a revision of a full page is not judged');
    assert.deepEqual([s.fault, s.tableFault], [null, null]);
    await tapNode('neo.scene.game.help');
    s = await state();
    assert.equal(s.hints, 1);
    assert.equal(s.tab, s.hint.line === 'note' ? 'table' : 'key', 'a hint opens the page its working is on');
    assert.match(s.note, /Name sketch \d+ \w+\.$/);
    await giveName(s.hint.name);
    await settled();
    assert.equal((await state()).names[s.hint.sketch], s.hint.name);
    // Lift the names still wrong, then name the rest.
    const wrongNow = await page.evaluate(() => {
      const g = neo.scene.game;
      return g.page.names.flatMap((n, i) =>
        !g.page.stamped[i] && n !== g.board.sketches[i].name ? [i] : [],
      );
    });
    for (const i of wrongNow) {
      await choose(i);
      await tapNode('neo.scene.game.plate');
    }
    assert.equal((await state()).misses, 1);
    await playOut();
    await finished(id);
    s = await state();
    assert.deepEqual(s.names, s.answer);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 4 });
    assert.equal(await stickers(), before + 3);
    await back(fourthPage);
    log(
      `Key It Out level 4: twelve names, the Table page (a cell spoken, a name given and lifted), a full wrong page (${plan.kind} fault) counted once, an unused name swapped in unjudged, Help, one sticker and return passed`,
    );
    log(
      'Key It Out: both levels from Lantern Lake at 390×625 with captions, a key question read and a branch followed (free), level 1 named in two stampings, a full wrong page counted once and refilled free, Help counted once, rotation keeping the page, one sticker per round and return passed',
    );
  }

  const keyItOutSchoolPlay = () => keyItOutPlay(true);
  return { keyItOutPlay, keyItOutSchoolPlay };
}
