import assert from 'node:assert/strict';
import { createTestContext } from '../../test-browser.mjs';

export function createSuite({ page, browser, errors, output, log, ready, scene, pickFirst, screenshot }) {
  /**
   * The Arcade (`HOME_ONLY=arcade`, docs/rework/ARCADE.md): Explore's fifth entry opens the grid with the first card's bot
   * playing in the spotlight; a tap spotlights a card, a page turn keeps it, Play launches it with the `{ explore: 'arcade' }`
   * origin, and that origin comes back to the same page and spotlight. The Topics sheet's Music tile filters to Music
   * Mountain's games. U6a (docs/definitions/one-way-to-browse.md): it opens on For me with the page count between the
   * arrows, and a touch phone held upright lays it out on the upright area with no turn prompt. Landscape, Topics,
   * portrait (768 × 1024) and upright-phone (390 × 844) screenshots.
   */
  async function homeArcade() {
    await page.goto(new URL('/', process.env.GAME_URL || 'http://127.0.0.1:5173').href);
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
      kit.store.data.profile.band = 'preschool';
      kit.store.data.world.band = 'preschool';
      kit.store.data.settings.howToCards = false;
      kit.store.save();
      kit.store.flush();
      neo.go.start();
    });
    await pickFirst();
    await scene('HomeScene');
    await page.evaluate(() => neo.go.explore());
    await scene('ExploreScene');
    await page.evaluate(() => kit.tapOn(neo.scene.cards.find((c) => c.entry === 'arcade').node));
    await scene('ArcadeScene');
    const st = () =>
      page.evaluate(() => {
        const s = neo.scene;
        return {
          filter: s.filter,
          count: s.count.visible ? s.count.children[1].text : null,
          page: s.page,
          n: s.list.length,
          cards: s.cards.length,
          spot: s.spotlit?.id ?? null,
          demo: !!s.demo,
          bot: !!s.demo?.hasBot,
        };
      });
    let a = await st();
    assert.ok(a.n > 50 && a.cards >= 4 && a.spot && a.demo && a.bot, JSON.stringify(a));
    assert.equal(a.filter, 'mine', 'the Arcade opens on For me');
    assert.equal(a.count, `1 of ${Math.ceil(a.n / a.cards)}`, 'the page count shows');
    await page.waitForTimeout(4000);
    await screenshot('arcade-landscape');
    await page.evaluate(() => kit.tapOn(neo.scene.cards[2].node));
    await page.waitForTimeout(500);
    const picked = await page.evaluate(() => neo.scene.cards[2].mod.id);
    assert.equal((await st()).spot, picked);
    await page.evaluate(() => kit.tapOn(neo.scene.next));
    await page.waitForTimeout(500);
    a = await st();
    assert.deepEqual([a.page, a.spot], [1, picked], 'a page turn keeps the chosen spotlight');
    assert.ok(a.count?.startsWith('2 of '), JSON.stringify(a));
    await page.evaluate(() => kit.tapOn(neo.scene.play));
    await scene('GameScene');
    const origin = await page.evaluate(() => [neo.scene.mod.id, neo.scene.origin]);
    assert.deepEqual(origin, [picked, { explore: 'arcade', page: 1 }]);
    await page.evaluate((o) => neo.go.explore(o.explore, o.page), origin[1]);
    await scene('ArcadeScene');
    a = await st();
    assert.deepEqual([a.page, a.spot], [1, picked], 'Back comes to the same page and spotlight');
    await page.evaluate(() => kit.tapOn(neo.scene.topics));
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => neo.scene.sheet?.tiles[0].filter), 'mine');
    assert.equal(await page.evaluate(() => neo.scene.sheet?.tiles.length), 14);
    await screenshot('arcade-topics');
    await page.evaluate(() =>
      kit.tapOn(neo.scene.sheet.tiles.find((t) => t.filter === 'music-mountain').node),
    );
    await page.waitForTimeout(500);
    assert.ok(
      await page.evaluate(
        () =>
          neo.scene.sheet === null &&
          neo.scene.filter === 'music-mountain' &&
          neo.scene.list.length > 0 &&
          neo.scene.list.every((g) => g.region === 'music-mountain'),
      ),
    );
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(3000);
    a = await st();
    assert.ok(a.cards >= 4 && a.demo, JSON.stringify(a));
    await screenshot('arcade-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);

    // A touch phone held upright: the Arcade lays out on the upright area, with no turn prompt over it.
    const phone = await createTestContext(browser, {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const p = await phone.newPage();
      p.on('pageerror', (error) => errors.push(error.message));
      await p.goto(new URL('/', process.env.GAME_URL || 'http://127.0.0.1:5173').href);
      await p.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit);
      await p.evaluate(() => {
        kit.store.data.creatures = {
          owned: [{ id: 'pip0', species: 'sprout', name: 'Clover', look: { color: 'pink' }, metAt: 'start' }],
          companion: 'pip0',
        };
        kit.store.data.profile.band = 'preschool';
        kit.store.data.settings.howToCards = false;
        kit.store.save();
        neo.go.explore('arcade');
      });
      await p.waitForFunction(() => neo.scene.constructor.name === 'ArcadeScene' && !neo.switching);
      await p.waitForTimeout(2500);
      const up = await p.evaluate(() => ({
        upright: !!neo.view.upright,
        turning: document.documentElement.classList.contains('turning'),
        cards: neo.scene.cards.length,
        filter: neo.scene.filter,
        count: neo.scene.count.visible,
      }));
      assert.deepEqual(up, { upright: true, turning: false, cards: up.cards, filter: 'mine', count: true });
      assert.ok(up.cards >= 4, JSON.stringify(up));
      await p.screenshot({ path: `${output}/arcade-upright-phone.png` });
      await p.evaluate(() => kit.tapOn(neo.scene.topics));
      await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => neo.scene.sheet?.tiles.length), 14);
      await p.screenshot({ path: `${output}/arcade-upright-topics.png` });
      await p.evaluate(() => kit.tapOn(neo.scene.back));
      await p.waitForTimeout(300);
      await arcadeFind(p);
    } finally {
      await phone.close();
    }
    assert.deepEqual(errors, []);
    log(
      `Arcade: ${a.n} Music games, spotlight bot, pick, page turn, launch with the arcade origin, return, Topics filter, For me first with the page count, both orientations and the upright phone passed`,
    );
  }

  /**
   * Find (D9b, docs/definitions/find-a-game.md) on the upright phone at the school band: the tile, a focused field with
   * no demonstration under the keyboard, a partial name, Done (Back reachable again), a launch, Back to the same query,
   * page and spotlight with the field at rest, no match, and clearing the query. Preschool is never offered Find.
   */
  async function arcadeFind(p) {
    assert.equal(
      await p.evaluate(
        () => neo.scene.sheet === null && neo.scene.find === null && !document.querySelector('.arcade-find'),
      ),
      true,
      'no Find at preschool',
    );
    await p.evaluate(async () => {
      kit.store.data.profile.band = 'school';
      kit.store.save();
      const { forgetArcade } = await import('/src/content/arcade.ts');
      forgetArcade();
      neo.go.explore('arcade');
    });
    await p.waitForFunction(() => neo.scene.constructor.name === 'ArcadeScene' && !neo.switching);
    await p.evaluate(() => kit.tapOn(neo.scene.topics));
    await p.waitForTimeout(400);
    const tiles = await p.evaluate(() => neo.scene.sheet.tiles.map((t) => t.filter));
    assert.equal(tiles[tiles.indexOf('hearts') + 1], 'find', tiles.join());
    await p.evaluate(() => kit.tapOn(neo.scene.sheet.tiles.find((t) => t.filter === 'find').node));
    await p.waitForTimeout(300);
    const f = () =>
      p.evaluate(() => {
        const s = neo.scene;
        const input = document.querySelector('.arcade-find__input');
        return {
          filter: s.filter,
          query: s.query,
          value: input?.value ?? null,
          focused: document.activeElement === input,
          typing: !!s.find?.typing,
          demo: !!s.demo,
          n: s.list.length,
          page: s.page,
          spot: s.spotlit?.id ?? null,
          first: s.cards[0]?.mod.name ?? null,
          pill: s.topics.children[2]?.text,
          empty: s.empty.visible ? s.empty.text : null,
        };
      });
    let x = await f();
    assert.ok(x.filter === 'find' && x.focused && x.typing && !x.demo, JSON.stringify(x));
    await p.locator('.arcade-find__input').pressSequentially('bub', { delay: 40 });
    await p.waitForTimeout(300);
    x = await f();
    assert.ok(x.query === 'bub' && x.n > 0 && x.n < 20 && !x.demo, JSON.stringify(x));
    assert.match(x.first.toLowerCase(), /(^|[^a-z])bub/);
    assert.equal(x.pill, 'Find: "bub"');
    await p.screenshot({ path: `${output}/arcade-find-typing.png` });
    await p.locator('.arcade-find__done').click();
    await p.waitForTimeout(2500);
    x = await f();
    assert.ok(!x.focused && !x.typing && x.value === 'bub', JSON.stringify(x));
    // At rest the field leaves Back, Home and Topics uncovered.
    const free = await p.evaluate(() => {
      return ['back', 'home', 'topics'].every((k) => {
        const g = neo.scene[k].getGlobalPosition();
        return document.elementFromPoint(g.x, g.y)?.tagName === 'CANVAS';
      });
    });
    assert.ok(free, 'Back, Home and Topics are reachable after Done');
    await p.screenshot({ path: `${output}/arcade-find-results.png` });
    const picked = x.spot;
    await p.evaluate(() => kit.tapOn(neo.scene.play));
    await p.waitForFunction(() => neo.scene.constructor.name === 'GameScene' && !neo.switching, null, {
      timeout: 20000,
    });
    assert.equal(
      await p.evaluate(() => document.querySelector('.arcade-find')),
      null,
      'the field leaves with the Arcade',
    );
    const origin = await p.evaluate(() => [neo.scene.mod.id, neo.scene.origin]);
    assert.deepEqual(origin, [picked, { explore: 'arcade', page: 0 }]);
    await p.evaluate((o) => neo.go.explore(o.explore, o.page), origin[1]);
    await p.waitForFunction(() => neo.scene.constructor.name === 'ArcadeScene' && !neo.switching);
    await p.waitForTimeout(300);
    x = await f();
    assert.ok(
      x.filter === 'find' &&
        x.query === 'bub' &&
        x.value === 'bub' &&
        !x.focused &&
        x.spot === picked &&
        x.page === 0,
      `Back comes to the same query, page and spotlight, the keyboard down: ${JSON.stringify(x)}`,
    );
    await p.locator('.arcade-find__input').click();
    await p.locator('.arcade-find__input').pressSequentially('zzq');
    await p.waitForTimeout(200);
    x = await f();
    assert.ok(x.n === 0 && x.empty?.startsWith('No game is called that'), JSON.stringify(x));
    await p.locator('.arcade-find__clear').click();
    await p.waitForTimeout(200);
    x = await f();
    const all = await p.evaluate(async () => {
      const { arcadeList } = await import('/src/content/arcade.ts');
      const { GAMES } = await import('/src/games/registry.ts');
      const { LANDS } = await import('/src/content/lands.ts');
      return arcadeList('all', 'school', GAMES, LANDS, {}).length;
    });
    assert.ok(x.query === '' && x.n === all && x.focused, JSON.stringify(x));
    // Another tile closes the field and keeps no query.
    await p.locator('.arcade-find__done').click();
    await p.evaluate(() => kit.tapOn(neo.scene.topics));
    await p.waitForTimeout(300);
    await p.evaluate(() => kit.tapOn(neo.scene.sheet.tiles.find((t) => t.filter === 'all').node));
    await p.waitForTimeout(300);
    assert.deepEqual(
      await p.evaluate(() => [neo.scene.filter, neo.scene.query, !!document.querySelector('.arcade-find')]),
      ['all', '', false],
    );
    log(
      'Arcade Find: tile at school only, focused field, partial name, Done, launch, Back to the query, no match, clear passed',
    );
  }

  return { homeArcade };
}
