import assert from 'node:assert/strict';
export function createSuite({
  page,
  launch,
  finished,
  screenshot,
  log,
  scene,
  ready,
  pickFirst,
  turnToGame,
}) {
  async function littleLoomPlay() {
    const state = () =>
      page.evaluate(() => {
        const r = neo.scene.game.round;
        return {
          rows: r.rows,
          misses: r.misses,
          hints: r.hints,
          selected: r.selected,
          yarn: r.yarn,
          busy: r.busy,
        };
      });
    const tap = async (key, index) => {
      await page.evaluate(
        ({ key, index }) => {
          const g = neo.scene.game;
          kit.tapOn(index === undefined ? g[key] : g[key][index]);
        },
        { key, index },
      );
      await page.waitForTimeout(180);
    };
    const send = async () => {
      await tap('shuttle');
      await page.waitForFunction(() => !neo.scene.game.round.busy);
    };
    const cancel = async (type) => {
      await page.evaluate(async (type) => {
        const g = neo.scene.game,
          canvas = document.querySelector('canvas'),
          b = canvas.getBoundingClientRect(),
          p = g.shuttle.getGlobalPosition();
        const e = {
          clientX: b.left + p.x * neo.view.scale,
          clientY: b.top + p.y * neo.view.scale,
          pointerId: 81,
          pointerType: 'touch',
          isPrimary: true,
          bubbles: true,
        };
        canvas.dispatchEvent(new PointerEvent('pointerdown', e));
        await kit.sleep(50);
        if (type === 'cancel') {
          window.dispatchEvent(new PointerEvent('pointercancel', e));
          canvas.dispatchEvent(new PointerEvent('pointerup', e));
        } else canvas.dispatchEvent(new PointerEvent('pointerup', { ...e, clientX: -40, clientY: -40 }));
      }, type);
      await page.waitForTimeout(150);
    };
    await launch('little-loom', 1);
    await screenshot('little-loom-1-landscape');
    // A held finger never throws; only the subsequent release commits one transaction.
    await page.evaluate(async () => {
      const g = neo.scene.game,
        p = g.free.toGlobal({ x: g.boxes.loom.x + 100, y: g.boxes.loom.y + 100 });
      kit.tap(p.x, p.y);
    });
    await page.waitForFunction(() => neo.scene.game.round.rows === 1);
    for (let i = 1; i < 8; i++) {
      await page.evaluate(() => {
        const g = neo.scene.game;
        const p = g.free.toGlobal({ x: g.boxes.loom.x + 100, y: g.boxes.loom.y + 100 });
        kit.tap(p.x, p.y);
      });
      await page.waitForFunction((n) => neo.scene.game.round.rows === n, i + 1);
    }
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [0, 0]);
    assert.equal(
      await page.evaluate(() => kit.store.creations.picture.current),
      null,
      'completion alone never Keeps',
    );
    await page.waitForFunction(() => neo.scene.after?.keep);
    await page.evaluate(() => neo.scene.after.keep.press());
    await page.waitForTimeout(200);
    const kept = await page.evaluate(() => kit.store.creations.picture.current);
    assert.equal(kept.medium, 'cloth');
    assert.equal(kept.cells.length, 48);
    await launch('little-loom', 2);
    await cancel('cancel');
    await cancel('outside');
    assert.equal((await state()).rows, 0);
    await tap('pots', 2);
    await tap('pots', 1);
    assert.equal((await state()).rows, 0);
    assert.equal((await state()).yarn, 1);
    await screenshot('little-loom-2-landscape');
    for (let i = 0; i < 8; i++) await send();
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [0, 0]);
    assert.deepEqual(await page.evaluate(() => kit.store.creations.picture.current), kept);
    await launch('little-loom', 3);
    await page.evaluate(async () => {
      const g = neo.scene.game,
        p = g.pedals[0].getGlobalPosition(),
        canvas = document.querySelector('canvas');
      const e = { clientX: p.x, clientY: p.y, pointerId: 86, pointerType: 'touch', bubbles: true };
      canvas.dispatchEvent(new PointerEvent('pointerdown', e));
      await kit.sleep(200);
      if (g.round.selected !== null || g.round.rows !== 0 || g.pedals[0].face.y !== 8)
        throw Error('pedal down must only preview');
      window.dispatchEvent(new PointerEvent('pointercancel', e));
      canvas.dispatchEvent(new PointerEvent('pointerup', e));
      if (g.round.selected !== null) throw Error('cancel latched a pedal');
    });
    await send();
    assert.deepEqual([(await state()).rows, (await state()).misses], [0, 0]);
    await tap('pedals', 0);
    await send();
    for (let i = 0; i < 2; i++) {
      await tap('pedals', 0);
      await send();
    }
    assert.deepEqual([(await state()).rows, (await state()).misses, (await state()).hints], [1, 2, 1]);
    await page.evaluate(() => {
      neo.scene.game.askForHint();
      neo.scene.game.askForHint();
      neo.scene.pet.emit('pointerdown', {});
    });
    assert.equal((await state()).hints, 1);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);
    await screenshot('little-loom-3-hint-portrait');
    await tap('pedals', 1);
    await send();
    for (let i = 2; i < 8; i++) {
      await tap('pedals', i % 2);
      await send();
    }
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [2, 1]);
    // Levels 5 and 4: weave to match a sample, with a wrong row, Undo, a hint and a clean finish.
    const plan = () =>
      page.evaluate(() => {
        const r = neo.scene.game.round;
        return { pedals: r.sample.pedals, weft: r.sample.weft, rows: r.rows };
      });
    const pedalPads = (level) => (level === 5 ? 'pedals5' : 'pedals');
    const play = async (level, pedal, pot) => {
      await tap(pedalPads(level), pedal);
      if (pot !== undefined) await tap('pots4', pot);
      await send();
    };
    const potOf = (weft) => (weft === 3 ? 0 : 1);
    await launch('little-loom', 5);
    let p5 = await plan();
    const wrong5 = (p5.pedals[0] + 1) % 3;
    await play(5, wrong5);
    assert.deepEqual([(await state()).rows, (await state()).misses, (await state()).hints], [1, 1, 0]);
    await tap('undoPad');
    assert.deepEqual([(await state()).rows, (await state()).misses], [0, 1]);
    await play(5, wrong5);
    await tap('undoPad');
    assert.deepEqual([(await state()).rows, (await state()).misses, (await state()).hints], [0, 2, 1]);
    await play(5, p5.pedals[0]);
    await play(5, p5.pedals[0]);
    assert.deepEqual([(await state()).rows, (await state()).misses, (await state()).hints], [1, 3, 1]);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);
    await screenshot('little-loom-5-portrait');
    for (let i = 1; i < 8; i++) await play(5, p5.pedals[i]);
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [3, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    await launch('little-loom', 4);
    const p4 = await plan();
    await tap(pedalPads(4), p4.pedals[0]);
    await tap('pots4', 1 - potOf(p4.weft[0]));
    await send();
    assert.deepEqual([(await state()).rows, (await state()).misses], [1, 1]);
    await tap('undoPad');
    assert.deepEqual(
      [(await state()).rows, (await state()).selected, (await state()).misses],
      [0, p4.pedals[0], 1],
    );
    await tap('pots4', potOf(p4.weft[0]));
    await send();
    for (let i = 1; i < 8; i++) await play(4, p4.pedals[i], potOf(p4.weft[i]));
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [1, 0]);
    // Destroying a thrown transaction cannot finish or keep a partial scarf.
    await launch('little-loom', 1);
    await page.evaluate(() => {
      const g = neo.scene.game;
      const p = g.free.toGlobal({ x: g.boxes.loom.x + 100, y: g.boxes.loom.y + 100 });
      kit.tap(p.x, p.y);
    });
    await page.waitForTimeout(180);
    await page.evaluate(() => neo.go.land('treehouse'));
    await scene('LandScene');
    await page.waitForTimeout(1100);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.evaluate(() => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'prek';
      kit.store.data.profile.band = 'prek';
      neo.go.land('treehouse');
    });
    await scene('LandScene');
    await turnToGame('little-loom');
    const cp = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'little-loom').node));
    await scene('GameScene');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LandScene');
    assert.equal(await page.evaluate(() => neo.scene.page), cp);
    // Explore's All games (the age places retired with classic/) holds it for her age.
    assert.ok(
      await page.evaluate(
        async ([band, id]) => {
          const { allGames } = await import('/src/content/explore.ts');
          const { GAMES } = await import('/src/games/registry.ts');
          const { LANDS } = await import('/src/content/lands.ts');
          return allGames(band, GAMES, LANDS).some((g) => g.id === id);
        },
        ['prek', 'little-loom'],
      ),
      "little-loom is among Explore's games",
    );
    await page.goto(new URL('/', process.env.GAME_URL).href);
    await ready();
    await scene('ChooserScene');
    await page.evaluate(() => {
      kit.store.data.creatures = {
        owned: [
          {
            id: 'pip0',
            species: 'sprout',
            name: 'Clover',
            look: { color: 'pink', worn: [] },
            metAt: 'start',
          },
        ],
        companion: 'pip0',
      };
      kit.store.data.settings.howToCards = false;
      neo.go.start();
    });
    await pickFirst();
    await scene('HomeScene');
    await page.evaluate(() => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'prek';
      kit.store.data.profile.band = 'prek';
      neo.go.explore('places');
    });
    await scene('MapScene');
    await page.evaluate(() => kit.tapOn(neo.scene.lands.find((l) => l.def.id === 'treehouse').node));
    await scene('LocationScene');
    await turnToGame('little-loom');
    const rp = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'little-loom').node));
    await scene('GameScene');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LocationScene');
    assert.equal(await page.evaluate(() => neo.scene.page), rp);
    log(
      'Little Loom 1–3: real inputs, free yarn, cancel/outside, repeat retry, capped help, explicit Keep, portrait, destroy and classic/root routes passed',
    );
  }
  /** Levels 6–7 (VA6): a slipped card is free, only Check misses, two wrong Checks bring one hint, then a clean finish. */
  async function littleLoom67Play() {
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game,
          r = g.round;
        return { rows: r.rows, misses: r.misses, hints: r.hints, busy: g.busy, glow: r.glow, diff: !!r.diff };
      });
    const idle = () => page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 15000 });
    const tap = async (expr) => {
      await page.evaluate((e) => kit.tapOn(new Function('g', `return ${e}`)(neo.scene.game)), expr);
      await page.waitForTimeout(160);
      await idle();
    };
    /** One step of the ghost finger's plan, through the real buttons. */
    const bot = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.autotouch().tap.on));
      await page.waitForTimeout(160);
      await idle();
    };
    await page.evaluate(() => (kit.store.data.settings.howToCards = false));
    await launch('little-loom', 6);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    // A card with every hole down slips back, free.
    await page.evaluate(() => {
      const g = neo.scene.game;
      g.round.card.forEach((up, i) => up && kit.tapOn(g.holes[i]));
    });
    await page.waitForTimeout(200);
    await tap('g.shuttle');
    assert.deepEqual([(await state()).rows, (await state()).misses], [0, 0]);
    // Weave a cloth with one forced hole wrong at row 2, the rest finished by the rule.
    const bad = await page.evaluate(async () => {
      const { completion } = await import('/src/games/little-loom/cards.ts');
      const { rejection } = await import('/src/games/little-loom/logic.ts');
      const t = neo.scene.game.round.target,
        sol = completion(t, []);
      for (let c = 0; c < 6; c++) {
        if (t.warp[c] === t.weft[2]) continue;
        const flip = sol[2].map((v, i) => (i === c ? !v : v));
        const head = [...sol.slice(0, 2), flip];
        const rest = !rejection(sol.slice(0, 2), flip) && completion(t, head);
        if (rest) return [...head, ...rest];
      }
      return null;
    });
    assert.ok(bad, 'a legal wrong card set exists');
    for (const card of bad) {
      await page.evaluate((card) => {
        const g = neo.scene.game;
        card.forEach((v, i) => v !== g.round.card[i] && kit.tapOn(g.holes[i]));
      }, card);
      await page.waitForTimeout(200);
      await tap('g.shuttle');
    }
    assert.equal((await state()).rows, 8);
    assert.equal(await page.evaluate(() => neo.scene.game.checkPad.visible), true);
    await screenshot('little-loom-6-upright');
    await tap('g.checkPad');
    assert.deepEqual([(await state()).misses, (await state()).hints, (await state()).diff], [1, 0, true]);
    assert.equal(
      await page.evaluate(() => neo.scene.game.checkPad.visible),
      false,
      'Check waits for a change',
    );
    // Undo one row and weave it again from its kept card: the second wrong Check brings help.
    await tap('g.undoPad');
    assert.equal((await state()).rows, 7);
    await tap('g.shuttle');
    await tap('g.checkPad');
    assert.deepEqual([(await state()).misses, (await state()).glow], [2, 'undo']);
    assert.equal((await state()).hints, 0);
    while ((await state()).rows > 2) await tap('g.undoPad');
    const s = await state();
    assert.ok(Array.isArray(s.glow) && s.glow.length > 0, 'the holes to change glow at the row to fix');
    assert.equal(s.hints, 1);
    for (let i = 0; i < 40 && !(await page.evaluate(() => neo.scene.game.finished)); i++) await bot();
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [2, 1]);
    // Level 7: tiles start light, a wrong Check twice glows one tile, then the order finishes.
    await page.setViewportSize({ width: 1024, height: 768 });
    await launch('little-loom', 7);
    await page.waitForTimeout(400);
    await tap('g.shuttle');
    await page.waitForFunction(() => neo.scene.game.checkPad.visible, null, { timeout: 8000 });
    await tap('g.checkPad');
    assert.equal((await state()).misses, 1);
    // Change a tile and back, weave again, and compare: the second wrong Check.
    await tap('g.rack[1]');
    await tap('g.rack[1]');
    await tap('g.shuttle');
    await page.waitForFunction(() => neo.scene.game.checkPad.visible, null, { timeout: 8000 });
    await tap('g.checkPad');
    const s7 = await state();
    assert.deepEqual([s7.misses, s7.hints], [2, 1]);
    assert.ok(s7.glow && s7.glow.set, 'one tile glows');
    await screenshot('little-loom-7-landscape');
    // A phone held sideways: keep the target picture clear of the shell Help button.
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(500);
    assert.equal(
      await page.evaluate(() => {
        const { game, help } = neo.scene;
        return game.targetArt.getBounds().minY > help.getBounds().maxY;
      }),
      true,
      'the full target picture clears Help sideways',
    );
    await screenshot('little-loom-7-phone-sideways');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    for (let i = 0; i < 20 && !(await page.evaluate(() => neo.scene.game.finished)); i++) {
      await bot();
      if (await page.evaluate(() => neo.scene.game.pass >= 0))
        await page.waitForFunction(() => neo.scene.game.pass < 0, null, { timeout: 8000 });
    }
    await finished('little-loom');
    assert.deepEqual([(await state()).misses, (await state()).hints], [2, 1]);
    log(
      'Little Loom 6–7: free slip, Check-only misses, Undo keeps cards, one hint per row and per tile, upright and sideways, finished',
    );
  }
  return { littleLoomPlay, littleLoom67Play };
}
