import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot }) {
  /**
   * The Water Commissioner: level 1 by touch with one wrong opening (the bath drinks before the second fountain), a
   * works-with-extras opening (neither a miss nor a finish), Show me (lift the spare), a portrait screenshot and the finish;
   * level 2 by the ghost finger (one wrong opening, Show me, the finish); level 3's dry sign; level 4's two springs; level 5's seeded slopes by the ghost finger (one spring, then two).
   */
  async function waterCommissionerPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          misses: g.misses,
          hints: g.hints,
          busy: g.busy,
          finished: g.finished,
          fewest: g.fewestKnown,
          laid: g.laid.size,
          glow:
            g.glow &&
            (g.glow.kind === 'sign'
              ? { kind: 'sign', fountain: g.c.points[g.glow.fountain].id, hang: g.glow.hang }
              : { kind: 'slot', slot: g.glow.slot, lay: g.glow.lay }),
          pulse: g.pulse.points.map((i) => g.c.points[i].id),
        };
      });
    /** Taps the marks for these channels ("F1-F2"), each toggling. */
    const tap = (names) =>
      page.evaluate((names) => {
        const g = neo.scene.game;
        for (const n of names) {
          const [a, b] = n.split('-').map((id) => g.c.points.findIndex((p) => p.id === id));
          const s = g.c.slots.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
          kit.tapOn(g.marks[s]);
        }
      }, names);
    const openAndWait = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[0]));
      for (let i = 0; i < 80; i++) {
        await page.waitForTimeout(200);
        const s = await state();
        if (!s.busy || s.finished) return s;
      }
      throw new Error('the water never settled');
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    await launch('water-commissioner', 1, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    // Tapping a stone speaks it and is never a miss.
    await page.evaluate(() => kit.tapOn(neo.scene.game.points[2]));
    await tap(['S-F1', 'F1-F2', 'F1-B', 'F2-D', 'D-H']);
    let s = await openAndWait();
    assert.equal(s.misses, 1, 'one miss for the bath drinking before the second fountain');
    assert.deepEqual(s.pulse, ['F2', 'B'], 'the skipped fountain and the bath pulse');
    assert.equal(s.finished, false);
    // Lift the trap, lay the right channel and one spare: it works, but it is not the fewest.
    await tap(['F1-B', 'F2-B', 'S-A']);
    s = await openAndWait();
    assert.equal(s.misses, 1, 'a working plan with a spare channel is not a miss');
    assert.equal(s.finished, false, 'nor a finish');
    assert.equal(s.fewest, true, 'the counter now shows the fewest');
    // Show me names the spare channel to lift.
    await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
    await page.waitForTimeout(200);
    s = await state();
    assert.equal(s.hints, 1, 'one hint');
    assert.equal(s.glow?.lay, false, 'the hint lifts a channel');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await screenshot('water-commissioner-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    await page.evaluate(() => kit.tapOn(neo.scene.game.marks[neo.scene.game.glow.slot]));
    s = await openAndWait();
    assert.equal(s.finished, true, 'the fewest channels finish the round');
    await finished('water-commissioner');
    const r1 = await page.evaluate(() => kit.store.stats('water-commissioner').history.at(-1));
    assert.equal(r1.misses, 1);
    assert.equal(r1.hints, 1);

    // Level 2 by the ghost finger: one wrong opening (the first fountain skipped), Show me, the finish.
    await launch('water-commissioner', 2, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    for (let i = 0; i < 200; i++) {
      const done = await page.evaluate(() => neo.scene.finished || neo.scene.game.finished);
      if (done) break;
      await page.evaluate(() => {
        const intent = neo.scene.game.autotouch();
        if (intent) kit.tapOn(intent.tap.on);
      });
      await page.waitForTimeout(250);
    }
    await finished('water-commissioner');
    const r2 = await page.evaluate(() => kit.store.stats('water-commissioner').history.at(-1));
    assert.equal(r2.misses, 1, 'the ghost finger opens once wrongly');
    assert.equal(r2.hints, 1, 'and asks Show me once');

    // Level 3: unsigned miss, sign hint, works-with-extras opening, portrait screenshot, finish.
    await launch('water-commissioner', 3, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    await tap(['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2']);
    s = await openAndWait();
    assert.equal(s.misses, 1, 'opening with FX unsigned is a miss');
    assert.deepEqual(s.pulse, ['FX', 'S'], 'FX and the spring pulse');
    assert.equal(s.finished, false);
    // Show me points at FX's dry sign tag first.
    await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
    await page.waitForTimeout(200);
    s = await state();
    assert.equal(s.hints, 1, 'one sign hint');
    assert.deepEqual(s.glow, { kind: 'sign', fountain: 'FX', hang: true }, 'hint glows FX sign to hang');
    // Hang FX's sign, plus one spare channel S-A: works, not the fewest.
    await page.evaluate(() => kit.tapOn(neo.scene.game.tags[0]));
    await tap(['S-A']);
    s = await openAndWait();
    assert.equal(s.misses, 1, 'working with extras is not a miss');
    assert.equal(s.finished, false, 'nor a finish');
    assert.equal(s.fewest, true, 'fewest is now shown');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await screenshot('water-commissioner-3-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    await tap(['S-A']);
    s = await openAndWait();
    assert.equal(s.finished, true, 'least plan with FX signed finishes');
    await finished('water-commissioner');
    const r3 = await page.evaluate(() => kit.store.stats('water-commissioner').history.at(-1));
    assert.equal(r3.misses, 1);
    assert.equal(r3.hints, 1);

    // Level 4, Two springs: west water joins at D below the fountains and reaches the east house (a miss), then the east
    // spring serves the east quarter with two spare channels (works, not the fewest), a portrait screenshot, Show me lifts
    // a spare, and the finish.
    await launch('water-commissioner', 4, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    const quarter = await page.evaluate(() => neo.scene.game.c.points.map((p) => p.quarter ?? '-').join(' '));
    assert.equal(quarter, '- - - west - west east - west west east', 'every outlet belongs to a quarter');
    await tap(['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2', 'S2-F3']);
    s = await openAndWait();
    assert.equal(s.misses, 1, 'west water reaching the east house past F3 is a miss');
    assert.deepEqual(
      s.pulse,
      ['F3', 'H2', 'S1'],
      'the skipped fountain, the house and the spring it came from pulse',
    );
    assert.equal(s.finished, false);
    await tap(['D-H2', 'F3-H2', 'S2-E', 'E-F3']);
    s = await openAndWait();
    assert.equal(s.misses, 1, 'a working plan with spare channels is not a miss');
    assert.equal(s.finished, false, 'nor a finish');
    assert.equal(s.fewest, true, 'the counter now shows the fewest');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await screenshot('water-commissioner-4-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
      await page.waitForTimeout(200);
      s = await state();
      assert.equal(
        s.glow?.lay,
        false,
        `Show me lifts a spare channel (press ${i + 1}: ${JSON.stringify(s)})`,
      );
      await page.evaluate(() => kit.tapOn(neo.scene.game.marks[neo.scene.game.glow.slot]));
      // Past the button's tap cooldown before the second press.
      await page.waitForTimeout(700);
    }
    s = await openAndWait();
    assert.equal(s.finished, true, 'the least plan with both springs finishes');
    await finished('water-commissioner');
    const r4 = await page.evaluate(() => kit.store.stats('water-commissioner').history.at(-1));
    assert.equal(r4.misses, 1);
    assert.equal(r4.hints, 2);

    // Level 5, A new slope: two rounds by the ghost finger, each laying the slope's first same-size trap (one wrong
    // opening), pressing Show me once and following the hints to the least plan. The first round has one spring, the
    // next two; a portrait screenshot of the two-spring slope.
    for (const shape of ['one', 'two']) {
      await launch('water-commissioner', 5, 'Mia', 'grownup');
      await page.waitForTimeout(400);
      const sl = await page.evaluate(() => ({
        ...neo.scene.game.c.slope,
        name: neo.scene.game.slopeName.text,
        walls: neo.scene.game.L.wall.length,
      }));
      assert.equal(sl.shape, shape, `round ${shape}: ${JSON.stringify(sl)}`);
      assert.equal(sl.name, `Slope ${sl.seed}${shape === 'two' ? ' · two springs' : ''}`);
      assert.equal(sl.walls > 0, shape === 'two', 'a two-spring slope draws its wall');
      for (let i = 0; i < 300; i++) {
        const done = await page.evaluate(() => neo.scene.finished || neo.scene.game.finished);
        if (done) break;
        if (shape === 'two' && i === 6) {
          await page.setViewportSize({ width: 390, height: 844 });
          await page.waitForTimeout(500);
          await screenshot('water-commissioner-5-portrait');
          await page.setViewportSize({ width: 1024, height: 768 });
          await page.waitForTimeout(300);
        }
        await page.evaluate(() => {
          const intent = neo.scene.game.autotouch();
          if (intent) kit.tapOn(intent.tap.on);
        });
        await page.waitForTimeout(250);
      }
      await finished('water-commissioner');
      const r5 = await page.evaluate(() => kit.store.stats('water-commissioner').history.at(-1));
      assert.equal(r5.misses, 1, `slope ${sl.seed}: the trap opens once wrongly`);
      assert.equal(r5.hints, 1, `slope ${sl.seed}: and Show me once`);
    }

    // Level 6, A knoll on the new slope: lay the trap without FX's sign (unsaid miss), press Show me (sign hint on FX),
    // portrait screenshot, then follow channelHint to the least plan and finish.
    await launch('water-commissioner', 6, 'Mia', 'grownup');
    await page.waitForTimeout(400);
    const sl6 = await page.evaluate(() => ({
      ...neo.scene.game.c.slope,
      name: neo.scene.game.slopeName.text,
      tags: neo.scene.game.tags.length,
    }));
    assert.equal(sl6.shape, 'knoll');
    assert.equal(sl6.name, `Slope ${sl6.seed} · knoll`);
    assert.equal(sl6.tags > 0, true, 'every knoll slope shows dry-sign tags');
    // Check for the miss and tap in one step: with separate calls the flow can end between them, and the ghost finger's
    // next tap (on a channel) clears the pulse being checked (about 1 run in 12, bug hunt 2026-12-09).
    for (let i = 0; i < 60; i++) {
      const stop = await page.evaluate(() => {
        const g = neo.scene.game;
        if (g.misses === 1 && !g.busy) return true;
        const intent = g.autotouch();
        if (intent) kit.tapOn(intent.tap.on);
        return false;
      });
      if (stop) break;
      await page.waitForTimeout(250);
    }
    s = await state();
    assert.equal(s.misses, 1, `slope ${sl6.seed}: opening without FX signed is a miss`);
    assert.equal(s.pulse.includes('FX'), true, 'FX pulses on unsaid miss');
    // Show me points at FX's dry sign tag.
    await page.evaluate(() => kit.tapOn(neo.scene.game.buttons[1]));
    await page.waitForTimeout(200);
    s = await state();
    assert.equal(s.hints, 1, 'one sign hint');
    assert.deepEqual(s.glow, { kind: 'sign', fountain: 'FX', hang: true }, 'hint glows FX sign to hang');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await screenshot('water-commissioner-6-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    for (let i = 0; i < 200; i++) {
      const done = await page.evaluate(() => neo.scene.finished || neo.scene.game.finished);
      if (done) break;
      await page.evaluate(() => {
        const intent = neo.scene.game.autotouch();
        if (intent) kit.tapOn(intent.tap.on);
      });
      await page.waitForTimeout(250);
    }
    await finished('water-commissioner');
    const r6 = await page.evaluate(() => kit.store.stats('water-commissioner').history.at(-1));
    assert.equal(r6.misses, 1, `slope ${sl6.seed}: unsigned miss`);
    assert.equal(r6.hints, 1, `slope ${sl6.seed}: sign hint`);
  }
  return { waterCommissionerPlay };
}
