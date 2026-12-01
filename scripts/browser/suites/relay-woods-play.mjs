import assert from 'node:assert/strict';
export function createSuite({
  page,
  launch,
  finished,
  scene,
  ready,
  pickFirst,
  turnToGame,
  screenshot,
  log,
}) {
  async function relayWoodsPlay() {
    const idle = () => page.waitForFunction(() => !neo.scene.game.busy || neo.scene.game.finished);
    const tap = async (id) => {
      await page.evaluate((id) => {
        const g = neo.scene.game;
        kit.tapOn(id === 'reset' ? g.reset : id === 'help' ? g.help : g.friends.get(id));
      }, id);
      await page.waitForTimeout(160);
      await idle();
    };
    const state = () =>
      page.evaluate(() => {
        const r = neo.scene.game.relay;
        return {
          holder: r.holder,
          hops: r.hops,
          misses: r.misses,
          hints: r.hints,
          phase: r.phase,
          creation: r.plan.creation,
        };
      });
    const seeded = async (l, variant = 0, pictureId) => {
      const seed = await page.evaluate(
        async ({ l, variant, pictureId }) => {
          const { roundFor } = await import('/src/games/relay-woods/logic.ts'),
            { Rng } = await import('/src/engine/random.ts');
          for (let s = 1; s < 1000; s++) {
            const p = roundFor(l, new Rng(s), 'teal');
            if (
              (l === 1 || p.nodes.length === (l === 4 ? (variant ? 6 : 5) : variant ? 6 : 4)) &&
              (!pictureId || p.pictureId === pictureId)
            )
              return s;
          }
          throw Error('missing seed');
        },
        { l, variant, pictureId },
      );
      await page.evaluate((seed) => {
        window.relayRandom = Math.random;
        Math.random = () => seed / 2 ** 31;
      }, seed);
      try {
        await launch('relay-woods', l);
      } finally {
        await page.evaluate(() => (Math.random = window.relayRandom));
      }
    };
    const geometry = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        for (const { node, w, h } of g.controls) {
          for (const [x, y] of [
            [0, 0],
            [-w / 2 + 1, -h / 2 + 1],
            [w / 2 - 1, -h / 2 + 1],
            [-w / 2 + 1, h / 2 - 1],
            [w / 2 - 1, h / 2 - 1],
          ]) {
            const p = node.toGlobal({ x, y }),
              hit = g.ctx.renderer.events.rootBoundary.hitTest(p.x, p.y);
            if (hit !== node) throw Error(`Relay intercepted ${p.x},${p.y} by ${hit?.constructor.name}`);
          }
          const a = node.toGlobal({ x: -w / 2, y: -h / 2 }),
            b = node.toGlobal({ x: w / 2, y: h / 2 });
          if ((b.x - a.x) / neo.view.scale < 100 || (b.y - a.y) / neo.view.scale < 100)
            throw Error('small Relay target');
        }
        return true;
      });
    const solve = async () => {
      for (let i = 0; i < 30; i++) {
        if (await page.evaluate(() => neo.scene.game.finished)) break;
        await page.evaluate(async () => {
          const a = neo.scene.game.autotouch();
          if (a && 'tap' in a) kit.tapOn(a.tap.on);
          if (a && 'drag' in a) await kit.dragTo(a.drag.on, a.to.on.toGlobal({ x: a.to.x, y: a.to.y }));
        });
        await page.waitForTimeout(160);
        await idle();
      }
      await finished('relay-woods');
    };
    if (
      process.env.RELAY_PART &&
      !['all', 'routes', 'pieces', 'seven', 'mail', 'join', 'ask', 'paths', 'locks'].includes(
        process.env.RELAY_PART,
      )
    )
      throw Error('RELAY_PART must be all, routes, pieces, seven, mail, join, ask, paths or locks');
    // Level 5, In pieces: route the first piece by hand, drop it in a wrong space (one miss, it stays waiting), then its
    // own; Start over returns a loaded piece to the pet; Help glows the space; the bot's drags finish the picture.
    const dropOn = async (slot) => {
      await page.evaluate(async (slot) => {
        const g = neo.scene.game,
          s = g.pieceBoxes.slots[slot - 1];
        await kit.dragTo(g.card, g.board.toGlobal(s));
      }, slot);
      await page.waitForTimeout(250);
      await idle();
    };
    const pieces = async () => {
      for (const variant of [0, 1]) {
        await seeded(5, variant);
        await geometry();
        const plan = await page.evaluate(() => {
          const p = neo.scene.game.relay.plan;
          return { order: p.order, path: p.paths[0] };
        });
        assert.notDeepEqual(plan.order, [1, 2, 3], 'pieces never leave in number order');
        await tap(plan.path[1]);
        await tap('reset');
        assert.equal((await state()).holder, 'S');
        for (const n of plan.path.slice(1)) await tap(n);
        assert.equal((await state()).phase, 'placing');
        const first = plan.order[0];
        await dropOn(first === 1 ? 2 : 1);
        assert.deepEqual([(await state()).misses, (await state()).phase], [1, 'placing']);
        await dropOn(first);
        assert.equal((await state()).phase, 'ready');
        assert.deepEqual(await page.evaluate(() => [...neo.scene.game.relay.placed]), [first]);
        await tap('help');
        await solve();
        assert.deepEqual([(await state()).misses, (await state()).hints], [1, 1]);
      }
      log(
        'Relay Woods 5: shuffled pieces, hand route, Start over, wrong space miss, own space, one hint, bot drags finish',
      );
      // Level 6, Lost piece: the pieces travel by themselves (taps then count nothing), the second one sent splashes into
      // the pond, a copy the receiver already has is one miss, Help glows the missing copy and the bot resends it.
      for (const variant of [0, 1]) {
        await seeded(6, variant);
        const early = await page.evaluate(() => {
          const g = neo.scene.game;
          kit.tapOn(g.friends.get('R'));
          kit.tapOn(g.copies.get(g.relay.plan.order[0]));
          return g.relay.phase;
        });
        assert.equal(early, 'auto');
        await page.waitForFunction(() => neo.scene.game.relay.phase === 'choosing', null, { timeout: 15000 });
        await idle();
        // Let a frame render after the last redraw, so hit testing sees the new board.
        await page.waitForTimeout(200);
        await geometry();
        const plan = await page.evaluate(() => {
          const r = neo.scene.game.relay;
          return { order: r.plan.order, lost: r.plan.lost, placed: [...r.placed].sort(), misses: r.misses };
        });
        assert.equal(plan.lost, plan.order[1], 'the second piece sent is the lost one');
        assert.deepEqual(plan.placed, [plan.order[0], plan.order[2]].sort());
        assert.equal(plan.misses, 0, 'nothing counts while the pieces travel by themselves');
        if (!variant) await screenshot('relay-woods-6-lost-piece');
        await page.evaluate((n) => kit.tapOn(neo.scene.game.copies.get(n)), plan.order[0]);
        await page.waitForTimeout(200);
        await idle();
        assert.deepEqual([(await state()).misses, (await state()).phase], [1, 'choosing']);
        await tap('help');
        await solve();
        assert.deepEqual([(await state()).misses, (await state()).hints], [1, 1]);
      }
      log(
        'Relay Woods 6: pieces travel by themselves, one splashes, a held copy is one miss, one hint, bot resends',
      );
      await seven();
    };
    // Level 7, Did it get there?: four quarters travel by themselves behind the hill (taps count nothing), ticks come back
    // for all but the third sent, the quiet wait opens choosing, a ticked copy is one miss, Help glows the unticked copy,
    // the bot resends it, its tick comes back and the hill slides aside.
    const seven = async () => {
      await seeded(7);
      const early = await page.evaluate(() => {
        const g = neo.scene.game;
        kit.tapOn(g.friends.get('A'));
        kit.tapOn(g.copies.get(g.relay.plan.order[0]));
        return [g.relay.phase, g.relay.misses];
      });
      assert.deepEqual(early, ['auto', 0]);
      await page.waitForFunction(() => neo.scene.game.relay.phase === 'waiting', null, { timeout: 30000 });
      const waiting = await page.evaluate(() => {
        const g = neo.scene.game;
        kit.tapOn(g.copies.get(g.relay.plan.lost));
        return [g.relay.phase, g.relay.misses, g.busy];
      });
      assert.deepEqual(waiting, ['waiting', 0, true], 'the quiet wait takes no input');
      await page.waitForFunction(() => neo.scene.game.relay.phase === 'choosing', null, { timeout: 5000 });
      await idle();
      await page.waitForTimeout(200);
      await geometry();
      const plan = await page.evaluate(() => {
        const g = neo.scene.game,
          r = g.relay;
        return {
          order: r.plan.order,
          lost: r.plan.lost,
          picture: r.plan.pictureId,
          placed: [...r.placed].sort(),
          ticks: [...g.ticks].sort(),
          nodes: r.plan.nodes.length,
          misses: r.misses,
          hill: !!g.hill,
        };
      });
      assert.equal(plan.lost, plan.order[2], 'the third piece sent gets no tick');
      assert.deepEqual(plan.placed, plan.order.filter((n) => n !== plan.lost).sort());
      assert.deepEqual(plan.ticks, plan.placed, 'every received piece shows its tick');
      assert.ok(['cake', 'kite', 'portrait'].includes(plan.picture));
      assert.deepEqual([plan.nodes, plan.misses, plan.hill], [4, 0, true]);
      await screenshot('relay-woods-7-no-tick');
      // Held upright on a phone: the board redraws with every tick still on its copy, targets whole and clear.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(500);
      await geometry();
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.relay.phase, [...neo.scene.game.ticks].sort()]),
        ['choosing', plan.ticks],
      );
      await screenshot('relay-woods-7-portrait');
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(500);
      await page.evaluate((n) => kit.tapOn(neo.scene.game.copies.get(n)), plan.order[0]);
      await page.waitForTimeout(200);
      await idle();
      assert.deepEqual([(await state()).misses, (await state()).phase], [1, 'choosing']);
      await tap('help');
      await solve();
      assert.deepEqual([(await state()).misses, (await state()).hints], [1, 1]);
      assert.deepEqual(await page.evaluate(() => [...neo.scene.game.relay.placed].sort()), [1, 2, 3, 4]);
      log(
        'Relay Woods 7: ticks for all but the third sent, quiet wait, ticked copy is one miss, one hint, bot resends',
      );
    };
    // Levels 8–9: a stump tap while wrapping counts nothing; the hello goes as a postcard and the first hop shows its
    // carrier's bubble (portrait screenshot); a surprise postcard arriving is one miss and waits to be wrapped again; Help
    // glows the envelope and the bot finishes. At 9 the pet's own padlock is one miss, flies back, and the bot finishes.
    const choose = async (k) => {
      await page.evaluate((k) => kit.tapOn(neo.scene.game.choices.get(k)), k);
      await page.waitForTimeout(160);
      await idle();
    };
    const route = async () => {
      for (let i = 0; i < 12 && (await state()).phase === 'ready'; i++) {
        await page.evaluate(() => kit.tapOn(neo.scene.game.autotouch().tap.on));
        await page.waitForTimeout(160);
        await idle();
      }
    };
    const kind = () => page.evaluate(() => neo.scene.game.relay.message?.kind);
    const mail = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      await seeded(8, 0);
      await idle();
      await geometry();
      await tap('A');
      assert.deepEqual([(await state()).phase, (await state()).misses], ['wrapping', 0]);
      if ((await kind()) === 'hello') {
        await choose('postcard');
        await page.evaluate(() => kit.tapOn(neo.scene.game.autotouch().tap.on));
        await page.waitForTimeout(300);
        await idle();
        assert.equal(await page.evaluate(() => neo.scene.game.relay.carried().length), 1);
        await screenshot('relay-woods-8-bubble-portrait');
        await route();
        assert.deepEqual([(await state()).misses, await kind()], [0, 'surprise']);
      }
      await choose('postcard');
      await route();
      assert.deepEqual(
        [(await state()).misses, (await state()).phase, await kind()],
        [1, 'wrapping', 'surprise'],
      );
      await tap('help');
      await solve();
      assert.deepEqual([(await state()).misses, (await state()).hints], [1, 1]);
      log(
        'Relay Woods 8: stump tap ignored while wrapping, hello postcard bubble, surprise postcard one miss, one hint',
      );
      await seeded(9);
      await idle();
      await geometry();
      await choose('pet');
      await route();
      await page.waitForFunction(() => neo.scene.game.relay.phase === 'locking' && !neo.scene.game.busy);
      assert.deepEqual([(await state()).misses, (await state()).holder], [1, 'S']);
      await solve();
      assert.deepEqual([(await state()).misses, (await state()).hints], [1, 0]);
      log("Relay Woods 9: the pet's padlock is one miss and flies back; the receiver's padlock finishes");
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(400);
    };
    // Level 10: a pair already joined counts nothing, a new path that leaves a bridge is one miss (friends droop, both
    // paths go back), Help glows an endpoint, and following the glow lays an accepted path that finishes the round.
    const join = async () => {
      await launch('relay-woods', 10);
      await page.waitForFunction(() => neo.scene.game?.joiner && !neo.scene.game.busy);
      const j = () =>
        page.evaluate(() => {
          const x = neo.scene.game.joiner;
          return { phase: x.phase, misses: x.misses, hints: x.hints, selected: x.selected };
        });
      const tapStump = async (i) => {
        await page.evaluate((i) => kit.tapOn(neo.scene.game.stumps[i]), i);
        await page.waitForTimeout(160);
      };
      const [joinedPair, wrong] = await page.evaluate(() => {
        const x = neo.scene.game.joiner,
          n = x.board.n,
          has = (ps, a, b) => ps.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
        for (let a = 0; a < n; a++)
          for (let b = a + 1; b < n; b++)
            if (!has(x.board.paths, a, b) && !has(x.answers, a, b)) return [x.board.paths[0], [a, b]];
        return [x.board.paths[0], null];
      });
      await tapStump(joinedPair[0]);
      await tapStump(joinedPair[1]);
      assert.deepEqual(await j(), { phase: 'choosing', misses: 0, hints: 0, selected: null });
      if (wrong) {
        await tapStump(wrong[0]);
        await tapStump(wrong[1]);
        assert.equal((await j()).phase, 'cut');
        await page.waitForFunction(
          () => neo.scene.game.joiner.phase === 'choosing' && !neo.scene.game.busy,
          null,
          {
            timeout: 15000,
          },
        );
        assert.deepEqual([(await j()).misses, (await j()).hints], [1, 0]);
      }
      await page.evaluate(() => kit.tapOn(neo.scene.game.help));
      await page.waitForTimeout(160);
      assert.equal((await j()).hints, 1);
      await screenshot('relay-woods-10-help');
      for (let k = 0; k < 4 && !(await page.evaluate(() => neo.scene.game.finished)); k++) {
        const busy = await page.evaluate(() => neo.scene.game.busy);
        if (!busy) {
          await page.evaluate(() => kit.tapOn(neo.scene.game.autotouch().tap.on));
          await page.waitForTimeout(160);
        }
        await page.waitForFunction(() => !neo.scene.game.busy || neo.scene.game.finished, null, {
          timeout: 15000,
        });
      }
      await page.waitForFunction(() => neo.scene.game.finished, null, { timeout: 15000 });
      assert.deepEqual([(await j()).misses, (await j()).hints], [wrong ? 1 : 0, 1]);
      log(
        'Relay Woods 10: joined pair counts nothing, a wrong path is one miss, help glows, the glow path finishes',
      );
    };
    // Level 11: tapping the receiver asks nothing; a best ask, then an ask whose answer was already certain (one wasted
    // ask, never a miss), a repeat ask that counts nothing, Help, and the glow's asks to the one group of carriers.
    const ask = async () => {
      await launch('relay-woods', 11);
      await page.waitForFunction(() => neo.scene.game?.asker && !neo.scene.game.busy);
      const a = () =>
        page.evaluate(() => {
          const x = neo.scene.game.asker;
          return {
            asks: x.asks,
            wasted: x.wasted,
            misses: x.misses,
            hints: x.hints,
            left: x.candidates.length,
          };
        });
      const tapStump = async (i) => {
        await page.evaluate((i) => kit.tapOn(neo.scene.game.stumps[i]), i);
        await page.waitForTimeout(160);
      };
      const receiver = await page.evaluate(() => neo.scene.game.asker.round.case.receiver);
      await tapStump(receiver);
      await tapStump(0);
      assert.equal((await a()).asks, 0);
      await tapStump(await page.evaluate(() => neo.scene.game.asker.glow));
      assert.equal((await a()).asks, 1);
      const sure = await page.evaluate(() => {
        const x = neo.scene.game.asker,
          c = x.round.case;
        for (let f = 1; f < c.n; f++) {
          if (f === c.receiver || x.asked.has(f)) continue;
          const yes = x.candidates.filter((g) => g.includes(f)).length;
          if (yes === 0 || yes === x.candidates.length) return f;
        }
        return null;
      });
      if (sure !== null) {
        await tapStump(sure);
        assert.deepEqual([(await a()).asks, (await a()).wasted, (await a()).misses], [2, 1, 0]);
        await tapStump(sure);
        assert.equal((await a()).asks, 2);
      }
      await page.evaluate(() => kit.tapOn(neo.scene.game.help));
      await page.waitForTimeout(160);
      assert.equal((await a()).hints, 1);
      await screenshot('relay-woods-11-help');
      for (let k = 0; k < 5 && !(await page.evaluate(() => neo.scene.game.asker.done)); k++) {
        await page.evaluate(() => kit.tapOn(neo.scene.game.autotouch().tap.on));
        await page.waitForTimeout(160);
      }
      await page.waitForFunction(() => neo.scene.game.finished, null, { timeout: 20000 });
      const end = await a();
      assert.deepEqual([end.left, end.misses, end.hints], [1, 0, 1]);
      log(
        `Relay Woods 11: receiver tap asks nothing, certain ask is wasted not missed, help glows, ${end.asks} asks finish`,
      );
    };
    // Level 12: a pair with no dotted line and a pair already joined count nothing, a built path comes away again, a
    // Rain test with a bridge left is one miss and keeps her path, Help glows, and the glow's moves finish at the fewest.
    const paths = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('relay-woods', 12);
      await page.waitForFunction(() => neo.scene.game?.builder && !neo.scene.game.busy);
      const b = () =>
        page.evaluate(() => {
          const x = neo.scene.game.builder;
          return { phase: x.phase, misses: x.misses, hints: x.hints, built: x.built.length };
        });
      const tapStump = async (i) => {
        await page.evaluate((i) => kit.tapOn(neo.scene.game.stumps[i]), i);
        await page.waitForTimeout(160);
      };
      const [joined, none, dot] = await page.evaluate(() => {
        const c = neo.scene.game.builder.case,
          has = (ps, a, q) => ps.some(([p, r]) => (p === a && r === q) || (p === q && r === a));
        for (let a = 0; a < c.n; a++)
          for (let q = a + 1; q < c.n; q++)
            if (!has(c.paths, a, q) && !has(c.dotted, a, q)) return [c.paths[0], [a, q], c.dotted[0]];
        return [c.paths[0], null, c.dotted[0]];
      });
      for (const pair of [joined, none, dot, dot]) if (pair) for (const s of pair) await tapStump(s);
      assert.deepEqual(await b(), { phase: 'choosing', misses: 0, hints: 0, built: 0 });
      await tapStump(dot[0]);
      await tapStump(dot[1]);
      assert.equal((await b()).built, 1);
      await page.evaluate(() => kit.tapOn(neo.scene.game.rain));
      await page.waitForTimeout(160);
      assert.equal((await b()).phase, 'cut');
      await page.waitForFunction(
        () => neo.scene.game.builder.phase === 'choosing' && !neo.scene.game.busy,
        null,
        { timeout: 15000 },
      );
      assert.deepEqual(await b(), { phase: 'choosing', misses: 1, hints: 0, built: 1 });
      await page.evaluate(() => kit.tapOn(neo.scene.game.help));
      await page.waitForTimeout(160);
      assert.equal((await b()).hints, 1);
      await screenshot('relay-woods-12-help');
      for (let k = 0; k < 12 && !(await page.evaluate(() => neo.scene.game.finished)); k++) {
        if (!(await page.evaluate(() => neo.scene.game.busy))) {
          await page.evaluate(() => kit.tapOn(neo.scene.game.autotouch().tap.on));
          await page.waitForTimeout(160);
        }
        await page.waitForFunction(() => !neo.scene.game.busy || neo.scene.game.finished, null, {
          timeout: 20000,
        });
      }
      await page.waitForFunction(() => neo.scene.game.finished, null, { timeout: 20000 });
      const end = await page.evaluate(() => {
        const x = neo.scene.game.builder;
        return [x.misses, x.hints, x.fewest];
      });
      assert.deepEqual(end, [1, 1, true]);
      log(
        'Relay Woods 12: no dotted line and joined pairs count nothing, a path comes away, a cut Rain is one miss, help glows, the glow finishes at the fewest',
      );
    };
    // Level 13: a tap on a friend with no path from the holder counts nothing, an open box handed to a carrier is seen
    // (one miss) and comes back, the pet's padlock snaps on free, Start over puts the box back open with no hops, Help
    // glows, and the glow's moves finish at the fewest hops.
    const locks = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('relay-woods', 13);
      await page.waitForFunction(() => neo.scene.game?.lock && !neo.scene.game.busy);
      const b = () =>
        page.evaluate(() => {
          const x = neo.scene.game.lock;
          return {
            at: x.state.at,
            locks: x.state.locks.length,
            hops: x.hops,
            misses: x.misses,
            hints: x.hints,
          };
        });
      const tapStump = async (i) => {
        await page.evaluate((i) => kit.tapOn(neo.scene.game.stumps[i]), i);
        await page.waitForTimeout(160);
        await page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 15000 });
      };
      // Stump 3 is a receiver with no path from the pet, and stump 1 a carrier beside the pet, in both cases.
      await tapStump(3);
      assert.deepEqual(await b(), { at: 0, locks: 0, hops: 0, misses: 0, hints: 0 });
      await tapStump(1);
      assert.deepEqual(await b(), { at: 0, locks: 0, hops: 0, misses: 1, hints: 0 });
      await tapStump(0);
      await tapStump(1);
      assert.deepEqual(await b(), { at: 1, locks: 1, hops: 1, misses: 1, hints: 0 });
      await screenshot('relay-woods-13-locked');
      await page.evaluate(() => kit.tapOn(neo.scene.game.reset));
      await page.waitForTimeout(160);
      assert.deepEqual(await b(), { at: 0, locks: 0, hops: 0, misses: 1, hints: 0 });
      await page.evaluate(() => kit.tapOn(neo.scene.game.help));
      await page.waitForTimeout(160);
      assert.equal((await b()).hints, 1);
      for (let k = 0; k < 30 && !(await page.evaluate(() => neo.scene.game.finished)); k++) {
        if (!(await page.evaluate(() => neo.scene.game.busy))) {
          const ok = await page.evaluate(() => {
            const a = neo.scene.game.autotouch();
            if (a) kit.tapOn(a.tap.on);
            return !!a;
          });
          if (ok) await page.waitForTimeout(160);
        }
        await page.waitForFunction(() => !neo.scene.game.busy || neo.scene.game.finished, null, {
          timeout: 20000,
        });
      }
      await page.waitForFunction(() => neo.scene.game.finished, null, { timeout: 20000 });
      const end = await page.evaluate(() => {
        const x = neo.scene.game.lock;
        return [x.misses, x.hints, x.fewest];
      });
      assert.deepEqual(end, [1, 1, true]);
      log(
        'Relay Woods 13: a far tap counts nothing, an open box to a carrier is seen and comes back (one miss), Start over resets, help glows, the glow finishes at the fewest hops',
      );
    };
    if (process.env.RELAY_PART === 'locks') return locks();
    if (process.env.RELAY_PART === 'paths') return paths();
    if (process.env.RELAY_PART === 'ask') return ask();
    if (process.env.RELAY_PART === 'join') return join();
    if (process.env.RELAY_PART === 'mail') return mail();
    if (process.env.RELAY_PART === 'seven') return seven();
    if (process.env.RELAY_PART === 'pieces') return pieces();
    if (process.env.RELAY_PART !== 'routes') {
      // First/top, cancellation and incorrect releases are all public canvas input.
      await seeded(1);
      await geometry();
      await page.evaluate(() => {
        const g = neo.scene.game,
          n = g.friends.get('A'),
          p = n.getGlobalPosition(),
          canvas = document.querySelector('canvas'),
          e = { pointerId: 82, pointerType: 'touch', bubbles: true, clientX: p.x, clientY: p.y };
        canvas.dispatchEvent(new PointerEvent('pointerdown', e));
        window.dispatchEvent(new PointerEvent('pointercancel', e));
        canvas.dispatchEvent(new PointerEvent('pointerup', e));
      });
      assert.equal((await state()).hops, 0);
      await tap('R');
      await tap('R');
      assert.deepEqual([(await state()).misses, (await state()).hints], [0, 1]);
      await solve();
      assert.equal(
        await page.evaluate(() => kit.store.creations.picture.current),
        null,
        'arrival alone never Keeps',
      );
      await page.waitForFunction(() => neo.scene.after?.keep);
      await page.evaluate(() => neo.scene.after.keep.press());
      const kept = await page.evaluate(() => kit.store.creations.picture.current);
      assert.deepEqual(kept, (await state()).creation);
      for (const variant of [0, 1])
        for (const branch of [0, 1]) {
          await seeded(2, variant);
          await geometry();
          const path = await page.evaluate((branch) => neo.scene.game.relay.plan.paths[branch], branch);
          for (const n of path.slice(1)) await tap(n);
          await finished('relay-woods');
          assert.deepEqual([(await state()).misses, (await state()).hints], [0, 0]);
          assert.deepEqual(await page.evaluate(() => kit.store.creations.picture.current), kept);
        }
      for (const variant of [0, 1]) {
        await seeded(3, variant);
        const path = await page.evaluate(() => neo.scene.game.relay.plan.paths[0]);
        for (const n of path.slice(1, -1)) await tap(n);
        assert.equal((await state()).misses, 0);
        await tap('R');
        assert.equal((await state()).misses, 1);
        for (const n of path.slice(0, -2).reverse()) await tap(n);
        assert.equal((await state()).holder, 'S');
        await solve();
      }
      for (const variant of [0, 1]) {
        await seeded(4, variant);
        await tap('R');
        assert.equal((await state()).misses, 1);
        const path = await page.evaluate(() => neo.scene.game.relay.plan.paths[1]);
        for (const n of path.slice(1)) await tap(n);
        assert.equal((await state()).holder, 'S');
        assert.deepEqual([(await state()).misses, (await state()).hints], [2, 1]);
        await tap(path[1]);
        await tap('help');
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(250);
        await geometry();
        if (variant) await screenshot('relay-woods-six-nodes-portrait');
        await tap('help');
        await finished('relay-woods');
        assert.deepEqual([(await state()).misses, (await state()).hints], [2, 1]);
        await page.setViewportSize({ width: 1024, height: 768 });
      }
      // All five actual delivered payloads use optional shell Keep; no automatic replacement.
      for (const id of ['flower', 'cake', 'kite', 'portrait', 'tune']) {
        await seeded(1, 0, id);
        const expected = (await state()).creation;
        await solve();
        await page.waitForFunction(() => neo.scene.after?.keep);
        await page.evaluate(() => neo.scene.after.keep.press());
        assert.deepEqual(await page.evaluate(() => kit.store.creations.picture.current), expected);
      }
      // Existing profile/backup and repair/write pipeline with these exact payloads, isolated context only.
      const proof = await page.evaluate(async () => {
        const s = kit.store,
          first = s.activeId,
          snapshot = structuredClone(s.creations),
          backup = await s.exportAll(),
          other = s.addProfile();
        await s.switchTo(other);
        const empty = s.creations.picture.current === null;
        await s.switchTo(first);
        const same = JSON.stringify(s.creations) === JSON.stringify(snapshot);
        s.takeDownCreation('picture');
        await s.restoreAll(backup);
        await s.switchTo(first);
        return { empty, same, restored: JSON.stringify(s.creations) === JSON.stringify(snapshot) };
      });
      assert.deepEqual(proof, { empty: true, same: true, restored: true });
      // Leaving during a hop cannot finish or alter Keep.
      await seeded(4);
      const before = await page.evaluate(() => kit.store.stats('relay-woods').plays);
      await page.evaluate(() => {
        kit.tapOn(neo.scene.game.friends.get('A'));
        neo.go.land('cozy-village');
      });
      await scene('LandScene');
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => kit.store.stats('relay-woods').plays), before);
    }
    await page.evaluate(() => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'lap';
      kit.store.data.profile.band = 'lap';
      neo.go.land('cozy-village');
    });
    await scene('LandScene');
    await page.evaluate(() => {
      if (!neo.scene.showingOlder) kit.tapOn(neo.scene.sign);
    });
    await page.waitForTimeout(350);
    await turnToGame('relay-woods');
    const cp = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'relay-woods').node));
    await scene('GameScene');
    assert.equal(await page.evaluate(() => neo.scene.band), 'toddler');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LandScene');
    assert.equal(await page.evaluate(() => neo.scene.page), cp);
    await page.evaluate(() => {
      kit.store.setBirth(kit.store.activeId, null);
      kit.store.setStartBand(kit.store.activeId, 'prek');
      kit.store.data.profile.band = 'prek';
      kit.store.save();
      kit.store.flush();
    });
    await page.waitForTimeout(400);
    await page.goto(new URL('/', process.env.GAME_URL).href);
    await ready();
    await pickFirst();
    await scene('HomeScene');
    await page.evaluate(() => neo.go.explore('places'));
    await scene('MapScene');
    await page.evaluate(() => kit.tapOn(neo.scene.lands.find((l) => l.def.id === 'cozy-village').node));
    await scene('LocationScene');
    await turnToGame('relay-woods');
    const rp = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'relay-woods').node));
    await scene('GameScene');
    assert.equal(await page.evaluate(() => neo.scene.band), 'prek');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LocationScene');
    assert.equal(await page.evaluate(() => neo.scene.page), rp);
    log(
      process.env.RELAY_PART === 'routes'
        ? 'Relay Woods route regression: classic younger signpost/playBand/return page and root island map/pre-K/return page passed'
        : 'Relay Woods1–4: all templates/branches, log/retrace, long retry, capped help, five optional Keep payloads, profiles/backup, geometry/portrait/leave and root+classic routes passed',
    );
  }
  return { relayWoodsPlay };
}
