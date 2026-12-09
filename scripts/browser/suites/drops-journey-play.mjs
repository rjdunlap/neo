import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  const score = () =>
    page.evaluate(() => {
      const r = kit.store.stats('drops-journey').history.at(-1);
      return [r.misses, r.hints];
    });
  const state = () => page.evaluate(() => neo.scene.game.state);
  const settle = async () => {
    await page.waitForTimeout(200);
    await page.waitForFunction(
      () => neo.scene.finished || (!neo.scene.game.busy && !neo.scene.game.replaying),
      null,
      { timeout: 40000 },
    );
    await page.waitForTimeout(150);
  };
  const card = async (name) => {
    const i = (await state()).cards.indexOf(name);
    assert.ok(i >= 0, `card ${name} offered`);
    await page.evaluate((i) => kit.tapOn(neo.scene.game.cardNodes[i]), i);
    await page.waitForTimeout(150);
  };
  const leaf = () => page.evaluate(() => kit.tapOn(neo.scene.game.leaf));

  async function dropsJourneyPlay() {
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    const level = process.env.DROPS_LEVELS;
    if (level === '5') return levelFive();
    if (level === '6') return levelSix();
    if (level === '7') return levelSeven();
    if (level !== '4') await levelsOneToThree();
    await levelFour();
    if (level !== '4') {
      await levelFive();
      await levelSix();
      await levelSeven();
    }
  }

  async function levelsOneToThree() {
    // Level 1 (authored: start in the sea): sea → cloud → river → sea, no leaf before three stops; the leaf finishes with 0/0.
    await launch('drops-journey', 1, 'Mia', 'preschool');
    await settle();
    let s = await state();
    assert.equal(s.at, 'sea');
    assert.deepEqual(s.cards, ['cloud', 'stay'], 'the sea offers the cloud and staying');
    await card('cloud');
    s = await state();
    assert.equal(s.busy, true, 'the drop is moving');
    await page.evaluate(() => kit.tapOn(neo.scene.game.cardNodes[0]));
    await settle();
    s = await state();
    assert.equal(s.stops, 1, 'a tap during the move was ignored');
    assert.equal(s.at, 'cloud');
    await card('river');
    await settle();
    assert.equal((await state()).leaf, false, 'no leaf after two stops');
    await card('sea');
    await settle();
    s = await state();
    assert.equal(s.leaf, true, 'the leaf after three stops');
    await leaf();
    await finished('drops-journey');
    assert.deepEqual(await score(), [0, 0], 'level 1 saved 0 misses, 0 hints');

    // Level 2 in portrait (authored: sea to the snow): a screenshot mid-rise with the vapour dots, then cloud → snow and the leaf.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await launch('drops-journey', 2, 'Mia', 'school');
    await settle();
    s = await state();
    assert.deepEqual([s.start, s.goal], ['sea', 'snow']);
    await card('cloud');
    await page.waitForTimeout(700);
    await screenshot('drops-journey-2-portrait-rising');
    await settle();
    assert.equal((await state()).cards.length, 5, 'the cloud offers four moves and staying');
    await card('snow');
    await settle();
    s = await state();
    assert.equal(s.leaf, true, 'the postcard became the leaf');
    await leaf();
    await finished('drops-journey');
    assert.deepEqual(await score(), [0, 0], 'level 2 saved 0 misses, 0 hints');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);

    // Level 3 (authored: sea, cards cloud / river can't-go / stay): the can't-go card is a miss and greys; to the cloud; ...
    await launch('drops-journey', 3, 'Mia', 'school');
    await settle();
    s = await state();
    assert.deepEqual(s.cards, ['cloud', 'cant:river', 'stay']);
    await card('cant:river');
    await settle();
    s = await state();
    assert.deepEqual(
      [s.misses, s.hints, s.at, s.tried],
      [1, 0, 'sea', [1]],
      'one miss, the drop stays in the sea, the card greys',
    );
    await page.evaluate(() => kit.tapOn(neo.scene.game.cardNodes[1]));
    await settle();
    assert.equal((await state()).misses, 1, 'a greyed card is not counted again');
    // Travel until a stop offers another can't-go card, then tap it: the second miss lights the glow (one hint).
    await card('cloud');
    await settle();
    for (let k = 0; k < 6; k++) {
      s = await state();
      const cant = s.cards.find((c) => c.startsWith('cant:'));
      if (cant) {
        await card(cant);
        await settle();
        await page.waitForFunction(() => neo.scene.game.glowOn, null, { timeout: 15000 });
        break;
      }
      const next = s.cards.find((c) => c !== 'stay' && c !== s.at) ?? 'stay';
      await card(next);
      await settle();
    }
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.glowOn], [2, 1, true], 'the second miss glows: one hint');
    await screenshot('drops-journey-3-glow');
    // Requested hint: points at a lawful card (one more hint); follow it and keep moving to four moves, then the leaf.
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 2, 'a requested hint counts one');
    assert.ok(!s.cards[s.pointing].startsWith('cant:'), 'the hint points at a lawful card');
    for (let k = 0; k < 12 && !(await state()).canFinish; k++) {
      s = await state();
      const next = s.cards.find((c) => c !== 'stay' && !c.startsWith('cant:'));
      await card(next);
      await settle();
    }
    s = await state();
    assert.ok(s.moves >= 4 && s.leaf, 'four moves bring the leaf');
    await leaf();
    await finished('drops-journey');
    assert.deepEqual(await score(), [2, 2], 'level 3 saved 2 misses, 2 hints');
    log(
      "Drop's Journey 1–3: level 1 three stops (a mid-move tap ignored) to the leaf 0/0; level 2 portrait sea → cloud → snow with the vapour screenshot 0/0; level 3 two can't-go cards (greyed, glow, one hint) and a requested hint, four moves, 2/2; passed",
    );
  }

  async function levelFour() {
    let s;
    // Level 4 on a 390 × 844 phone held upright (authored: sea to the river): the first way, sea → cloud → river, lifts
    // into its own strip and the drop turns back; the second way may not repeat it, a requested hint leads it by the
    // ground, both strips show, the leaf finishes 0/1.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('drops-journey', 4, 'Mia', 'school');
    await settle();
    s = await state();
    assert.deepEqual([s.start, s.goal, s.first], ['sea', 'river', null]);
    assert.deepEqual(s.cards, ['cloud'], 'no stay card at level 4');
    await card('cloud');
    await settle();
    assert.deepEqual(
      (await state()).cards,
      ['river', 'ground', 'snow'],
      'the cloud never offers the sea back',
    );
    await card('river');
    await settle();
    s = await state();
    assert.deepEqual(s.first, ['sea', 'cloud', 'river'], 'the first way is kept');
    assert.deepEqual(
      [s.at, s.stops, s.leaf, s.canFinish],
      ['sea', 0, false, false],
      'back to the start, no leaf yet',
    );
    await card('cloud');
    await settle();
    s = await state();
    assert.deepEqual(s.cards, ['ground', 'snow'], 'the cloud no longer offers the river (the first way)');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.cards[s.pointing], 'ground', 'the hint follows the first shortest open way');
    await card('ground');
    await settle();
    await card('river');
    await settle();
    s = await state();
    assert.deepEqual([s.at, s.leaf, s.canFinish], ['river', true, true], 'the second way brings the leaf');
    await screenshot('drops-journey-4-phone-two-ways');
    await leaf();
    await finished('drops-journey');
    assert.deepEqual(await score(), [0, 1], 'level 4 saved 0 misses, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      "Drop's Journey level 4: phone upright, sea → cloud → river kept, the second way by the ground after a hint, both strips, 0/1; passed",
    );
  }

  async function levelFive() {
    const phone = process.env.DROPS_LEVELS === '5';
    const short = { width: 390, height: 625 };
    const wide = { width: 844, height: 390 };
    const tall = { width: 390, height: 844 };
    const id = 'drops-journey';
    const authored = ['rain-cloud', 'cold-snow', 'river-mouth', 'deep-ground'];
    const correct = new Set(['rain-cloud', 'river-mouth', 'thawing-snow']);
    const count = () =>
      page.evaluate(() => kit.store.data.stickers.filter((s) => s.game === 'drops-journey').length);
    const boardPhase = (phase) =>
      page.waitForFunction((phase) => neo.scene.game.state.phase === phase, phase, { timeout: 35000 });
    const tapSunset = async (key, i) => {
      const at = await page.evaluate(
        ({ key, i }) => {
          const node = i === undefined ? neo.scene.game[key] : neo.scene.game[key][i];
          const p = node.toGlobal({ x: 0, y: 0 });
          return { x: p.x, y: p.y };
        },
        { key, i },
      );
      if (phone) await page.touchscreen.tap(at.x, at.y);
      else await page.mouse.click(at.x, at.y);
      // A shelf or Check control can be pressed more than once on consecutive actions.
      await page.waitForTimeout(140);
    };
    const place = async (i, shelf) => {
      await tapSunset('cardNodes', i);
      await tapSunset('shelfNodes', shelf === 'moves' ? 0 : 1);
    };
    const solve = async () => {
      const { cards, assignments } = await state();
      for (const [i, card] of cards.entries()) {
        const answer = correct.has(card) ? 'moves' : 'stays';
        if (answer !== assignments[i]) await place(i, answer);
      }
      assert.equal((await state()).canCheck, true);
    };
    const play = async () => {
      await launch(id, 5, 'Mia', 'school');
      await boardPhase('sort');
      await page.waitForFunction(() => !neo.switching && neo.scene.game.cardNodes[0].visible);
      await page.waitForTimeout(450);
    };
    const finishRound = async (misses, hints) => {
      const before = await count();
      await tapSunset('leaf');
      await finished(id);
      assert.deepEqual(await score(), [misses, hints]);
      assert.equal(await count(), before + 1);
    };
    const resize = async (screen, upright) => {
      await page.setViewportSize(screen);
      if (phone) await page.waitForFunction((upright) => !!neo.view.upright === upright, upright);
      await page.waitForTimeout(300);
    };

    await page.evaluate(() => {
      kit.store.data.settings.showWords = true;
      kit.store.data.settings.speech = false;
    });
    await resize(short, true);
    await play();
    assert.deepEqual((await state()).cards, authored);
    await tapSunset('shelfNodes', 0);
    await tapSunset('check');
    assert.deepEqual((await state()).assignments, [null, null, null, null]);
    await screenshot('drops-journey-5-short-upright');
    for (let i = 0; i < authored.length; i++) await place(i, 'stays');
    assert.deepEqual((await state()).assignments, ['stays', 'stays', 'stays', 'stays']);
    await tapSunset('check');
    await boardPhase('reveal');
    await tapSunset('cardNodes', 1); // A card tap during the reveal cannot change the selection.
    assert.equal((await state()).selected, null);
    await boardPhase('sort');
    assert.deepEqual((await state()).assignments, [null, 'stays', null, 'stays']);
    assert.deepEqual([(await state()).misses, (await state()).hints], [1, 0]);

    await place(0, 'stays');
    await place(2, 'moves');
    await tapSunset('check');
    await resize(wide, false);
    await boardPhase('sort');
    assert.deepEqual((await state()).assignments, [null, 'stays', 'moves', 'stays']);
    assert.deepEqual([(await state()).misses, (await state()).hints, (await state()).glow], [2, 1, 0]);
    await resize(short, true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    assert.deepEqual([(await state()).hints, (await state()).glow], [2, 0]);
    await solve();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show a hint', exact: true }).click();
    assert.equal((await state()).hints, 2, 'a fully correct sort can Check for free');
    await tapSunset('check');
    await boardPhase('done');
    await tapSunset('replay');
    await boardPhase('replay');
    await boardPhase('done');
    await finishRound(2, 2);

    await resize(tall, true);
    // The first repeat block contains all three boards. Play to the board with both snow scenes.
    for (let n = 0; n < 3; n++) {
      await play();
      const { board, cards } = await state();
      await solve();
      await tapSunset('check');
      await boardPhase('done');
      if (board === 'two-peaks') {
        const snow = (await state()).assignments;
        assert.equal(snow[cards.indexOf('cold-snow')], 'stays');
        assert.equal(snow[cards.indexOf('thawing-snow')], 'moves');
        await finishRound(0, 0);
        log(
          "Drop's Journey 5: authored sort, two misses, automatic and requested help, rotation, replay, both snow outcomes and one sticker per finish passed",
        );
        return;
      }
      await finishRound(0, 0);
    }
    assert.fail('the seeded repeat block must include both snow scenes');
  }

  async function levelSix() {
    let s;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await launch('drops-journey', 6, 'Mia', 'school');
    await settle();
    s = await state();
    assert.deepEqual([s.start, s.goal, s.at, s.leaf, s.canFinish], ['sea', 'tree', 'sea', false, false]);
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'requested hint counts one');
    assert.equal(s.cards[s.pointing], 'cloud', 'hint leads toward the tree');
    await card('cloud');
    await settle();
    await card('ground');
    await settle();
    s = await state();
    assert.ok(s.cards.includes('tree'), 'ground offers the tree at level 6');
    await card('tree');
    await page.waitForTimeout(700);
    await screenshot('drops-journey-6-phone-uptake');
    await settle();
    s = await state();
    assert.deepEqual(
      [s.at, s.canFinish, s.leaf],
      ['tree', false, false],
      'being in the tree does not finish',
    );
    await card('stay');
    await settle();
    s = await state();
    assert.deepEqual(
      [s.at, s.canFinish, s.leaf],
      ['tree', false, false],
      'staying in the tree does not finish',
    );
    await card('cloud');
    await settle();
    s = await state();
    assert.deepEqual([s.at, s.canFinish, s.leaf], ['cloud', true, true], 'transpire brings the leaf');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 2, 'hint after finish points at the leaf and counts one');
    await leaf();
    await finished('drops-journey');
    assert.deepEqual(await score(), [0, 2], 'level 6 saved 0 misses, 2 hints');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      "Drop's Journey level 6: phone upright, hint to cloud → ground → tree (uptake screenshot), stay in tree, transpire to leaf, 0/2; passed",
    );
  }

  async function levelSeven() {
    let s;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await launch('drops-journey', 7, 'Mia', 'school');
    await settle();
    s = await state();
    assert.deepEqual([s.start, s.at, s.leaf, s.canFinish], ['cloud', 'cloud', false, false]);
    assert.equal(s.cards.length, 6, 'the cloud offers six cards');
    await page.evaluate(() => neo.scene.game.askForHint());
    s = await state();
    assert.equal(s.hints, 1, 'requested hint counts one');
    assert.equal(s.cards[s.pointing], 'leaves', 'the first hint aims off the leaves');
    await card('leaves');
    await settle();
    s = await state();
    assert.deepEqual(s.cards, ['cloud', 'ground', 'stay'], 'the leaves offer dry-off, drip and stay');
    await card('cloud');
    await page.waitForTimeout(800);
    await screenshot('drops-journey-7-phone-dryoff');
    await settle();
    s = await state();
    assert.deepEqual(
      [s.firstKind, s.first, s.at, s.stops, s.leaf],
      ['off', ['cloud', 'leaves', 'cloud'], 'cloud', 0, false],
      'the dry-off trip is kept and a fresh drop waits in the cloud',
    );
    await card('leaves');
    await settle();
    s = await state();
    assert.deepEqual(
      s.cards,
      ['ground', 'stay'],
      'after an off-the-leaves trip the leaves offer only the drip',
    );
    await card('ground');
    await settle();
    await card('tree');
    await settle();
    s = await state();
    assert.deepEqual([s.at, s.canFinish], ['tree', false], 'inside the tree is not home yet');
    await card('cloud');
    await settle();
    s = await state();
    assert.deepEqual([s.at, s.bothHome, s.canFinish, s.leaf], ['cloud', true, true, true], 'two kinds home');
    await screenshot('drops-journey-7-phone-both');
    await leaf();
    await finished('drops-journey');
    assert.deepEqual(await score(), [0, 1], 'level 7 saved 0 misses, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      "Drop's Journey level 7: phone upright, hint to the leaves, dry-off trip kept (screenshot), drip into the tree and out of its leaves, leaf, 0/1; passed",
    );
  }

  return { dropsJourneyPlay };
}
