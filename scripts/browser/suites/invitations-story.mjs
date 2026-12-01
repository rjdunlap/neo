import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, ready, scene, tap, screenshot }) {
  /** The Mixed-Up Invitations: Hazel's concert from the Library, two Relay Woods rounds, the envelope choice, the ending once. */
  async function invitationsStory() {
    const SHORT_UPRIGHT = { width: 390, height: 664 };
    const TURNED = { width: 844, height: 390 };
    const blanket = () =>
      page.waitForFunction(
        () => neo.scene.constructor.name === 'InvitationsScene' && !neo.switching && !neo.scene.busy,
        null,
        { timeout: 40000 },
      );
    const story = () => page.evaluate(() => JSON.parse(JSON.stringify(kit.store.invitations)));
    const stickers = () => page.evaluate(() => kit.store.data.stickers.length);
    const inGame = (id) =>
      page.waitForFunction(
        (id) =>
          neo.scene.constructor.name === 'GameScene' &&
          !neo.switching &&
          neo.scene.mod.id === id &&
          !neo.scene.finished,
        id,
        { timeout: 20000 },
      );
    const after = (button) =>
      page
        .waitForFunction(() => !!neo.scene.after, null, { timeout: 20000 })
        .then(() => page.waitForTimeout(500))
        .then(() => tap(`neo.scene.after.${button}`));
    /** Every listed control is on screen, at least 100 across after scaling, and none overlaps another. */
    const fits = (what) =>
      page.evaluate((what) => {
        const s = neo.scene;
        const nodes = {
          library: () => [s.back, s.home, ...s.cards.map((c) => c.node)],
          blanket: () => [
            s.back,
            ...s.requests.map((r) => r.button),
            ...(s.cardButton.visible ? [s.cardButton] : []),
          ],
          choice: () => {
            const e = s.envelopeView;
            return [e.back, e.help, e.postcard, e.envelope];
          },
        }[what]();
        const k = neo.root.scale.x;
        const boxes = nodes.map((n) => n.getBounds());
        const bad = [];
        boxes.forEach((b, i) => {
          if (b.x < 0 || b.y < 0 || b.x + b.width > innerWidth || b.y + b.height > innerHeight)
            bad.push(`${i} off screen`);
          if (Math.min(b.width, b.height) / k < 99) bad.push(`${i} small ${b.width / k}`);
          boxes.forEach((o, j) => {
            if (j <= i) return;
            const ox = Math.min(b.x + b.width, o.x + o.width) - Math.max(b.x, o.x);
            const oy = Math.min(b.y + b.height, o.y + o.height) - Math.max(b.y, o.y);
            if (ox > 1 && oy > 1) bad.push(`${i} overlaps ${j}`);
          });
        });
        return bad;
      }, what);

    await page.setViewportSize(TURNED);
    await page.evaluate(() => {
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'school';
      kit.store.data.profile.band = 'school';
      kit.store.data.world.band = 'school';
      kit.store.data.settings.howToCards = false;
      kit.store.retellStory('invitations');
    });
    const before = await stickers();
    const relayLevel = await page.evaluate(() => kit.store.stats('relay-woods').level);

    // The Library's fifth school card, in short upright and turned.
    await page.evaluate(() => neo.go.library());
    await scene('LibraryScene');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => neo.scene.cards.map((c) => c.book)), [
      'journal',
      'windy',
      'woodland',
      'invitations',
      'collection',
    ]);
    assert.deepEqual(await fits('library'), [], 'library turned');
    await page.setViewportSize(SHORT_UPRIGHT);
    await page.waitForTimeout(500);
    assert.deepEqual(await fits('library'), [], 'library short upright');
    await screenshot('invitations-library-upright');
    await tap("neo.scene.cards.find((c) => c.book === 'invitations').node");
    await blanket();
    // Only a touch phone (this suite's own context) lays out on the upright area; the combined run has no touch.
    if (await page.evaluate(() => neo.uprightPhone()))
      assert.equal(await page.evaluate(() => neo.view.upright), true, 'laid out on the upright area');
    assert.deepEqual(await fits('blanket'), [], 'blanket short upright');
    assert.deepEqual(await page.evaluate(() => neo.scene.requests.map((r) => r.glow.visible)), [
      true,
      false,
      false,
    ]);
    await screenshot('invitations-start-upright');

    // Route: Relay Woods 4 at the story level, finished with help; its sticker, and the game level unmoved.
    await tap("neo.scene.requests.find(r => r.step === 'route').button");
    await inGame('relay-woods');
    assert.deepEqual(await page.evaluate(() => [neo.scene.band, neo.scene.level, neo.scene.story]), [
      'school',
      4,
      { story: 'invitations', step: 'route', level: 4 },
    ]);
    await page.waitForTimeout(400);
    await page.evaluate(() => neo.scene.finish({ misses: 1, hints: 1 }));
    assert.deepEqual((await story()).steps, ['route']);
    assert.equal(await page.evaluate(() => kit.store.stats('relay-woods').level), relayLevel);
    await after('home');
    await blanket();
    assert.equal(await page.evaluate(() => neo.scene.birds.has('route')), true);
    assert.deepEqual(await page.evaluate(() => neo.scene.requests.map((r) => r.done.visible)), [
      true,
      false,
      false,
    ]);

    // Leaving Relay Woods 5 unfinished leaves the job undone; a reload resumes the telling.
    await tap("neo.scene.requests.find(r => r.step === 'pieces').button");
    await inGame('relay-woods');
    assert.equal(await page.evaluate(() => neo.scene.level), 5);
    await page.evaluate(() => neo.scene.goHome());
    await blanket();
    assert.deepEqual((await story()).steps, ['route']);
    await page.reload();
    await ready();
    await page.evaluate(() => neo.go.invitations());
    await blanket();
    assert.deepEqual(await page.evaluate(() => neo.scene.requests.map((r) => r.glow.visible)), [
      false,
      true,
      false,
    ]);

    // The envelope: Postcard twice (the carrier sees the song; nothing is marked), the envelope glows, a turn keeps the choice, then Envelope.
    await tap("neo.scene.requests.find(r => r.step === 'envelope').button");
    await page.waitForFunction(() => !!neo.scene.envelopeView && !neo.scene.busy);
    assert.deepEqual(await fits('choice'), [], 'choice short upright');
    for (let i = 0; i < 2; i++) {
      await tap('neo.scene.envelopeView.postcard');
      await page.waitForFunction(() => !!neo.scene.envelopeView?.bubble, null, { timeout: 10000 });
      if (i === 0) await screenshot('invitations-postcard-seen');
      await page.waitForFunction(() => !neo.scene.busy && !neo.scene.envelopeView.bubble, null, {
        timeout: 20000,
      });
    }
    assert.deepEqual(
      await page.evaluate(() => [
        neo.scene.envelopeView.postcardTries,
        neo.scene.envelopeView.envelopeGlow.visible,
      ]),
      [2, true],
    );
    assert.deepEqual((await story()).steps, ['route'], 'a postcard never finishes the job');
    await page.setViewportSize(TURNED);
    await page.waitForTimeout(500);
    assert.deepEqual(await fits('choice'), [], 'choice turned');
    await screenshot('invitations-choice-turned');
    await tap('neo.scene.envelopeView.envelope');
    await page.waitForFunction(() => kit.store.invitations.steps.includes('envelope'), null, {
      timeout: 20000,
    });
    await blanket();
    assert.deepEqual(await story(), { steps: ['route', 'envelope'], ended: false, keepsake: false });
    assert.equal(await page.evaluate(() => neo.scene.envelopeView), null);
    await page.setViewportSize(SHORT_UPRIGHT);
    await page.waitForTimeout(400);

    // Pieces: Relay Woods 5, then the concert: the ending and the keepsake are saved together.
    await tap("neo.scene.requests.find(r => r.step === 'pieces').button");
    await inGame('relay-woods');
    await page.waitForTimeout(400);
    await page.evaluate(() => neo.scene.finish({ misses: 0, hints: 0 }));
    await after('home');
    await page.waitForFunction(
      () => neo.scene.constructor.name === 'InvitationsScene' && kit.store.invitations.ended,
      null,
      { timeout: 60000 },
    );
    assert.deepEqual(await story(), { steps: ['route', 'pieces', 'envelope'], ended: true, keepsake: true });
    await page.waitForTimeout(600);
    await screenshot('invitations-concert');
    // A tap lets the chorus finish early.
    await page.evaluate(() => (neo.scene.chorusSkip = true));
    await blanket();
    assert.equal(await stickers(), before + 2, 'one sticker per round; the envelope and ending add none');
    assert.equal(await page.evaluate(() => kit.store.stats('relay-woods').level), relayLevel);

    // Back again: calm, no second ending; the kept invitation offers a retelling that keeps it.
    await page.evaluate(() => neo.go.invitations());
    await blanket();
    assert.equal(await page.evaluate(() => neo.scene.cardButton.visible), true);
    assert.deepEqual(await fits('blanket'), [], 'blanket with the keepsake, short upright');
    await tap('neo.scene.cardButton');
    await page.waitForTimeout(400);
    await tap('neo.scene.cardView.retell');
    await blanket();
    assert.deepEqual(
      await story(),
      { steps: [], ended: false, keepsake: true },
      'retelling keeps the invitation',
    );
    assert.equal(await page.evaluate(() => neo.scene.birds.size), 0);
    assert.equal(await stickers(), before + 2);
    // Back returns to the Library.
    await tap('neo.scene.back');
    await scene('LibraryScene');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.evaluate(() => {
      kit.store.data.profile.band = 'prek';
      kit.store.data.world.band = 'prek';
    });
    assert.equal(errors.length, 0, errors.join('\n'));
    log(
      'Mixed-Up Invitations: fifth school Library card, short upright and turned fits, Relay Woods 4 with help at the story level, leaving 5 unfinished, reload resume, postcard twice then glow, turn during the choice, envelope handoff, Relay Woods 5, ending and keepsake together, retelling, back to the Library passed',
    );
  }

  return { invitationsStory };
}
