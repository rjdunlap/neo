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
  async function exampleExpressPlay() {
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
    const settle = async () => {
      await page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 65000 });
      await page.waitForTimeout(120);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game,
          r = g.round;
        return {
          board: r.board,
          rule: r.rule,
          misses: r.misses,
          hints: r.hints,
          failures: r.failures,
          qualified: r.qualified,
          seen: r.surpriseSeen,
          glow: r.glow,
          glow4: r.glow4,
          selectedLesson: r.selectedLesson,
          testedCounts: r.testedCounts,
          reaction: g.reaction,
          traceResult4: g.traceResult4,
          panel: g.panel,
        };
      });
    const check = async () => {
      await tap('checkButton');
      await settle();
    };
    const layout = async () => {
      const { rects, min } = await page.evaluate(() => ({
        min: neo.scene.game.round.level === 4 ? 64 : 100,
        rects: neo.scene.game.all
          .filter((b) => b.visible && b.eventMode === 'static')
          .map((b) => {
            const a = b.hitArea,
              p = b.toGlobal({ x: a.x, y: a.y }),
              q = b.toGlobal({ x: a.x + a.width, y: a.y + a.height });
            const scale = neo.view.scale;
            return {
              label: b.caption.text,
              x: p.x / scale,
              y: p.y / scale,
              w: (q.x - p.x) / scale,
              h: (q.y - p.y) / scale,
            };
          }),
      }));
      for (const [i, r] of rects.entries()) {
        assert.ok(r.w >= min && r.h >= min, JSON.stringify(r));
        for (const s of rects.slice(i + 1))
          assert.ok(
            r.x + r.w <= s.x || s.x + s.w <= r.x || r.y + r.h <= s.y || s.y + s.h <= r.y,
            `overlap ${r.label}/${s.label}`,
          );
      }
    };
    const history = () =>
      page.evaluate(() => {
        const h = kit.store.stats('example-express').history.at(-1);
        return [h.misses, h.hints];
      });
    async function exampleExpressLesson() {
      log('Example Express level 3');
      await page.setViewportSize({ width: 768, height: 1024 });
      await launch('example-express', 3);
      await settle();
      await layout();
      assert.deepEqual((await state()).board, [null, null, null, null]);
      assert.equal((await state()).rule, null);
      // A free Test with no lesson has no route; an empty Check counts one miss and says so once.
      await tap('testButton');
      await tap('sendButton');
      await settle();
      assert.deepEqual((await state()).reaction, { id: 0, actual: null, required: 'tree' });
      assert.equal((await state()).misses, 0);
      await tap('backButton');
      await check();
      assert.equal((await state()).misses, 1);
      assert.equal((await state()).panel, 'main');
      // Teach color on purpose through the shelf, a slot and a dock: blue circle → tree, yellow circle → house.
      await tap('examplesButton');
      await layout();
      await screenshot('example-express-3-shelf-portrait');
      await tap('shelf', 0);
      assert.deepEqual((await state()).board[0], { id: 0, dock: null });
      assert.equal((await state()).rule, null);
      await layout();
      await tap('docks', 0);
      assert.equal((await state()).rule, 0);
      await tap('examplesButton');
      await tap('shelf', 4);
      await check(); // The yellow circle still waits for a dock: incomplete, one miss, no route.
      assert.equal((await state()).misses, 2);
      assert.equal((await state()).reaction, null);
      await tap('docks', 1);
      assert.deepEqual((await state()).board.slice(0, 2), [
        { id: 0, dock: 'tree' },
        { id: 4, dock: 'house' },
      ]);
      assert.equal((await state()).rule, 0);
      await check();
      assert.equal((await state()).misses, 3);
      assert.deepEqual((await state()).reaction, { id: 3, actual: 'tree', required: 'house' });
      assert.ok((await state()).glow);
      assert.equal((await state()).hints, 0);
      // Relabel, swap and remove by hand: every edit is free and refits.
      await tap('backButton');
      await tap('slots', 1);
      await tap('docks', 0);
      assert.equal((await state()).board[1].dock, 'tree');
      await tap('slots', 1);
      await tap('examplesButton');
      await tap('shelf', 7);
      await tap('docks', 1);
      assert.deepEqual((await state()).board[1], { id: 7, dock: 'house' });
      await tap('slots', 1);
      await tap('toolsButton');
      await layout();
      await tap('removeButton');
      assert.equal((await state()).board[1], null);
      await tap('toolsButton');
      await tap('undoButton');
      await tap('toolsButton');
      await tap('undoButton');
      await tap('toolsButton');
      await tap('undoButton');
      assert.deepEqual((await state()).board[1], { id: 4, dock: 'tree' });
      await tap('toolsButton');
      await tap('undoButton');
      assert.deepEqual((await state()).board[1], { id: 4, dock: 'house' });
      assert.equal((await state()).misses, 3);
      // Show me makes one useful change at a time until the lesson passes, one hint each.
      let hints = 0;
      for (; hints < 5; hints++) {
        await tap('helpButton');
        await settle();
        if ((await state()).hints === hints) break;
      }
      assert.ok(hints >= 1 && hints <= 4, `hints ${hints}`);
      assert.equal((await state()).rule, 2);
      await tap('testButton');
      await tap('nextButton');
      await tap('nextButton');
      await layout();
      await tap('sendButton');
      await settle();
      assert.deepEqual((await state()).reaction, { id: 5, actual: 'tree', required: 'tree' });
      await tap('backButton');
      await layout();
      await screenshot('example-express-3-portrait');
      await check();
      assert.equal((await state()).qualified, true);
      await tap('backButton');
      await tap('checkButton');
      await finished('example-express');
      assert.deepEqual(await history(), [3, hints]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Example Express 3: empty and waiting Checks, a taught color rule failing on the practice tray, relabel/swap/remove/Undo, Show me to a passing lesson, free Test and once-only finish passed in portrait',
      );
    }
    async function exampleExpressLimit() {
      log('Example Express level 4 (grownup)');
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('example-express', 4);
      await settle();
      await layout();
      assert.equal((await state()).selectedLesson, null);
      assert.equal((await state()).rule, null);
      // Blank Check adds one miss.
      await check();
      assert.equal((await state()).misses, 1);
      // Select Lesson 1 (stamp rule), cancel one Test, then run a full free Test.
      await tap('lessonButtons', 0);
      assert.equal((await state()).rule, 4);
      await layout();
      await tap('testButton');
      await page.waitForTimeout(350);
      await tap('sendButton'); // Stop cancels unfinished trace and count.
      assert.deepEqual((await state()).testedCounts, [null, null, null]);
      await tap('testButton');
      await settle();
      assert.equal((await state()).testedCounts[0], 4);
      assert.equal((await state()).misses, 1);
      assert.equal((await state()).hints, 0);
      // Second failed Check (4 of 8) triggers active glow on Lesson 2.
      await check();
      assert.equal((await state()).misses, 2);
      assert.deepEqual((await state()).reaction, { id: 1, actual: 'house', required: 'tree' });
      assert.deepEqual((await state()).glow4, { lesson: 1, check: false });
      // Selecting Lesson 3 (6 of 8) moves glow to Check; Show me at a best lesson is free.
      await tap('lessonButtons', 2);
      assert.equal((await state()).rule, 2);
      assert.deepEqual((await state()).glow4, { lesson: null, check: true });
      await tap('helpButton');
      await settle();
      assert.equal((await state()).hints, 0);
      // Back to Lesson 1: Show me selects Lesson 2 for one hint.
      await tap('lessonButtons', 0);
      assert.deepEqual((await state()).glow4, { lesson: 1, check: false });
      await tap('helpButton');
      await settle();
      assert.equal((await state()).selectedLesson, 1);
      assert.equal((await state()).rule, 0);
      assert.equal((await state()).hints, 1);
      await layout();
      await screenshot('example-express-4-portrait');
      // Lesson 2 passes Check (6 of 8, misses yellow circles); switching to Lesson 3 clears pass; Lesson 3 passes (misses blue squares).
      await check();
      assert.equal((await state()).qualified, true);
      assert.deepEqual((await state()).reaction, { id: 4, actual: 'house', required: 'tree' });
      await tap('lessonButtons', 2);
      assert.equal((await state()).qualified, false);
      await check();
      assert.equal((await state()).qualified, true);
      assert.deepEqual((await state()).reaction, { id: 2, actual: 'house', required: 'tree' });
      await tap('checkButton');
      await finished('example-express');
      assert.deepEqual(await history(), [2, 1]);
      assert.ok(
        await page.evaluate(async () => {
          const { allGames } = await import('/src/content/explore.ts');
          const { GAMES } = await import('/src/games/registry.ts');
          const { LANDS } = await import('/src/content/lands.ts');
          return allGames('grownup', GAMES, LANDS).some((g) => g.id === 'example-express');
        }),
        'example-express is in grownup Explore',
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Example Express 4: blank Check, cancelled/completed free Test, 4-of-8 Check, two-miss glow, free/charged Show me, both 6-of-8 lessons and sticker passed on 390x844 phone',
      );
    }
    async function exampleExpressInspector() {
      log('Example Express level 5 (Sorter Inspector)');
      await page.setViewportSize({ width: 360, height: 640 });
      await launch('example-express', 5);
      await settle();
      await layout();
      const r5 = () =>
        page.evaluate(() => {
          const r = neo.scene.game.round;
          return {
            board: r.board,
            rule: r.rule,
            misses: r.misses,
            hints: r.hints,
            stepTwo: r.stepTwo,
            tested: r.tested.map((t) => t.id),
            practice: [...r.practice].sort(),
            qualified: r.qualified,
          };
        });
      assert.deepEqual((await r5()).board, [{ id: 0, dock: 'tree' }, { id: 6, dock: 'house' }, null]);
      assert.equal((await r5()).rule, 0);
      // An uninformative Test: both cards send the blue circle with a star to the tree; the third slot stays closed.
      await tap('testButton');
      await layout();
      await tap('shelf', 0);
      await settle();
      assert.deepEqual((await r5()).tested, [1]);
      assert.equal((await r5()).stepTwo, false);
      // Show me tests the blue square with a leaf for one hint; the rules disagree, so the third slot opens.
      await tap('helpButton');
      await settle();
      assert.deepEqual((await r5()).tested, [1, 2]);
      assert.equal((await r5()).stepTwo, true);
      assert.equal((await r5()).hints, 1);
      // A parcel still waiting for its dock fails the Check once, shows no routes and keeps the tray fresh.
      await tap('slots', 2);
      await layout();
      await tap('shelf', 3);
      assert.deepEqual((await r5()).board[2], { id: 4, dock: null });
      await check();
      assert.equal((await r5()).misses, 1);
      assert.deepEqual((await r5()).practice, [0, 1, 2, 4, 6]);
      await tap('docks', 0);
      assert.equal((await r5()).rule, 2);
      await layout();
      await screenshot('example-express-5-portrait');
      await check();
      assert.equal((await r5()).qualified, true);
      assert.deepEqual((await r5()).practice, [0, 1, 2, 3, 4, 5, 6, 7]);
      await tap('checkButton');
      await finished('example-express');
      assert.deepEqual(await history(), [1, 1]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Example Express 5: uninformative Test, Show me Test opening the third slot, waiting-dock failed Check, fresh-worded pass and one sticker passed on 360x640 phone',
      );
    }
    const only = process.env.EXAMPLE_ONLY;
    if (only === 'inspector') return exampleExpressInspector();
    if (only === 'limit') return exampleExpressLimit();
    if (only === 'lesson') return exampleExpressLesson();
    if (only !== 'repair') {
      log('Example Express level 1');
      await launch('example-express', 1);
      await settle();
      await layout();
      await tap('checkButton');
      await tap('sendButton'); // Stop abandons an incomplete submission.
      assert.equal((await state()).misses, 0);
      await tap('backButton');
      await check();
      assert.equal((await state()).misses, 1);
      assert.equal((await state()).panel, 'main');
      await tap('slots', 2);
      await tap('docks', 1);
      await tap('slots', 3);
      await tap('docks', 1);
      assert.equal((await state()).rule, 0);
      await tap('testButton');
      await tap('nextButton');
      await tap('sendButton');
      await settle();
      assert.equal((await state()).reaction.actual, 'tree');
      assert.equal((await state()).reaction.required, 'house');
      assert.equal((await state()).misses, 1);
      await tap('backButton');
      await check();
      assert.equal((await state()).misses, 2);
      assert.ok((await state()).glow);
      assert.equal((await state()).hints, 0);
      await tap('backButton');
      await tap('helpButton');
      await tap('sendButton');
      assert.equal((await state()).hints, 0);
      await tap('helpButton');
      await settle();
      assert.equal((await state()).hints, 1);
      assert.equal((await state()).rule, 2);
      await layout();
      await screenshot('example-express-1-landscape');
      await check();
      assert.equal((await state()).qualified, true);
      await tap('backButton');
      await tap('checkButton');
      await finished('example-express');
      assert.deepEqual(await history(), [2, 1]);
      const count = await page.evaluate(() => kit.store.data.stickers.length);
      await page.evaluate(() => neo.scene.game.checkButton.emit('pointerdown', { pointerId: 90 }));
      assert.equal(await page.evaluate(() => kit.store.data.stickers.length), count);
    }
    log('Example Express level 2');
    await launch('example-express', 2);
    await settle();
    assert.deepEqual(
      [(await state()).rule, (await state()).misses, (await state()).hints, (await state()).seen],
      [0, 0, 0, true],
    );
    assert.deepEqual((await state()).reaction, { id: 4, actual: 'house', required: 'tree' });
    await tap('backButton');
    await tap('checkButton');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 91 })));
    assert.equal((await state()).misses, 0);
    await tap('backButton');
    await tap('checkButton');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(400);
    assert.equal((await state()).misses, 0);
    assert.equal((await state()).rule, 0);
    await tap('backButton');
    await check();
    assert.equal((await state()).misses, 1);
    await tap('backButton');
    await tap('helpButton');
    await settle();
    assert.equal((await state()).rule, 2);
    assert.equal((await state()).hints, 1);
    // Undo the supported insertion, then use the promised shelf/slot input for 4→tree.
    await tap('toolsButton');
    await layout();
    await tap('undoButton');
    assert.equal((await state()).rule, 0);
    await tap('examplesButton');
    await layout();
    await tap('shelf', 0);
    await tap('slots', 2);
    assert.equal((await state()).board[2].id, 4);
    assert.equal((await state()).rule, 2);
    await tap('slots', 2);
    await tap('toolsButton');
    await tap('removeButton');
    assert.equal((await state()).rule, 0);
    await tap('toolsButton');
    await tap('undoButton');
    assert.equal((await state()).rule, 2);
    await tap('testButton');
    await layout();
    await tap('sendButton');
    await settle();
    assert.deepEqual((await state()).reaction, { id: 4, actual: 'tree', required: 'tree' });
    assert.equal((await state()).misses, 1);
    await tap('backButton');
    await layout();
    await screenshot('example-express-2-portrait');
    await check();
    assert.equal((await state()).qualified, true);
    await tap('backButton');
    await tap('toolsButton');
    await tap('resetButton');
    assert.equal((await state()).qualified, false);
    assert.equal((await state()).seen, true);
    assert.deepEqual([(await state()).misses, (await state()).hints], [1, 1]);
    await tap('toolsButton');
    await tap('undoButton');
    assert.equal((await state()).qualified, false);
    await check();
    await tap('backButton');
    await tap('checkButton');
    await finished('example-express');
    assert.deepEqual(await history(), [1, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    log('Example Express catalog routes');
    // Actual classic Tinker Lab catalog, age-home path and creature-world Places mapping.
    await page.evaluate(() => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'school';
      kit.store.data.profile.band = 'school';
      neo.go.land('tinker-lab');
    });
    await scene('LandScene');
    await turnToGame('example-express');
    const classicPage = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'example-express').node));
    await scene('GameScene');
    // Leaving during a moving Check must not add a round or verdict.
    await settle();
    await tap('backButton');
    await tap('checkButton');
    const before = await page.evaluate(() => kit.store.stats('example-express').plays);
    await page.evaluate(() => neo.scene.home.press());
    await scene('LandScene');
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => kit.store.stats('example-express').plays), before);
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
        ['school', 'example-express'],
      ),
      "example-express is among Explore's games",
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
      kit.store.entry.startBand = 'school';
      kit.store.data.profile.band = 'school';
      neo.go.explore('places');
    });
    await scene('MapScene');
    await page.evaluate(() => kit.tapOn(neo.scene.lands.find((l) => l.def.id === 'tinker-lab').node));
    await scene('LocationScene');
    await turnToGame('example-express');
    const rootPage = await page.evaluate(() => neo.scene.page);
    await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'example-express').node));
    await scene('GameScene');
    await page.evaluate(() => neo.scene.home.press());
    await scene('LocationScene');
    assert.equal(await page.evaluate(() => neo.scene.page), rootPage);
    log(
      'Example Express 1–2: exact fitted traces, free Test, failed Check/glow/help, cancellation, Undo/reset/removal, once-only reward, portrait targets and classic/root launch-return passed',
    );
    await exampleExpressLesson();
    await exampleExpressLimit();
    await exampleExpressInspector();
  }
  return { exampleExpressPlay };
}
