import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, scene, tap, screenshot, launch, finished }) {
  async function orchardPlay() {
    const all = (process.env.ORCHARD_LEVELS || '1,3').split(',').map(Number);
    const levels = all.filter((l) => l <= 3);
    const basket = (l) => (l >= 4 && l <= 6) || l === 10 || l === 11;
    if (all.some(basket)) await orchardBaskets(all.filter(basket));
    if (all.some((l) => l >= 7 && l <= 9)) await orchardPath(all.filter((l) => l >= 7 && l <= 9));
    if (!levels.length) {
      assert.deepEqual(errors, []);
      return;
    }
    const gesture = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const intent = g.autotouch();
        if (intent) kit.tapOn(intent.tap.on);
      });
    for (const level of levels) {
      await launch('orchard-rows', level);
      await page.waitForFunction(() => !neo.scene.game.busy);
      // U7 R4: a row's count (but the last) and the right total before the turn leave input open as they start.
      await page.evaluate(() => {
        const g = neo.scene.game,
          say = g.ctx.say.bind(g.ctx);
        window.orchardR4 = [];
        g.ctx.say = (id, vars) => {
          const last =
            id === 'orchard.planted'
              ? g.planted.length === g.orchard.rows
              : id === 'orchard.counted'
                ? g.phase !== 'count' || g.counted.length === g.oriented.rows
                : id !== 'orchard.yes' || g.plan.mode === 'plant' || g.turned;
          const p = say(id, vars);
          // Checked once the calling code has run on (the turn shows just after its line starts).
          if (!last)
            queueMicrotask(() =>
              orchardR4.push({ id, open: !g.busy && (id !== 'orchard.yes' || g.rotate.visible) }),
            );
          return p;
        };
      });
      // Planting and counting are free exploration; only number choices are answers.
      if (level !== 3) {
        while (await page.evaluate(() => neo.scene.game.phase !== 'answer')) {
          await gesture();
          await page.waitForTimeout(160);
          await page.waitForFunction(() => !neo.scene.game.busy);
        }
        const before = await page.evaluate(() => neo.scene.game.counted.length);
        await tap('neo.scene.game.groups[0]');
        await page.waitForFunction(() => !neo.scene.game.busy);
        assert.equal(await page.evaluate(() => neo.scene.game.counted.length), before);
      }
      for (let attempt = 0; attempt < 2; attempt++) {
        await tap('neo.scene.game.pads.find(p => p.n !== neo.scene.game.answer).node');
        await page.waitForFunction(() => !neo.scene.game.busy);
      }
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints, neo.scene.game.hinted]),
        [2, 1, true],
      );
      await screenshot(`orchard-rows-${level}-hint`);
      if (level === 3) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(350);
        await screenshot('orchard-rows-3-portrait');
      }
      const turnedCounts = [];
      for (let guard = 0; guard < 60; guard++) {
        if (await page.evaluate(() => neo.scene.finished)) break;
        const state = await page.evaluate(() => ({
          phase: neo.scene.game.phase,
          busy: neo.scene.game.busy,
          turned: neo.scene.game.turned,
          o: neo.scene.game.oriented,
        }));
        if (state.turned) turnedCounts.push(state.o.rows * state.o.columns);
        if (!state.busy) await gesture();
        // Count lines play with input open (U7 R4); the ghost finger lets them finish, so wait for them too.
        await page.waitForFunction(
          () => neo.scene.finished || (!neo.scene.game.busy && neo.scene.game.speaking === 0),
        );
        await page.waitForTimeout(150);
      }
      await finished('orchard-rows');
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('orchard-rows').history.at(-1);
          return [r.misses, r.hints];
        }),
        [2, 1],
      );
      if (level > 1) assert.ok(turnedCounts.length > 0, 'columns were counted');
      const r4 = await page.evaluate(() => orchardR4);
      assert.ok(r4.length >= 2, `R4: ${r4.length} lines checked`);
      assert.ok(
        r4.every((o) => o.open),
        `R4: a line held input: ${JSON.stringify(r4.filter((o) => !o.open))}`,
      );
      if (level > 1)
        assert.ok(
          r4.some((o) => o.id === 'orchard.yes'),
          'R4: the turn was checked',
        );
      log(`Orchard Rows ${level}: R4, ${r4.length} count and praise lines started with input open`);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        `Orchard Rows ${level}: real taps, replay, two misses/one hint, supported completion and one sticker passed`,
      );
    }
    // Leave during speech, then return. The old game's continuation must never finish a second round.
    await launch('orchard-rows', 3);
    await page.waitForFunction(() => !neo.scene.game.busy);
    await gesture();
    await page.evaluate(() => neo.go.land('counting-cove'));
    await scene('LandScene');
    await page.waitForTimeout(300);
    assert.deepEqual(errors, []);
  }

  /** Levels 4–6: real taps on the arrows, Plant / One long row and the baskets; the bot (the help's path) for the rest. */
  async function orchardBaskets(levels) {
    const st = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return { ...g.state, busy: g.busy, n: g.n, tasks: undefined };
      });
    const idle = () =>
      page.waitForFunction(
        () =>
          neo.scene.finished ||
          (!neo.scene.game.busy && neo.scene.game.speaking === 0 && !neo.scene.game.dealing()),
        null,
        { timeout: 30000 },
      );
    const press = async (what) => {
      await page.evaluate(
        (w) => kit.tapOn(typeof w === 'number' ? neo.scene.game.baskets[w] : neo.scene.game[w]),
        what,
      );
      await page.waitForTimeout(120);
      await idle();
    };
    const bot = async (until) => {
      for (let guard = 0; guard < 200; guard++) {
        // The check and the tap in one evaluation, so nothing is tapped after the goal is reached.
        const r = await page.evaluate((src) => {
          if ((0, eval)(src)()) return 'done';
          const i = neo.scene.game.autotouch();
          if (i) kit.tapOn(i.tap.on);
          return i ? 'tap' : 'wait';
        }, until.toString());
        if (r === 'done') return;
        await page.waitForTimeout(r === 'tap' ? 250 : 150);
      }
      throw new Error('the bot did not get there');
    };
    const saved = () =>
      page.evaluate(() => {
        const r = kit.store.stats('orchard-rows').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    for (const level of levels) {
      if (level === 5) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(400);
      }
      if (level >= 10) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
      }
      if (level >= 10) await launch('orchard-rows', level, 'Mia', 'grownup');
      else await launch('orchard-rows', level);
      await idle();
      let s = await st();
      if (level === 4) {
        assert.deepEqual([s.n, s.rows], [12, 5], 'level 4 opens on 12 at 5 rows');
        await press('up');
        await press('down');
        assert.deepEqual([(await st()).rows, (await st()).misses], [5, 0], 'arrows are free');
        await press('act');
        s = await st();
        assert.deepEqual([s.misses, s.hints, s.glowing], [1, 0, false], 'Plant with 2 left is a miss');
        await press('act');
        s = await st();
        assert.deepEqual([s.misses, s.hints, s.glowing], [2, 1, true], 'a second lights the glow: one hint');
        await screenshot('orchard-rows-4-glow');
        await bot(() => neo.scene.finished || neo.scene.game.state.index === 1);
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [2, 1]);
      } else if (level === 5) {
        await bot(
          () =>
            neo.scene.game.state.found.length === 1 && !neo.scene.game.busy && neo.scene.game.speaking === 0,
        );
        await press('act');
        s = await st();
        assert.deepEqual([s.found.length, s.misses, s.hints], [1, 0, 0], 'a shape planted twice is free');
        while ((await st()).rows > 1) await press('down');
        await page.waitForTimeout(700);
        await screenshot('orchard-rows-5-portrait-one-row');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [0, 0]);
        await page.setViewportSize({ width: 1024, height: 768 });
        await page.waitForTimeout(400);
      } else if (level === 10) {
        // Most ways: try a basket in rows (free), claim a basket with fewer ways (one miss, again free), then a
        // second wrong basket (the glow: one hint); the bot finishes both sets.
        const ways = (n) => {
          let k = 0;
          for (let a = 1; a * a <= n; a++) if (n % a === 0) k++;
          return k;
        };
        const set = await page.evaluate(() => neo.scene.game.state.tasks[0].baskets);
        const best = set.indexOf(set.reduce((b, n) => (ways(n) > ways(b) ? n : b)));
        const wrongs = [0, 1, 2].filter((i) => i !== best);
        await press(wrongs[0]);
        await press('up');
        await press('up');
        s = await st();
        assert.deepEqual([s.rows, s.misses], [4, 0], 'trying a basket in rows is free');
        await press('act');
        s = await st();
        assert.deepEqual([s.misses, s.hints], [1, 0], 'a basket with fewer ways is one miss');
        await press('act');
        assert.equal((await st()).misses, 1, 'claiming it again is free');
        await press(wrongs[1]);
        await press('act');
        s = await st();
        assert.deepEqual(
          [s.misses, s.hints, s.glowing],
          [2, 1, true],
          'a second wrong basket glows: one hint',
        );
        await screenshot('orchard-rows-10-phone-glow');
        await bot(() => neo.scene.finished || neo.scene.game.state.index === 1);
        await bot(() => neo.scene.game.state.loaded !== null || neo.scene.finished);
        await screenshot('orchard-rows-10-phone-second-set');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [2, 1]);
      } else if (level === 11) {
        // Side by side: arrows are free, a row count with a short row is one miss (again free), a second wrong count
        // glows (one hint); the bot finishes both pairs.
        await screenshot('orchard-rows-11-phone-start');
        const pair = await page.evaluate(() => neo.scene.game.state.tasks[0].baskets);
        const g = (a, b) => (b === 0 ? a : g(b, a % b));
        const answer = g(pair[0], pair[1]);
        const max = Math.floor(Math.min(...pair) / 2);
        const fits = (r) => pair.every((n) => n % r === 0);
        const goTo = async (r) => {
          while ((await st()).rows !== r) await press((await st()).rows < r ? 'up' : 'down');
        };
        const short = [...Array(max - 2).keys()].map((i) => i + 3).filter((r) => !fits(r));
        await goTo(short[0]);
        assert.equal((await st()).misses, 0, 'arrows are free');
        await press('act');
        s = await st();
        assert.deepEqual([s.misses, s.hints], [1, 0], 'a short row is one miss');
        await press('act');
        assert.equal((await st()).misses, 1, 'claiming it again is free');
        await goTo([...Array(max - 2).keys()].map((i) => i + 3).find((r) => r !== answer && r !== short[0]));
        await press('act');
        s = await st();
        assert.deepEqual(
          [s.misses, s.hints, s.glowing],
          [2, 1, true],
          'a second wrong count glows: one hint',
        );
        await screenshot('orchard-rows-11-phone-glow');
        await goTo(answer);
        await page.evaluate(() => kit.tapOn(neo.scene.game.act));
        await page.waitForTimeout(1500);
        await screenshot('orchard-rows-11-phone-shared');
        await page.waitForFunction(() => neo.scene.game.state.index === 1 && !neo.scene.game.busy, null, {
          timeout: 30000,
        });
        await idle();
        await screenshot('orchard-rows-11-phone-second-pair');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [2, 1]);
      } else {
        const wrong = await page.evaluate(() =>
          neo.scene.game.state.tasks[0].baskets.findIndex((n) => n !== 13),
        );
        await press(wrong);
        await press('act');
        s = await st();
        assert.deepEqual(
          [s.misses, s.hints, s.shown.length],
          [1, 0, 1],
          'a wrong claim is one miss and the pet plants its shape',
        );
        await press('act');
        assert.equal((await st()).misses, 1, 'claiming it again replays for free');
        await screenshot('orchard-rows-6-wrong-claim');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [1, 0]);
      }
      log(`Orchard Rows ${level}: real taps, accounting and one sticker passed`);
    }
  }

  /** Levels 7–9: real taps on the pads, signs, arrows and the path button; the bot (the help's path) for the rest. */
  async function orchardPath(levels) {
    const st = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return { ...g.state, tasks: undefined, choices: g.choices };
      });
    const idle = () =>
      page.waitForFunction(
        () =>
          neo.scene.finished ||
          (!neo.scene.game.busy &&
            neo.scene.game.speaking === 0 &&
            !neo.scene.game.growing() &&
            !neo.scene.game.lighting()),
        null,
        { timeout: 30000 },
      );
    const press = async (what) => {
      await page.evaluate((w) => kit.tapOn(eval(w)), what);
      await page.waitForTimeout(120);
      await idle();
    };
    const wrongPad = `neo.scene.game.pads[neo.scene.game.choices.findIndex(n => n !== (${answer})())]`;
    function answer() {
      const s = neo.scene.game.state,
        t = { ...s.tasks[s.index], split: s.split };
      const w = s.level === 9;
      const a = w ? t.rows * 10 : t.split * t.columns,
        b = w ? t.rows * (t.columns - 10) : (t.rows - t.split) * t.columns;
      return [a, b, a + b][s.question];
    }
    const bot = async (until) => {
      for (let guard = 0; guard < 400; guard++) {
        const r = await page.evaluate((src) => {
          if ((0, eval)(src)()) return 'done';
          const i = neo.scene.game.autotouch();
          if (i) kit.tapOn(i.tap.on);
          return i ? 'tap' : 'wait';
        }, until.toString());
        if (r === 'done') return;
        await page.waitForTimeout(r === 'tap' ? 250 : 150);
      }
      throw new Error(
        `the bot did not get there: ${JSON.stringify(
          await page.evaluate(() => {
            const g = neo.scene.game;
            return {
              ...g.state,
              tasks: undefined,
              choices: g.choices,
              busy: g.busy,
              speaking: g.speaking,
              growing: g.growing(),
              lighting: g.lighting(),
              finished: neo.scene.finished,
            };
          }),
        )}`,
      );
    };
    const saved = () =>
      page.evaluate(() => {
        const r = kit.store.stats('orchard-rows').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    for (const level of levels) {
      if (level === 9) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(400);
      }
      await launch('orchard-rows', level);
      await idle();
      let s = await st();
      if (level === 7) {
        assert.deepEqual([s.split, s.laid], [5, true]);
        await press('neo.scene.game.signs[0]');
        assert.equal((await st()).misses, 0, 'a sign before its answer only asks again');
        await press(wrongPad);
        s = await st();
        assert.deepEqual([s.misses, s.hints, s.glowing], [1, 0, false], 'a wrong part pad is one miss');
        await press(wrongPad);
        s = await st();
        assert.deepEqual([s.misses, s.hints, s.glowing], [2, 1, true], 'a second lights the glow: one hint');
        await screenshot('orchard-rows-7-glow');
        // U7 R4: the part's right answer starts its line and the next question's pads open at once.
        const ms = await page.evaluate(async (src) => {
          const g = neo.scene.game,
            t = performance.now();
          kit.tapOn(g.pads[g.choices.indexOf((0, eval)(`(${src})`)())]);
          await kit.until(() => g.state.question === 1 && !g.busy && g.choices.length > 0, 5000);
          return performance.now() - t;
        }, answer.toString());
        assert.ok(ms < 700, `R4: the next question's pads waited for the part's line (${Math.round(ms)} ms)`);
        log(`Orchard Rows 7: R4, next question's pads open ${Math.round(ms)} ms after the right part`);
        await idle();
        s = await st();
        assert.deepEqual([s.question, s.glowing], [1, false], 'the glowing pad answers the part');
        await press('neo.scene.game.signs[0]');
        assert.equal((await st()).misses, 2, 'a sign tap re-counts for free');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [2, 1]);
      } else if (level === 8) {
        assert.deepEqual(
          [s.split, s.laid],
          [1, false],
          'level 8 opens with the path after one row, not laid',
        );
        await press('neo.scene.game.up');
        assert.deepEqual([(await st()).split, (await st()).misses], [1, 0], 'the range end is free');
        await press('neo.scene.game.down');
        await press('neo.scene.game.lay');
        s = await st();
        assert.deepEqual([s.split, s.laid, s.misses], [2, true, 0], 'the path is laid at 2');
        await page.waitForTimeout(500);
        await screenshot('orchard-rows-8-laid');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [0, 0]);
      } else {
        await bot(
          () => neo.scene.game.state.question === 2 && !neo.scene.game.busy && neo.scene.game.speaking === 0,
        );
        await page.waitForTimeout(400);
        await screenshot('orchard-rows-9-portrait-signs');
        await bot(() => neo.scene.finished);
        await finished('orchard-rows');
        assert.deepEqual(await saved(), [0, 0]);
        await page.setViewportSize({ width: 1024, height: 768 });
        await page.waitForTimeout(400);
      }
      log(`Orchard Rows ${level}: real taps, accounting and one sticker passed`);
    }
    assert.deepEqual(errors, []);
  }

  return { orchardPlay };
}
