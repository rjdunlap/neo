import { createTestContext } from '../../test-browser.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

/**
 * A game not yet upright-ready (for a band, if one is given), read from the source so the check does not go stale as games
 * turn upright (it named Bubble Pop, then Block Topple, until each turned upright).
 */
function sidewaysGame(band) {
  const root = new URL('../../../src/games/', import.meta.url);
  for (const id of readdirSync(root).sort()) {
    let src;
    try {
      src = readFileSync(new URL(`${id}/index.ts`, root), 'utf8');
    } catch {
      continue;
    }
    if (/\bupright:\s*true/.test(src)) continue;
    if (!band || new RegExp(`bands:\\s*\\[[^\\]]*'${band}'`).test(src)) return id;
  }
  return null;
}

export function createSuite({ page, browser, errors, output, islandUrl, log, scene, tap, screenshot }) {
  /**
   * What a phone needs that a tablet does not. Safe areas: with a notch and a home indicator faked through the `--safe-*` custom
   * properties (headless Chrome reports none), the island sits inside them, nothing on a scene's UI layer is covered, the grown-ups' gear
   * and the grown-up panel are reachable, and a tap on a button still lands on it. An upright phone (390 × 844) is asked to turn sideways
   * and the scene waits; a phone held sideways, every tablet shape and a mouse are never asked. About 15 seconds.
   */
  async function phoneFit() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.creatures = {
        owned: [{ id: 'pip0', species: 'sprout', name: 'Mia', look: { color: 'pink' }, metAt: 'start' }],
        companion: 'pip0',
      };
      kit.store.data.profile.band = 'toddler';
    });
    /** UI-layer things she can touch that lie outside the usable rectangle (window minus insets), in CSS pixels. */
    const uncovered = () =>
      page.evaluate(() => {
        const k = neo.insets,
          out = [];
        const walk = (o) => {
          if (!o.visible || o.alpha === 0) return;
          if (o.eventMode === 'static' || o.eventMode === 'dynamic') {
            const b = o.getBounds();
            if (
              b.width * b.height > 0 &&
              (b.x < k.left - 1 ||
                b.y < k.top - 1 ||
                b.x + b.width > innerWidth - k.right + 1 ||
                b.y + b.height > innerHeight - k.bottom + 1)
            )
              out.push(
                `${o.constructor.name} ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`,
              );
          }
          for (const c of o.children ?? []) walk(c);
        };
        walk(neo.scene.ui);
        return out;
      });
    const insets = (top, right, bottom, left) =>
      page.evaluate(
        ([t, r, b, l]) => {
          const s = document.documentElement.style;
          for (const [name, v] of [
            ['top', t],
            ['right', r],
            ['bottom', b],
            ['left', l],
          ])
            v ? s.setProperty(`--safe-${name}`, `${v}px`) : s.removeProperty(`--safe-${name}`);
        },
        [top, right, bottom, left],
      );

    // --- A notch: 47 either side (iOS reports both), a home indicator below.
    await page.setViewportSize({ width: 844, height: 390 });
    await insets(0, 47, 21, 47);
    await page.waitForFunction(() => neo.insets.left === 47 && neo.insets.bottom === 21);
    const geo = await page.evaluate(() => ({
      insets: neo.insets,
      root: [neo.root.x, neo.root.y],
      view: neo.view,
    }));
    assert.deepEqual(geo.insets, { top: 0, right: 47, bottom: 21, left: 47 });
    assert.deepEqual(geo.root, [47, 0], 'the island starts inside the left cutout');
    assert.ok(
      Math.abs(geo.view.w * geo.view.scale - 750) < 0.5 && Math.abs(geo.view.h * geo.view.scale - 369) < 0.5,
      'the view is the usable rectangle',
    );
    for (const [name, go] of [
      ['map', () => neo.go.hub()],
      ['land', () => neo.go.land('cozy-village')],
      ['place', () => neo.go.explore('places')],
      ['game', () => neo.go.game('bubble-pop')],
    ]) {
      await page.evaluate(go);
      await page.waitForFunction(() => !neo.switching);
      await page.waitForTimeout(900);
      assert.deepEqual(await uncovered(), [], `${name}: touchable UI under the notch or the home indicator`);
      if (name === 'place' || name === 'land' || name === 'map') await screenshot(`phone-notch-${name}`);
    }
    // Scenery drawn past the island's edge (clouds, hills, a scrolling place's landmarks) must not show in the strips the insets leave:
    // they hold only the paper frame round the island, in warm oatmeal greys (red ≥ green ≥ blue), never a sky's blue, a
    // hill's green or a cloud's white.
    await page.evaluate(() => neo.go.explore('places'));
    await scene('MapScene');
    await page.waitForTimeout(900);
    const strips = await page.evaluate(() => {
      const k = neo.insets,
        bad = [],
        Rect = neo.pixi.screen.constructor;
      for (const [name, x, y, w, h] of [
        ['left', 0, 0, k.left, innerHeight],
        ['right', innerWidth - k.right, 0, k.right, innerHeight],
        ['bottom', 0, innerHeight - k.bottom, innerWidth, k.bottom],
      ]) {
        const px = neo.pixi.renderer.extract.pixels({ target: neo.pixi.stage, frame: new Rect(x, y, w, h) });
        const data = px.pixels;
        let off = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 2] > data[i + 1] + 4 || data[i + 1] > data[i] + 4 || data[i] > 245) off++;
        // A few stray fibre strokes are paper too; scenery leaking in would be hundreds of pixels.
        if (off > data.length / 4 / 200)
          bad.push(`${name} strip: ${off} of ${data.length / 4} pixels are scenery, not the paper frame`);
      }
      return bad;
    });
    assert.deepEqual(strips, [], 'the inset strips show only the paper frame');
    // A tap at a button's real screen position lands on it (the root is offset, so client and canvas coordinates must still agree).
    await page.evaluate(() => neo.go.land('cozy-village'));
    await scene('LandScene');
    await page.waitForTimeout(700);
    const home = await page.evaluate(() => {
      const p = neo.scene.home.getGlobalPosition();
      return [p.x, p.y];
    });
    assert.ok(home[0] >= 47, `the island button is inside the left cutout (x ${home[0]})`);
    await page.mouse.click(home[0], home[1]);
    await scene('MapScene');
    // The grown-ups' gear: it sits inside the right cutout (its offset adds the safe area), and holding it there opens the grown-up panel.
    await page.waitForTimeout(500);
    const gearAt = await page.locator('.gear').boundingBox();
    assert.ok(
      gearAt.x + gearAt.width <= 844 - 47 + 0.5 && gearAt.y >= 0,
      `the gear is inside the cutouts (${JSON.stringify(gearAt)})`,
    );
    await page.mouse.move(gearAt.x + gearAt.width / 2, gearAt.y + gearAt.height / 2);
    await page.mouse.down();
    await page.locator('.parent').waitFor({ timeout: 8000 });
    await page.mouse.up();
    const sheet = await page.locator('.parent__sheet').boundingBox();
    assert.ok(
      sheet.x >= 46.5 && sheet.x + sheet.width <= 844 - 46.5 && sheet.y + sheet.height <= 390 - 21 + 0.5,
      `the grown-up panel sits inside the cutouts (${JSON.stringify(sheet)})`,
    );
    await screenshot('phone-notch-parent');
    await page.locator('[data-done]').click();
    await scene('HomeScene');
    await insets(0, 0, 0, 0);
    await page.waitForFunction(() => neo.insets.left === 0 && neo.root.x === 0);
    await page.setViewportSize({ width: 1024, height: 768 });

    // --- An upright phone is asked to turn; nothing else is.
    const phone = await createTestContext(browser, {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    const p = await phone.newPage();
    const phoneErrors = [];
    p.on('pageerror', (error) => phoneErrors.push(error.message));
    try {
      await p.goto(islandUrl(process.env.GAME_URL || 'http://127.0.0.1:5173'));
      await p.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit);
      await p.evaluate(async () => {
        kit.store.data.settings.howToCards = false;
        kit.store.data.creatures = {
          owned: [{ id: 'pip0', species: 'sprout', name: 'Mia', look: { color: 'pink' }, metAt: 'start' }],
          companion: 'pip0',
        };
        kit.store.data.profile.band = 'toddler';
        kit.store.save();
        neo.go.start();
      });
      await p.waitForFunction(
        () =>
          neo.scene.constructor.name === 'ChooserScene' &&
          !neo.switching &&
          document.querySelector('.chooser__play'),
      );
      const asked = () =>
        p.evaluate(() => ({
          turning: neo.turning,
          shown: neo.turn.visible,
          scene: neo.scene.constructor.name,
        }));
      // "Who's playing?" is plain HTML that suits an upright phone, so the prompt waits for the island.
      assert.deepEqual(
        await asked(),
        { turning: false, shown: false, scene: 'ChooserScene' },
        'the chooser suits an upright phone: no prompt',
      );
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${output}/phone-chooser.png` });
      const overflow = await p.evaluate(() => {
        const c = document.querySelector('.chooser');
        return c.scrollWidth - c.clientWidth;
      });
      assert.ok(overflow <= 1, 'the chooser does not scroll sideways on a phone');
      // The title keeps to one line below the sun and the gear, and Add a player is a row that stays on the screen.
      const way = await p.evaluate(() => {
        const title = document.querySelector('.chooser__title');
        const add = document.querySelector('.chooser__add').getBoundingClientRect();
        return {
          lines: Math.round(
            title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight),
          ),
          top: title.getBoundingClientRect().top,
          addBottom: add.bottom,
          addHeight: add.height,
          tall: innerHeight,
        };
      });
      assert.equal(way.lines, 1, "the chooser's title is one line on a phone");
      assert.ok(way.top >= 96, `the title starts below the sun and the gear (${way.top})`);
      assert.ok(
        way.addBottom <= way.tall && way.addHeight >= 80,
        `Add a player is on the screen (${JSON.stringify(way)})`,
      );
      // Family play lives in the yard's picnic area now, not on Who's playing? (#2489).
      assert.equal(await p.locator('.chooser__family').count(), 0, 'no Family play tile on the chooser');
      await p.locator('.chooser__play').first().tap();
      // At the root an upright phone opens Today's six, laid out upright: no prompt.
      await p.waitForFunction(() => neo.scene.constructor.name === 'DailyScene' && !neo.switching);
      await p.waitForTimeout(500);
      assert.deepEqual(
        await asked(),
        { turning: false, shown: false, scene: 'DailyScene' },
        'the six suit an upright phone: no prompt',
      );
      // A screen that still plays sideways asks an upright phone to turn. Since the upright rollout finished every game lays
      // out upright, so this falls back to the Woodland (it keeps the wide area) when no game is left sideways.
      const turnFor = sidewaysGame();
      const sidewaysScene = turnFor ? 'GameScene' : 'WoodlandScene';
      await p.evaluate((g) => {
        kit.store.data.settings.howToCards = false;
        if (g) neo.go.game(g);
        else neo.go.woodland();
      }, turnFor);
      await p.waitForFunction((name) => neo.scene.constructor.name === name && !neo.switching, sidewaysScene);
      await p.waitForTimeout(500);
      assert.deepEqual(
        await asked(),
        { turning: true, shown: true, scene: sidewaysScene },
        `an upright phone is asked to turn for a sideways screen (${turnFor ?? 'the Woodland'})`,
      );
      await p.screenshot({ path: `${output}/phone-turn-prompt.png` });
      await p.touchscreen.tap(195, 422);
      await p.waitForTimeout(500);
      assert.equal((await asked()).scene, sidewaysScene, 'a tap on the prompt starts nothing');
      // Turned sideways, the prompt goes.
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForTimeout(500);
      assert.deepEqual(
        await asked(),
        { turning: false, shown: false, scene: sidewaysScene },
        'the prompt goes when the phone is sideways',
      );
      // Tablet shapes in either direction, and a tall phone again.
      for (const [w, h, turning] of [
        [768, 1024, false],
        [744, 1133, false],
        [820, 1180, false],
        [1024, 1366, false],
        [360, 780, true],
        [430, 932, true],
        [667, 375, false],
      ]) {
        await p.setViewportSize({ width: w, height: h });
        await p.waitForTimeout(250);
        assert.equal(
          (await asked()).turning,
          turning,
          `${w} × ${h}: the turn prompt ${turning ? 'shows' : 'stays away'}`,
        );
      }
    } finally {
      await phone.close();
    }
    assert.deepEqual(phoneErrors, []);
    await uprightRoot();
    // A mouse is never asked, whatever the window's shape (the shared context has no touch screen).
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    assert.equal(
      await page.evaluate(() => neo.turning),
      false,
      'a narrow desktop window is not asked to turn',
    );
    await page.setViewportSize({ width: 1024, height: 768 });
    assert.deepEqual(errors, []);
    log(
      'Phone fit: a faked notch and home indicator (island inside them, UI uncovered, tap, the gear and panel reachable), the turn prompt for an upright phone only, and the tablet shapes left alone passed',
    );
  }

  /**
   * Chunk 31: at the root an upright phone lays Home, Today's six and an upright-ready game out on the 768 × 1024 area with no
   * prompt; the round finishes and goes back to the six with a tick; a game that is not ready yet keeps the prompt.
   */
  async function uprightRoot() {
    const phone = await createTestContext(browser, {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    const p = await phone.newPage();
    const bad = [];
    p.on('pageerror', (error) => bad.push(error.message));
    const at = (name) =>
      p.waitForFunction((n) => neo.scene.constructor.name === n && !neo.switching, name, { timeout: 15000 });
    const asked = () =>
      p.evaluate(() => ({
        turning: neo.turning,
        upright: !!neo.view.upright,
        w: Math.round(neo.view.w),
        scene: neo.scene.constructor.name,
      }));
    try {
      await p.goto(new URL('/', process.env.GAME_URL || 'http://127.0.0.1:5173').href);
      await p.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit);
      await p.evaluate(() => {
        kit.store.data.settings.howToCards = false;
        kit.store.data.creatures = {
          owned: [{ id: 'pip0', species: 'sprout', name: 'Mia', look: { color: 'pink' }, metAt: 'start' }],
          companion: 'pip0',
        };
        kit.store.data.profile.band = 'grownup';
        kit.store.save();
        neo.go.start();
      });
      await at('ChooserScene');
      await p.locator('.chooser__play').first().tap();
      // On a phone "Who's playing?" opens the six first; since 2026-11-28 their Back is Home, as on any device.
      await at('DailyScene');
      await p.waitForTimeout(400);
      assert.deepEqual(
        await asked(),
        { turning: false, upright: true, w: 768, scene: 'DailyScene' },
        "Today's six lays out upright with no prompt",
      );
      const six = await p.evaluate(() =>
        neo.scene.cards.map((c) => ({
          id: c.pick.mod.id,
          band: c.pick.band,
          upright: !!c.pick.mod.upright,
          badge: c.node.getChildByLabel('turn').visible,
        })),
      );
      assert.equal(six.length, 6);
      assert.ok(
        six.every((c) => c.upright && !c.badge),
        `a grown-up's upright six is all upright-ready, with no turn badge (${JSON.stringify(six)})`,
      );
      assert.deepEqual(
        six.map((c) => c.band),
        ['grownup', 'grownup', 'grownup', 'grownup', 'school', 'school'],
        'four grown-up games and two early-school games',
      );
      await p.screenshot({ path: `${output}/upright-daily.png` });
      const cardIds = () => p.evaluate(() => neo.scene.cards.map((c) => c.pick.mod.id));
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForFunction(() => !neo.scene.uprightPhone && neo.view.w >= 1024);
      assert.deepEqual(
        await cardIds(),
        six.map((c) => c.id),
        'the same six cards sideways',
      );
      await p.setViewportSize({ width: 390, height: 844 });
      await p.waitForFunction(() => neo.scene.uprightPhone && neo.view.w === 768);
      assert.deepEqual(
        await cardIds(),
        six.map((c) => c.id),
        'the same six cards after turning back',
      );
      assert.deepEqual(
        await p.evaluate(() => ({
          phone: neo.onPhone,
          all: neo.scene.all.visible,
          playAll: neo.scene.playAll.visible,
          notes: !!neo.scene.notes,
        })),
        { phone: true, all: true, playAll: true, notes: true },
        'the phone six: All games, Play all and a grown-up notes pencil',
      );
      const cardPx = await p.evaluate(
        () => neo.scene.cards[0].node.getChildByLabel('frame').getBounds().width,
      );
      assert.ok(cardPx >= 110, `an upright card uses the width (${cardPx} px; it was about 75)`);
      const id = six[0].id;
      await p.evaluate(() => kit.tapOn(neo.scene.cards[0].node));
      await at('GameScene');
      await p.waitForTimeout(800);
      assert.deepEqual(
        await asked(),
        { turning: false, upright: true, w: 768, scene: 'GameScene' },
        `${id} plays upright with no prompt`,
      );
      await p.screenshot({ path: `${output}/upright-${id}.png` });
      await p.evaluate(() => neo.scene.finish({ misses: 0, hints: 0 }));
      // G5: a tap on a daily round's celebration veil skips its pauses, so the buttons, next game and pencil come at once.
      await p.waitForFunction(() => neo.scene.resultVeil && neo.scene.resultSticker, null, {
        timeout: 15000,
      });
      // Timed in game time, as App.tick steps it (a frame counts at most 0.05 s): a slow headless renderer (about 6 fps
      // at deviceScaleFactor 2 in a cloud container) stretches the same pauses to several wall-clock seconds.
      const skipFrom = await p.evaluate(() => {
        const ticker = neo.pixi.ticker;
        window.__skipGame = 0;
        const count = (t) => {
          window.__skipGame += Math.min(t.deltaMS / 1000, 0.05);
          if (neo.scene.resultReady) ticker.remove(count);
        };
        ticker.add(count);
        kit.tap(innerWidth / 2, innerHeight * 0.6);
        return { ready: neo.scene.resultReady };
      });
      await p.waitForFunction(() => neo.scene.resultReady, null, { timeout: 15000 });
      const skipMs = await p.evaluate(() => window.__skipGame * 1000);
      assert.ok(
        !skipFrom.ready && skipMs < 1200,
        `a tap skips to the daily result (${Math.round(skipMs)} ms of game time)`,
      );
      await p.waitForFunction(() => neo.scene.after?.home && !neo.scene.navigating, null, { timeout: 30000 });
      await p.waitForTimeout(900);
      const off = await p.evaluate(() =>
        Object.entries(neo.scene.after)
          .filter(([, b]) => b)
          .map(([k, b]) => {
            const r = b.getBounds();
            return { k, x0: r.minX, x1: r.maxX };
          })
          .filter((b) => b.x0 < -0.5 || b.x1 > innerWidth + 0.5),
      );
      assert.deepEqual(off, [], "the result's buttons stay on an upright screen");
      // The result offers the next of the six, and a grown-up the note pencil; the pencil's sheet saves a reaction.
      // They arrive once the buttons have (`resultReady`), which slow headless frames can push past the wait above.
      await p.waitForFunction(() => neo.scene.resultReady, null, { timeout: 15000 });
      assert.deepEqual(
        await p.evaluate(() => ({
          next: !!neo.scene.dailyNext,
          note: !!neo.scene.dailyNote,
          house: !!neo.scene.after.house,
        })),
        { next: true, note: true, house: true },
        'a phone result: the next game, the note pencil, Back to the six and Home',
      );
      // Upright, the next game stands between Again and the way out (`dailySpots`), centred and clear of both.
      const row = await p.evaluate(() => {
        const box = (o) => {
          const r = o.getBounds();
          return { x0: r.minX, x1: r.maxX, y0: r.minY, y1: r.maxY, y: (r.minY + r.maxY) / 2 };
        };
        const a = neo.scene.after;
        return {
          next: box(neo.scene.dailyNext),
          again: box(a.again.children[0]),
          home: box(a.home.children[0]),
          w: innerWidth,
        };
      });
      assert.ok(
        row.next.y0 > row.again.y1 &&
          row.next.y1 < row.home.y0 &&
          Math.abs((row.next.x0 + row.next.x1) / 2 - row.w / 2) < 20,
        `the next game stands between Again and Back (${JSON.stringify(row)})`,
      );
      await p.evaluate(() => neo.scene.dailyNote.press());
      await p.locator('.playtest [data-rate="good"]').tap();
      await p.locator('.playtest [data-done]').tap();
      assert.deepEqual(
        await p.evaluate(() => kit.store.data.playtest.map((n) => [n.game, n.rating])),
        [[id, 'good']],
        'the playtest note is saved',
      );
      await p.screenshot({ path: `${output}/upright-result.png` });
      await p.evaluate(() => neo.scene.after.home.press());
      await at('DailyScene');
      assert.equal(
        await p.evaluate(
          () => neo.scene.picks.find((x) => !neo.scene.cards.find((c) => c.pick === x)) ?? null,
        ),
        null,
      );
      await p.waitForTimeout(400);
      assert.equal(
        await p.evaluate(
          (g) => neo.scene.cards.find((c) => c.pick.mod.id === g).node.getChildByLabel('tick').visible,
          id,
        ),
        true,
        'back on the six, the card has its tick',
      );
      // A screen that is not upright-ready yet keeps the prompt, and the view stays on the wide area. Every toddler game is
      // upright now (sink-float's lap levels through `uprightLevels`), so with none left this falls back to the Woodland.
      const sideways = sidewaysGame('toddler');
      const notReady = sideways ? 'GameScene' : 'WoodlandScene';
      await p.evaluate((g) => (g ? neo.go.game(g, 'toddler') : neo.go.woodland()), sideways);
      await at(notReady);
      await p.waitForTimeout(400);
      assert.deepEqual(
        await asked(),
        { turning: true, upright: false, w: 1024, scene: notReady },
        `a screen not yet upright-ready (${sideways ?? 'the Woodland'}) keeps the turn prompt`,
      );
    } finally {
      await phone.close();
    }
    assert.deepEqual(bad, []);
    log(
      'Upright root: the same four grown-up and two school cards on a turn, an upright round and its result laid out at 768 wide with no prompt, back to the six with a tick, and a not-ready screen still asked to turn passed',
    );
  }

  return { phoneFit };
}
