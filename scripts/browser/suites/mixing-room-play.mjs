import assert from 'node:assert/strict';

// Mixing Room levels 1–3 on Lantern Lake, upright at 390 × 625 with captions: level 1 with an empty Check, a counted
// wrong Check and a four-jar (longer than par) exact finish; level 2 with a refused overflow, a stranded vat whose second
// miss lights Undo, then the glow followed to the finish through a rotation; level 3 with a short-match Check, a guided
// Undo after the never-needed jar and the non-par four-jar finish. One sticker per round.
export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  const id = 'mixing-room';
  const portrait = { width: 390, height: 625 };
  const landscape = { width: 625, height: 390 };

  async function tapAt(path) {
    const at = await page.evaluate((path) => {
      const node = Function(`return (${path})`)();
      const { x, y } = node.toGlobal({ x: 0, y: 0 });
      return { x, y };
    }, path);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(160);
  }

  const game = 'neo.scene.game';
  const state = () =>
    page.evaluate(() => {
      const g = neo.scene.game;
      return {
        name: g.case.name,
        pours: [...g.pours],
        guided: g.guided,
        hint: g.hint,
        note: g.noteText,
        score: { misses: g.score.misses, hints: g.score.hints },
        done: g.done,
      };
    });
  const stickers = () =>
    page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
  const lastRound = () =>
    page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);
  const jar = (j) => tapAt(`${game}.jars[${j}].node`);
  const undo = () => tapAt(`${game}.buttons[0].node`);
  const check = () => tapAt(`${game}.buttons[2].node`);

  async function open(level) {
    await page.setViewportSize(landscape);
    await page.evaluate(
      ({ id, level }) => {
        kit.store.entry.birth = null;
        kit.store.entry.startBand = kit.store.data.profile.band = 'grownup';
        kit.store.stats(id).pinned = level;
        kit.store.data.settings.showWords = true;
        kit.store.data.settings.howToCards = false;
        neo.go.explore('places');
      },
      { id, level },
    );
    await scene('MapScene');
    await tapAt("neo.scene.lands.find(({ def }) => def.id === 'lantern-lake').node");
    await scene('LandScene');
    for (let i = 0; i < 12; i++) {
      const selection = await page.evaluate(
        (id) => ({
          found: neo.scene.showing.some(({ mod }) => mod.id === id),
          page: neo.scene.page,
          more: neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
        }),
        id,
      );
      if (selection.found) break;
      assert.equal(selection.more, true);
      await page.evaluate(() => neo.scene.turnPage(1));
      await page.waitForFunction((p) => neo.scene.page !== p, selection.page);
    }
    await tapAt(`neo.scene.showing.find(({ mod }) => mod.id === '${id}').node`);
    await scene('GameScene');
    await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
    assert.equal(await page.evaluate(() => neo.scene.level), level);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
  }

  async function leave() {
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => neo.scene.after?.home);
    await tapAt('neo.scene.after.home');
    await scene('LandScene');
  }

  async function mixingRoomPlay() {
    await ready();
    const before = await stickers();

    // Level 1: an empty Check is free, A alone is a counted miss, all four jars match at more than par.
    await open(1);
    await check();
    let s = await state();
    assert.equal(s.score.misses, 0, 'an empty Check is no miss');
    assert.match(s.note, /Pour a jar first/);
    await jar(0);
    await check();
    s = await state();
    assert.equal(s.score.misses, 1);
    assert.match(s.note, /bigger share of/);
    await jar(0);
    assert.deepEqual((await state()).pours, [0], 'a spent jar leaves the vat alone');
    for (const j of [1, 2, 3]) await jar(j);
    await check();
    s = await state();
    assert.ok(s.done);
    assert.match(s.note, /in 4 jars\. Fewest for this recipe is 2/);
    log(`level 1 ${s.name}: ${s.note}`);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 1, hints: 0, level: 1 });
    assert.equal(await stickers(), before + 1);
    await leave();

    // Level 2: F, then D refused for overflow; two Checks of the stranded vat light Undo; the glow finishes.
    await open(2);
    await jar(5);
    await screenshot('mixing-room-portrait');
    await jar(3);
    s = await state();
    assert.deepEqual(s.pours, [5], 'an overflowing jar stays on the shelf');
    assert.match(s.note, /needs \d+ spaces\. You have \d+/);
    await check();
    s = await state();
    assert.equal(s.score.misses, 1);
    assert.match(s.note, /Try Undo/);
    assert.equal(s.guided, false);
    await check();
    s = await state();
    assert.equal(s.score.misses, 2);
    assert.equal(s.guided, true, 'the second miss starts the glow');
    assert.deepEqual(s.hint, { kind: 'undo' });
    assert.equal(s.score.hints, 1);
    await undo();
    let rotated = false;
    for (let i = 0; i < 8 && !(await state()).done; i++) {
      const { hint } = await state();
      if (hint.kind === 'check') await check();
      else if (hint.kind === 'undo') await undo();
      else await jar(hint.jar);
      const now = await state();
      if (!rotated && now.pours.length === 1 && !now.done) {
        await page.setViewportSize(landscape);
        await page.waitForFunction(() => !neo.view.upright);
        assert.deepEqual((await state()).pours, now.pours, 'the vat survives rotation');
        await page.setViewportSize(portrait);
        await page.waitForFunction(() => neo.view.upright);
        rotated = true;
      }
    }
    s = await state();
    assert.ok(s.done, 'the glow finishes the round');
    assert.ok(rotated);
    assert.equal(s.score.hints, 1, 'one hint for the whole guided sequence');
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 2, hints: 1, level: 2 });
    assert.equal(await stickers(), before + 2);
    await leave();

    // Level 3: Fill the order (12 drops): short-match Check, never-needed jar -> guided Undo, four-jar finish.
    await open(3);
    s = await state();
    const orderPlan =
      s.name === 'peach'
        ? { sampleJar: 5, neverJar: 1, rest: [2, 3, 4] }
        : { sampleJar: 2, neverJar: 4, rest: [1, 3, 5] };
    await jar(orderPlan.sampleJar);
    await check();
    s = await state();
    assert.equal(s.score.misses, 1, 'short-match Check counts one miss');
    assert.match(s.note, /right colour, but the order is 12 drops\. You have 4/);
    await screenshot('mixing-room-3-portrait');
    await jar(orderPlan.neverJar);
    await check();
    s = await state();
    assert.equal(s.score.misses, 2);
    assert.match(s.note, /Try Undo/);
    assert.equal(s.guided, true, 'second miss starts the glow');
    assert.deepEqual(s.hint, { kind: 'undo' });
    assert.equal(s.score.hints, 1);
    await undo();
    for (const j of orderPlan.rest) await jar(j);
    s = await state();
    assert.deepEqual(s.hint, { kind: 'check' });
    await check();
    s = await state();
    assert.ok(s.done);
    assert.match(s.note, /filled the order in 4 jars\. Fewest for this order is 3/);
    log(`level 3 ${s.name}: ${s.note}`);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 2, hints: 1, level: 3 });
    assert.equal(await stickers(), before + 3);
    await leave();
  }
  return { mixingRoomPlay };
}
