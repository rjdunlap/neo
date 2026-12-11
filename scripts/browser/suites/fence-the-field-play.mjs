import assert from 'node:assert/strict';

export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  async function fenceTheFieldPlay() {
    const id = 'fence-the-field';
    const portrait = { width: 390, height: 625 };
    const landscape = { width: 625, height: 390 };
    await ready();
    const tapNode = async (expression) => {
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
    const state = () => page.evaluate(() => ({ ...neo.scene.game.state }));
    /** A real tap on the field at the middle of rail `e`. */
    const tapRail = async (e) => {
      const { x, y } = await page.evaluate((e) => {
        const g = neo.scene.game;
        const p = g.pad.toGlobal(g.spot(e));
        return { x: p.x, y: p.y };
      }, e);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(145);
    };
    const turn = () =>
      page.waitForFunction(() => ['turn', 'done'].includes(neo.scene.game.state.phase), null, {
        timeout: 20000,
      });
    /** The game's own rules, read from the page: the rail a hint would glow, and the open rails that cost a plot. */
    const rules = () =>
      page.evaluate(async () => {
        const logic = await import('/src/games/fence-the-field/logic.ts');
        const { mask, level } = neo.scene.game.state;
        const open = logic.openRails(mask);
        return {
          sound: logic.hint(mask, level).rail,
          unsound: open.filter((e) => !logic.sound(mask, e)),
          /** Claims that cost a plot: at level 4, taking the last two of the run. */
          greedy: open.filter((e) => logic.completes(mask, e).length && !logic.sound(mask, e)),
          claims: open.filter((e) => logic.completes(mask, e).length && logic.sound(mask, e)),
          laid: [...Array(logic.RAILS).keys()].find((e) => mask & (1 << e)),
        };
      });
    /** Lays sound rails, waiting out the pet's turns, until the last rail. */
    const playOut = async () => {
      for (let i = 0; i < 30; i++) {
        await turn();
        const s = await state();
        if (s.phase === 'done') return;
        const { sound } = await rules();
        await tapRail(sound);
        assert.notEqual((await state()).mask, s.mask, `rail ${sound} should be laid`);
      }
      assert.fail('The field should fill within 30 of her rails');
    };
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
        assert.equal(more, true, 'Fence the Field should appear on a later page of Lantern Lake');
        await page.evaluate(() => neo.scene.turnPage(1));
        await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
        await page.waitForTimeout(300);
      }
      const landPage = await page.evaluate(() => neo.scene.page);
      await tapNode("neo.scene.showing.find(({ mod }) => mod.id === 'fence-the-field').node");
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
    // `FENCE_FROM=4` plays levels 4 and 7; `FENCE_FROM=7` plays level 7 alone; `FENCE_FROM=8` level 8 alone.
    const from = Number(process.env.FENCE_FROM || 1);
    if (from <= 2) await levelsOneTwo();
    if (from <= 4) await levelFour(from <= 2 ? 2 : 0);
    if (from <= 7) await levelSeven();
    await levelEight();
    if (from > 7) return;
    log(
      'Fence the Field: ' +
        (from <= 2
          ? 'levels 1 and 2 (a laid rail free, a costly rail replayed and stepped back, counted once, laid again free; Help counted once; rotation), '
          : '') +
        (from <= 4
          ? 'level 4 (taking the whole run replayed to the pet taking the run she had to open, stepped back with one miss, the leave-two hint followed) and '
          : '') +
        'level 7 (a losing safe rail replayed to her forced long give with the ran-out line, stepped back with one miss and laid again free, the count hint followed) from Lantern Lake at 390×625 with captions, one sticker per round and return passed',
    );

    /** Level 7, Count the runs: a safe rail that loses control, replayed and stepped back; then the count hint. */
    async function levelSeven() {
      const had = await stickers();
      const page7 = await landOpen(7);
      await turn();
      const start = await state();
      assert.equal(start.level, 7);
      const losing = await page.evaluate(async () => {
        const logic = await import('/src/games/fence-the-field/logic.ts');
        const { mask } = neo.scene.game.state;
        return logic.openRails(mask).filter((e) => logic.kindOf(mask, e) === 'safe' && !logic.sound(mask, e));
      });
      assert.ok(losing.length, 'a level 7 field opens with a safe rail that loses control');
      await tapRail(losing[0]);
      assert.equal((await state()).phase, 'replay');
      await page.waitForFunction(
        () =>
          neo.scene.caption.visible &&
          neo.scene.caption.text.startsWith('The safe rails ran out on your turn'),
        null,
        { timeout: 15000 },
      );
      await turn();
      assert.deepEqual(
        await state(),
        { ...start, misses: 1 },
        'the field steps back to before the safe rail',
      );
      // The same rail again replays, free.
      await tapRail(losing[0]);
      assert.equal((await state()).phase, 'replay');
      await turn();
      assert.deepEqual(await state(), { ...start, misses: 1 });
      await tapNode('neo.scene.game.help');
      const s = await state();
      assert.equal(s.hints, 1);
      const hinted = await page.evaluate(async () => {
        const logic = await import('/src/games/fence-the-field/logic.ts');
        const { mask, level } = neo.scene.game.state;
        return logic.hint(mask, level);
      });
      assert.equal(hinted.kind, 'count');
      assert.equal(s.hint, hinted.rail);
      await page.waitForFunction(
        () => neo.scene.caption.text.startsWith('After this rail, the safe rails run out'),
        null,
        {
          timeout: 5000,
        },
      );
      await screenshot('fence-the-field-level-7-portrait');
      await tapRail(s.hint);
      await playOut();
      await finished(id);
      const end = await state();
      assert.equal(end.her + end.pet, 9);
      assert.ok(end.her >= end.target);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 7 });
      assert.equal(await stickers(), had + 1);
      await back(page7);
    }

    /**
     * Level 8, Play it out: the pet lays first on the empty field, Help above the horizon, the crossing, one unsound rail
     * (it stays; the better rail glows with its line), Help once, then sound rails to the last one.
     */
    async function levelEight() {
      const had = await stickers();
      const page8 = await landOpen(8);
      // Every caption the round shows, so lines said back to back are all seen.
      await page.evaluate(() => {
        window.fenceSeen = new Set();
        window.fenceWatch = setInterval(() => window.fenceSeen.add(neo.scene.caption.text), 30);
      });
      const said = (start) =>
        page.waitForFunction((start) => [...window.fenceSeen].some((t) => t.startsWith(start)), start, {
          timeout: 15000,
        });
      await turn();
      let s = await state();
      assert.equal(s.level, 8);
      assert.equal(s.open, 23, 'the field starts empty and the pet lays the first rail');
      assert.equal(s.target, null, 'no target above the horizon');
      await screenshot('fence-the-field-level-8-opening-portrait');
      // Help above the horizon: a claim or a safe rail, with a line true of it, and no solve.
      await tapNode('neo.scene.game.help');
      s = await state();
      assert.equal(s.hints, 1);
      const kind = await page.evaluate(async (e) => {
        const logic = await import('/src/games/fence-the-field/logic.ts');
        return logic.kindOf(neo.scene.game.state.mask, e);
      }, s.hint);
      assert.ok(['safe', 'claim'].includes(kind), `Help above the horizon glows a ${kind} rail`);
      await said(kind === 'safe' ? 'This rail makes no plot ready' : 'Close this plot');
      // Claims, then safe rails, until the field crosses the horizon.
      for (let i = 0; s.target === null; i++) {
        assert.ok(i < 20, 'the field crosses the horizon');
        const e =
          s.hint ??
          (await page.evaluate(async () => {
            const logic = await import('/src/games/fence-the-field/logic.ts');
            const { mask } = neo.scene.game.state;
            const open = logic.openRails(mask);
            const claims = open.filter((e) => logic.completes(mask, e).length);
            const safe = open.filter((e) => logic.kindOf(mask, e) === 'safe');
            return claims[0] ?? safe[0] ?? open[0];
          }));
        await tapRail(e);
        await turn();
        s = await state();
        if (s.phase === 'done') break;
      }
      assert.ok(s.open <= 15, 'the target appears at or below 15 open rails');
      await said('Now the field is small enough to count');
      log(
        `Fence the Field level 8: crossed the horizon at ${s.open} open rails; slowest solve ${s.solveMs} ms (desktop)`,
      );
      // One unsound rail: it stays, a boing, the better rail glows with its line, and the count is said again.
      let r = await rules();
      for (let i = 0; !r.unsound.length && s.phase !== 'done'; i++) {
        assert.ok(i < 10);
        await tapRail(r.sound);
        await turn();
        s = await state();
        r = await rules();
      }
      assert.ok(r.unsound.length, 'a rail that costs a plot comes up');
      const before = await state();
      const better = await page.evaluate(async () => {
        const logic = await import('/src/games/fence-the-field/logic.ts');
        const { VOICE } = await import('/src/games/fence-the-field/voice.ts');
        const h = logic.hint(neo.scene.game.state.mask, 8);
        return { ...h, text: VOICE[`fence.hint.${h.kind}`][0] };
      });
      await tapRail(r.unsound[0]);
      s = await state();
      assert.equal(s.misses, 1);
      assert.ok(s.mask & (1 << r.unsound[0]), 'the unsound rail stays');
      await said(better.text.slice(0, 20));
      await screenshot('fence-the-field-level-8-portrait');
      await turn();
      s = await state();
      log(`Fence the Field level 8: an unsound rail moved the count from ${before.target} to ${s.target}`);
      if (s.phase !== 'done') {
        await tapNode('neo.scene.game.help');
        s = await state();
        assert.equal(s.hints, 2);
        assert.equal(s.hint, (await rules()).sound);
        await tapRail(s.hint);
        await playOut();
      }
      await finished(id);
      const end = await state();
      assert.equal(end.her + end.pet, 9);
      await page.evaluate(() => clearInterval(window.fenceWatch));
      log(`Fence the Field level 8: finished ${end.her}–${end.pet} with ${end.slips} slip(s)`);
      assert.deepEqual(await lastRound(), { misses: 1, hints: s.hints, level: 8 });
      assert.equal(await stickers(), had + 1);
      await back(page8);
    }

    async function levelsOneTwo() {
      // Level 1: a laid rail stays down and costs nothing; sound rails to the last one give one sticker.
      const firstPage = await landOpen(1);
      await turn();
      let s = await state();
      assert.equal(s.level, 1);
      await tapRail((await rules()).laid);
      assert.deepEqual(await state(), s, 'a laid rail changes nothing');
      await playOut();
      await finished(id);
      s = await state();
      assert.equal(s.her + s.pet, 9);
      assert.ok(s.her >= s.target, `she gets at least the ${s.target} the strip promised (got ${s.her})`);
      assert.equal(await stickers(), before + 1);
      assert.deepEqual(await lastRound(), { misses: 0, hints: 0, level: 1 });
      await back(firstPage);

      // Level 2: a rail that costs a plot is laid, answered by the pet and stepped back: one miss.
      const secondPage = await landOpen(2);
      await turn();
      const start = await state();
      const { unsound } = await rules();
      assert.ok(unsound.length > 0, 'a level 2 field opens with a rail that costs a plot');
      await tapRail(unsound[0]);
      s = await state();
      assert.equal(s.phase, 'replay');
      assert.notEqual(s.mask, start.mask);
      await page.waitForFunction((mask) => neo.scene.game.state.mask !== mask, s.mask, { timeout: 5000 });
      await screenshot('fence-the-field-level-2-portrait');
      await turn();
      s = await state();
      assert.deepEqual(s, { ...start, misses: 1 }, 'the field steps back to before the rail');
      // The same rail at the same position replays, free.
      await tapRail(unsound[0]);
      assert.equal((await state()).phase, 'replay');
      await turn();
      assert.deepEqual(await state(), { ...start, misses: 1 });
      // Help glows one sound rail and counts once; asking again at the same position is free.
      await tapNode('neo.scene.game.help');
      await tapNode('neo.scene.game.help');
      s = await state();
      assert.equal(s.hints, 1);
      assert.equal(s.hint, (await rules()).sound);
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => !neo.view.upright);
      assert.deepEqual(await state(), s, 'rotating keeps the field, the count and the glow');
      await screenshot('fence-the-field-level-2-sideways');
      await tapRail(s.hint);
      assert.notEqual((await state()).mask, s.mask);
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      await playOut();
      await finished(id);
      s = await state();
      assert.equal(s.her + s.pet, 9);
      assert.ok(s.her >= s.target);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 2 });
      assert.equal(await stickers(), before + 2);
      await back(secondPage);
    }

    /** Level 4: take the whole run once (replayed and stepped back), then follow the leave-two hint. */
    async function levelFour(earlier) {
      const page4 = await landOpen(4);
      await turn();
      let s = await state();
      assert.equal(s.level, 4);
      // Claim until taking the rest of the run would cost a plot.
      let r = await rules();
      for (let i = 0; i < 9 && !r.greedy.length; i++) {
        assert.ok(r.claims.length, 'a level 4 field opens on a run given to her');
        await tapRail(r.claims[0]);
        r = await rules();
      }
      assert.ok(r.greedy.length, 'taking the last two of the run costs a plot');
      const start = await state();
      await tapRail(r.greedy[0]);
      assert.equal((await state()).phase, 'replay');
      // The replay goes past her own claims to the pet's: the pet ends with plots.
      await page.waitForFunction(() => neo.scene.game.state.pet > 0, null, { timeout: 15000 });
      await turn();
      assert.deepEqual(
        await state(),
        { ...start, misses: 1 },
        'the field steps back to before the greedy claim',
      );
      await tapNode('neo.scene.game.help');
      s = await state();
      assert.equal(s.hints, 1);
      const hinted = await page.evaluate(async () => {
        const logic = await import('/src/games/fence-the-field/logic.ts');
        const { mask, level } = neo.scene.game.state;
        return logic.hint(mask, level);
      });
      assert.equal(hinted.kind, 'leave-two');
      assert.equal(s.hint, hinted.rail);
      await screenshot('fence-the-field-level-4-portrait');
      await tapRail(s.hint);
      await playOut();
      await finished(id);
      s = await state();
      assert.equal(s.her + s.pet, 9);
      assert.ok(s.her >= s.target);
      assert.deepEqual(await lastRound(), { misses: 1, hints: 1, level: 4 });
      assert.equal(await stickers(), before + earlier + 1);
      await back(page4);
    }
  }

  return { fenceTheFieldPlay };
}
