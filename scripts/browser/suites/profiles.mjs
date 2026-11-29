import assert from 'node:assert/strict';
import { selectValue } from '../selection.mjs';

export function createSuite({ page, errors, log, ready, scene, pickFirst, tap, screenshot }) {
  /**
   * D8's starting view (`PROFILES_ONLY=start-view`), at the root on a tablet-sized screen and then at classic/: a player
   * set to Today's six taps their card and gets the six, whose Back is Home (the map at classic/); a second player on the
   * default gets Home (the map). The Opens with row on the grown-ups' page saves it.
   */
  async function startView() {
    const base = process.env.GAME_URL || 'http://127.0.0.1:5173';
    for (const [path, explore] of [
      // `classic/` (the map) retired at RW08's cutover, 2026-11-28.
      ['/', 'HomeScene'],
    ]) {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto(new URL(path, base).href);
      await ready();
      await scene('ChooserScene');
      // Two players with a friend each: Mia set to Today's six on the grown-ups' page, Sam left on the default.
      const ids = await page.evaluate(async () => {
        const friend = (name) => ({
          owned: [{ id: 'pip0', species: 'sprout', name, look: { color: 'pink' }, metAt: 'start' }],
          companion: 'pip0',
        });
        const store = kit.store;
        if (store.profiles.length < 2) store.addProfile();
        const [a, b] = store.profiles.map((p) => p.id);
        for (const [id, name] of [
          [b, 'Sam'],
          [a, 'Mia'],
        ]) {
          await store.switchTo(id);
          store.data.profile.name = name;
          store.data.creatures = friend(name === 'Mia' ? 'Clover' : 'Pip');
          store.data.settings.howToCards = false;
          store.data.settings.startView = 'explore';
          store.save();
        }
        store.flush();
        neo.go.start();
        return [a, b];
      });
      await scene('ChooserScene');
      const box = await page.locator('.gear:not(.gear--inline)').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(2400);
      await page.mouse.up();
      await page.locator('.parent').waitFor();
      await page.selectOption('#p-who', ids[0]);
      await page.locator('#p-who:not([disabled])').waitFor();
      const labels = await page.locator('#p-start option').allInnerTexts();
      assert.deepEqual(
        labels,
        [path === '/' ? 'Home' : 'The map', "Today's six"],
        `Opens with options at ${path}`,
      );
      await page.selectOption('#p-start', 'six');
      assert.equal(
        await page.evaluate((id) => kit.store.peek(id).then((d) => d.settings.startView), ids[0]),
        'six',
        'the row saves the player it is pointed at',
      );
      await page.locator('[data-done]').click();
      await scene('ChooserScene');
      const card = (name) =>
        page.locator('.chooser__card', { hasText: name }).locator('.chooser__play').click();
      await card('Mia');
      await scene('DailyScene');
      await screenshot(`start-view-six${path === '/' ? '-root' : '-classic'}`);
      await tap('neo.scene.back');
      await scene(explore);
      // Back from the six is the ordinary hub, which stays Home: the setting changed the chooser's exit only.
      await page.evaluate(() => neo.go.start());
      await scene('ChooserScene');
      await card('Sam');
      await scene(explore);
      assert.equal(await page.evaluate(() => kit.store.data.settings.startView), 'explore');
    }
    // `?daily` with Today's six chosen: the six once, and their Back is Home, not the six again.
    await page.goto(new URL('/?daily', base).href);
    await ready();
    await scene('ChooserScene');
    await page.locator('.chooser__card', { hasText: 'Mia' }).locator('.chooser__play').click();
    await scene('DailyScene');
    await tap('neo.scene.back');
    await scene('HomeScene');
    assert.deepEqual(errors, []);
    log(
      "Profiles start view: Opens with saved per player at the root and classic/; Today's six from the card, Back to Home or the map; a second player on the default opens Home or the map; ?daily does not loop",
    );
  }

  /** "Who's playing?": a new device, add-a-player, the three ways in, the grown-ups' page per player, remove, and a backup of everyone. */
  async function profiles() {
    const idb = (fn, arg) =>
      page.evaluate(
        async ([src, arg]) => {
          const m = await import('/node_modules/.vite/deps/idb-keyval.js');
          return Function('m', 'arg', `return (${src})(m, arg)`)(m, arg);
        },
        [fn.toString(), arg],
      );
    /** Couch play ignores a press in its first 0.35 s (`age`), which slow headless frames stretch: wait it out, then leave. */
    const backToStart = async () => {
      await page.waitForFunction(
        () => neo.scene.constructor.name === 'CouchScene' && neo.scene.age >= 0.35,
        null,
        {
          timeout: 15000,
        },
      );
      await page.getByRole('button', { name: 'Back to start', exact: true }).click();
    };
    const cards = (n) =>
      page.waitForFunction(
        (n) =>
          neo.scene.constructor.name === 'ChooserScene' &&
          !neo.switching &&
          document.querySelectorAll('.chooser__card').length === n,
        n,
      );
    const names = () => page.locator('.chooser__name').allInnerTexts();
    // Closing the page rebuilds the chooser a moment later, so wait for the names to be the new ones, not for any chooser.
    const shows = (list) =>
      page.waitForFunction(
        (list) =>
          neo.scene.constructor.name === 'ChooserScene' &&
          !neo.switching &&
          JSON.stringify([...document.querySelectorAll('.chooser__name')].map((e) => e.textContent)) ===
            JSON.stringify(list),
        list,
      );
    const storeNow = () =>
      page.evaluate(() => ({
        name: kit.store.data.profile.name,
        band: kit.store.data.profile.band,
        id: kit.store.activeId,
        n: kit.store.profiles.length,
      }));
    const addPlayer = async (name, month, year) => {
      await page.locator('.chooser__add').click();
      await page.fill('#add-name', name);
      await page.selectOption('#add-month', String(month));
      await page.fill('#add-year', String(year));
      await page.locator('.parent button[type=submit]').click();
    };
    const openGrownUps = async () => {
      const box = await page.locator('.gear:not(.gear--inline)').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(2400);
      await page.mouse.up();
      await page.locator('.parent').waitFor();
      await page.locator('#p-who option').first().waitFor({ state: 'attached' });
    };
    const hatched = (color) =>
      page.evaluate((color) => {
        kit.store.data.creatures = {
          owned: [{ id: 'pip0', species: 'sprout', name: 'Pip', look: { color }, metAt: 'start' }],
          companion: 'pip0',
        };
        kit.store.data.settings.howToCards = false;
        kit.store.save();
        neo.go.start();
      }, color);

    // A device with nothing on it shows only "Add a player".
    // A save still waiting to be written would otherwise land again after the wipe.
    await page.evaluate(() => kit.store.flush());
    await page.waitForTimeout(400);
    await idb(async (m) => {
      for (const k of await m.keys()) await m.del(k);
    });
    await page.reload();
    await ready();
    await scene('ChooserScene');
    await page.locator('.chooser__add').waitFor();
    assert.equal(await page.locator('.chooser__card').count(), 0, 'a new device hides its blank profile');
    await screenshot('chooser-fresh');

    // The form wants a birth the clock allows; the name is optional.
    await page.locator('.chooser__add').click();
    await page.locator('.parent button[type=submit]').click();
    assert.match(await page.locator('[data-problem]').innerText(), /tap an age/i, 'no birth');
    await page.selectOption('#add-month', '1');
    await page.fill('#add-year', String(new Date().getFullYear() + 1));
    await page.locator('.parent button[type=submit]').click();
    assert.match(
      await page.locator('[data-problem]').innerText(),
      /not happened/i,
      'a birth that has not happened',
    );
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.parent').count(), 0, 'Esc closes the form');

    // Add fills the blank first profile (so the first person stays at neo.save) and goes to the egg.
    const firstId = await page.evaluate(() => kit.store.activeId);
    await addPlayer('Mia', 1, new Date().getFullYear() - 1);
    await scene('HatchScene');
    assert.deepEqual(
      await storeNow(),
      { name: 'Mia', band: 'lap', id: firstId, n: 1 },
      'Add filled the blank profile',
    );
    assert.equal(
      await page.evaluate(() => kit.store.profiles[0].legacy),
      true,
      'the first person is still neo.save',
    );
    assert.equal(await page.evaluate(() => neo.scene.step), 'egg', 'a one-year-old hatches an egg');
    await hatched('pink');
    await cards(1);
    assert.deepEqual(await names(), ['Mia']);

    // A tap opens Home as that person, at their age.
    await pickFirst();
    await scene('HomeScene');
    assert.equal(await page.evaluate(() => kit.store.data.profile.band), 'lap');

    // The map's "Who's playing?" button is the way back.
    await page.evaluate(() => neo.go.hub());
    await scene('HomeScene');
    await page.waitForTimeout(800);
    await page.evaluate(() => kit.tapOn(neo.scene.who));
    await cards(1);

    // A click with no `detail` (Enter, a screen reader) opens the island too: no card leads to couch play.
    await page.evaluate(() =>
      document
        .querySelector('.chooser__play')
        .dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })),
    );
    await scene('HomeScene');
    await page.evaluate(() => neo.go.start());
    await cards(1);

    // Someone old enough chooses a friend with no egg, and starts at the top band.
    await addPlayer('Robert', 3, 1980);
    await scene('HatchScene');
    assert.equal(await page.evaluate(() => neo.scene.step), 'color', 'from 13 there is no egg');
    assert.deepEqual(await storeNow().then((s) => [s.name, s.band, s.n]), ['Robert', 'grownup', 2]);
    const robertId = await page.evaluate(() => kit.store.activeId);
    assert.equal(
      await page.evaluate(async (id) => (await kit.store.peek(id)).profile.name, firstId),
      'Mia',
      "Mia's save is untouched",
    );
    await hatched('blue');
    await cards(2);
    assert.deepEqual(await names(), ['Mia', 'Robert']);
    await screenshot('chooser-two');

    // Enter on the focused card opens the island as that person, like a tap. The active player's card starts focused.
    await page.waitForTimeout(500);
    assert.equal(
      await page.evaluate(() => document.activeElement?.closest('.chooser__card')?.dataset.id),
      robertId,
    );
    await page.keyboard.press('ArrowLeft', { delay: 120 });
    await page.waitForTimeout(150);
    assert.equal(
      await page.evaluate(() => document.activeElement?.closest('.chooser__card')?.dataset.id),
      firstId,
      'an arrow key moves between cards',
    );
    await page.keyboard.down('Enter');
    await page.waitForTimeout(150);
    await page.keyboard.up('Enter');
    await scene('HomeScene');
    assert.equal((await storeNow()).id, firstId);
    await page.evaluate(() => neo.go.start());
    await cards(2);

    // Couch play is not on anyone's card, nor on "Who's playing?": the yard's picnic blanket opens it and leaves its
    // names as they were.
    assert.equal(await page.locator('.chooser__card button').count(), 2, 'a card is one button');
    assert.equal(await page.locator('.chooser__family').count(), 0, 'no Family play tile on Who’s playing?');
    // Mia is a lap player, whose yard has no blanket, so Robert's Home has it.
    await page.locator('.chooser__play').nth(1).click();
    await scene('HomeScene');
    assert.equal(
      await page.evaluate(() => neo.scene.blanket === null),
      false,
      'a grown-up yard has the blanket',
    );
    await page.waitForTimeout(500);
    await page.evaluate(() => kit.tapOn(neo.scene.blanket));
    await scene('CouchScene');
    assert.notEqual(
      await page.evaluate(() => JSON.parse(localStorage.getItem('neo.couch.v1') ?? 'null')?.names[0]),
      'Mia',
      'no card fills Player 1',
    );
    assert.equal((await storeNow()).id, robertId, 'the island player stays who it was');
    await page.waitForFunction(() => neo.scene.constructor.name === 'CouchScene' && neo.scene.age >= 0.35);
    await page.getByRole('button', { name: 'Back home', exact: true }).click();
    await scene('HomeScene');
    await page.evaluate(() => neo.go.start());
    await cards(2);

    // The grown-ups' page edits whoever is picked at the top, and puts back whoever was playing.
    await page.locator('.chooser__play').nth(0).click();
    await scene('HomeScene');
    await page.evaluate(() => neo.go.start());
    await cards(2);
    await openGrownUps();
    assert.equal(await page.locator('#p-who').inputValue(), firstId, 'the page opens on the active player');
    await page.selectOption('#p-who', robertId);
    await page.waitForFunction((id) => kit.store.activeId === id, robertId);
    assert.equal(await page.locator('#p-name').inputValue(), 'Robert');
    assert.equal(await page.locator('#p-month').inputValue(), '3');
    assert.equal(await page.locator('#p-year').inputValue(), '1980');
    await page.locator('[data-band="prek"]').click();
    assert.equal(
      await page
        .evaluate(() => [kit.store.entry.startBand, kit.store.data.profile.band])
        .then((v) => v.join()),
      'prek,prek',
      'a chosen band starts them there',
    );
    await page.locator('[data-follow]').click();
    assert.equal(
      await page.evaluate(() => kit.store.data.profile.band),
      'grownup',
      'following their age again',
    );
    await page.selectOption('#p-month', '');
    await page.fill('#p-year', '');
    await page.locator('#p-year').dispatchEvent('change');
    assert.equal(await page.evaluate(() => kit.store.entry.birth), null, 'a birth can be forgotten');
    await page.selectOption('#p-month', '3');
    await page.fill('#p-year', String(new Date().getFullYear() + 2));
    await page.locator('#p-year').dispatchEvent('change');
    assert.match(await page.locator('[data-age]').innerText(), /not happened/i);
    assert.equal(
      await page.evaluate(() => kit.store.entry.birth),
      null,
      'a birth that has not happened is not kept',
    );
    await page.fill('#p-year', '1980');
    await page.locator('#p-year').dispatchEvent('change');
    await page.fill('#p-name', 'Robert D');
    await page.locator('#p-name').dispatchEvent('change');
    await page.locator('[data-done]').click();
    await shows(['Mia', 'Robert D']);
    assert.equal((await storeNow()).id, firstId, 'closing the page puts back whoever was playing');

    // A backup holds everyone; restoring puts people back and never removes anyone.
    await openGrownUps();
    const download = page.waitForEvent('download');
    await page.locator('[data-export]').click();
    await (await download).saveAs('test-results/profiles-backup.json');
    const file = JSON.parse(
      await (await import('node:fs/promises')).readFile('test-results/profiles-backup.json', 'utf8'),
    );
    assert.equal(file.kind, 'puddle-island-backup');
    assert.deepEqual(
      file.profiles.map((p) => p.save.profile.name),
      ['Mia', 'Robert D'],
    );
    assert.deepEqual(file.profiles[1].birth, { month: 3, year: 1980 });

    // Removing someone deletes their save for good.
    await page.selectOption('#p-who', robertId);
    await page.waitForFunction((id) => kit.store.activeId === id, robertId);
    page.once('dialog', (d) => d.accept());
    await page.locator('[data-remove]').click();
    await page.waitForFunction(() => kit.store.profiles.length === 1);
    assert.equal(
      await idb(async (m, id) => (await m.get(`neo.save.${id}`)) === undefined, robertId),
      true,
      'their save is gone',
    );
    assert.equal((await storeNow()).id, firstId);
    await page.locator('[data-done]').click();
    await shows(['Mia']);

    // Restore brings them back from the file, and a bad file does nothing.
    await openGrownUps();
    page.once('dialog', (d) => d.accept());
    await page.locator('input[data-file]').setInputFiles('test-results/profiles-backup.json');
    await page.waitForFunction(() => kit.store.profiles.length === 2);
    page.once('dialog', (d) => {
      assert.match(d.message(), /doesn't look like/);
      return d.accept();
    });
    await page.locator('input[data-file]').setInputFiles({
      name: 'x.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"party":{},"stickers":[]}'),
    });
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => kit.store.profiles.length), 2, 'a couch file restores nothing');
    await page.locator('[data-done]').click();
    await shows(['Mia', 'Robert D']);
    assert.equal(
      await page.evaluate(() => Object.keys(kit.store.entry).join()),
      'id,legacy,birth,startBand,addedAt,guest',
    );

    // It all survives a reload.
    await page.reload();
    await ready();
    await cards(2);
    assert.deepEqual(await names(), ['Mia', 'Robert D']);

    // On a phone held upright a player is added with taps alone: an age chip fills the year, the month is this one, and
    // no text field takes focus (which would raise the keyboard).
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.chooser__add').click();
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1);
    const pressed = () => page.locator('.chooser-ages__chip[aria-pressed=true]').allInnerTexts();
    assert.equal(
      await page.evaluate(() => document.activeElement.className),
      'chooser-ages__chip',
      'a chip has focus, not a text field',
    );
    assert.equal(await page.inputValue('#add-month'), month, 'the month starts at this one');
    assert.deepEqual(await pressed(), [], 'no chip is lit before a tap');
    const fit = await page.evaluate(() => {
      const sheet = document.querySelector('.parent__sheet');
      const boxes = [...document.querySelectorAll('.chooser-ages__chip')].map((c) =>
        c.getBoundingClientRect(),
      );
      const add = sheet.querySelector('button[type=submit]').getBoundingClientRect();
      return {
        chips: boxes.length,
        small: boxes.filter((b) => b.width < 44 || b.height < 44).length,
        wide: sheet.scrollWidth > sheet.clientWidth,
        addOnScreen: add.bottom <= innerHeight,
      };
    });
    assert.deepEqual(
      fit,
      { chips: 14, small: 0, wide: false, addOnScreen: true },
      'fourteen chips of 44 px or more fit a 390 px phone with Add on screen',
    );
    await page.getByRole('button', { name: '4 years old', exact: true }).click();
    assert.equal(await page.inputValue('#add-year'), String(year - 4), 'the chip fills the year');
    assert.deepEqual(await pressed(), ['4']);
    // Typing a year moves the light to the chip that matches, and a tap puts it back.
    await page.fill('#add-year', String(year - 40));
    assert.deepEqual(await pressed(), ['Grown-up']);
    await page.getByRole('button', { name: '4 years old', exact: true }).click();
    await screenshot('chooser-add-taps');
    await page.locator('.parent button[type=submit]').click();
    await scene('HatchScene');
    assert.deepEqual(
      await storeNow().then((s) => [s.name, s.band, s.n]),
      ['', 'prek', 3],
      'added with no name',
    );
    assert.deepEqual(
      await page.evaluate(() => kit.store.entry.birth),
      { month: Number(month), year: year - 4 },
      'the birth the chip chose',
    );
    await hatched('green');
    await cards(3);
    assert.deepEqual(await names(), ['Mia', 'Robert D', 'Pip'], 'with no name the card carries the friend’s');
    await page.setViewportSize({ width: 1024, height: 768 });
    assert.deepEqual(errors, []);
    log(
      'Profiles: a new device, add-a-player (blank profile filled, no egg from 13, and with taps alone and no name on an upright phone), a tap or Enter on a card for the island, Family play for couch play, the map button back, the grown-ups page per player, remove, backup and restore of everyone, and a reload passed',
    );
  }

  return {
    profiles: () => {
      if (process.env.PROFILES_ONLY === undefined) return profiles();
      selectValue(process.env.PROFILES_ONLY, ['start-view'], 'PROFILES_ONLY');
      return startView();
    },
  };
}
