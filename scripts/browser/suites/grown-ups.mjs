import { createTestContext } from '../../test-browser.mjs';
import assert from 'node:assert/strict';

export function createSuite({
  page,
  browser,
  errors,
  islandUrl,
  log,
  ready,
  scene,
  screenshot,
  launch,
  output,
}) {
  /** The grown-ups' gear on "Who's playing?", Esc and the pause sheet in a game, and undoing a reset. */
  async function grownUps() {
    const gear = page.locator('.gear:not(.gear--inline)');
    const holdOn = async (locator, ms) => {
      const box = await locator.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(ms);
      await page.mouse.up();
    };
    const sceneName = () => page.evaluate(() => neo.scene.constructor.name);

    // "Who's playing?": a tap on the gear only hints, a two-second hold opens the page, and typing there must not choose a card.
    await page.evaluate(() => neo.go.start());
    await scene('ChooserScene');
    await gear.waitFor();
    await holdOn(gear, 300);
    assert.equal(await page.locator('.parent').count(), 0, 'a tap opens nothing');
    assert.ok(await gear.evaluate((el) => el.classList.contains('gear--hint')), 'a tap shows the hint');
    await holdOn(gear, 2400);
    await page.locator('.parent').waitFor();
    assert.equal(await page.locator('[data-undo]').isVisible(), false, 'nothing to undo yet');
    await page.locator('#p-name').fill('');
    await page.locator('#p-name').pressSequentially('Cleo');
    assert.equal(await sceneName(), 'ChooserScene', 'typing in the name field does not leave the chooser');
    assert.equal(await page.evaluate(() => kit.store.data.profile.name), 'Cleo');
    // Words that matter (Letter Trails level 18): kept as the level writes them, and the box shows what was kept.
    await page.locator('#p-my-words').fill('mum, NANA biscuit; Grandmother mum 7');
    await page.locator('#p-my-words').blur();
    assert.deepEqual(await page.evaluate(() => kit.store.data.myWords), [
      'Mum',
      'Nana',
      'Biscuit',
      'Grandmot',
    ]);
    assert.equal(await page.locator('#p-my-words').inputValue(), 'Mum, Nana, Biscuit, Grandmot');
    await page.keyboard.press('Escape');
    await scene('ChooserScene');
    assert.equal(await page.locator('.parent').count(), 0, 'Esc closes the page');
    assert.equal(await page.locator('.pause').count(), 0, 'and does not also open the pause sheet');
    // The keyboard works too: hold Enter on the focused gear.
    await gear.focus();
    await page.keyboard.down('Enter');
    await page.waitForTimeout(2400);
    await page.keyboard.up('Enter');
    await page.locator('.parent').waitFor();
    await page.locator('[data-done]').click();
    await scene('ChooserScene');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.pause').count(), 0, 'Esc does nothing on the chooser');

    // In a game, Esc holds the round still; Esc again lets it go.
    await launch('bubble-pop', 1);
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.locator('.pause').waitFor();
    assert.equal(await page.evaluate(() => neo.paused), true);
    const frozen = await page.evaluate(() => neo.scene.seconds);
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => neo.scene.seconds), frozen, 'the round holds still while paused');
    assert.deepEqual(
      await page.locator('.pause button.btn').allTextContents(),
      ['Keep playing', 'Leave'],
      "a child's game whose help follows misses offers no entries of its own, only Leave",
    );
    await screenshot('pause-sheet');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(300);
    await screenshot('pause-sheet-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.pause') && !neo.paused);
    await page.waitForFunction((s) => neo.scene.seconds > s, frozen);

    // A puzzle's own Start again and Show a hint, labelled as the couch labels them: by click, then by a pad (Start opens,
    // the d-pad moves, A presses on release).
    await launch('sudoku-garden', 1);
    await page.waitForFunction(() => neo.scene.game?.puzzle);
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.locator('.pause').waitFor();
    assert.deepEqual(await page.locator('.pause button.btn').allTextContents(), [
      'Keep playing',
      'Start this bed again',
      'Show a hint',
      'Leave',
    ]);
    await screenshot('pause-sheet-actions');
    await page.locator('.pause button.btn', { hasText: 'Show a hint' }).click();
    await page.waitForFunction(
      () => !neo.paused && !document.querySelector('.pause') && neo.scene.game.hints === 1,
    );
    await page.evaluate(() => {
      const g = neo.scene.game,
        i = g.grid.findIndex((d) => !d);
      g.grid[i] = g.puzzle.solution[i];
      window.fakePad = {
        connected: true,
        axes: [0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
      };
      navigator.getGamepads = () => [window.fakePad];
    });
    const padTap = async (i) => {
      await page.evaluate((i) => {
        fakePad.buttons[i].pressed = true;
      }, i);
      await page.waitForTimeout(150);
      await page.evaluate((i) => {
        fakePad.buttons[i].pressed = false;
      }, i);
      await page.waitForTimeout(150);
    };
    const focusedText = () => page.evaluate(() => document.activeElement?.textContent);
    await padTap(9);
    await page.locator('.pause').waitFor();
    await padTap(13);
    await padTap(13);
    assert.equal(await focusedText(), 'Show a hint');
    await padTap(13);
    await padTap(13);
    assert.equal(await focusedText(), 'Keep playing', 'the ring wraps');
    await padTap(12);
    await padTap(12);
    await padTap(12);
    assert.equal(await focusedText(), 'Start this bed again');
    await padTap(0);
    await page.waitForFunction(() => !neo.paused && !document.querySelector('.pause'));
    assert.deepEqual(
      await page.evaluate(() => neo.scene.game.grid),
      await page.evaluate(() => neo.scene.game.puzzle.start),
      "the pad's A started the bed again",
    );
    assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'and a restart is not a hint');
    await page.evaluate(() => {
      delete navigator.getGamepads;
    });
    await launch('bubble-pop', 1);
    await page.waitForTimeout(500);

    // From the pause sheet, holding its gear opens the page; Esc closes that to the island map and does not reopen the sheet.
    await page.keyboard.press('Escape');
    await page.locator('.pause').waitFor();
    await holdOn(page.locator('.pause .gear'), 2400);
    await page.locator('.parent').waitFor();
    assert.equal(await page.locator('.pause').count(), 0, 'the sheet gives way to the page');
    await page.keyboard.press('Escape');
    await scene('HomeScene');
    assert.equal(
      await page.locator('.pause').count(),
      0,
      'the key that closed the page did not reopen the sheet',
    );
    assert.equal(await page.evaluate(() => neo.paused), false);
    assert.equal(await page.evaluate(() => kit.store.data.settings.sessionMinutes), 0, 'no play timer');

    // On the map, which can pause, the Esc that closes the page must not also open the sheet.
    await holdOn(gear, 2400);
    await page.locator('.parent').waitFor();
    // Leaving the map removes a sheet in the same keypress, so only watching for it being added can tell.
    await page.evaluate(() => {
      window.pauseSheetAdded = false;
      new MutationObserver((records) =>
        records.forEach((r) =>
          r.addedNodes.forEach((n) => n.classList?.contains('pause') && (window.pauseSheetAdded = true)),
        ),
      ).observe(document.body, { childList: true });
    });
    await page.keyboard.press('Escape');
    await scene('HomeScene');
    assert.equal(
      await page.evaluate(() => window.pauseSheetAdded),
      false,
      'Esc on the page, from the map, never opens the sheet',
    );
    assert.equal(await page.evaluate(() => neo.paused), false);

    // A reset can be undone, even after the app is closed and reopened.
    const base = await page.evaluate(() => kit.store.data.stickers.length);
    await page.evaluate(() => {
      kit.store.data.stickers.push(
        { game: 'bubble-pop', seed: 1, at: 1 },
        { game: 'duck-pond', seed: 2, at: 2 },
      );
      kit.store.save();
      kit.store.flush();
    });
    await holdOn(gear, 2400);
    await page.locator('.parent').waitFor();
    page.once('dialog', (d) => d.accept());
    await page.locator('[data-reset]').click();
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), 0);
    await page.locator('[data-undo]').waitFor();
    await page.waitForTimeout(700);
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), 0, 'the reset was saved');
    assert.notEqual(await page.evaluate(() => kit.store.undoAt), null, 'the snapshot survived the reload');
    await gear.waitFor();
    await holdOn(gear, 2400);
    await page.locator('.parent').waitFor();
    await page.locator('[data-undo]').click();
    assert.equal(
      await page.evaluate(() => kit.store.data.stickers.length),
      base + 2,
      'undo brought the stickers back',
    );
    await screenshot('parent-undo');
    await page.locator('[data-done]').click();
    await scene('ChooserScene');

    // A finger, not only a mouse: the same hold with real touch events, on the map (once a child is playing, the iPad's only way in).
    const touchContext = await createTestContext(browser, {
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
    });
    try {
      const finger = await touchContext.newPage();
      finger.on('pageerror', (error) => errors.push(error.message));
      await finger.goto(islandUrl(process.env.GAME_URL || 'http://127.0.0.1:5173'));
      await finger.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit);
      await finger.evaluate(() => {
        kit.store.data.creatures = {
          owned: [{ id: 'pip0', species: 'sprout', name: 'Clover', look: { color: 'pink' }, metAt: 'start' }],
          companion: 'pip0',
        };
        kit.store.data.settings.howToCards = false;
        neo.go.hub();
      });
      await finger.waitForFunction(() => neo.scene.constructor.name === 'HomeScene' && !neo.switching);
      await finger.waitForTimeout(500);
      const cdp = await touchContext.newCDPSession(finger);
      const box = await finger.locator('.gear').boundingBox();
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      const touch = async (ms) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
        await finger.waitForTimeout(ms);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      await touch(300);
      assert.equal(await finger.locator('.parent').count(), 0, 'a short touch opens nothing');
      assert.ok(
        await finger.locator('.gear').evaluate((el) => el.classList.contains('gear--hint')),
        'a short touch shows the hint',
      );
      await touch(2400);
      await finger.locator('.parent').waitFor({ timeout: 3000 });
    } finally {
      await touchContext.close();
    }

    // U8a: at the root, held upright on a phone, the page says nothing about the map, and This week opens on what she
    // played, with every game folded behind a search; pinning one from the fold lists it first.
    const wide = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('/', islandUrl(process.env.GAME_URL || 'http://127.0.0.1:5173')).href);
    await page.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit && neo.creatureWorld);
    await page.evaluate(() => neo.go.start());
    await scene('ChooserScene');
    await gear.waitFor();
    await holdOn(gear, 2400);
    await page.locator('.parent').waitFor();
    const words = await page.locator('.parent').innerText();
    for (const word of [
      'home spot',
      'Home spot',
      'picnic',
      'signpost',
      'Windy',
      'Meet everyone',
      'island map',
    ])
      assert.ok(!words.includes(word), `the root's page does not say "${word}"`);
    assert.equal(await page.locator('#p-layout').count(), 0, 'no home spot layout at the root');
    assert.equal(
      await page.locator('[data-week-every]').evaluate((d) => d.open),
      false,
      'every game starts folded',
    );
    await screenshot('parent-root-upright');
    const pick = await page.evaluate(() => {
      const first = new Set(
        [...document.querySelectorAll('[data-week-played] [data-pin]')].map((s) => s.dataset.pin),
      );
      const sel = [...document.querySelectorAll('[data-week-all] [data-pin]')].find(
        (s) => !first.has(s.dataset.pin),
      );
      return { id: sel.dataset.pin, name: sel.closest('tr').dataset.name };
    });
    await page.locator('[data-week-every] summary').click();
    await page.locator('#p-search').fill(pick.name.slice(1, 7).toUpperCase());
    assert.ok(
      await page.locator(`[data-week-all] tr[data-game="${pick.id}"]`).isVisible(),
      'the search finds the game mid-word, in any case',
    );
    assert.ok(
      (await page.locator('[data-week-all] tr[data-name]:visible').count()) <
        (await page.locator('[data-week-all] tr[data-name]').count()),
      'and hides the rest',
    );
    await page.locator(`[data-week-all] [data-pin="${pick.id}"]`).selectOption({ index: 1 });
    await page.locator(`[data-week-played] [data-pin="${pick.id}"]`).waitFor();
    assert.equal(
      await page.locator('[data-week-every]').evaluate((d) => d.open),
      true,
      'the fold stays open',
    );
    assert.equal(
      await page.locator('#p-search').inputValue(),
      pick.name.slice(1, 7).toUpperCase(),
      'and keeps the search',
    );
    await page.locator('[data-week-played]').scrollIntoViewIfNeeded();
    await screenshot('parent-root-week');
    await page.locator(`[data-week-played] [data-pin="${pick.id}"]`).selectOption('');
    assert.equal(await page.evaluate((id) => kit.store.stats(id).pinned, pick.id), null, 'the pin is undone');
    await page.locator('[data-done]').click();
    await scene('ChooserScene');
    await page.setViewportSize(wide);
    assert.deepEqual(errors, []);
    log(
      "The grown-ups' gear (tap, mouse hold, Enter hold, touch tap and hold), Esc and the pause sheet, no play timer, undoing a reset after a reload, and the root's page upright (no map words, This week folded with a search and a pin from the fold) passed",
    );
  }

  /**
   * The At-home card on the grown-ups' page, at a fresh lap profile and a school one, upright on a phone: three ideas,
   * the kit line, nothing to press, no "Off-screen idea" left, no sideways scroll.
   */
  async function atHome() {
    const gear = page.locator('.gear:not(.gear--inline)');
    const wide = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => neo.go.start());
    await scene('ChooserScene');
    await gear.waitFor();
    const box = await gear.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(2400);
    await page.mouse.up();
    await page.locator('.parent').waitFor();
    const read = () =>
      page.evaluate(() => {
        const card = document.querySelector('[data-at-home]');
        const ideas = [...card.querySelectorAll('[data-at-home-idea]')];
        return {
          ids: ideas.map((i) => i.dataset.atHomeIdea),
          labels: ideas.map((i) => [...i.querySelectorAll('strong')].map((s) => s.textContent)),
          kit: card.querySelector('[data-at-home-kit]')?.textContent ?? null,
          pressable: card.querySelectorAll('input, button, a, details, select').length,
          text: card.innerText,
          page: document.querySelector('.parent').innerText,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          panelSideways: (() => {
            const p = document.querySelector('.parent');
            return p.scrollWidth - p.clientWidth;
          })(),
        };
      });
    const setBand = async (band) => {
      await page.locator(`[data-band="${band}"]`).click();
      await page.waitForFunction((band) => kit.store.data.profile.band === band, band);
    };

    await setBand('lap');
    const lap = await read();
    assert.deepEqual(
      lap.ids,
      ['bounce-back', 'jelly-drums', 'peekaboo-barn'],
      'the lap starters, one land each',
    );
    for (const l of lap.labels) assert.deepEqual(l, ['Try:', 'Notice:', 'Say:'], 'each starter is complete');
    assert.equal(
      lap.kit,
      'Things from around the house: a large soft ball, pots and pans, a teddy or other soft toy, a blanket.',
    );
    assert.equal(lap.pressable, 0, 'nothing to press in the section');
    assert.equal(await page.locator('[data-puzzle-page]').count(), 0, 'no puzzle page card at lap');
    assert.ok(!lap.page.includes('Off-screen idea'), 'the old lines are gone');
    assert.ok(lap.text.includes('Nothing here is tracked, counted or due.'));
    assert.ok(
      lap.text.includes('From Jelly Drums.'),
      'a starter says where it comes from, not that it was played',
    );
    assert.ok(lap.sideways <= 0 && lap.panelSideways <= 0, 'no sideways scroll at 390 wide');
    await page.locator('[data-at-home]').scrollIntoViewIfNeeded();
    await screenshot('parent-at-home-lap');

    await setBand('school');
    const school = await read();
    assert.deepEqual(school.ids, ['bounce-back', 'jelly-drums', 'pixel-pictures'], 'the school starters');
    assert.ok(school.text.includes('What makes you think so?'), "school takes the band's own Say");
    assert.ok(school.sideways <= 0 && school.panelSideways <= 0, 'no sideways scroll at school either');
    assert.deepEqual(
      await page.locator('[data-puzzle-idea]').evaluateAll((els) => els.map((e) => e.dataset.puzzleIdea)),
      ['i-spy', 'domino-dots', 'maze', 'word-ladder'],
      'the puzzle page card at school (PP8)',
    );
    await page.locator('[data-at-home]').scrollIntoViewIfNeeded();
    await screenshot('parent-at-home-school');

    await setBand('grownup');
    const grown = await read();
    assert.equal(grown.ids.length, 3);
    for (const l of grown.labels) assert.deepEqual(l, ['Try:'], 'a grown-up profile gets Try lines only');
    assert.equal(grown.kit, null, 'and no kit line');

    await page.locator('[data-done]').click();
    await scene('ChooserScene');
    await page.setViewportSize(wide);
    assert.deepEqual(errors, []);
    log(
      'The At-home card passed: three complete starters and the kit line at a fresh lap profile, the school starters with their own wording, Try lines only for a grown-up profile, nothing to press, no "Off-screen idea" text and no sideways scroll at 390 wide',
    );
  }

  async function talkCards() {
    const context = await createTestContext(browser, { viewport: { width: 390, height: 844 } });
    try {
      const phone = await context.newPage();
      phone.on('pageerror', (error) => errors.push(error.message));
      await phone.goto(new URL('/', islandUrl(process.env.GAME_URL || 'http://127.0.0.1:5173')).href);
      await phone.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit);
      await phone.evaluate(() => neo.go.start());
      await phone.waitForFunction(() => neo.scene.constructor.name === 'ChooserScene' && !neo.switching);

      const gear = phone.locator('.gear:not(.gear--inline)');
      const open = async () => {
        await gear.focus();
        await phone.keyboard.down('Enter');
        await phone.waitForTimeout(2400);
        await phone.keyboard.up('Enter');
        await phone.locator('.parent').waitFor();
      };
      const section = phone.locator('[data-at-home]');
      const block = section.locator('[data-talk-cards]');
      await open();
      await phone.locator('[data-band="prek"]').click();
      await phone.waitForFunction(() => kit.store.data.profile.band === 'prek');
      assert.equal(await block.count(), 0, 'no conversation block on a fresh pre-K profile');
      await phone.locator('[data-done]').click();
      await phone.evaluate(() =>
        kit.store.recordRound(
          'notice-board',
          { at: Date.now(), level: 1, misses: 0, hints: 0, seconds: 15 },
          { min: 1, max: 1 },
        ),
      );
      await open();
      const cards = block.locator('[data-talk-card]');
      assert.deepEqual(await cards.evaluateAll((items) => items.map((item) => item.dataset.talkCard)), [
        'notice-board',
      ]);
      assert.match(await block.innerText(), /Something to talk about\s+Who made this\?/);
      assert.match(await block.innerText(), /From Notice Board\. The three questions/);
      assert.equal(await section.locator('input, button, a, details, select').count(), 0);
      for (const locator of [phone.locator('html'), phone.locator('.parent'), block]) {
        assert.ok(await locator.evaluate((element) => element.scrollWidth <= element.clientWidth));
      }
      await block.scrollIntoViewIfNeeded();
      await phone.screenshot({ path: `${output}/parent-talk-cards.png` });

      await phone.locator('.parent [data-band="school"]').click();
      await phone.waitForFunction(() => kit.store.data.profile.band === 'school');
      await phone.locator('[data-done]').click();
      await phone.evaluate(() =>
        kit.store.recordRound(
          'ribbon-workshop',
          { at: Date.now() + 1000, level: 1, misses: 0, hints: 0, seconds: 15 },
          { min: 1, max: 5 },
        ),
      );
      await open();
      const ribbonCard = block.locator('[data-talk-card="ribbon-workshop"]');
      assert.equal(await ribbonCard.count(), 1, 'Ribbon Workshop talk card shown on school profile');
      assert.match(await ribbonCard.innerText(), /One whole, many ways/);
      assert.match(await ribbonCard.innerText(), /Look at the two ribbons together/);
      assert.match(await ribbonCard.innerText(), /Then point to one small piece/);
      assert.match(await ribbonCard.innerText(), /Let .* explain it their way first/);
      assert.match(await ribbonCard.innerText(), /From Ribbon Workshop\. Asking what counts as the whole/);
      assert.equal(await ribbonCard.locator('svg.parent__diagram').count(), 1);
      assert.equal(await section.locator('input, button, a, details, select').count(), 0);
      for (const locator of [phone.locator('html'), phone.locator('.parent'), block]) {
        assert.ok(await locator.evaluate((element) => element.scrollWidth <= element.clientWidth));
      }
      await ribbonCard.scrollIntoViewIfNeeded();
      await phone.screenshot({ path: `${output}/parent-talk-cards-ribbon.png` });

      await phone.locator('[data-done]').click();
      await phone.evaluate(() =>
        kit.store.recordRound(
          'orchard-rows',
          { at: Date.now() + 2000, level: 4, misses: 0, hints: 0, seconds: 20 },
          { min: 1, max: 9 },
        ),
      );
      await open();
      const orchardCard = block.locator('[data-talk-card="orchard-rows"]');
      assert.equal(await orchardCard.count(), 1, 'Orchard Rows grouping card shown on school profile');
      assert.match(await orchardCard.innerText(), /Two ways to count/);
      assert.match(await orchardCard.innerText(), /Put twelve spoons on the table/);
      assert.match(await orchardCard.innerText(), /Next, try making five equal rows/);
      assert.match(await orchardCard.innerText(), /With a bigger shape, lay a pencil across/);
      assert.match(await orchardCard.innerText(), /From Orchard Rows\./);
      assert.equal(await section.locator('input, button, a, details, select').count(), 0);
      for (const locator of [phone.locator('html'), phone.locator('.parent'), block]) {
        assert.ok(await locator.evaluate((element) => element.scrollWidth <= element.clientWidth));
      }
      await orchardCard.scrollIntoViewIfNeeded();
      await phone.screenshot({ path: `${output}/parent-talk-cards-orchard.png` });
      assert.deepEqual(errors, []);
      log(
        'Conversation cards passed at 390 wide: fresh pre-K profile, Notice Board round, Ribbon Workshop diagram card and Orchard Rows grouping card on school profile',
      );
    } finally {
      await context.close();
    }
  }

  return { grownUps, atHome, talkCards };
}
