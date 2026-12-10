import assert from 'node:assert/strict';

/**
 * Workshop Detective level 1 at 390 × 625 with captions, through Lantern Lake's page: a wrong opening Check (one miss),
 * Help (hint 1), the opening Check, a repeat of an opening setup (no miss, no card), a separating try, a both-fit Check
 * (the second miss and the assisted hint), the right marks, rotation, and one sticker.
 */
export function createSuite({ page, ready, scene, finished, screenshot, log, launch }) {
  async function workshopDetectivePlay() {
    const id = 'workshop-detective';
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
          counts: { misses: g.counts.misses, hints: g.counts.hints },
          marks: { ...g.marks },
          records: g.records.map((r) => r.join('')),
          opened: g.opened,
          hint: g.hint,
          light: g.light,
          busy: g.busy,
          left: g.noteAt(0),
          status: g.status.text,
        };
      });
    const game = 'neo.scene.game';
    const toggle = async (note, mark) => {
      const side = await page.evaluate((note) => neo.scene.game.sideOf(note), note);
      await tap(`${game}.toggles[${side}][${mark === 'fits' ? 0 : 1}].node`);
    };
    const setMarks = async (P, Q) => {
      for (const [note, want] of [
        ['P', P],
        ['Q', Q],
      ])
        if ((await state()).marks[note] !== want) await toggle(note, want);
      assert.deepEqual((await state()).marks, { P, Q });
    };
    const check = () => tap(`${game}.checkButton.node`);
    const help = () => tap(`${game}.helpButton.node`);
    const tryIt = () => tap(`${game}.tryButton.node`);
    const flipNote = async (note) => {
      const side = await page.evaluate((note) => neo.scene.game.sideOf(note), note);
      await tap(`${game}.levers[${side}].node`);
    };
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);

    const before = await stickers();
    // The classic map asks for landscape; the upright round then turns to portrait.
    await page.setViewportSize(landscape);
    await page.evaluate((id) => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = kit.store.data.profile.band = 'grownup';
      kit.store.data.settings.showWords = true;
      kit.store.data.settings.howToCards = false;
      kit.store.stats(id).pinned = 1;
      neo.go.land('lantern-lake');
    }, id);
    await scene('LandScene');
    while (await page.evaluate((id) => !neo.scene.showing.some(({ mod }) => mod.id === id), id)) {
      const current = await page.evaluate(() => neo.scene.page);
      assert.equal(
        await page.evaluate(() => neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1),
        true,
        'Workshop Detective is on a Lantern Lake page',
      );
      await page.evaluate(() => neo.scene.turnPage(1));
      await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
      await page.waitForTimeout(300);
    }
    const landPage = await page.evaluate(() => neo.scene.page);
    await tap("neo.scene.showing.find(({ mod }) => mod.id === 'workshop-detective').node");
    await scene('GameScene');
    await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);

    let s = await state();
    assert.deepEqual(s.records, ['00', '11']);
    // The levers are latched before the opening Check: free.
    await flipNote('P');
    await tryIt();
    s = await state();
    assert.deepEqual(s.records, ['00', '11']);
    assert.deepEqual(s.counts, { misses: 0, hints: 0 });
    // An incomplete Check is free.
    await toggle('P', 'fits');
    await check();
    assert.deepEqual((await state()).counts, { misses: 0, hints: 0 });
    // One note ruled out: one miss; the same marks again replay it, free.
    await setMarks('fits', 'out');
    await check();
    await check();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.match(s.status, /fits every record so far/);
    // Help: hint 1, counted once.
    await help();
    await help();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });
    assert.equal(s.hint.step, 1);
    // The opening Check passes and the case stays open.
    await setMarks('fits', 'fits');
    await check();
    s = await state();
    assert.equal(s.opened, true);
    assert.match(s.status, /^Right: both notes fit both records/);
    // A repeat of an opening setup: no miss, no new card.
    await tryIt();
    s = await state();
    assert.deepEqual(s.records, ['00', '11']);
    assert.match(s.status, /A repeat adds nothing new/);
    // A separating try: shell (or star) up, the other down.
    await flipNote('P');
    await tryIt();
    s = await state();
    assert.deepEqual(s.records, ['00', '11', '10']);
    // Both fit is now a miss: the second, and the assisted hint names the deciding record.
    await check();
    await page.waitForFunction(() => neo.scene.game.hint?.step === 3, null, { timeout: 20000 });
    s = await state();
    assert.deepEqual(s.counts, { misses: 2, hints: 2 });
    assert.match(s.status, /^Record 3 rules out the/);
    await screenshot('workshop-detective-portrait');
    const out = s.hint.out;
    const truth = out === 'P' ? 'Q' : 'P';
    await setMarks(truth === 'P' ? 'fits' : 'out', truth === 'Q' ? 'fits' : 'out');
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    const turned = await state();
    assert.deepEqual(turned.records, ['00', '11', '10']);
    await screenshot('workshop-detective-sideways');
    await check();
    await finished(id);
    assert.equal(await stickers(), before + 1);
    const last = await page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);
    assert.deepEqual(last, { misses: 2, hints: 2, level: 1 });
    await page.waitForFunction(() => neo.scene.after?.home);
    await tap('neo.scene.after.home');
    await scene('LandScene');
    assert.deepEqual(await page.evaluate(() => [neo.scene.land.id, neo.scene.page]), [
      'lantern-lake',
      landPage,
    ]);
    log('workshop detective: two misses, two hints, one sticker, back to the same Lantern Lake page');
  }
  /**
   * Level 2, three notes, upright at 390 × 625 with captions: the opening Check, a test that leaves two notes (a dim
   * with one lever up), a Check that keeps a ruled-out note (one miss), the narrowed Check (right, still open), Help for
   * the test that tells the last two apart, and the close with one sticker.
   */
  async function workshopDetectiveThreePlay() {
    const id = 'workshop-detective';
    const game = 'neo.scene.game';
    const tap = (expression) =>
      page
        .evaluate((expression) => kit.tapOn(Function(`return (${expression})`)()), expression)
        .then(() => page.waitForTimeout(145));
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          counts: { misses: g.counts.misses, hints: g.counts.hints },
          marks: [...g.marks],
          records: g.records.map((r) => r.join('')),
          setting: g.setting.join(''),
          opened: g.opened,
          hint: g.hint,
          status: g.status.text,
          // The rule is fixed by the look; the play reads it to pick a test that leaves two notes.
          truth: {
            shell: { blue: 0, pink: 1, green: 2, orange: 0, teal: 1, lavender: 2 },
            star: { blue: 1, pink: 2, green: 0, orange: 2, teal: 0, lavender: 1 },
          }[g.look.trio][g.look.shade],
        };
      });
    const setMarks = async (want) => {
      for (const n of [0, 1, 2])
        if ((await state()).marks[n] !== want[n])
          await tap(`${game}.toggles[${n}][${want[n] === 'fits' ? 0 : 1}].node`);
      assert.deepEqual((await state()).marks, want);
    };
    const setLevers = async (want) => {
      for (const n of [0, 1, 2])
        if ((await state()).setting[n] !== want[n]) await tap(`${game}.levers[${n}].node`);
      assert.equal((await state()).setting, want);
    };
    const check = () => tap(`${game}.checkButton.node`);
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const before = await stickers();
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.showWords = true;
    });
    await page.setViewportSize({ width: 390, height: 625 });
    await launch(id, 2, 'Mia', 'grownup');
    await page.waitForFunction(() => neo.scene.game?.records?.length === 2);
    let s = await state();
    assert.deepEqual(s.records, ['000', '111']);
    // The opening Check: all three fit.
    await setMarks(['fits', 'fits', 'fits']);
    await check();
    s = await state();
    assert.equal(s.opened, true);
    assert.deepEqual(s.counts, { misses: 0, hints: 0 });
    // A test that leaves two: a lever that is not the right one, up alone, gives dim.
    const wrong = [0, 1, 2].find((n) => n !== s.truth);
    const lone = [0, 1, 2].map((n) => (n === wrong ? '1' : '0')).join('');
    await setLevers(lone);
    await tap(`${game}.tryButton.node`);
    s = await state();
    assert.deepEqual(s.records, ['000', '111', lone]);
    // Keeping the ruled-out note: one miss naming record 3.
    await check();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.match(s.status, /^Record 3 rules out the/);
    // The narrowed Check: right, the case stays open.
    const narrowed = [0, 1, 2].map((n) => (n === wrong ? 'out' : 'fits'));
    await setMarks(narrowed);
    await check();
    s = await state();
    assert.match(s.status, /still fit\. Find a test that tells them apart/);
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    // Help: the test that tells the last two apart.
    await tap(`${game}.helpButton.node`);
    s = await state();
    assert.equal(s.hint.step, 4);
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });
    await screenshot('workshop-detective-three-hint');
    await setLevers(s.hint.setup.join(''));
    await tap(`${game}.tryButton.node`);
    s = await state();
    assert.equal(s.records.length, 4);
    await setMarks([0, 1, 2].map((n) => (n === s.truth ? 'fits' : 'out')));
    await screenshot('workshop-detective-three-decided');
    await check();
    await finished(id);
    assert.equal(await stickers(), before + 1);
    const last = await page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);
    assert.deepEqual(last, { misses: 1, hints: 1, level: 2 });
    log('workshop detective level 2: a test left two notes, one miss, the narrowed Check, one hint, closed');
  }
  /**
   * Level 3, We cannot tell, upright at 390 × 844 with captions: a pegged "cannot tell" lamp (press We cannot tell
   * too early for a miss naming the splitting test, try it, mark, press We cannot tell and finish with one sticker),
   * then a one-note pegged lamp closing by Check.
   */
  async function workshopDetectiveFourPlay() {
    const id = 'workshop-detective';
    const game = 'neo.scene.game';
    const tap = (expression) =>
      page
        .evaluate((expression) => kit.tapOn(Function(`return (${expression})`)()), expression)
        .then(() => page.waitForTimeout(145));
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const rule = {
          shell: { blue: 'joined', pink: 2, green: 'joined', orange: 'joined', teal: 0, lavender: 1 },
          star: { blue: 'joined', pink: 'joined', green: 0, orange: 'joined', teal: 2, lavender: 0 },
        }[g.look.trio][g.look.shade];
        return {
          counts: { misses: g.counts.misses, hints: g.counts.hints },
          marks: [...g.marks],
          records: g.records.map((r) => r.join('')),
          setting: g.setting.join(''),
          opened: g.opened,
          peg: g.peg ? [...g.peg] : null,
          rule,
          status: g.status.text,
        };
      });
    const setMarks = async (want) => {
      for (const n of [0, 1, 2])
        if ((await state()).marks[n] !== want[n])
          await tap(`${game}.toggles[${n}][${want[n] === 'fits' ? 0 : 1}].node`);
      assert.deepEqual((await state()).marks, want);
    };
    const check = () => tap(`${game}.checkButton.node`);
    const claim = () => tap(`${game}.cannotTellButton.node`);
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const launchLook = async (wantJoined) => {
      for (let i = 0; i < 30; i++) {
        await launch(id, 3, 'Mia', 'grownup');
        await page.waitForFunction(() => neo.scene.game?.records?.length === 2);
        const s = await state();
        if (s.peg && (wantJoined ? s.rule === 'joined' : typeof s.rule === 'number')) return s;
        await page.evaluate((id) => {
          kit.store.stats(id).plays++;
        }, id);
      }
      throw new Error(`Could not find level 3 pegged look (wantJoined=${wantJoined})`);
    };

    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.showWords = true;
    });
    await page.setViewportSize({ width: 390, height: 844 });

    // Part 1: pegged "cannot tell" lamp.
    const before1 = await stickers();
    let s = await launchLook(true);
    assert.deepEqual(s.records, ['000', '111']);
    // We cannot tell is latched before the opening Check: free.
    await claim();
    s = await state();
    assert.equal(s.opened, false);
    assert.deepEqual(s.counts, { misses: 0, hints: 0 });
    // Opening Check passes.
    await setMarks(['fits', 'fits', 'fits']);
    await check();
    s = await state();
    assert.equal(s.opened, true);
    // Press We cannot tell too early: one miss naming the splitting test.
    await claim();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.match(s.status, /would tell the .* note from the .* note\. Try it\./);
    // Flip one joined lever and verify both joined levers move together, then flip back and test the free lever up.
    const free = [0, 1, 2].find((n) => !s.peg.includes(n));
    await tap(`${game}.levers[${s.peg[0]}].node`);
    s = await state();
    assert.equal(s.setting[s.peg[0]], '1');
    assert.equal(s.setting[s.peg[1]], '1');
    // Try joined pair up, free down (splits the free note from the joined pair).
    await tap(`${game}.tryButton.node`);
    s = await state();
    assert.deepEqual(s.records, ['000', '111', s.peg.includes(0) ? '110' : '011']);
    // Mark joined pair fits, free out.
    await setMarks([0, 1, 2].map((n) => (n === free ? 'out' : 'fits')));
    await screenshot('workshop-detective-three-pegged');
    // Check on the inseparable pair says narrowed + "Can any setting tell them apart?", free.
    await check();
    s = await state();
    assert.match(s.status, /Can any setting tell them apart\?/);
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    // Press We cannot tell and finish with one sticker.
    await claim();
    await finished(id);
    assert.equal(await stickers(), before1 + 1);

    // Part 2: one-note pegged lamp closing by Check.
    const before2 = await stickers();
    s = await launchLook(false);
    await setMarks(['fits', 'fits', 'fits']);
    await check();
    const truth = s.rule;
    const free2 = [0, 1, 2].find((n) => !s.peg.includes(n));
    assert.equal(truth, free2);
    await tap(`${game}.levers[${free2}].node`);
    await tap(`${game}.tryButton.node`);
    await setMarks([0, 1, 2].map((n) => (n === truth ? 'fits' : 'out')));
    await check();
    await finished(id);
    assert.equal(await stickers(), before2 + 1);
    log(
      'workshop detective level 3: pegged cannot-tell and pegged one-note lamps closed with one sticker each',
    );
  }
  /**
   * Level 4, Every lamp?, at 390 × 844 with captions on a one-differs bench where lamp 2 fits and lamp 3 rules out:
   * Every lamp first (a miss naming open lamp 2), test lamp 2, test lamp 3, Every lamp again (a second miss naming
   * lamp 3's record, then the assisted hint), then Not every lamp and one sticker.
   */
  async function workshopDetectiveScopePlay() {
    const id = 'workshop-detective';
    const game = 'neo.scene.game';
    const tap = (expression) =>
      page
        .evaluate((expression) => kit.tapOn(Function(`return (${expression})`)()), expression)
        .then(() => page.waitForTimeout(145));
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        // Level 1's look table: for each pair, the shades whose left lever's note is true.
        const leftTrue = {
          shell: { pLeft: ['blue', 'green'], pRight: ['pink', 'orange'] },
          star: { pLeft: ['blue', 'orange'], pRight: ['pink', 'green'] },
        };
        const truth = (l) => {
          const leftWins = leftTrue[l.pair][l.pLeft ? 'pLeft' : 'pRight'].includes(l.shade);
          const left = l.pLeft ? 'P' : 'Q';
          return leftWins ? left : left === 'P' ? 'Q' : 'P';
        };
        return {
          counts: { misses: g.counts.misses, hints: g.counts.hints },
          kind: g.bench.kind,
          finding: g.bench.finding,
          follows: g.bench.lamps.map((l) => truth(l) === g.bench.finding),
          at: g.at,
          records: g.records.map((r) => r.map((s) => s.join(''))),
          hint: g.hint,
          status: g.status.text,
        };
      });
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);

    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.showWords = true;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const before = await stickers();
    let s;
    for (let i = 0; i < 40; i++) {
      await launch(id, 4, 'Mia', 'grownup');
      await page.waitForFunction(() => neo.scene.game?.bench?.lamps?.length === 3);
      s = await state();
      if (s.kind === 'one-differs' && s.follows[1] && !s.follows[2]) break;
      await page.evaluate((id) => {
        kit.store.stats(id).plays++;
      }, id);
    }
    assert.equal(s.kind, 'one-differs');
    assert.deepEqual(s.follows, [true, true, false]);
    assert.equal(s.records[0].length, 3);
    assert.deepEqual(s.records[1], ['00', '11']);

    // Every lamp too early: one miss naming open lamp 2.
    await tap(`${game}.everyButton.node`);
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.match(s.status, /Lamp 2's records fit both notes/);
    assert.equal(s.at, 1);

    // Test lamps 2 and 3 with the finding lever up, the other down. Switching lamps and trying are free.
    const findingSetup = s.finding === 'P' ? '10' : '01';
    for (const lamp of [1, 2]) {
      await tap(`${game}.tabs[${lamp}].node`);
      const side = await page.evaluate((f) => {
        const g = neo.scene.game;
        return g.noteAt(g.look, 0) === f ? 0 : 1;
      }, s.finding);
      await tap(`${game}.levers[${side}].node`);
      await tap(`${game}.tryButton.node`);
      s = await state();
      assert.equal(s.records[lamp][2], findingSetup);
    }
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    await screenshot('workshop-detective-every-lamp-shelf');

    // Every lamp again: lamp 3 rules it out, the second counted miss, then the assisted hint (step 1).
    await tap(`${game}.everyButton.node`);
    s = await state();
    assert.equal(s.counts.misses, 2);
    assert.match(s.status, /Lamp 3, record 3: .* so it does not hold in lamp 3\./);
    await page.waitForFunction(() => neo.scene.game.counts.hints === 1, null, { timeout: 20000 });
    s = await state();
    assert.equal(s.hint.step, 1);
    assert.match(s.status, /Not every lamp\.$/);

    // Not every lamp closes the case: one sticker.
    await tap(`${game}.notButton.node`);
    await finished(id);
    assert.equal(await stickers(), before + 1);
    log(
      'workshop detective level 4: every-lamp misses on an open and a ruled-out lamp, assisted hint, not every lamp closed with one sticker',
    );
  }
  /**
   * Level 5, Two levers together, at 390 × 844 with captions: opening Check, first mixed test [1, 0], a wrong
   * single-lever-only miss (leaving out the joint rule), the narrowed Check, Help for the second mixed test [0, 1],
   * and close with one sticker.
   */
  async function workshopDetectiveFivePlay() {
    const id = 'workshop-detective';
    const game = 'neo.scene.game';
    const tap = (expression) =>
      page
        .evaluate((expression) => kit.tapOn(Function(`return (${expression})`)()), expression)
        .then(() => page.waitForTimeout(145));
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const shades = ['blue', 'pink', 'green', 'orange'];
        const rules = ['P', 'Q', 'BOTH', 'EITHER'];
        const offset = (g.look.pair === 'star' ? 2 : 0) + (g.look.pLeft ? 0 : 1);
        const truth = rules[(shades.indexOf(g.look.shade) + offset) % 4];
        const order = g.look.pLeft ? ['P', 'Q', 'BOTH', 'EITHER'] : ['Q', 'P', 'BOTH', 'EITHER'];
        return {
          counts: { misses: g.counts.misses, hints: g.counts.hints },
          marks: { ...g.marks },
          records: g.records.map((r) => r.join('')),
          setting: g.setting.join(''),
          opened: g.opened,
          hint: g.hint,
          status: g.status.text,
          truth,
          order,
          pLeft: g.look.pLeft,
        };
      });
    const setMarks = async (want) => {
      const s = await state();
      for (let slot = 0; slot < 4; slot++) {
        const note = s.order[slot];
        if (s.marks[note] !== want[note])
          await tap(`${game}.toggles[${slot}][${want[note] === 'fits' ? 0 : 1}].node`);
      }
      assert.deepEqual((await state()).marks, want);
    };
    const setLevers = async (want) => {
      const s = await state();
      const leftLever = s.pLeft ? 0 : 1;
      const rightLever = 1 - leftLever;
      if (s.setting[leftLever] !== want[leftLever]) await tap(`${game}.levers[0].node`);
      if (s.setting[rightLever] !== want[rightLever]) await tap(`${game}.levers[1].node`);
      assert.equal((await state()).setting, want);
    };
    const check = () => tap(`${game}.checkButton.node`);
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);

    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.showWords = true;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const before = await stickers();
    await launch(id, 5, 'Mia', 'grownup');
    await page.waitForFunction(() => neo.scene.game?.records?.length === 2);

    let s = await state();
    assert.deepEqual(s.records, ['00', '11']);
    // Opening Check passes.
    await setMarks({ P: 'fits', Q: 'fits', BOTH: 'fits', EITHER: 'fits' });
    await check();
    s = await state();
    assert.equal(s.opened, true);
    assert.match(s.status, /^All four notes fit/);

    // First mixed test: P up, Q down ('10').
    await setLevers('10');
    await tap(`${game}.tryButton.node`);
    s = await state();
    assert.deepEqual(s.records, ['00', '11', '10']);

    // Predicts bright for P and EITHER; dim for Q and BOTH.
    const bright10 = s.truth === 'P' || s.truth === 'EITHER';
    const singleFit = bright10 ? 'P' : 'Q';
    const jointFit = bright10 ? 'EITHER' : 'BOTH';
    // Wrong single-lever-only miss: mark only singleFit fits and rule out jointFit.
    await setMarks({
      P: singleFit === 'P' ? 'fits' : 'out',
      Q: singleFit === 'Q' ? 'fits' : 'out',
      BOTH: 'out',
      EITHER: 'out',
    });
    await check();
    s = await state();
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    assert.match(s.status, /fits every record so far/);

    // Mark both fitting notes fits and Check (narrowed).
    await setMarks({
      P: singleFit === 'P' ? 'fits' : 'out',
      Q: singleFit === 'Q' ? 'fits' : 'out',
      BOTH: jointFit === 'BOTH' ? 'fits' : 'out',
      EITHER: jointFit === 'EITHER' ? 'fits' : 'out',
    });
    await check();
    s = await state();
    assert.match(s.status, /Two notes still fit every record: .* Test the other mix\./);
    assert.deepEqual(s.counts, { misses: 1, hints: 0 });
    await screenshot('workshop-detective-two-levers-upright');

    // Help: step 4 asks for the untried mix [0, 1].
    await tap(`${game}.helpButton.node`);
    s = await state();
    assert.equal(s.hint.step, 4);
    assert.deepEqual(s.hint.setup, [0, 1]);
    assert.deepEqual(s.counts, { misses: 1, hints: 1 });

    // Second mixed test [0, 1].
    await setLevers('01');
    await tap(`${game}.tryButton.node`);
    s = await state();
    assert.deepEqual(s.records, ['00', '11', '10', '01']);

    // Mark only truth fits and Check to close.
    await setMarks({
      P: s.truth === 'P' ? 'fits' : 'out',
      Q: s.truth === 'Q' ? 'fits' : 'out',
      BOTH: s.truth === 'BOTH' ? 'fits' : 'out',
      EITHER: s.truth === 'EITHER' ? 'fits' : 'out',
    });
    await check();
    await finished(id);
    assert.equal(await stickers(), before + 1);
    const last = await page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);
    assert.deepEqual(last, { misses: 1, hints: 1, level: 5 });
    log(
      'workshop detective level 5: single-lever miss, narrowed Check, second mixed test, hint, closed with one sticker',
    );
  }
  return {
    workshopDetectivePlay,
    workshopDetectiveThreePlay,
    workshopDetectiveFourPlay,
    workshopDetectiveScopePlay,
    workshopDetectiveFivePlay,
  };
}
