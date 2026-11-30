import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, ready, scene, tap, screenshot, launch, finished }) {
  async function journalPlay() {
    await page.evaluate(() => {
      kit.store.data.stickers = [];
      kit.store.data.journal = { found: [], seen: 0 };
    });
    const found = () => page.evaluate(() => [...kit.store.data.journal.found]);
    // Real Sink or Float play (drop level): every thing she watches go into the water is a discovery.
    await launch('sink-float', 1);
    await page.waitForTimeout(900);
    const things = await page.evaluate(() => neo.scene.game.items.map((i) => i.thing));
    for (let i = 0; i < things.length; i++) {
      await page.evaluate((i) => kit.tapOn(neo.scene.game.items[i].node), i);
      await page.waitForTimeout(700);
    }
    await page.waitForFunction(() => !!neo.scene.after, null, { timeout: 40000 });
    await page.waitForTimeout(900);
    assert.deepEqual((await found()).sort(), things.map((t) => `sink-float:${t}`).sort());
    assert.equal(
      await page.evaluate(() => neo.scene.discovered.length),
      things.length,
      'the end of the round shows what is new',
    );
    await screenshot('journal-new');
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), 1, 'one sticker as always');
    // At the root the journal is a card in the library, reached from creature play's books; both twinkle while
    // `journal.seen` is behind the finds, and opening the journal marks everything as looked at.
    await page.evaluate(() => neo.go.room());
    await scene('PlayScene');
    assert.ok(
      await page.evaluate(() => !!neo.scene.booksSparkle),
      'creature play books twinkle when there are unseen journal finds',
    );
    await tap('neo.scene.books');
    await scene('LibraryScene');
    assert.deepEqual(
      await page.evaluate(() => neo.scene.cards.filter((c) => c.sparkle).map((c) => c.book)),
      ['journal'],
      'only the Journal card in the library twinkles when there are unseen journal finds',
    );
    await tap("neo.scene.cards.find((c) => c.book === 'journal').node");
    await scene('JournalScene');
    await page.waitForTimeout(500);
    const view = () =>
      page.evaluate(() => ({
        // It opens on the page of the first new card (eight to a page), wherever the catalogue has put it.
        page:
          neo.scene.page === Math.floor(neo.scene.cards.findIndex((c) => c.sparkle) / 8)
            ? 'first new'
            : neo.scene.page,
        found: neo.scene.cards.filter((c) => c.found).length,
        twinkles: neo.scene.cards.filter((c) => c.sparkle).length,
        seen: kit.store.data.journal.seen,
      }));
    assert.deepEqual(await view(), {
      page: 'first new',
      found: things.length,
      twinkles: things.length,
      seen: things.length,
    });
    await screenshot('journal-page-one');
    // A card she has not found names the exact action; a found card says what she saw and how she found it.
    const detail = () =>
      page.evaluate(() => ({
        observation: neo.scene.detail.children[1].text,
        source: neo.scene.detail.children[2].text,
      }));
    await page.evaluate(() => kit.tapOn(neo.scene.cards.find((c) => !c.found && c.node.visible).node));
    await page.waitForTimeout(300);
    assert.deepEqual(await detail(), {
      observation: 'Not found yet.',
      source: await page.evaluate(() => {
        const e = neo.scene.selected;
        return `In Sink or Float, Put the ${e.key} into the water.`;
      }),
    });
    await page.evaluate(() => kit.tapOn(neo.scene.cards.find((c) => c.found && c.node.visible).node));
    await page.waitForTimeout(300);
    assert.match((await detail()).observation, /float|sink/i);
    assert.match((await detail()).source, /^Found in Sink or Float when the .* went into the water\.$/);
    // Page two holds the animals; the green arrow goes to the game that shows the chosen one, at a band that game plays.
    await tap('neo.scene.next');
    await page.waitForTimeout(400);
    await page.evaluate(() => kit.tapOn(neo.scene.cards.find((c) => c.entry.id === 'animal-snack:cow').node));
    await page.waitForTimeout(300);
    assert.deepEqual(await detail(), {
      observation: 'Not found yet.',
      source: 'In Animal Snack, Let the cow eat hay.',
    });
    const band = await page.evaluate(() => {
      const was = kit.store.data.profile.band;
      kit.store.data.profile.band = 'school';
      return was;
    });
    await tap('neo.scene.play');
    await scene('GameScene');
    assert.deepEqual(await page.evaluate(() => [neo.scene.mod.id, neo.scene.band, neo.scene.origin]), [
      'animal-snack',
      'school',
      { library: true },
    ]);
    // Holding home comes back to the library the journal sits in (the root's journal origin), not to a place.
    await page.mouse.move(62, 62);
    await page.mouse.down();
    await scene('LibraryScene');
    await page.mouse.up();
    await page.evaluate((band) => {
      kit.store.data.profile.band = band;
    }, band);
    // Real Animal Snack play (munch level): each animal seen eating is a discovery.
    await launch('animal-snack', 1);
    await page.waitForTimeout(900);
    // The animals come in as the round goes, so the ones fed are recorded as she feeds them.
    const fed = new Set();
    for (let i = 0; i < 6; i++) {
      await page.waitForFunction(() => !neo.scene.game.busy, null, { timeout: 15000 });
      fed.add(
        await page.evaluate((i) => {
          const friend = neo.scene.game.friends[i % neo.scene.game.friends.length];
          kit.tapOn(friend.node, 0, -120);
          return friend.name;
        }, i),
      );
      await page.waitForTimeout(300);
    }
    const friends = [...fed];
    await page.waitForFunction(() => !!neo.scene.after, null, { timeout: 40000 });
    await page.waitForTimeout(900);
    const all = await found();
    assert.deepEqual(
      all.filter((id) => id.startsWith('animal-snack:')).sort(),
      friends.map((f) => `animal-snack:${f}`).sort(),
    );
    assert.equal(await page.evaluate(() => neo.scene.discovered.length), friends.length);
    assert.equal(all.length, things.length + friends.length, 'nothing found twice');
    // Back in the journal it opens where the new things are.
    await page.evaluate(() => neo.go.journal());
    await scene('JournalScene');
    await page.waitForTimeout(500);
    assert.deepEqual(await view(), {
      page: 'first new',
      found: things.length + friends.length,
      twinkles: friends.length,
      seen: things.length + friends.length,
    });
    await screenshot('journal-page-two');
    assert.match((await detail()).observation, /eats|chews/, 'the strip starts on the first new thing');
    await page.evaluate(() =>
      kit.tapOn(neo.scene.cards.find((c) => c.found && c.entry.game === 'animal-snack').node),
    );
    await page.waitForTimeout(300);
    assert.match((await detail()).observation, /eats|chews/);
    assert.match((await detail()).source, /^Found in Animal Snack when the .* ate .+\.$/);
    // Photo Safari files only the action words in successful photos.
    await launch('photo-safari', 1);
    await page.waitForTimeout(700);
    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let p = 0; p < g.plan.photos; p++) {
        await kit.until(() => g.photos === p && !g.busy && g.actors.length, 15000);
        kit.tapOn(g.actors[p % g.actors.length], 0, -60);
        await kit.until(() => g.photos > p, 10000);
      }
    });
    await finished('photo-safari');
    const safari = await page.evaluate(() =>
      [...neo.scene.game.photographed].map((action) => `photo-safari:${action}`).sort(),
    );
    assert.deepEqual((await found()).filter((id) => id.startsWith('photo-safari:')).sort(), safari);
    // Seesaw Balance files each balance rule only after a tray change makes it visible.
    await launch('seesaw-balance', 3);
    await page.waitForTimeout(500);
    await page.evaluate(async () => {
      const g = neo.scene.game;
      for (let r = 0; r < g.rounds.length; r++) {
        await kit.until(() => g.index === r && !g.busy && g.items.length, 15000);
        const side = g.round.fixedSide === 'left' ? 'right' : 'left';
        for (let k = 0; k < g.round.answer; k++) {
          const block = g.items.find((i) => !i.fixed && !i.side);
          const top = g.trayTop(side),
            to = g.layer.toGlobal({ x: top.x, y: top.y + 20 });
          await kit.dragTo(block.node, to, 12);
          await kit.sleep(250);
        }
      }
    });
    await finished('seesaw-balance');
    assert.deepEqual((await found()).filter((id) => id.startsWith('seesaw-balance:')).sort(), [
      'seesaw-balance:equal-level',
      'seesaw-balance:heavy-down',
    ]);
    // Bouncy Launch files the distance rule after two plainly different real pull-and-release launches.
    await launch('bouncy-launch', 2);
    await page.waitForTimeout(500);
    await page.evaluate(async () => {
      const g = neo.scene.game,
        { pullFor } = await import('/src/games/bouncy-launch/logic.ts');
      for (const f of [0.2, 0.9, 0.5, 0.7]) {
        await kit.until(() => !g.flying, 10000);
        const d = pullFor(f) / Math.SQRT2,
          p = g.pet.getGlobalPosition();
        await kit.drag(kit.line([p.x, p.y - 80], [p.x - d, p.y - 80 + d], 10), 1, 16);
        await kit.until(() => g.flying, 2000);
        await kit.until(() => !g.flying, 10000);
      }
    });
    await finished('bouncy-launch');
    assert.deepEqual(
      (await found()).filter((id) => id.startsWith('bouncy-launch:')),
      ['bouncy-launch:bigger-pull'],
    );
    const expanded = await found();
    const expandedNew = expanded.length - all.length;
    // The new discoveries open on their own page; each card still names the exact observation that revealed it.
    await page.evaluate(() => neo.go.journal());
    await scene('JournalScene');
    await page.waitForTimeout(500);
    assert.deepEqual(await view(), {
      page: 'first new',
      found: expanded.length,
      twinkles: expandedNew,
      seen: expanded.length,
    });
    await screenshot('journal-new-page');
    /** Turns the journal's pages with its arrows to the card's page, then taps the card. */
    const openCard = async (id) => {
      for (let turns = 0; turns < 20; turns++) {
        const step = await page.evaluate((id) => {
          const at = Math.floor(neo.scene.cards.findIndex((c) => c.entry.id === id) / 8);
          return Math.sign(at - neo.scene.page);
        }, id);
        if (!step) break;
        await tap(step > 0 ? 'neo.scene.next' : 'neo.scene.previous');
        await page.waitForTimeout(300);
      }
      await page.evaluate((id) => kit.tapOn(neo.scene.cards.find((c) => c.entry.id === id).node), id);
    };
    await openCard('seesaw-balance:equal-level');
    await page.waitForTimeout(300);
    assert.deepEqual(await detail(), {
      observation: 'When both sides have the same weight, the seesaw stays level.',
      source: 'Found in Seesaw Balance when both sides weighed the same and the seesaw became level.',
    });
    await openCard('bouncy-launch:bigger-pull');
    await page.waitForTimeout(300);
    assert.match((await detail()).source, /bigger pull sent the pet farther/);
    // A reload keeps everything and nothing twinkles any more (books, library Journal card, or journal cards).
    await page.evaluate(() => kit.store.flush());
    await page.waitForTimeout(400);
    await page.reload();
    await ready();
    await page.evaluate(() => neo.go.room());
    await scene('PlayScene');
    assert.equal(await page.evaluate(() => neo.scene.booksSparkle), null, 'books stop twinkling once seen');
    await tap('neo.scene.books');
    await scene('LibraryScene');
    assert.equal(
      await page.evaluate(() => neo.scene.cards.some((c) => c.sparkle)),
      false,
      'library Journal card stops twinkling once seen',
    );
    await tap("neo.scene.cards.find((c) => c.book === 'journal').node");
    await scene('JournalScene');
    await page.waitForTimeout(500);
    assert.deepEqual(await found(), expanded);
    assert.equal((await view()).twinkles, 0);
    // Portrait: the cards stay clear of the strip.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    assert.ok(
      await page.evaluate(() => {
        const strip = neo.scene.detail.getBounds();
        return neo.scene.cards
          .filter((c) => c.node.visible)
          .every((c) => {
            const b = c.node.getBounds();
            return b.y + b.height < strip.y;
          });
      }),
      'cards clear the strip',
    );
    await screenshot('journal-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    assert.deepEqual(errors, []);
    log(
      'Journal: Sink or Float, Animal Snack, Photo Safari, Seesaw Balance and Bouncy Launch file only observations actually seen in a finished round; the end of the round shows what is new and gives one sticker; the journal opens from the books in creature play, through the library; every unfound card names the exact revealing action and every found card remembers it, while the green arrow opens the game at a band it plays; the pages the new finds open on, a reload and portrait stay clear',
    );
  }

  return { journalPlay };
}
