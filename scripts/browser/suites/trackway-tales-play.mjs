import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, scene, tap, screenshot, launch, finished }) {
  /** Lost Layers by touch: level 1 with a red It fits (one miss), a fit stamped, a one-story claim (one miss, the other fit stamped with help) and a requested hint; level 2 with an uninformative Look (one miss); level 2 upright with the lens open. */
  async function trackwayTalesPlay() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          id: g.round.c.id,
          busy: g.busy,
          misses: g.misses,
          hints: g.hints,
          slot: g.slot,
          shown: g.shown,
          pos: g.pos,
          open: !!g.open,
          replay: !!g.replay,
          glow: g.state.helped,
        };
      });
    const idle = () =>
      page.waitForFunction(
        () => neo.scene.finished || (neo.scene.game && !neo.scene.game.busy && !neo.scene.game.replay),
        null,
        { timeout: 20000 },
      );
    const sticker = (n) =>
      page.waitForFunction((n) => kit.store.data.stickers.length === n + 1, n, { timeout: 30000 });
    const tapNode = (expr, dy = 0) =>
      page.evaluate(
        ([expr, dy]) => {
          const g = neo.scene.game;
          const n = new Function('g', `return ${expr}`)(g);
          const p = n.toGlobal({ x: 0, y: dy });
          kit.tap(p.x, p.y);
        },
        [expr, dy],
      );
    const card = (id) => `g.cards.find((c) => c.id === '${id}')`;
    const botStep = () =>
      page.evaluate(async () => {
        const g = neo.scene.game;
        if (!g || g.finished) {
          await kit.sleep(150);
          return 'done';
        }
        const it = g.autotouch();
        if (!it) {
          await kit.sleep(150);
          return 'wait';
        }
        const p = it.tap.on.toGlobal({ x: it.tap.x ?? 0, y: it.tap.y ?? 0 });
        kit.tap(p.x, p.y);
        await kit.sleep(400);
        return 'move';
      });
    const playOut = async (n) => {
      for (let guard = 0; guard < 60 && !(await page.evaluate(() => neo.scene.finished)); guard++)
        await botStep();
      await sticker(n);
    };

    // Level 5, two creatures (on a phone held upright): the authored crossing round opens the lens on a little
    // print; a tap on a column half shows its big print, a second tap the little one; a pair card replays both
    // walkers; the big walker given the little one's way is one miss, Can't tell a second (the glow, one hint);
    // the bot finishes. Then the hidden round: a fitting pair is free and Can't tell is right.
    const level5 = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('trackway-tales', 5);
      await idle();
      const n5 = await page.evaluate(() => kit.store.data.stickers.length);
      let s5 = await state();
      assert.equal(s5.id, 'L5-cross', 'the authored first crossing round');
      assert.equal(
        await page.evaluate(() => neo.scene.game.open?.maker),
        1,
        'the lens starts on a little print',
      );
      await screenshot('trackway-tales-5-cross-phone');
      const tapHalf = (col, upper) =>
        page.evaluate(
          ([col, upper]) => {
            const g = neo.scene.game,
              L = g.L;
            const p = g.mudArea.toGlobal({
              x: L.mud.x + (col + 0.5) * L.colW,
              y: L.mud.y + L.mud.h * (upper ? 0.2 : 0.8),
            });
            kit.tap(p.x, p.y);
          },
          [col, upper],
        );
      await tapHalf(2, true);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => neo.scene.game.open?.maker ?? 0), 0, 'first tap: the big print');
      await tapHalf(2, true);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => neo.scene.game.open?.maker), 1, 'second tap: the little print');
      await screenshot('trackway-tales-5-sorted-phone');
      await tapNode(`${card('walk+hop-back')}.play`);
      await idle();
      s5 = await state();
      assert.equal(s5.shown, 'walk+hop-back', 'a pair card replays');
      await tapNode(`${card('walk-back+walk')}.face`, -70);
      await page.waitForTimeout(150);
      await tapNode('g.checkBtn');
      await idle();
      assert.equal((await state()).misses, 1, "the big walker given the little one's way: one miss");
      await tapNode(`${card('cant-tell')}.face`);
      await page.waitForTimeout(150);
      await tapNode('g.checkBtn');
      await idle();
      s5 = await state();
      assert.deepEqual(
        [s5.misses, s5.hints, s5.glow],
        [2, 1, true],
        "Can't tell when the marks tell: the glow",
      );
      await playOut(n5);
      for (let guard = 0; guard < 12; guard++) {
        await launch('trackway-tales', 5);
        await idle();
        if ((await state()).id === 'L5-hidden') break;
      }
      assert.equal((await state()).id, 'L5-hidden', 'a hidden round within twelve launches');
      const m5 = await page.evaluate(() => kit.store.data.stickers.length);
      await tapNode(`${card('hop+walk')}.play`);
      await idle();
      await screenshot('trackway-tales-5-hidden-phone');
      await tapNode(`${card('hop+walk')}.face`, -70);
      await page.waitForTimeout(150);
      await tapNode('g.checkBtn');
      await idle();
      assert.equal((await state()).misses, 0, 'a fitting pair while another fits too is free');
      await playOut(m5);
      s5 = await state();
      assert.deepEqual([s5.misses, s5.hints], [0, 0]);
      await page.setViewportSize({ width: 1024, height: 768 });
    };
    if (process.env.TRACKWAY_ONLY === '5') {
      await level5();
      assert.deepEqual(errors, [], 'page errors');
      log('Trackway Tales level 5 only: crossing round sorted, a wrong pair, the glow; hidden round');
      return;
    }

    // Level 1, the authored walk round: replay the hop, scrub it back, Check it (one miss), ask for a hint twice, then the bot finishes.
    await launch('trackway-tales', 1);
    await idle();
    let n = await page.evaluate(() => kit.store.data.stickers.length);
    let st = await state();
    assert.equal(st.id, 'L1-walk', 'the authored first round');
    await tapNode(`${card('hop')}.play`);
    await page.waitForTimeout(200);
    assert.equal((await state()).replay, true, 'Play starts the replay at once');
    await idle();
    st = await state();
    assert.deepEqual(
      [st.shown, st.pos, st.misses],
      ['hop', 3, 0],
      'the replay walks the strip and counts nothing',
    );
    await page.evaluate(async () => {
      const L = neo.scene.game.L;
      const a = neo.scene.game.scrubArea.toGlobal({
        x: L.practice.x + L.practice.w - 30,
        y: L.practice.y + 80,
      });
      const b = neo.scene.game.scrubArea.toGlobal({ x: L.practice.x + 40, y: L.practice.y + 80 });
      await kit.drag(kit.line([a.x, a.y], [b.x, b.y], 12));
    });
    await page.waitForTimeout(200);
    st = await state();
    assert.ok(st.pos < 1 && st.misses === 0, `scrubbing back moves the walker for free (pos ${st.pos})`);
    await tapNode(`${card('hop')}.face`, -70);
    await page.waitForTimeout(200);
    assert.equal((await state()).slot, 'hop', 'the hop card goes on the board');
    await tapNode('g.checkBtn');
    await idle();
    st = await state();
    assert.deepEqual(
      [st.misses, st.slot],
      [1, null],
      'a hop Check on walking marks is one miss and the card drops back',
    );
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(150);
    await page.evaluate(() => neo.scene.game.askForHint());
    await idle();
    st = await state();
    assert.deepEqual([st.hints, st.glow], [1, true], 'a requested hint counts once and lights the glow');
    await screenshot('trackway-tales-1');
    await playOut(n);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [1, 1]);

    // Level 3, the authored puddle round: the bot replays every card and claims Can't tell, with nothing counted.
    await launch('trackway-tales', 3);
    await idle();
    n = await page.evaluate(() => kit.store.data.stickers.length);
    assert.equal((await state()).id, 'L3-pause');
    await tapNode(`${card('walk')}.face`, -70);
    await page.waitForTimeout(150);
    await tapNode('g.checkBtn');
    await idle();
    st = await state();
    assert.deepEqual([st.misses, st.slot], [0, null], 'a fitting card while another fits too is free');
    await playOut(n);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [0, 0]);

    // Level 3, the switch round (drawn by the seed): Can't tell is wrong there, one miss.
    for (let guard = 0; guard < 12; guard++) {
      await launch('trackway-tales', 3);
      await idle();
      if ((await state()).id === 'L3-switch') break;
    }
    assert.equal((await state()).id, 'L3-switch', 'a switch round within twelve launches');
    n = await page.evaluate(() => kit.store.data.stickers.length);
    await tapNode(`${card('cant-tell')}.face`);
    await page.waitForTimeout(150);
    await tapNode('g.checkBtn');
    await idle();
    assert.equal((await state()).misses, 1, "Can't tell when the marks do tell is one miss");
    await playOut(n);

    // Level 3 upright: the puddle, four cards and the board.
    await page.setViewportSize({ width: 768, height: 1024 });
    await launch('trackway-tales', 3);
    await idle();
    await page.waitForTimeout(300);
    await tapNode(`g.cards[0].play`);
    await page.waitForTimeout(900);
    await screenshot('trackway-tales-3-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });

    // Level 4, the authored turn round (on a phone held upright): the magnifier opens on a way-back print; replay the
    // stick turn and scrub it back along the lower lane; walking straight on is one miss, Can't tell a second (the
    // glow, one hint); the bot finishes.
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('trackway-tales', 4);
    await idle();
    n = await page.evaluate(() => kit.store.data.stickers.length);
    st = await state();
    assert.equal(st.id, 'L4-near', 'the authored first turn round');
    assert.equal(
      await page.evaluate(() => neo.scene.game.open?.lane),
      1,
      'the magnifier starts on a way-back print',
    );
    await tapNode(`${card('turn-stick')}.play`);
    await idle();
    st = await state();
    assert.deepEqual(
      [st.shown, st.pos],
      ['turn-stick', 11],
      'the turn replay goes out to the stick and back',
    );
    await page.evaluate(async () => {
      const L = neo.scene.game.L;
      const y = L.practice.y + L.practice.h * 0.75;
      const a = neo.scene.game.scrubArea.toGlobal({ x: L.practice.x + 30, y });
      const b = neo.scene.game.scrubArea.toGlobal({ x: L.practice.x + 4.5 * L.colW, y });
      await kit.drag(kit.line([a.x, a.y], [b.x, b.y], 12));
    });
    await page.waitForTimeout(200);
    st = await state();
    assert.ok(
      st.pos > 6 && st.pos < 8 && st.misses === 0,
      `scrubbing the lower lane walks the way back (pos ${st.pos})`,
    );
    await screenshot('trackway-tales-4-near-phone');
    await tapNode(`${card('walk')}.face`, -70);
    await page.waitForTimeout(150);
    await tapNode('g.checkBtn');
    await idle();
    assert.equal((await state()).misses, 1, 'walking straight on leaves an extra print: one miss');
    await tapNode(`${card('cant-tell')}.face`);
    await page.waitForTimeout(150);
    await tapNode('g.checkBtn');
    await idle();
    st = await state();
    assert.deepEqual(
      [st.misses, st.hints, st.glow],
      [2, 1, true],
      "Can't tell when the stick is in view: a second miss lights the glow",
    );
    await playOut(n);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [2, 1]);

    // Level 4, the far round (drawn by the seed): a fitting turn is free, then Can't tell is right.
    for (let guard = 0; guard < 12; guard++) {
      await launch('trackway-tales', 4);
      await idle();
      if ((await state()).id === 'L4-far') break;
    }
    assert.equal((await state()).id, 'L4-far', 'a far round within twelve launches');
    n = await page.evaluate(() => kit.store.data.stickers.length);
    await tapNode(`${card('turn-rock')}.play`);
    await idle();
    await screenshot('trackway-tales-4-far-phone');
    await tapNode(`${card('turn-rock')}.face`, -70);
    await page.waitForTimeout(150);
    await tapNode('g.checkBtn');
    await idle();
    assert.equal((await state()).misses, 0, 'a fitting turn while another fits too is free');
    await playOut(n);
    st = await state();
    assert.deepEqual([st.misses, st.hints], [0, 0]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await level5();
    assert.deepEqual(errors, [], 'page errors');
    log(
      "Trackway Tales: level 1 with a replay, a scrub, a wrong hop Check and a requested hint; level 3 Can't tell right and wrong; level 3 upright; level 4 on a phone, near and far; level 5 on a phone, sorted, crossing and hidden",
    );
  }

  return { trackwayTalesPlay };
}
