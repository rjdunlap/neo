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
  return { workshopDetectivePlay, workshopDetectiveThreePlay };
}
