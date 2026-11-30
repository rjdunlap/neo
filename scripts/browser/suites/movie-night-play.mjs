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
  async function movieNightPlay() {
    const tap = async (key) => {
      await page.evaluate((key) => kit.tapOn(neo.scene.game[key]), key);
      await page.waitForTimeout(200);
    };
    const settle = async () => {
      await page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 18000 });
      await page.waitForTimeout(150);
    };
    const place = async (pad, slot, drag = false) => {
      await page.evaluate(
        async ({ pad, slot, drag }) => {
          const g = neo.scene.game;
          if (drag) await kit.dragTo(g.trays.get(pad), g.slots[slot].getGlobalPosition());
          else kit.tapOn(g.trays.get(pad));
        },
        { pad, slot, drag },
      );
      if (!drag) {
        await page.waitForTimeout(180);
        await page.evaluate((slot) => kit.tapOn(neo.scene.game.slots[slot]), slot);
      }
      await page.waitForTimeout(350);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          strip: g.round.strip,
          misses: g.misses,
          hints: g.hints,
          failures: g.round.failures,
          qualified: g.round.qualified,
        };
      });
    const history = () =>
      page.evaluate(() => {
        const r = kit.store.stats('movie-night').history.at(-1);
        return [r.misses, r.hints];
      });
    // Levels 6–7, the viewfinder: aim a Wide or Close frame (tap a cell or drag it), take shots, premiere.
    const cell = async (cx, cy) => {
      await page.evaluate(
        ({ cx, cy }) => {
          const p = neo.scene.game.sceneLayer.toGlobal({ x: cx * 100 + 50, y: cy * 100 + 50 });
          kit.tap(p.x, p.y);
        },
        { cx, cy },
      );
      await page.waitForTimeout(250);
    };
    const frame = () => page.evaluate(() => ({ ...neo.scene.game.frame }));
    const size = async (want) => {
      if ((await frame()).size !== want) await tap('sizeButton');
      assert.equal((await frame()).size, want);
    };
    async function viewfinderPlay() {
      await page.setViewportSize({ width: 1024, height: 768 });
      await launch('movie-night', 6);
      await settle();
      assert.equal((await frame()).size, 'wide');
      await tap('premiereButton');
      assert.equal((await state()).failures, 0, 'Premiere waits for a full strip');
      // Drag the frame: it follows the finger and snaps to whole cells.
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const from = g.handle.toGlobal({ x: 150, y: 150 });
        const to = g.sceneLayer.toGlobal({ x: 150, y: 150 });
        await kit.drag(kit.line([from.x, from.y], [to.x, to.y], 10));
      });
      await page.waitForTimeout(400);
      assert.deepEqual(await frame(), { size: 'wide', x: 0, y: 0 });
      // A drag the system cancels (an edge gesture) leaves the frame, its handle and its brackets where they were.
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const c = document.querySelector('canvas');
        const at = (p) => ({ clientX: p.x, clientY: p.y, pointerId: 3, pointerType: 'touch', bubbles: true });
        const from = g.handle.toGlobal({ x: 150, y: 150 });
        const to = g.sceneLayer.toGlobal({ x: 450, y: 250 });
        c.dispatchEvent(new PointerEvent('pointerdown', at(from)));
        for (let i = 1; i <= 8; i++) {
          c.dispatchEvent(
            new PointerEvent(
              'pointermove',
              at({ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }),
            ),
          );
          await new Promise((r) => setTimeout(r, 16));
        }
        c.dispatchEvent(new PointerEvent('pointercancel', at(to)));
        window.dispatchEvent(new PointerEvent('pointercancel', at(to)));
      });
      await page.waitForTimeout(700);
      assert.deepEqual(await frame(), { size: 'wide', x: 0, y: 0 });
      assert.deepEqual(
        await page.evaluate(() => [
          neo.scene.game.handle.x,
          neo.scene.game.handle.y,
          neo.scene.game.drag.dragging,
        ]),
        [0, 0, false],
      );
      // Two close shots of the key: the friend still asks where we are.
      await size('close');
      await cell(4, 2);
      assert.deepEqual(await frame(), { size: 'close', x: 4, y: 2 });
      await tap('shootButton');
      await tap('shootButton');
      assert.deepEqual((await state()).strip, [
        { size: 'close', x: 4, y: 2 },
        { size: 'close', x: 4, y: 2 },
      ]);
      await screenshot('movie-night-6-landscape');
      await tap('premiereButton');
      await settle();
      await tap('premiereButton');
      await settle();
      assert.deepEqual([(await state()).misses, (await state()).hints, (await state()).failures], [1, 1, 2]);
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      assert.equal(
        await page.evaluate(async () => {
          const { frameAccepted } = await import('/src/games/movie-night/frame.ts');
          return frameAccepted(6, neo.scene.game.round.strip);
        }),
        true,
        'one repair finishes a show with one good shot',
      );
      assert.equal((await state()).hints, 2);
      await tap('premiereButton');
      await settle();
      assert.equal((await state()).qualified, true);
      await tap('premiereButton');
      await finished('movie-night');
      assert.deepEqual(await history(), [1, 2]);
      // Level 7 held upright: Bunny wide, the log close, Duck close at the end.
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('movie-night', 7);
      await settle();
      await size('wide');
      await cell(0, 1);
      await tap('shootButton');
      // A wide shot of the log leaks Duck into shot 2: re-aim close and re-shoot it.
      await cell(4, 2);
      await tap('shootButton');
      await cell(5, 2);
      await tap('shootButton');
      await tap('premiereButton');
      await settle();
      assert.equal((await state()).failures, 1);
      assert.equal(await page.evaluate(() => neo.scene.game.reaction?.line), 'mn.hideEarlyRequest');
      await page.evaluate(() => kit.tapOn(neo.scene.game.slots[1]));
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => neo.scene.game.selectedSlot), 1);
      await size('close');
      await cell(2, 2);
      await page.evaluate(() => kit.tapOn(neo.scene.game.slots[1]));
      await page.waitForTimeout(250);
      await tap('undoButton');
      assert.deepEqual((await state()).strip[1], { size: 'wide', x: 2, y: 1 });
      await page.evaluate(() => kit.tapOn(neo.scene.game.slots[1]));
      await page.waitForTimeout(250);
      // Selecting the wide shot brings its wide frame back.
      await size('close');
      await cell(2, 2);
      await tap('shootButton');
      assert.deepEqual((await state()).strip[1], { size: 'close', x: 2, y: 2 });
      await screenshot('movie-night-7-portrait');
      await tap('premiereButton');
      await settle();
      assert.equal((await state()).qualified, true);
      assert.deepEqual([(await state()).misses, (await state()).hints], [0, 0]);
      await tap('premiereButton');
      await finished('movie-night');
      assert.deepEqual(await history(), [0, 0]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Movie Night 6–7: drag and tap aiming, Wide/Close, shots, 0/0 then 1/1, Help, re-shoot, Undo, portrait passed',
      );
    }
    // Level 8 held upright: Frog's show and Bear's show from one set of picnic pictures.
    async function twoMoviesPlay() {
      // Sideways first: the tabs stand either side of the strip, clear of Home and "?".
      await page.setViewportSize({ width: 1024, height: 768 });
      await launch('movie-night', 8);
      await settle();
      await screenshot('movie-night-8-landscape');
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('movie-night', 8);
      await settle();
      const strips = () => page.evaluate(() => neo.scene.game.round.strips.map((s) => s.join(' ')));
      const active = () => page.evaluate(() => neo.scene.game.round.active);
      const tab = async (i) => {
        await page.evaluate((i) => kit.tapOn(neo.scene.game.tabs[i]), i);
        await page.waitForTimeout(250);
      };
      // Frog's show with the storm after Bunny goes inside.
      await place('N2', 0, true);
      await place('N1', 1);
      await place('N3', 2);
      await tap('premiereButton');
      assert.equal((await state()).failures, 0, 'Premiere waits for both shows');
      await tab(1);
      assert.equal(await active(), 1);
      // Bear's show uses the same pictures again.
      await place('N0', 0, true);
      await place('N1', 1);
      await place('N4', 2);
      assert.deepEqual(await strips(), ['N2 N1 N3', 'N0 N1 N4']);
      await tap('premiereButton');
      await settle();
      assert.equal((await state()).failures, 1);
      assert.equal(await active(), 0, 'an unmet Premiere shows the friend still asking');
      assert.equal(await page.evaluate(() => neo.scene.game.reaction?.line), 'mn.stormFirstRequest');
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      assert.deepEqual(await strips(), ['N1 N2 N3', 'N0 N1 N4']);
      await screenshot('movie-night-8-portrait');
      await tap('premiereButton');
      await settle();
      assert.equal((await state()).qualified, true);
      assert.deepEqual([(await state()).misses, (await state()).hints], [0, 2]);
      await tap('premiereButton');
      await finished('movie-night');
      assert.deepEqual(await history(), [0, 2]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Movie Night 8: two shows from one set, tabs, Premiere waits for both, Frog first, Help, portrait passed',
      );
    }
    if (process.env.MOVIE_ONLY === 'two') return twoMoviesPlay();
    if (process.env.MOVIE_ONLY === 'viewfinder') return viewfinderPlay();
    await launch('movie-night', 1);
    await settle();
    await tap('watchButton');
    await settle();
    assert.equal((await state()).qualified, false);
    await place('boing', 0, true);
    assert.equal((await state()).strip[0], 'boing');
    await screenshot('movie-night-1-landscape');
    await tap('watchButton');
    await settle();
    assert.equal((await state()).qualified, true);
    // An edit invalidates the watched strip. Undo never qualifies it on its own.
    await place('bell', 1);
    assert.equal((await state()).qualified, false);
    await tap('undoButton');
    assert.deepEqual((await state()).strip, ['boing', null, null]);
    await tap('watchButton');
    await settle();
    await tap('premiereButton');
    await finished('movie-night');
    assert.deepEqual(await history(), [0, 0]);
    await launch('movie-night', 2);
    await tap('premiereButton');
    await settle();
    assert.deepEqual([(await state()).misses, (await state()).hints, (await state()).failures], [0, 0, 1]);
    await tap('premiereButton');
    await settle();
    assert.deepEqual([(await state()).misses, (await state()).hints, (await state()).failures], [1, 1, 2]);
    await place('splash', 0);
    await place('splash', 2, true);
    await tap('watchButton');
    await settle();
    assert.equal((await state()).qualified, false);
    await tap('premiereButton');
    await settle();
    assert.equal((await state()).qualified, true);
    await tap('premiereButton');
    await finished('movie-night');
    assert.deepEqual(await history(), [1, 1]);
    await launch('movie-night', 3);
    // Native pointercancel cannot place; an outside release is likewise uncommitted.
    await page.evaluate(() => {
      const g = neo.scene.game,
        p = g.trays.get('knock').getGlobalPosition(),
        canvas = document.querySelector('canvas'),
        r = canvas.getBoundingClientRect();
      const e = {
        clientX: r.left + p.x * neo.view.scale,
        clientY: r.top + p.y * neo.view.scale,
        pointerId: 71,
        pointerType: 'touch',
        bubbles: true,
      };
      canvas.dispatchEvent(new PointerEvent('pointerdown', e));
      window.dispatchEvent(new PointerEvent('pointercancel', e));
    });
    await page.waitForTimeout(600);
    assert.deepEqual((await state()).strip, [null, null, null, null]);
    // A canvas-captured up can still carry outside coordinates after the last valid move.
    await page.evaluate(async () => {
      const g = neo.scene.game,
        canvas = document.querySelector('canvas'),
        r = canvas.getBoundingClientRect();
      const client = (p) => ({
        clientX: r.left + p.x * neo.view.scale,
        clientY: r.top + (p.y + 40) * neo.view.scale,
        pointerId: 72,
        pointerType: 'touch',
        bubbles: true,
      });
      const down = client(g.trays.get('knock').getGlobalPosition());
      down.clientY -= 40 * neo.view.scale;
      canvas.dispatchEvent(new PointerEvent('pointerdown', down));
      await kit.sleep(250);
      const to = client(g.slots[1].getGlobalPosition());
      canvas.dispatchEvent(new PointerEvent('pointermove', to));
      await kit.sleep(180);
      canvas.dispatchEvent(new PointerEvent('pointermove', to));
      await kit.sleep(80);
      canvas.dispatchEvent(new PointerEvent('pointerup', { ...to, clientX: -50, clientY: -50 }));
    });
    await page.waitForTimeout(600);
    assert.deepEqual((await state()).strip, [null, null, null, null]);
    await place('bell', 0);
    await place('boing', 2);
    await tap('premiereButton');
    await page.waitForTimeout(900);
    await tap('watchButton');
    assert.equal((await state()).failures, 0);
    await tap('premiereButton');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(700);
    assert.equal((await state()).failures, 0);
    assert.deepEqual((await state()).strip, ['bell', null, 'boing', null]);
    // One useful Help action per missing event; an already matching strip costs nothing.
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 2);
    assert.deepEqual((await state()).strip, ['bell', 'knock', 'boing', 'hello']);
    assert.equal((await state()).qualified, false);
    // Tap removal and Undo retain support accounting; dragging an installed chip back is also free.
    await page.evaluate(() => kit.tapOn(neo.scene.game.slots[1]));
    await page.waitForTimeout(160);
    await tap('removeButton');
    assert.equal((await state()).strip[1], null);
    await tap('undoButton');
    assert.equal((await state()).strip[1], 'knock');
    await page.evaluate(async () => {
      const g = neo.scene.game;
      await kit.dragTo(g.slots[0], g.trays.get('bell').getGlobalPosition());
    });
    await page.waitForTimeout(600);
    assert.equal((await state()).strip[0], null);
    await tap('undoButton');
    assert.equal((await state()).strip[0], 'bell');
    await screenshot('movie-night-3-portrait');
    await tap('premiereButton');
    await page.waitForTimeout(1000);
    await screenshot('movie-night-playback-portrait');
    await settle();
    assert.equal((await state()).qualified, true);
    await tap('premiereButton');
    await finished('movie-night');
    assert.deepEqual(await history(), [0, 2]);
    // Levels 4 and 5: picture cards, scarce, with Premiere only when every slot is full.
    const card = async (id, slot, drag = true) => {
      await page.evaluate(
        async ({ id, slot, drag }) => {
          const g = neo.scene.game;
          if (drag) await kit.dragTo(g.trays.get(id), g.slots[slot].getGlobalPosition());
          else kit.tapOn(g.trays.get(id));
        },
        { id, slot, drag },
      );
      if (!drag) {
        await page.waitForTimeout(180);
        await page.evaluate((slot) => kit.tapOn(neo.scene.game.slots[slot]), slot);
      }
      await page.waitForTimeout(400);
    };
    await launch('movie-night', 4);
    await settle();
    await tap('premiereButton');
    assert.equal((await state()).failures, 0, 'Premiere waits for a full strip');
    await card('G0', 0);
    await card('G3', 1, false);
    await card('G2', 2);
    assert.deepEqual((await state()).strip, ['G0', 'G3', 'G2']);
    await page.evaluate(async () => {
      // Hold a card: the preview shows while the finger is down.
      const g = neo.scene.game;
      kit.tapOn(g.trays.get('G1'));
    });
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => neo.scene.game.preview.visible), true);
    await tap('premiereButton');
    await settle();
    await tap('premiereButton');
    await settle();
    assert.deepEqual([(await state()).misses, (await state()).hints, (await state()).failures], [1, 1, 2]);
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    assert.deepEqual((await state()).strip, ['G0', 'G1', 'G2']);
    assert.equal((await state()).hints, 2);
    await tap('premiereButton');
    await settle();
    assert.equal((await state()).qualified, true);
    await tap('premiereButton');
    await finished('movie-night');
    assert.deepEqual(await history(), [1, 2]);
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('movie-night', 5);
    await settle();
    await card('B4', 0);
    await card('B3', 1);
    await card('B2', 2);
    await card('B0', 3);
    await screenshot('movie-night-5-portrait');
    // Touching a card in the tray plays its shot silently on the little screen.
    await page.evaluate(() => kit.tapOn(neo.scene.game.trays.get('B1')));
    await page.waitForTimeout(1100);
    assert.equal(await page.evaluate(() => neo.scene.game.preview.visible), true);
    await screenshot('movie-night-5-preview-portrait');
    await page.evaluate(() => kit.tapOn(neo.scene.game.background));
    await tap('premiereButton');
    await settle();
    assert.equal((await state()).failures, 1);
    // Swap two cards by dragging one slot onto another; Undo restores.
    await page.evaluate(async () => {
      const g = neo.scene.game;
      await kit.dragTo(g.slots[0], g.slots[3].getGlobalPosition());
    });
    await page.waitForTimeout(500);
    assert.deepEqual((await state()).strip, ['B0', 'B3', 'B2', 'B4']);
    await tap('undoButton');
    assert.deepEqual((await state()).strip, ['B4', 'B3', 'B2', 'B0']);
    // Help repairs one step per hint and never judges.
    await page.evaluate(() => neo.scene.game.askForHint());
    await settle();
    assert.equal((await state()).hints, 1);
    const accepted = () =>
      page.evaluate(async () => {
        const { cutAccepted } = await import('/src/games/movie-night/cut.ts');
        return cutAccepted(5, neo.scene.game.round.strip);
      });
    while (!(await accepted())) {
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
    }
    const helped = (await state()).hints;
    assert.ok(helped >= 1 && helped <= 4);
    await tap('premiereButton');
    await settle();
    assert.equal((await state()).qualified, true);
    await tap('premiereButton');
    await finished('movie-night');
    assert.deepEqual(await history(), [0, helped]);
    await viewfinderPlay();
    // Actual catalog launch/return checks are scoped to the newly registered title.
    await page.evaluate(() => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'prek';
      kit.store.data.profile.band = 'prek';
      neo.go.land('treehouse');
    });
    await scene('LandScene');
    await turnToGame('movie-night');
    const classicPage = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'movie-night').node));
    await scene('GameScene');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LandScene');
    assert.equal(await page.evaluate(() => neo.scene.page), classicPage);
    // Explore's All games (the age places retired with classic/) holds it for her age.
    assert.ok(
      await page.evaluate(
        async ([band, id]) => {
          const { allGames } = await import('/src/content/explore.ts');
          const { GAMES } = await import('/src/games/registry.ts');
          const { LANDS } = await import('/src/content/lands.ts');
          return allGames(band, GAMES, LANDS).some((g) => g.id === id);
        },
        ['prek', 'movie-night'],
      ),
      "movie-night is among Explore's games",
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
    await turnToGame('movie-night');
    const rootPage = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'movie-night').node));
    await scene('GameScene');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LocationScene');
    assert.equal(await page.evaluate(() => neo.scene.page), rootPage);
    log(
      'Movie Night 1–3: free preview/choices, exact event matches, first/second failure, Help/Undo/removal/Stop/cancel/resize, portrait and classic/root routes passed',
    );
  }
  return { movieNightPlay };
}
