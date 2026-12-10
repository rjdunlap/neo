import assert from 'node:assert/strict';

// Lift Rounds through Lantern Lake at 390 × 844 with touch and captions. Batch 1 covers the shortest finish, a full
// car, Back and Help through rotation. Batch 2 covers the third seat, free directional refusals and Help. Batch 3 covers
// level 5's step-off: refused at the water, a rider waiting off their landing, Back, and Help to the finish. Each round
// awards one sticker.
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
        picked: g.picked,
        meter: g.meter,
        moves: g.history.length,
        hint: g.hint,
        note: g.noteText,
        best: g.best,
        busy: g.busy,
        done: g.done,
        riders: g.case.riders,
        seats: g.case.seats,
        faded: [...g.landings].filter(([, control]) => control.face.alpha < 1).map(([stop]) => stop),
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
    if (action.lift && action.lift !== (await state()).picked) await pick(action.lift);
    if (action.kind === 'ride') await tapAt(`${game}.rideTarget(${action.stop}).node`);
    else await tapAt(`${game}.riders[${action.rider}].node`);
    await idle();
  }

  const pick = (lift) => tapAt(`${game}.liftButtons.get(${JSON.stringify(lift)}).node`);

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

  async function advanced(before) {
    await open(3);
    assert.equal((await state()).seats, 3);
    assert.equal((await state()).riders.length, 6);
    let showedThirdSeat = false;
    for (let i = 0; i < 35 && !(await state()).done; i++) {
      await play(await shortest());
      if (!showedThirdSeat && (await state()).pos.riders.filter((x) => x === 1).length === 3) {
        await screenshot('lift-rounds-three-seats');
        showedThirdSeat = true;
      }
    }
    const third = await state();
    assert.ok(showedThirdSeat && third.done);
    assert.equal(third.meter, third.best);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 3 });
    assert.equal(await stickers(), before + 1);
    await leave();

    await open(4);
    const riders = (await state()).riders;
    const rider = riders.findIndex(({ from, to }) => Math.abs(to - from) < 10);
    assert.ok(rider >= 0, 'a rider can restrict the next ride');
    const { from, to } = riders[rider];
    const direction = Math.sign(to - from);
    const reverse = from - direction;
    const away = Math.abs(reverse) <= 5 ? reverse : to + direction;
    await play({ kind: 'ride', stop: from });
    await play({ kind: 'on', rider });
    const on = await state();
    assert.ok(on.faded.includes(away));
    assert.ok(!on.faded.includes(to));
    await play({ kind: 'ride', stop: away });
    const refused = await state();
    assert.deepEqual(refused.pos, on.pos);
    assert.equal(refused.meter, on.meter);
    assert.equal(refused.moves, on.moves);
    assert.match(refused.note, /Going (up|down)/);

    await tapAt(`${game}.buttons[2].node`);
    const shown = await state();
    assert.ok(shown.hint);
    if (shown.hint.kind === 'ride') assert.ok(!shown.faded.includes(shown.hint.stop));
    await tapAt(`${game}.buttons[2].node`);
    assert.deepEqual((await state()).hint, shown.hint);
    await play(shown.hint);
    for (let i = 0; i < 35 && !(await state()).done; i++) await play(await shortest());
    assert.ok((await state()).done);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints: 1, level: 4 });
    assert.equal(await stickers(), before + 2);
    log('three riders shared the car; faded ride was free; repeated Help counted once');
    await leave();
  }

  async function stepOff(before) {
    await open(5);
    const { riders } = await state();
    // A rider who crosses the water and has a landing between the water and their stop to wait on.
    const rider = riders.findIndex(
      ({ from, to }) => Math.sign(from) * Math.sign(to) < 0 && Math.abs(to) >= 2,
    );
    assert.ok(rider >= 0, 'a rider crosses the water with room to wait on the far side');
    const { from, to } = riders[rider];
    const wait = Math.sign(to);
    await play({ kind: 'ride', stop: from });
    await play({ kind: 'on', rider });
    // At the water the rider stays on board, free.
    await play({ kind: 'ride', stop: 0 });
    const water = await state();
    assert.equal(water.pos.riders[rider], 1);
    await play({ kind: 'wait', rider });
    const refused = await state();
    assert.deepEqual(refused.pos, water.pos);
    assert.equal(refused.moves, water.moves);
    assert.match(refused.note, /Not in the water/);
    // On the far side's first landing the rider steps off to wait, off their own landing.
    await play({ kind: 'ride', stop: wait });
    await play({ kind: 'wait', rider });
    const waiting = await state();
    assert.equal(waiting.pos.riders[rider], 0);
    assert.equal(waiting.pos.at[rider], wait);
    assert.equal(waiting.meter, 2 * Math.abs(from) + 1);
    await screenshot('lift-rounds-step-off');
    // Back takes the step-off away, free.
    await tapAt(`${game}.buttons[0].node`);
    const back = await state();
    assert.equal(back.pos.riders[rider], 1);
    assert.equal(back.meter, waiting.meter);
    // Help to the finish.
    const kinds = new Set();
    for (let i = 0; i < 30 && !(await state()).done; i++) {
      await tapAt(`${game}.buttons[2].node`);
      const { hint } = await state();
      assert.ok(hint, 'Help shows an action');
      kinds.add(hint.kind);
      await play(hint);
    }
    assert.ok((await state()).done, 'Help finishes the round');
    await finished(id);
    const round = await lastRound();
    assert.equal(round.misses, 0);
    assert.ok(round.hints >= 1);
    assert.equal(round.level, 5);
    assert.equal(await stickers(), before + 1);
    log(
      `level 5: refused at the water, waited at ${wait}, Back, Help to the finish (${[...kinds].join(', ')})`,
    );
    await leave();
  }

  async function twoLifts(before) {
    await open(6);
    const initial = await state();
    assert.ok(initial.pos.lift > 0 && initial.pos.right < 0);
    await screenshot('lift-rounds-two-lifts');
    await pick('right');
    assert.equal((await state()).picked, 'right');
    assert.equal((await state()).meter, 0);
    assert.equal((await state()).moves, 0);

    // Find three pickups where the first two riders stay on board on the way to the third.
    const pickups = await page.evaluate(async () => {
      const { apply, onBoard, start } = await import('/src/games/lift-rounds/logic.ts');
      const { case: c } = neo.scene.game;
      for (const first of c.riders.keys()) {
        for (const second of c.riders.keys()) {
          if (second === first) continue;
          for (const third of c.riders.keys()) {
            if (third === first || third === second) continue;
            const lift = 'right';
            let p = start(c);
            for (const rider of [first, second]) {
              p = apply(c, p, { kind: 'ride', stop: c.riders[rider].from, lift });
              p = apply(c, p, { kind: 'on', rider, lift });
            }
            p = apply(c, p, { kind: 'ride', stop: c.riders[third].from, lift });
            if (onBoard(p, lift) === 2 && c.riders[second].from !== c.riders[third].from)
              return [first, second, third];
          }
        }
      }
      return null;
    });
    assert.ok(pickups, 'a three-pickup route reaches a waiting rider while the right lift is full');
    const shared = initial.riders[pickups[0]].from;
    await play({ kind: 'ride', stop: shared, lift: 'right' });
    await pick('left');
    assert.ok(await page.evaluate(() => neo.scene.game.sharedRide.node.visible));
    await play({ kind: 'ride', stop: shared, lift: 'left' });
    const together = await state();
    assert.equal(together.pos.lift, shared);
    assert.equal(together.pos.right, shared);
    assert.deepEqual(together.pos.riders, initial.pos.riders);
    await tapAt(`${game}.buttons[1].node`);
    assert.deepEqual((await state()).pos, initial.pos);
    for (const rider of pickups.slice(0, 2)) {
      await play({ kind: 'ride', stop: initial.riders[rider].from, lift: 'right' });
      await pick('left');
      // With just the right lift here, tapping the rider boards and picks it even from the left lift.
      await play({ kind: 'on', rider });
      assert.equal((await state()).picked, 'right');
    }
    const beforeRide = await state();
    const third = pickups[2];
    await play({ kind: 'ride', stop: initial.riders[third].from, lift: 'right' });
    const full = await state();
    assert.equal(full.pos.riders.filter((rider) => rider === 3).length, 2);
    await play({ kind: 'on', rider: third, lift: 'right' });
    assert.deepEqual((await state()).pos, full.pos);
    assert.equal((await state()).moves, full.moves);
    assert.match((await state()).note, /right lift is full/);
    await pick('left');
    await tapAt(`${game}.buttons[0].node`);
    const backed = await state();
    assert.deepEqual(backed.pos, beforeRide.pos);
    assert.equal(backed.meter, beforeRide.meter);
    assert.equal(backed.picked, 'right');

    await page.setViewportSize(landscape);
    await page.waitForFunction(() => !neo.view.upright);
    await page.waitForTimeout(250);
    assert.deepEqual((await state()).pos, backed.pos);
    assert.equal((await state()).meter, backed.meter);
    await tapAt(`${game}.buttons[1].node`);
    assert.deepEqual((await state()).pos, initial.pos);
    assert.equal((await state()).picked, 'left');
    assert.equal((await state()).meter, 0);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => neo.view.upright);
    await page.waitForTimeout(250);

    const used = new Set();
    let hints = 0;
    for (; hints < 30 && !(await state()).done; hints++) {
      await tapAt(`${game}.buttons[2].node`);
      const { hint, note } = await state();
      assert.ok(hint?.lift);
      assert.ok(note.includes(`${hint.lift} lift`));
      if (hints === 0) {
        await tapAt(`${game}.buttons[2].node`);
        assert.deepEqual((await state()).hint, hint);
      }
      used.add(hint.lift);
      await play(hint);
    }
    const end = await state();
    assert.ok(end.done);
    assert.equal(end.meter, end.best);
    assert.deepEqual([...used].sort(), ['left', 'right']);
    await finished(id);
    assert.deepEqual(await lastRound(), { misses: 0, hints, level: 6 });
    assert.equal(await stickers(), before + 1);
    log(
      `level 6: both lifts, full-car refusal, Back, rotation, reset and a ${end.meter}-stop finish with Help`,
    );
    await leave();
  }

  async function liftRoundsPlay() {
    await ready();
    const before = await stickers();
    if (process.env.LIFT_ROUNDS_BATCH === '2') return advanced(before);
    if (process.env.LIFT_ROUNDS_BATCH === '3') return stepOff(before);
    if (process.env.LIFT_ROUNDS_BATCH === '4') return twoLifts(before);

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
    await advanced(before + 2);
  }
  return { liftRoundsPlay };
}
