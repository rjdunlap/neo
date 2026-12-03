import assert from 'node:assert/strict';

// Lift Rounds levels 1–2 on Lantern Lake, upright at 390 × 844 on a touch phone with captions: level 1 played by its
// shortest finish, level 2 with a full car refusing a third rider, a ride taken back with Back, then Help followed to the
// finish through a rotation; one sticker per round.
export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  const id = 'lift-rounds';
  const portrait = { width: 390, height: 844 };
  const landscape = { width: 844, height: 390 };
  const game = 'neo.scene.game';

  async function tapAt(path) {
    const at = await page.evaluate((path) => {
      const node = Function(`return (${path})`)();
      const { x, y } = node.toGlobal({ x: 0, y: 0 });
      return { x, y };
    }, path);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(120);
  }

  const state = () =>
    page.evaluate(() => {
      const g = neo.scene.game;
      return {
        pos: g.pos,
        meter: g.meter,
        moves: g.history.length,
        hint: g.hint,
        note: g.noteText,
        best: g.best,
        busy: g.busy,
        done: g.done,
        riders: g.case.riders,
        seats: g.case.seats,
      };
    });
  const idle = () => page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 15000 });
  const stickers = () =>
    page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
  const lastRound = () =>
    page.evaluate((id) => {
      const { misses, hints, level } = kit.store.stats(id).history.at(-1);
      return { misses, hints, level };
    }, id);

  /** Tap the landing or rider that makes `action`, as a player would, and wait for the lift to stop. */
  async function play(action) {
    if (action.kind === 'ride') await tapAt(`${game}.landings.get(${action.stop}).node`);
    else await tapAt(`${game}.riders[${action.rider}].node`);
    await idle();
  }

  const shortest = () =>
    page.evaluate(async () => {
      const { hintFor } = await import('/src/games/lift-rounds/logic.ts');
      const g = neo.scene.game;
      return hintFor(g.case, g.pos);
    });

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

  async function liftRoundsPlay() {
    await ready();
    const before = await stickers();

    // Level 1: the shortest finish, tapped landing by landing and rider by rider, no Help.
    await open(1);
    for (let i = 0; i < 30 && !(await state()).done; i++) await play(await shortest());
    const l1 = await state();
    assert.ok(l1.done);
    assert.equal(l1.meter, l1.best);
    assert.match(l1.note, /the fewest there is/);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
    assert.equal(await stickers(), before + 1);
    await leave();

    // Level 2: ride to the crowded landing, fill the car, a third rider is refused; Back takes a ride away.
    await open(2);
    const s0 = await state();
    const counts = new Map();
    for (const r of s0.riders) counts.set(r.from, (counts.get(r.from) ?? 0) + 1);
    const crowd = [...counts].find(([, n]) => n === 3)[0];
    await play({ kind: 'ride', stop: crowd });
    const there = s0.riders.flatMap((r, i) => (r.from === crowd ? [i] : []));
    await play({ kind: 'on', rider: there[0] });
    await play({ kind: 'on', rider: there[1] });
    await play({ kind: 'on', rider: there[2] });
    const full = await state();
    assert.equal(full.pos.riders.filter((x) => x === 1).length, 2, 'the car holds two');
    assert.equal(full.pos.riders[there[2]], 0, 'the third rider waits');
    await screenshot('lift-rounds-portrait');
    // A ride somewhere, then Back takes it (and its stops) away.
    const away = crowd > 0 ? crowd - 1 : crowd + 1;
    await play({ kind: 'ride', stop: away });
    const rode = await state();
    assert.equal(rode.meter, Math.abs(crowd) + 1);
    await tapAt(`${game}.buttons[0].node`);
    const back = await state();
    assert.equal(back.meter, Math.abs(crowd));
    assert.equal(back.pos.lift, crowd);
    log(`crowded landing ${crowd}; full car refused the third; Back took the ride away`);

    // Help to the finish, rotating once on the way.
    let rotated = false;
    for (let i = 0; i < 30 && !(await state()).done; i++) {
      await tapAt(`${game}.buttons[2].node`);
      const { hint, note } = await state();
      assert.ok(hint, 'Help shows an action');
      assert.ok(note.length > 0);
      await play(hint);
      const now = await state();
      if (!rotated && !now.done) {
        await page.setViewportSize(landscape);
        await page.waitForFunction(() => !neo.view.upright);
        const sideways = await state();
        assert.deepEqual(sideways.pos, now.pos, 'the riders and lift survive rotation');
        assert.equal(sideways.meter, now.meter);
        await page.setViewportSize(portrait);
        await page.waitForFunction(() => neo.view.upright);
        rotated = true;
      }
    }
    const end = await state();
    assert.ok(end.done, 'Help finishes the round');
    assert.ok(rotated);
    await finished(id);
    const round = await lastRound();
    assert.equal(round.misses, 0);
    assert.ok(round.hints >= 1);
    assert.equal(round.level, 2);
    assert.equal(await stickers(), before + 2);
    await leave();
  }
  return { liftRoundsPlay };
}
