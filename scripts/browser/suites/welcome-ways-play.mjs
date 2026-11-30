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
  async function welcomeWaysPlay() {
    const scope = process.env.WELCOME_ONLY ?? 'all';
    assert.ok(
      ['all', 'play', 'routes', 'deep', 'plaza'].includes(scope),
      'WELCOME_ONLY must be all, play, routes, deep or plaza',
    );
    const tap = async (kind) => {
      await page.evaluate((kind) => kit.tapOn(neo.scene.game[kind]), kind);
      await page.waitForTimeout(200);
    };
    const place = async (part, socket, drag = false) => {
      await page.evaluate(
        async ({ part, socket, drag }) => {
          const g = neo.scene.game;
          if (drag) await kit.dragTo(g.trays.get(part), g.slots[socket].getGlobalPosition());
          else kit.tapOn(g.trays.get(part));
        },
        { part, socket, drag },
      );
      if (!drag) {
        await page.waitForTimeout(200);
        await page.evaluate((socket) => kit.tapOn(neo.scene.game.slots[socket]), socket);
      }
      await page.waitForTimeout(300);
    };
    const settle = async () => {
      await page.waitForTimeout(200);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 20000 });
      await page.waitForTimeout(200);
    };
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return { design: g.round.design, hints: g.round.hints, misses: g.round.misses, stop: g.stopSocket };
      });
    if (scope === 'all' || scope === 'play') {
      await launch('welcome-ways', 1);
      await place('gentle', 0, true);
      assert.deepEqual((await state()).design.rises, ['gentle']);
      await screenshot('welcome-ways-1-landscape');
      await tap('tryButton');
      await finished('welcome-ways');
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('welcome-ways').history.at(-1);
          return [r.misses, r.hints];
        }),
        [0, 0],
      );
      await launch('welcome-ways', 3);
      await place('step', 0);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).stop, 0);
      assert.equal(await page.evaluate(() => neo.scene.game.tries), 1);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).hints, 1);
      await tap('hintButton');
      assert.equal((await state()).hints, 1);
      await place('gentle', 0);
      await tap('tryButton');
      await finished('welcome-ways');
      await launch('welcome-ways', 4);
      // Native cancellation must leave the original empty socket unchanged.
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const pad = g.trays.get('gentle');
        const p = pad.getGlobalPosition();
        const canvas = document.querySelector('canvas');
        const rect = canvas.getBoundingClientRect();
        const at = {
          clientX: rect.left + p.x * neo.view.scale,
          clientY: rect.top + p.y * neo.view.scale,
          pointerId: 71,
          pointerType: 'touch',
          bubbles: true,
        };
        canvas.dispatchEvent(new PointerEvent('pointerdown', at));
        window.dispatchEvent(new PointerEvent('pointercancel', at));
      });
      await page.waitForTimeout(600);
      assert.deepEqual((await state()).design.rises, [null, null]);
      await place('gentle', 0, true);
      await place('gentle', 1);
      await tap('tryButton');
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(700);
      await settle();
      assert.equal((await state()).stop, 2);
      assert.equal((await state()).misses, 0);
      await tap('hintButton');
      await tap('hintButton');
      assert.equal((await state()).hints, 1);
      await screenshot('welcome-ways-4-portrait');
      // Remove + undo is board-only and retains the help accounting.
      await page.evaluate(() => kit.tapOn(neo.scene.game.slots[0]));
      await page.waitForTimeout(180);
      await tap('removeButton');
      assert.equal((await state()).design.rises[0], null);
      await tap('undoButton');
      assert.equal((await state()).design.rises[0], 'gentle');
      assert.equal((await state()).hints, 1);
      await place('wide', 2);
      await tap('tryButton');
      await finished('welcome-ways');
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('welcome-ways').history.at(-1);
          return [r.misses, r.hints];
        }),
        [0, 1],
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Welcome Ways play: first/last, stop reasons, free Try/help, cancel, resize, undo and supported finish passed',
      );
    }
    if (scope === 'all' || scope === 'deep') {
      const history = () =>
        page.evaluate(() => {
          const r = kit.store.stats('welcome-ways').history.at(-1);
          return [r.misses, r.hints];
        });
      // Level 5: Bear stops at the small landing; a repeated stop offers one hint; the big landing finishes.
      await launch('welcome-ways', 5);
      await place('gentle', 0, true);
      await place('gentle', 2);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).stop, 1);
      await screenshot('welcome-ways-5-landscape');
      await tap('tryButton');
      await settle();
      assert.equal((await state()).hints, 1);
      await place('big', 1);
      await tap('tryButton');
      await finished('welcome-ways');
      assert.deepEqual(await history(), [0, 1]);
      // Level 6: rails on both sides stop Duck; a perch on the far side finishes.
      await launch('welcome-ways', 6);
      await place('gentle', 0);
      await place('gentle', 1);
      await place('rail', 3);
      await place('rail', 4);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).stop, 4);
      await screenshot('welcome-ways-6-landscape');
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(700);
      await screenshot('welcome-ways-6-portrait');
      await place('perch', 4);
      await tap('tryButton');
      await finished('welcome-ways');
      assert.deepEqual(await history(), [0, 0]);
      await page.setViewportSize({ width: 1024, height: 768 });
      // Level 7: the start stops Roly; ramps then stop Teeter at the empty far side; a rail there keeps Duck's perch.
      await launch('welcome-ways', 7);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).stop, 0);
      await place('gentle', 0);
      await place('gentle', 1);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).stop, 4);
      await place('rail', 4);
      await tap('tryButton');
      await finished('welcome-ways');
      assert.deepEqual(await history(), [0, 0]);
      log(
        'Welcome Ways 5–7: Bear at the small landing, Duck under two rails, Teeter on two ramps, one hint, supported finishes passed',
      );
    }
    if (scope === 'all' || scope === 'routes') {
      await page.evaluate(() => {
        kit.store.entry.birth = null;
        kit.store.entry.startBand = 'prek';
        kit.store.data.profile.band = 'prek';
      });
      // Classic land/page origin and age-home path.
      await page.evaluate(() => neo.go.land('tinker-lab'));
      await scene('LandScene');
      await turnToGame('welcome-ways');
      const classicPage = await page.evaluate(() => neo.scene.page);
      await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'welcome-ways').node));
      await scene('GameScene');
      assert.equal(await page.evaluate(() => neo.scene.mod.id), 'welcome-ways');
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
          ['prek', 'welcome-ways'],
        ),
        "welcome-ways is among Explore's games",
      );
      // Rework Places uses the same Tinker Lab catalog and preserves its origin.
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
      await page.evaluate(() => kit.tapOn(neo.scene.lands.find((l) => l.def.id === 'tinker-lab').node));
      await scene('LocationScene');
      await turnToGame('welcome-ways');
      const rootPage = await page.evaluate(() => neo.scene.page);
      await page.evaluate(() => kit.tapOn(neo.scene.showing.find((m) => m.mod.id === 'welcome-ways').node));
      await scene('GameScene');
      assert.equal(await page.evaluate(() => neo.scene.mod.id), 'welcome-ways');
      await page.evaluate(() => neo.scene.home.press());
      await scene('LocationScene');
      assert.equal(await page.evaluate(() => neo.scene.page), rootPage);
      log(
        'Welcome Ways routes: classic land/page, age-home path, root Places/Tinker Lab and return origins passed',
      );
    }
    if (scope === 'all' || scope === 'plaza') {
      // Level 8, the plaza: ramps everywhere is over the pile, a small landing stops Bear, the hint saves planks.
      await launch('welcome-ways', 8);
      await screenshot('welcome-ways-8-start');
      for (const socket of [0, 1, 3, 4]) await place('gentle', socket);
      await place('small', 2);
      await tap('tryButton');
      await settle();
      let s = await state();
      assert.equal(s.stop, 2, 'a small landing stops Bear');
      await place('big', 2);
      await tap('tryButton');
      await settle();
      s = await state();
      assert.equal(s.stop, -1, 'ramps everywhere is over the pile');
      await screenshot('welcome-ways-8-over-pile');
      await tap('tryButton');
      await settle();
      const hint = await page.evaluate(() => neo.scene.game.suggestion);
      assert.deepEqual(
        hint,
        { socket: 4, part: 'step' },
        'two over-pile Tries suggest the step to the bandstand',
      );
      assert.equal((await state()).hints, 1);
      await place('step', 4);
      await tap('tryButton');
      await finished('welcome-ways');
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('welcome-ways').history.at(-1);
          return [r.level, r.misses, r.hints];
        }),
        [8, 0, 1],
      );
      log(
        'Welcome Ways plaza: small landing stop, over-pile stop, plank-saving hint and supported finish passed',
      );
      // Level 9, Plaza Cases: whichever case the seed picks, the naive design is over the pile, two over-pile Tries
      // suggest a plank-saving change, and following Show me (taking parts out with Out) reaches the finish.
      await launch('welcome-ways', 9, 'Mia', 'grownup');
      const plaza = await page.evaluate(() => {
        const p = neo.scene.game.plan;
        return { case: p.case, choices: p.choices, budget: p.budget };
      });
      await screenshot(`welcome-ways-9-${plaza.case}-start`);
      const side = plaza.choices.includes('perch') ? 'perch' : 'rail';
      for (const socket of [0, 1, 3, 4]) await place('gentle', socket);
      await place('big', 2);
      await place('rail', 7);
      await place(side, 8);
      await tap('tryButton');
      await settle();
      assert.equal((await state()).stop, -1, 'the naive design is over the pile');
      await tap('tryButton');
      await settle();
      const before = await page.evaluate(() => neo.scene.game.suggestion);
      assert.ok(before, 'two over-pile Tries suggest a change');
      assert.equal((await state()).hints, 1);
      for (let n = 0; n < 10; n++) {
        const s = await page.evaluate(() => {
          const g = neo.scene.game;
          g.askForHint();
          return g.suggestion;
        });
        if (!s) break;
        if (s.part) await place(s.part, s.socket);
        else {
          await page.evaluate((socket) => kit.tapOn(neo.scene.game.slots[socket]), s.socket);
          await page.waitForTimeout(200);
          await tap('removeButton');
        }
      }
      await screenshot(`welcome-ways-9-${plaza.case}-built`);
      await tap('tryButton');
      await finished('welcome-ways');
      const [level, misses] = await page.evaluate(() => {
        const r = kit.store.stats('welcome-ways').history.at(-1);
        return [r.level, r.misses];
      });
      assert.deepEqual([level, misses], [9, 0]);
      log(
        `Welcome Ways Plaza Cases (${plaza.case}): over-pile stop, Show me with take-outs and finish passed`,
      );
    }
  }
  return { welcomeWaysPlay };
}
