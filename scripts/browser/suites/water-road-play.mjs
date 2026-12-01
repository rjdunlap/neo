import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function waterRoadPlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('water-road').history.at(-1);
        return [r.misses, r.hints];
      });
    const tally = () =>
      page.evaluate(() => {
        const t = neo.scene.game.tally;
        return [t.misses, t.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(250);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 40000 });
      await page.waitForTimeout(150);
    };
    const tapOn = async (expr) => {
      await page.evaluate((expr) => kit.tapOn(Function(`return (${expr})`)()), expr);
      await page.waitForTimeout(150);
    };
    // A tap on the stage below the pile, in logical units scaled to the screen.
    const tapPile = async () => {
      await page.evaluate(() => {
        const g = neo.scene.game;
        const p = g.layoutNow.pile[0];
        const s = neo.view.scale;
        kit.tapOn(g.tapLayer, p.x * s, (p.y + 60) * s);
      });
      await page.waitForTimeout(120);
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1 at toddler: three stones; a pull before the ring is closed wobbles; every tap places a stone from the ends inward; the last is the keystone; the frame comes away and the pet walks through; nothing counts.
    await launch('water-road', 1, 'Mia', 'toddler');
    await settle();
    let plan = await page.evaluate(() => ({
      stones: neo.scene.game.plan.stones,
      level: neo.scene.game.plan.level,
    }));
    assert.equal(plan.stones, 3, 'three stones at toddler');
    await tapOn('neo.scene.game.handleNodes[0]');
    assert.deepEqual(
      await page.evaluate(() => ({ ...neo.scene.game.ks })),
      { placed: 0, pulled: false },
      'a pull before the ring is closed changes nothing',
    );
    for (let i = 0; i < 3; i++) {
      await tapPile();
      await page.waitForTimeout(500);
    }
    assert.equal(await page.evaluate(() => neo.scene.game.ks.placed), 3, 'three taps close the ring');
    await screenshot('water-road-1-landscape');
    await tapPile();
    await page.waitForTimeout(200);
    assert.equal(
      await page.evaluate(() => neo.scene.game.ks.pulled),
      true,
      'a toddler tap anywhere pulls the closed ring',
    );
    await finished('water-road');
    assert.deepEqual(await score(), [0, 0], 'level 1 saved 0 misses, 0 hints');

    // Level 1 at preschool: five or seven stones; the handle pulls.
    await launch('water-road', 1, 'Mia', 'preschool');
    await settle();
    plan = await page.evaluate(() => ({ stones: neo.scene.game.plan.stones }));
    assert.ok(plan.stones === 5 || plan.stones === 7, 'five or seven stones at preschool');
    for (let i = 0; i < plan.stones; i++) {
      await tapPile();
      await page.waitForTimeout(350);
    }
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => neo.scene.game.ks.placed), plan.stones, 'every stone is on');
    await tapPile();
    assert.equal(
      await page.evaluate(() => neo.scene.game.ks.pulled),
      false,
      'a preschool tap off the handle does not pull',
    );
    await tapOn('neo.scene.game.handleNodes[0]');
    await finished('water-road');
    assert.deepEqual(await score(), [0, 0], 'level 1 at preschool saved 0/0');

    // Level 2: both frames of each free pair pulled (the open one first, then the closed one: nothing counts); on the asked pair the open ring twice (miss, then glow and hint), then the closed one; a portrait screenshot of the asked pair.
    await launch('water-road', 2, 'Mia', 'prek');
    await settle();
    const pairInfo = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const p = g.plan.pairs[g.ps.pair];
        return {
          pair: g.ps.pair,
          closed: p.closed,
          gap: p.arches[1 - p.closed].gap,
          pulled: g.ps.pulled.slice(),
          done: g.ps.done,
        };
      });
    for (let p = 0; p < 2; p++) {
      let info = await pairInfo();
      assert.equal(info.pair, p, `pair ${p}`);
      await tapOn(`neo.scene.game.frames[${1 - info.closed}].box`);
      await settle();
      info = await pairInfo();
      assert.equal(info.pair, p, 'the open ring fell; still this pair');
      assert.deepEqual(await tally(), [0, 0], 'a free pull counts nothing');
      await tapOn(`neo.scene.game.frames[${info.closed}].box`);
      await settle();
    }
    let info = await pairInfo();
    assert.equal(info.pair, 2, 'the asked pair');
    assert.equal(
      await page.evaluate(() => neo.scene.instruction?.id),
      'wr.ask',
      'the asked pair puts its question as the instruction',
    );
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    await screenshot('water-road-2-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(500);
    info = await pairInfo();
    await tapOn(`neo.scene.game.frames[${1 - info.closed}].box`);
    await page.waitForTimeout(300);
    assert.deepEqual(await tally(), [1, 0], 'the open ring is one miss');
    assert.deepEqual((await pairInfo()).pulled, [false, false], 'both frames stay');
    await tapOn(`neo.scene.game.frames[${1 - info.closed}].box`);
    await page.waitForTimeout(300);
    assert.deepEqual(await tally(), [2, 1], 'the second miss glows (one hint)');
    assert.equal(await page.evaluate(() => neo.scene.game.tallies.glowing), true, 'the closed ring glows');
    await tapOn(`neo.scene.game.frames[${info.closed}].box`);
    await finished('water-road');
    assert.deepEqual(await score(), [2, 1], 'level 2 saved 2 misses, 1 hint');

    // Level 3: a pull with the block in the tray spreads (miss), the block on the wrong side spreads (miss, glow, hint), then the block to the glowing side and the pull stands; the second arch straight.
    await launch('water-road', 3, 'Mia', 'prek');
    await settle();
    const archInfo = () =>
      page.evaluate(async () => {
        const { hintFor } = await import('/src/games/water-road/logic.ts');
        const g = neo.scene.game;
        return {
          arch: g.bs.arch,
          block: g.bs.block,
          standing: g.bs.standing,
          need: hintFor(g.plan.arches[g.bs.arch]),
        };
      });
    const dragBlock = async (where) => {
      await page.evaluate((where) => {
        const g = neo.scene.game;
        const l = g.layoutNow;
        const r = where === 'tray' ? l.tray : l.slots[where];
        return kit.dragTo(g.blockNode, { x: r.x + r.w / 2, y: r.y + r.h / 2 + 40 }, 12);
      }, where);
      await page.waitForTimeout(400);
    };
    let a = await archInfo();
    assert.equal(a.arch, 0);
    assert.ok(a.need === 'left' || a.need === 'right', 'the first arch has one open side');
    await tapOn('neo.scene.game.handleNodes[0]');
    await settle();
    assert.deepEqual(await tally(), [1, 0], 'a pull with nothing placed spreads: one miss');
    const wrong = a.need === 'left' ? 'right' : 'left';
    await dragBlock(wrong);
    a = await archInfo();
    assert.equal(a.block, wrong, 'the block sits in the wrong slot (free)');
    await tapOn('neo.scene.game.handleNodes[0]');
    await settle();
    assert.deepEqual(await tally(), [2, 1], 'the second spread glows (one hint)');
    a = await archInfo();
    assert.equal(a.block, 'tray', 'the block floated home');
    await dragBlock(a.need);
    a = await archInfo();
    assert.equal(a.block, a.need, 'the block is on the open side');
    await tapOn('neo.scene.game.handleNodes[0]');
    await settle();
    a = await archInfo();
    assert.equal(a.arch, 1, 'the first arch stood; the second is up');
    assert.deepEqual(await tally(), [2, 1], 'the second arch starts with the round totals');
    if (a.need) await dragBlock(a.need);
    await tapOn('neo.scene.game.handleNodes[0]');
    await finished('water-road');
    assert.deepEqual(await score(), [2, 1], 'level 3 saved 2 misses, 1 hint');
    log(
      'Water Road 1–3: three stones and any tap pulls at toddler, the handle at preschool (0/0), free pulls then the open ring twice on the asked pair (2/1), a bare pull and the wrong side then the glowing side (2/1), a portrait screenshot, passed',
    );
  }
  async function waterFlowPlay() {
    // WATER_LEVELS=6 plays only level 6, Round the hill or through it.
    if (process.env.WATER_LEVELS === '6') return contourPlay();
    // WATER_LEVELS=7 plays only level 7, The siphon.
    if (process.env.WATER_LEVELS === '7') return siphonPlay();
    // WATER_LEVELS=8 plays only level 8, The fountains first.
    if (process.env.WATER_LEVELS === '8') return fountainsPlay();
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('water-road').history.at(-1);
        return [r.misses, r.hints];
      });
    const tally = () =>
      page.evaluate(() => {
        const t = neo.scene.game.tally;
        return [t.misses, t.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(250);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 40000 });
      await page.waitForTimeout(150);
    };
    const tap = async (expr) => {
      await page.evaluate((expr) => kit.tapOn(Function(`return (${expr})`)()), expr);
      await page.waitForTimeout(150);
    };
    const open = async () => {
      await tap('neo.scene.game.openNode');
      await settle();
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Pre-K level 4: Open with no channel is free; the climbing channel pools (one miss, the choice stays); the falling one runs; the second road straight.
    await launch('water-road', 4, 'Mia', 'prek');
    await settle();
    const road = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          kind: g.plan.kind,
          road: g.ds.road,
          chosen: g.ds.chosen,
          good: g.plan.roads[g.ds.road].good,
        };
      });
    let r = await road();
    assert.equal(r.kind, 'cards', 'pre-K picks a whole channel');
    await open();
    assert.deepEqual(await tally(), [0, 0], 'opening with no channel is free');
    await tap(`neo.scene.game.cardNodes[${1 - r.good}]`);
    await tap(`neo.scene.game.cardNodes[${r.good}]`);
    await tap(`neo.scene.game.cardNodes[${1 - r.good}]`);
    assert.deepEqual(await tally(), [0, 0], 'choosing and swapping channels is free');
    await open();
    assert.deepEqual(await tally(), [1, 0], 'the climbing channel pools: one miss');
    assert.equal((await road()).chosen, 1 - r.good, 'the chosen channel stays');
    await screenshot('water-road-4-prek');
    await tap(`neo.scene.game.cardNodes[${r.good}]`);
    await open();
    r = await road();
    assert.equal(r.road, 1, 'the falling channel reached the fountain; the second road');
    await tap(`neo.scene.game.cardNodes[${r.good}]`);
    await tap('neo.scene.game.openNode');
    await finished('water-road');
    assert.deepEqual(await score(), [1, 0], 'pre-K level 4 saved 1 miss, 0 hints');

    // School level 4: two pooled openings (two misses, the glow: one hint), then the arrows along the glow to a falling road; the second road by the hint, no misses.
    await launch('water-road', 4, 'Mia', 'school');
    await settle();
    const hint = () =>
      page.evaluate(async () => {
        const { pierHint, roadNow, falls } = await import('/src/games/water-road/logic.ts');
        const g = neo.scene.game;
        const rd = roadNow(g.plan, g.ds);
        return { road: g.ds.road, piers: rd.piers.slice(), falls: falls(rd), hint: pierHint(rd) };
      });
    let h = await hint();
    assert.equal(h.falls, false, 'road 1 starts wrong');
    assert.equal(h.hint.dir, -1, 'road 1 starts with a hump: the first hint is down');
    await open();
    assert.deepEqual(await tally(), [1, 0], 'a pooled opening is one miss');
    assert.deepEqual((await hint()).piers, h.piers, 'nothing she set moves');
    await screenshot('water-road-4-school');
    await open();
    assert.deepEqual(await tally(), [2, 1], 'the second pooled opening glows (one hint)');
    assert.equal(await page.evaluate(() => neo.scene.game.tallies.glowing), true, 'the arrow glows');
    for (let i = 0; i < 12 && !(h = await hint()).falls; i++)
      await tap(`neo.scene.game.arrowNodes[${h.hint.pier}].${h.hint.dir === 1 ? 'up' : 'down'}`);
    assert.equal((await hint()).falls, true, 'following the glow reaches a falling road');
    assert.deepEqual(await tally(), [2, 1], 'presses are free');
    await open();
    h = await hint();
    assert.equal(h.road, 1, 'the second road');
    assert.equal(h.hint.dir, 1, 'road 2 starts with a dip: the first hint is up');
    for (let i = 0; i < 12 && !(h = await hint()).falls; i++)
      await tap(`neo.scene.game.arrowNodes[${h.hint.pier}].${h.hint.dir === 1 ? 'up' : 'down'}`);
    await tap('neo.scene.game.openNode');
    await finished('water-road');
    assert.deepEqual(await score(), [2, 1], 'school level 4 saved 2 misses, 1 hint');

    // Level 5: a second valley with four spans (relaunched until the seed draws one); on the first valley every arch across and the one block on the rock end: the earth end slides (one miss); Help glows the block to move (one hint); then it stands.
    let spans = 0;
    for (let i = 0; i < 10 && spans !== 4; i++) {
      await launch('water-road', 5, 'Mia', 'school');
      await settle();
      spans = await page.evaluate(() => neo.scene.game.plan.valleys[1].spans);
    }
    assert.equal(spans, 4, 'a second valley with four spans');
    const valley = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const v = g.plan.valleys[g.vs.valley];
        return {
          valley: g.vs.valley,
          spans: v.spans,
          ends: v.ends,
          arcade: JSON.parse(JSON.stringify(g.vs.arcade)),
          pieces: g.pieces.map((p) => ({ kind: p.kind, where: p.where })),
        };
      });
    const drag = async (kind, from, to) => {
      await page.evaluate(
        ({ kind, from, to }) => {
          const g = neo.scene.game;
          const l = g.layoutNow;
          const p = g.pieces.find((p) => p.kind === kind && p.where === from);
          const r =
            typeof to === 'number'
              ? l.spans[to]
              : to === 'tray'
                ? kind === 'arch'
                  ? l.trayArches[p.spot]
                  : l.trayAbutments[p.spot]
                : l.ends[to];
          return kit.dragTo(p.node, p.node.parent.toGlobal({ x: r.x + r.w / 2, y: r.y + r.h / 2 + 40 }), 12);
        },
        { kind, from, to },
      );
      await page.waitForTimeout(400);
    };
    let v = await valley();
    assert.equal(v.spans, 3, 'the first valley has three spans');
    const rock = v.ends.near === 'rock' ? 'near' : 'far';
    const earth = rock === 'near' ? 'far' : 'near';
    for (let i = 0; i < v.spans; i++) await drag('arch', 'tray', i);
    await drag('abutment', 'tray', 'tray');
    await drag('abutment', 'tray', rock);
    v = await valley();
    assert.deepEqual(
      v.arcade,
      { arches: [true, true, true], abut: { [rock]: true, [earth]: false } },
      'every arch across and the block on the rock end (free)',
    );
    assert.deepEqual(await tally(), [0, 0], 'drags are free');
    await open();
    assert.deepEqual(await tally(), [1, 0], 'the earth end slid: one miss');
    v = await valley();
    const endArch = earth === 'near' ? 0 : 2;
    assert.equal(v.arcade.arches[endArch], false, 'the end arch slid back to the tray');
    assert.equal(v.arcade.arches.filter(Boolean).length, 2, 'the held arches stayed');
    assert.equal(v.arcade.abut[rock], true, 'the block stayed on the rock end');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.deepEqual(await tally(), [1, 1], 'Help glows (one hint)');
    const glowMove = await page.evaluate(async () => {
      const { valleyHint } = await import('/src/games/water-road/logic.ts');
      const g = neo.scene.game;
      return valleyHint(g.plan.valleys[g.vs.valley], g.vs.arcade);
    });
    assert.deepEqual(glowMove, { kind: 'span', span: endArch }, 'the glow names the empty span first');
    await drag('arch', 'tray', endArch);
    assert.deepEqual(
      await page.evaluate(async () => {
        const { valleyHint } = await import('/src/games/water-road/logic.ts');
        const g = neo.scene.game;
        return valleyHint(g.plan.valleys[g.vs.valley], g.vs.arcade);
      }),
      { kind: 'move', from: rock, to: earth },
      'then the block on the rock end glows to move',
    );
    await drag('abutment', rock, earth);
    await open();
    v = await valley();
    assert.equal(v.valley, 1, 'the first valley stood; the second is up');
    assert.equal(v.spans, 4, 'four spans');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(1200);
    for (let i = 0; i < 2; i++) await drag('arch', 'tray', i);
    assert.deepEqual(
      (await valley()).arcade.arches,
      [true, true, false, false],
      'two arches placed in portrait',
    );
    await screenshot('water-road-5-portrait');
    assert.ok(await page.evaluate(() => !!neo.scene.game.layoutNow), 'four spans fit the portrait view');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(500);
    for (let i = 2; i < 4; i++) await drag('arch', 'tray', i);
    for (const e of ['near', 'far']) if (v.ends[e] === 'earth') await drag('abutment', 'tray', e);
    await tap('neo.scene.game.openNode');
    await finished('water-road');
    assert.deepEqual(await score(), [1, 1], 'level 5 saved 1 miss, 1 hint');
    log(
      'Water Road 4–5: pre-K free no-channel opening and swaps, the climbing channel pooled (1/0); school two pooled openings, the glow to a falling road, a dip road (2/1); level 5 the block on the rock end slid the earth end, Help, the move, a four-span valley in portrait (1/1), passed',
    );
  }
  // Level 6 (school): one pooled opening (a miss), Help (a hint), a free switch to the tunnel and back, the glow to a
  // falling road on the tunnel, then the second case round the hill; an upright phone screenshot of both roads.
  async function contourPlay() {
    const tally = () =>
      page.evaluate(() => {
        const t = neo.scene.game.tally;
        return [t.misses, t.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(250);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 40000 });
      await page.waitForTimeout(150);
    };
    const tap = async (expr) => {
      await page.evaluate((expr) => kit.tapOn(Function(`return (${expr})`)()), expr);
      await page.waitForTimeout(150);
    };
    const state = () =>
      page.evaluate(async () => {
        const { activeRoad, contourHint, falls } = await import('/src/games/water-road/logic.ts');
        const g = neo.scene.game;
        return {
          level: g.plan.level,
          kase: g.cs.case,
          route: g.cs.route,
          piers: JSON.parse(JSON.stringify(g.cs.piers)),
          falls: falls(activeRoad(g.plan, g.cs)),
          hint: contourHint(g.plan, g.cs),
          arrows: g.arrowNodes.length,
        };
      });
    const follow = async () => {
      let s = await state();
      for (let i = 0; i < 20 && !s.falls; i++) {
        await tap(`neo.scene.game.arrowNodes[${s.hint.pier}].${s.hint.dir === 1 ? 'up' : 'down'}`);
        s = await state();
      }
      assert.equal(s.falls, true, `following the hint on the ${s.route} road falls`);
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('water-road', 6, 'Mia', 'school');
    await settle();
    let s = await state();
    assert.equal(s.level, 6, 'level 6 is the contour scene');
    assert.equal(s.route, 'round', 'it starts on the road round the hill');
    assert.equal(s.arrows, 4, 'four piers round the hill');
    assert.equal(s.falls, false, 'the road starts wrong');
    await screenshot('water-road-6-round-upright');
    await tap('neo.scene.game.openNode');
    await settle();
    assert.deepEqual(await tally(), [1, 0], 'a pooled opening is one miss');
    assert.deepEqual((await state()).piers, s.piers, 'nothing she set moves');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.deepEqual(await tally(), [1, 1], 'Help lights the glow: one hint');
    await tap('neo.scene.game.routeNodes.tunnel');
    s = await state();
    assert.equal(s.route, 'tunnel', 'the tunnel tab switches roads');
    assert.equal(s.arrows, 1, 'one pier through the hill');
    await tap('neo.scene.game.routeNodes.round');
    await tap('neo.scene.game.routeNodes.tunnel');
    assert.deepEqual(await tally(), [1, 1], 'switching roads is free');
    await screenshot('water-road-6-tunnel-upright');
    await follow();
    assert.deepEqual(await tally(), [1, 1], 'presses are free');
    await tap('neo.scene.game.openNode');
    await settle();
    s = await state();
    assert.equal(s.kase, 1, 'the tunnel reached the town: the second case');
    assert.equal(s.route, 'round', 'the second case starts round the hill');
    await follow();
    await tap('neo.scene.game.openNode');
    await finished('water-road');
    const score = await page.evaluate(() => {
      const r = kit.store.stats('water-road').history.at(-1);
      return [r.level, r.misses, r.hints];
    });
    assert.deepEqual(score, [6, 1, 1], 'level 6 saved 1 miss, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Water Road 6: upright phone, a pooled opening (1 miss), Help (1 hint), free road switches, the tunnel by the glow, then round the hill (1/1), passed',
    );
  }
  // Level 7 (school): the tank above the header opened short (a miss), Help (a hint), the glow's down arrow to just
  // below the header, then the second valley from level with the header; upright phone screenshots of both.
  async function siphonPlay() {
    const tally = () =>
      page.evaluate(() => {
        const t = neo.scene.game.tally;
        return [t.misses, t.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(250);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 40000 });
      await page.waitForTimeout(150);
    };
    const tap = async (expr) => {
      await page.evaluate((expr) => kit.tapOn(Function(`return (${expr})`)()), expr);
      await page.waitForTimeout(150);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          level: g.plan.level,
          kase: g.ss.case,
          receiving: g.ss.receiving,
          header: g.plan.cases[g.ss.case].header,
        };
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('water-road', 7, 'Mia', 'school');
    await settle();
    let s = await state();
    assert.equal(s.level, 7, 'level 7 is the siphon scene');
    assert.ok(s.receiving > s.header, 'the first valley starts with the receiving tank above the header');
    await screenshot('water-road-7-above-upright');
    await tap('neo.scene.game.openNode');
    await settle();
    assert.deepEqual(await tally(), [1, 0], 'a short opening is one miss');
    assert.equal((await state()).receiving, s.receiving, 'nothing she set moves');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.deepEqual(await tally(), [1, 1], 'Help lights the glow: one hint');
    await tap('neo.scene.game.upNode');
    for (let i = 0; i < 12 && (s = await state()).receiving >= s.header; i++)
      await tap('neo.scene.game.downNode');
    assert.equal(s.receiving, s.header - 1, 'the glow stops just below the header');
    assert.deepEqual(await tally(), [1, 1], 'presses are free');
    await tap('neo.scene.game.openNode');
    await settle();
    s = await state();
    assert.equal(s.kase, 1, 'the water arrived: the second valley');
    assert.equal(s.receiving, s.header, 'the second valley starts level with the header');
    await screenshot('water-road-7-level-upright');
    for (let i = 0; i < 4; i++) await tap('neo.scene.game.downNode');
    await tap('neo.scene.game.openNode');
    await finished('water-road');
    const score = await page.evaluate(() => {
      const r = kit.store.stats('water-road').history.at(-1);
      return [r.level, r.misses, r.hints];
    });
    assert.deepEqual(score, [7, 1, 1], 'level 7 saved 1 miss, 1 hint (far lower is a tip, not a miss)');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Water Road 7: upright phone, the tank above the header opened short (1 miss), Help (1 hint), down to just below, then the second valley lowered far below (a tip, no miss) (1/1), passed',
    );
  }
  // Level 8 (school): the day's start opened (a miss: a bath or house ran on the dry day), Help (a hint), the glowing
  // arrows to fountains first, then the second day by the glow too; upright phone screenshots of both days.
  async function fountainsPlay() {
    const tally = () =>
      page.evaluate(() => {
        const t = neo.scene.game.tally;
        return [t.misses, t.hints];
      });
    const settle = async () => {
      await page.waitForTimeout(250);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 40000 });
      await page.waitForTimeout(150);
    };
    const tap = async (expr) => {
      await page.evaluate((expr) => kit.tapOn(Function(`return (${expr})`)()), expr);
      await page.waitForTimeout(150);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return { level: g.plan.level, day: g.fs.day, outlets: { ...g.fs.outlets }, ...g.plan.days[g.fs.day] };
      });
    // The ghost finger's next arrow, as an expression to tap; null once Open is next.
    const nextArrow = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const m = g.autotouch();
        if (!m || m.tap.on === g.openNode) return null;
        for (const [o, a] of Object.entries(g.arrowNodes))
          for (const d of ['up', 'down']) if (a[d] === m.tap.on) return `neo.scene.game.arrowNodes.${o}.${d}`;
        return null;
      });
    const followGlow = async () => {
      for (let i = 0; i < 12; i++) {
        const e = await nextArrow();
        if (!e) return;
        await tap(e);
      }
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('water-road', 8, 'Mia', 'school');
    await settle();
    let s = await state();
    assert.equal(s.level, 8, 'level 8 is the fountains scene');
    assert.ok(s.outlets.baths <= s.dry, 'the day starts with the baths running on a dry day');
    await screenshot('water-road-8-start-upright');
    await tap('neo.scene.game.openNode');
    await settle();
    assert.deepEqual(await tally(), [1, 0], 'a wrong opening is one miss');
    assert.deepEqual((await state()).outlets, s.outlets, 'nothing she set moves');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.deepEqual(await tally(), [1, 1], 'Help lights the glow: one hint');
    await followGlow();
    assert.deepEqual(await tally(), [1, 1], 'presses are free');
    await tap('neo.scene.game.openNode');
    await settle();
    s = await state();
    assert.equal(s.day, 1, 'fountains first: the second day');
    await screenshot('water-road-8-second-day-upright');
    await followGlow();
    await tap('neo.scene.game.openNode');
    await finished('water-road');
    const score = await page.evaluate(() => {
      const r = kit.store.stats('water-road').history.at(-1);
      return [r.level, r.misses, r.hints];
    });
    assert.deepEqual(score, [8, 1, 1], 'level 8 saved 1 miss, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Water Road 8: upright phone, the start opened (1 miss, a bath ran on the dry day), Help (1 hint), the glow to fountains first, then the second day by the glow (1/1), passed',
    );
  }
  return { waterRoadPlay, waterFlowPlay, contourPlay, siphonPlay, fountainsPlay };
}
