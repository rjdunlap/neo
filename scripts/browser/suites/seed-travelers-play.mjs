import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function seedTravelersPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('seed-travelers').history.at(-1);
        return [r.misses, r.hints];
      });
    const idle = () =>
      page.waitForFunction(
        () => {
          const g = neo.scene.game;
          return g && g.layout && !g.busy;
        },
        null,
        { timeout: 15000 },
      );
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: the bellows, one Replay, then the basket.
    await launch('seed-travelers', 1, 'Mia', 'preschool');
    // U7 R4: an arrival's line never holds her next tap. `seeds.arrived.breeze` is stretched to at least 4 s here, so
    // the bellows and basket opening sooner shows the line no longer gates them.
    await page.evaluate(() => {
      const g = neo.scene.game;
      const say = g.ctx.say.bind(g.ctx);
      const instruct = g.ctx.instruct.bind(g.ctx);
      g.heardLines = [];
      g.finishAt = [];
      g.ctx.instruct = (id, vars) => {
        if (id === 'seeds.finish') g.finishAt.push(performance.now());
        return instruct(id, vars);
      };
      g.ctx.say = (id, vars) => {
        const line = say(id, vars);
        if (id !== 'seeds.arrived.breeze') return line;
        const rec = { at: performance.now() };
        g.heardLines.push(rec);
        const watch = () => {
          if (rec.opens !== undefined) return;
          if (!g.busy) rec.opens = performance.now() - rec.at;
          else if (performance.now() - rec.at < 10000) requestAnimationFrame(watch);
        };
        void Promise.resolve().then(watch);
        return Promise.all([line, kit.sleep(4000)]).then(() => undefined);
      };
    });
    await idle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.basket.visible),
      false,
      'no basket before the first arrival',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.bellows));
    await page.waitForFunction(
      () => neo.scene.game.state.place.plume === 'tray' && !neo.scene.game.busy,
      null,
      { timeout: 15000 },
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.bellows));
    await page.waitForFunction(() => neo.scene.game.shown?.replay === true, null, { timeout: 4000 });
    await idle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.state.place.plume),
      'tray',
      'the replay delivers again',
    );
    await page.waitForFunction(() => neo.scene.game.basket.visible, null, { timeout: 4000 });
    const heard = await page.evaluate(() => neo.scene.game.heardLines.map((r) => Math.round(r.opens ?? -1)));
    if (heard.length !== 2 || heard.some((ms) => ms < 0 || ms > 500))
      throw new Error(`R4: an arrival's line held the bellows: ${JSON.stringify(heard)}`);
    // The first arrival's line was cut by the Replay, so "Tap the basket" waits for the Replay's arrival line.
    await page.waitForFunction(() => neo.scene.game.finishAt.length === 1, null, { timeout: 8000 });
    const finishAfter = await page.evaluate(
      () => neo.scene.game.finishAt[0] - neo.scene.game.heardLines[1].at,
    );
    assert.ok(
      finishAfter >= 3900,
      `seeds.finish waited for the arrival line (${Math.round(finishAfter)} ms)`,
    );
    log(
      `Seed Travelers 1 R4: the bellows opened ${heard.join(', ')} ms into the stretched arrival; "Tap the basket" ${Math.round(finishAfter)} ms after the last`,
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.basket));
    await finished('seed-travelers');
    assert.deepEqual(await score(), [0, 0], 'level 1 saved 0 misses, 0 hints');

    // Level 3 in portrait: the plume with the critter stays, one requested hint, then both deliveries.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await launch('seed-travelers', 3, 'Mia', 'prek');
    await idle();
    await page.evaluate(() => kit.tapOn(neo.scene.game.critter));
    await page.waitForFunction(() => neo.scene.game.state.chosen.carrier === 'fur', null, { timeout: 4000 });
    await page.evaluate(() => kit.tapOn(neo.scene.game.seeds.plume));
    await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 4000 });
    await idle();
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.state.place.plume, neo.scene.game.state.trials.length]),
      ['patch', 1],
      'the plume stayed and the board has one cell',
    );
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal(
      await page.evaluate(() => neo.scene.game.state.hints),
      1,
      'asking again while the glow is up counts nothing',
    );
    for (let i = 0; i < 4 && !(await page.evaluate(() => neo.scene.game.state.done)); i++) {
      await idle();
      await page.evaluate(() => {
        const g = neo.scene.game;
        const t = g.state.hintAction();
        kit.tapOn(t.unit ? g.seeds[t.unit] : t.carrier === 'breeze' ? g.bellows : g.critter);
      });
      await page.waitForTimeout(300);
      if (i === 1) {
        await idle();
        if (!(await page.evaluate(() => neo.scene.game.state.done)))
          await screenshot('seed-travelers-3-portrait');
      }
    }
    await finished('seed-travelers');
    assert.deepEqual(await score(), [0, 1], 'level 3 saved 0 misses, 1 hint');

    // Level 4, Change one thing: the card that changes both, an unsupported claim, a requested hint, then the fair test.
    await launch('seed-travelers', 4, 'Mia', 'prek');
    await idle();
    const runCard = async (pick) => {
      await page.evaluate((pick) => {
        const g = neo.scene.game;
        const s = g.state;
        const i = s.cards.findIndex((c) =>
          pick === 'fair' ? c.unit === s.known.unit : c.unit !== s.known.unit && c.helper === 'none',
        );
        kit.tapOn(g.cards[i]);
      }, pick);
      await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 4000 });
      await idle();
    };
    assert.equal(
      await page.evaluate(() => neo.scene.game.glass.visible),
      false,
      'no looking glass before a comparison',
    );
    await runCard('both');
    assert.deepEqual(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return [g.glass.visible, g.bottom.seedRing.visible, g.bottom.helperRing.visible, g.state.misses];
      }),
      [true, true, true, 0],
      'after the both-changed test lands: glass out, both changes ringed, nothing counted',
    );
    await screenshot('seed-travelers-4-rings');
    await page.evaluate(() => kit.tapOn(neo.scene.game.glass));
    await page.waitForTimeout(300);
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.state.misses, neo.scene.game.state.finished]),
      [1, false],
      'an unsupported claim is one miss',
    );
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal(await page.evaluate(() => neo.scene.game.state.hints), 1, 'a requested hint counts once');
    await runCard('fair');
    assert.deepEqual(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return [g.bottom.seedRing.visible, g.bottom.helperRing.visible, g.glow.visible];
      }),
      [false, true, true],
      'the fair test rings only the helper and the glow moves to the looking glass',
    );
    await screenshot('seed-travelers-4-fair');
    await page.evaluate(() => kit.tapOn(neo.scene.game.glass));
    await finished('seed-travelers');
    assert.deepEqual(await score(), [1, 1], 'level 4 saved 1 miss, 1 hint');

    // Level 5, A new way to travel, upright on a 390 × 844 phone: the corky seed's close-up, corky + bellows stays, one
    // requested hint (asked twice, counted once), the hooky seed + water wheel stays at the edge, then both deliveries.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('seed-travelers', 5, 'Mia', 'school');
    await idle();
    const tapStep = (what) =>
      page.evaluate((what) => {
        const g = neo.scene.game;
        kit.tapOn(what === 'wheel' ? g.wheel : what === 'bellows' ? g.bellows : g.seeds[what]);
      }, what);
    const pair = async (unit, helper) => {
      await tapStep(unit);
      await page.waitForTimeout(250);
      await tapStep(helper);
      await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 4000 });
      await idle();
    };
    await tapStep('corky');
    await page.waitForTimeout(250);
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.state.chosen.unit, [...neo.scene.game.state.inspected]]),
      ['corky', ['corky']],
      'choosing the corky seed shows its close-up',
    );
    await tapStep('bellows');
    await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 4000 });
    await idle();
    assert.equal(await page.evaluate(() => neo.scene.game.state.place.corky), 'patch', 'the wind leaves it');
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal(await page.evaluate(() => neo.scene.game.state.hints), 1, 'a requested hint counts once');
    await pair('burr', 'wheel');
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.state.place.burr, neo.scene.game.state.trials.length]),
      ['patch', 2],
      'the hooky seed stays at the edge; the board has two cells',
    );
    for (let i = 0; i < 4 && !(await page.evaluate(() => neo.scene.game.state.done)); i++) {
      await idle();
      await page.evaluate(() => {
        const g = neo.scene.game;
        const t = g.state.hintAction();
        kit.tapOn(
          t.unit
            ? g.seeds[t.unit]
            : t.carrier === 'breeze'
              ? g.bellows
              : t.carrier === 'stream'
                ? g.wheel
                : g.critter,
        );
      });
      await page.waitForTimeout(300);
      if (i === 1) {
        await idle();
        assert.equal(
          await page.evaluate(() => neo.scene.game.state.place.corky),
          'island',
          'the stream floats it across',
        );
        if (!(await page.evaluate(() => neo.scene.game.state.done)))
          await screenshot('seed-travelers-5-upright');
      }
    }
    await finished('seed-travelers');
    assert.deepEqual(await score(), [0, 1], 'level 5 saved 0 misses, 1 hint');

    // Level 6, Two patches, several plans, still upright: one tap not joined to the trail, the corky seed's trail to the
    // island and the garden seed's along a garden route that does not work on this board, one Go, a requested hint that
    // takes a place off (asked twice, counted once), then the hint to the end.
    await launch('seed-travelers', 6, 'Mia', 'school');
    await idle();
    const tap6 = (what) =>
      page.evaluate((what) => {
        const g = neo.scene.game;
        kit.tapOn(what === 'go' ? g.goButton : (g.seeds[what] ?? g.places[what]));
      }, what);
    const plan = await page.evaluate(() => [neo.scene.game.state.board, neo.scene.game.state.garden]);
    await tap6('corky');
    await page.waitForTimeout(250);
    await tap6('garden');
    await page.waitForTimeout(250);
    assert.deepEqual(
      await page.evaluate(() => neo.scene.game.state.route.corky),
      [],
      'a place not joined to the trail changes nothing',
    );
    for (const p of ['bank', 'island']) {
      await tap6(p);
      await page.waitForTimeout(200);
    }
    const wrong = {
      'A,plume': ['bank'],
      'A,burr': ['stump', 'bank'],
      'B,plume': ['stump'],
      'B,burr': ['bank'],
    }[plan.join(',')];
    for (const p of [plan[1], ...wrong, 'garden']) {
      await tap6(p);
      await page.waitForTimeout(200);
    }
    await screenshot('seed-travelers-6-upright');
    await tap6('go');
    await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 4000 });
    await idle();
    assert.deepEqual(
      await page.evaluate(() => {
        const s = neo.scene.game.state;
        return [s.place.corky, s.place[s.garden], s.route[s.garden].length];
      }),
      ['island', 'hill', wrong.length + 1],
      'the corky seed reaches the island; the garden seed stays and comes home with its trail',
    );
    await tap6(plan[1]);
    await page.waitForTimeout(250);
    const hint = await page.evaluate(() => {
      const g = neo.scene.game;
      g.askForHint();
      g.askForHint();
      return [g.state.hintAction(), g.state.hints];
    });
    assert.equal(hint[0].undo, true, 'the hint takes a place off first');
    assert.equal(hint[1], 1, 'a requested hint counts once');
    for (let i = 0; i < 8 && !(await page.evaluate(() => neo.scene.game.state.done)); i++) {
      // The last run goes straight into the finale, so wait for the round to be done or the run to end.
      await page.waitForFunction(() => neo.scene.game.state.done || !neo.scene.game.busy, null, {
        timeout: 15000,
      });
      await page.evaluate(() => {
        const g = neo.scene.game;
        const t = g.state.hintAction();
        if (t) kit.tapOn(t.unit ? g.seeds[t.unit] : t.place ? g.places[t.place] : g.goButton);
      });
      await page.waitForTimeout(300);
    }
    await finished('seed-travelers');
    assert.deepEqual(await score(), [0, 1], 'level 6 saved 0 misses, 1 hint');

    // Level 7, What would tell us?, still upright: a free "might" mark, Both, the no-helper test, Both again, the
    // a requested hint (asked twice, counted once), the together test (three cards in the strip), the deciding test, one miss, then the helper that fits.
    await launch('seed-travelers', 7, 'Mia', 'school');
    await idle();
    const claim7 = (m) => page.evaluate((m) => kit.tapOn(neo.scene.game.claims[m]), m);
    const test7 = async (t) => {
      await page.evaluate((t) => kit.tapOn(neo.scene.game.tests[t]), t);
      await page.waitForFunction(() => neo.scene.game.busy, null, { timeout: 4000 });
      await idle();
    };
    const pair7 = await page.evaluate(() => [...neo.scene.game.pair]);
    await claim7(pair7[0]);
    await page.waitForTimeout(400);
    await page.evaluate(() => kit.tapOn(neo.scene.game.tests.onlyA));
    await page.waitForTimeout(400);
    assert.deepEqual(
      await page.evaluate(() => [neo.scene.game.state.step, neo.scene.game.state.record.length]),
      ['first', 0],
      'a helper first is free, and a test waits for Both',
    );
    await claim7('both');
    await page.waitForTimeout(400);
    await test7('none');
    await claim7('both');
    await page.waitForTimeout(400);
    const target7 = await page.evaluate(() => {
      const g = neo.scene.game;
      g.askForHint();
      g.askForHint();
      return [g.state.hintAction(), g.state.hints];
    });
    assert.ok(['onlyA', 'onlyB'].includes(target7[0].test), 'the hint points at a one-helper test');
    assert.equal(target7[1], 1, 'a requested hint counts once');
    await test7('together');
    assert.deepEqual(
      await page.evaluate(() => {
        const g = neo.scene.game;
        return [
          g.state.step,
          g.state.record,
          g.state.misses,
          g.state.stillFits().length,
          g.stripCards.length,
        ];
      }),
      ['test', ['none', 'together'], 0, 2, 3],
      'two tests that tell nothing: still both, nothing counted, three cards in the strip',
    );
    await screenshot('seed-travelers-7-upright');
    await test7(target7[0].test);
    const fit7 = await page.evaluate(() => neo.scene.game.state.stillFits());
    assert.equal(fit7.length, 1, 'a one-helper test tells them apart');
    await claim7(pair7.find((h) => h !== fit7[0]));
    await page.waitForTimeout(400);
    assert.equal(
      await page.evaluate(() => neo.scene.game.state.misses),
      1,
      'the ruled-out helper is one miss',
    );
    await claim7(fit7[0]);
    await finished('seed-travelers');
    assert.deepEqual(await score(), [1, 1], 'level 7 saved 1 miss, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      'Seed Travelers 1 and 3: level 1 bellows, one Replay, basket 0/0; level 3 portrait a plume-and-critter stay, Show a hint twice (counted once), both seeds delivered 0/1; level 4 both-changed test, one unsupported claim, a hint, the fair test 1/1; level 5 upright corky close-up, corky + bellows and hooky + stream stays, a hint, island and meadow deliveries 0/1; level 6 upright a not-joined tap, a run that stops, an undo hint counted once, both seeds planned and delivered 0/1; level 7 upright a free might, Both, two tests that tell nothing, a hint counted once, the deciding test, one miss, the helper that fits 1/1; passed',
    );
  }
  return { seedTravelersPlay };
}
