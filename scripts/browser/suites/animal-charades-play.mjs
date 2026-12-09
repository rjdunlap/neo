import assert from 'node:assert/strict';

export function createSuite({ page, log, launch, finished, screenshot }) {
  /**
   * Animal Charades levels 1, 2 and 3, in portrait, with the pet: the pet acts a motion; she taps a wrong card (one miss, the
   * card dims), then the right card, which slides forward; Swap: she acts for the pet, the pet guesses, Not yet then Yes!;
   * finish with one miss and no hints. Level 4 (Family charades) plays the family seat and then the solo seat's Swap.
   * `CHARADES_LEVELS=3` plays only the levels listed (level 4 only when listed).
   */
  async function animalCharadesPlay() {
    const waitScreen = (name) =>
      page.waitForFunction((n) => neo.scene.game.screen === n && !neo.scene.game.busy, name, {
        timeout: 25000,
      });
    const tap = (expr) =>
      page.evaluate((e) => kit.tapOn(new Function('g', `return ${e}`)(neo.scene.game)), expr);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    const levels = (process.env.CHARADES_LEVELS ?? '1,2,3,4').split(',').map(Number);
    if (levels.includes(1)) await level1();
    if (levels.includes(2)) await level2();
    if (levels.includes(3)) await level3();
    if (levels.includes(4)) await level4();

    async function level1() {
      await launch('animal-charades', 1);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(800);
      await tap('g.seatButtons[0]');
      await waitScreen('guess');
      await screenshot('animal-charades-portrait');
      const wrong = await page.evaluate(() => [0, 1, 2].find((i) => i !== neo.scene.game.deal.target));
      await tap(`g.cards[${wrong}].root`);
      await page.waitForFunction(() => neo.scene.game.state.misses === 1 && !neo.scene.game.busy, null, {
        timeout: 25000,
      });
      await tap('g.cards[g.deal.target].root');
      await waitScreen('reveal');
      await tap('g.swapBtn');
      await waitScreen('show');
      await tap('g.readyBtn');
      await waitScreen('petguess');
      await tap('g.notYetBtn');
      await waitScreen('petguess');
      await tap('g.yesBtn');
      await waitScreen('reveal');
      await tap('g.finishBtn');
      await finished('animal-charades');
      const score = await page.evaluate(() => {
        const r = kit.store.stats('animal-charades').history.at(-1);
        return [r.misses, r.hints];
      });
      assert.deepEqual(score, [1, 0], 'one wrong card is one miss and nothing in the acting turn counts');
      await page.setViewportSize({ width: 1024, height: 768 });
      log('Animal Charades 1: wrong card, right card, Swap, Not yet, Yes!, finish passed');
    }

    async function level2() {
      // Level 2, An animal with an action: the motion then the action; three animal-and-action cards. She taps the same
      // animal doing something else (one miss, the "watch what it does" line), then the right card; Swap, Not yet, Yes!, finish.
      await launch('animal-charades', 2);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(800);
      await tap('g.seatButtons[0]');
      // The stage shows the action's prop or closed eyes while it plays.
      await page.waitForFunction(
        () => {
          const g = neo.scene.game;
          const shut = g.actor.getChildByLabel('eyes-closed');
          return g.leaf.visible || g.ball.visible || shut?.visible;
        },
        null,
        { timeout: 25000 },
      );
      await waitScreen('guess');
      const deal = await page.evaluate(() => neo.scene.game.deal);
      assert.equal(deal.actions?.length, 3, 'level 2 deals an action per card');
      await screenshot('animal-charades-2-portrait');
      const same = [0, 1, 2].find((i) => i !== deal.target && deal.animals[i] === deal.animals[deal.target]);
      assert.notEqual(same, undefined, 'one wrong card is the same animal doing something else');
      assert.notEqual(deal.actions[same], deal.actions[deal.target]);
      await tap(`g.cards[${same}].root`);
      await page.waitForFunction(() => neo.scene.game.state.misses === 1 && !neo.scene.game.busy, null, {
        timeout: 25000,
      });
      await tap('g.cards[g.deal.target].root');
      await waitScreen('reveal');
      await tap('g.swapBtn');
      await waitScreen('show');
      await tap('g.readyBtn');
      await waitScreen('petguess');
      await tap('g.notYetBtn');
      await waitScreen('petguess');
      await tap('g.yesBtn');
      await waitScreen('reveal');
      await tap('g.finishBtn');
      await finished('animal-charades');
      const score2 = await page.evaluate(() => {
        const r = kit.store.stats('animal-charades').history.at(-1);
        return [r.level, r.misses, r.hints];
      });
      assert.deepEqual(
        score2,
        [2, 1, 0],
        'level 2: one wrong card is one miss; the acting turn never counts',
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log('Animal Charades 2: same-animal wrong card, right card, Swap, Not yet, Yes!, finish passed');
    }

    // Level 3, Four cards: the right one, the same animal doing something else and two other animals doing the same thing.
    // She taps another animal doing the same thing (one miss, the "watch how it moves" line), then the right card; Swap,
    // Not yet, Yes!, finish.
    async function level3() {
      await launch('animal-charades', 3);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(800);
      await tap('g.seatButtons[0]');
      await waitScreen('guess');
      const deal = await page.evaluate(() => neo.scene.game.deal);
      assert.equal(deal.animals.length, 4, 'level 3 deals four cards');
      const cards = await page.evaluate(() => {
        const g = neo.scene.game;
        return { size: g.layout.card, visible: g.cards.filter((c) => c.root.visible).length };
      });
      assert.equal(cards.visible, 4, 'all four cards show');
      assert.ok(cards.size >= 100, `cards are at least 100 units (${cards.size})`);
      await screenshot('animal-charades-3-portrait');
      const who = [0, 1, 2, 3].filter(
        (i) => i !== deal.target && deal.actions[i] === deal.actions[deal.target],
      );
      assert.equal(who.length, 2, 'two other animals do the same thing');
      assert.notEqual(deal.animals[who[0]], deal.animals[who[1]]);
      await tap(`g.cards[${who[0]}].root`);
      await page.waitForFunction(() => neo.scene.game.state.misses === 1 && !neo.scene.game.busy, null, {
        timeout: 25000,
      });
      await tap('g.cards[g.deal.target].root');
      await waitScreen('reveal');
      await tap('g.swapBtn');
      await waitScreen('show');
      await tap('g.readyBtn');
      await waitScreen('petguess');
      await tap('g.notYetBtn');
      await waitScreen('petguess');
      await tap('g.yesBtn');
      await waitScreen('reveal');
      await tap('g.finishBtn');
      await finished('animal-charades');
      const score3 = await page.evaluate(() => {
        const r = kit.store.stats('animal-charades').history.at(-1);
        return [r.level, r.misses, r.hints];
      });
      assert.deepEqual(
        score3,
        [3, 1, 0],
        'level 3: one wrong card is one miss; the acting turn never counts',
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log('Animal Charades 3: same-action wrong card, right card, Swap, Not yet, Yes!, finish passed');
    }
    // Level 4, Family charades: Two of us, Peek, a hand card, Peek closes; a same-animal card and a card matching neither
    // (two misses, the animal's column glows), the right card, Finish. Then alone: the right card at once, Swap, a hand
    // card, Ready, Not yet, Yes!, Finish.
    async function level4() {
      await launch('animal-charades', 4);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(800);
      await tap('g.seatButtons[1]');
      await waitScreen('guess');
      const before = await page.evaluate(() => {
        const g = neo.scene.game;
        return {
          target: g.deal.target,
          size: g.layout.card,
          visible: g.cards.filter((c) => c.root.visible).length,
        };
      });
      assert.equal(before.target, -1, 'no target before the actor picks');
      assert.equal(before.visible, 18, 'the board shows all eighteen cards');
      assert.ok(before.size >= 100, `board cards are at least 100 units (${before.size})`);
      await tap('g.peekBtn');
      await page.waitForFunction(() => neo.scene.game.handRoot.visible);
      await tap('g.handNodes[0].root');
      await page.waitForFunction(() => neo.scene.game.handPick === 0);
      // Peek's button ignores a second press too soon after the first.
      await page.waitForTimeout(400);
      await tap('g.peekBtn');
      await page.waitForFunction(() => neo.scene.game.deal.target >= 0 && !neo.scene.game.handRoot.visible);
      const t = await page.evaluate(() => neo.scene.game.deal.target);
      assert.equal(t, await page.evaluate(() => neo.scene.game.hand[0]), 'the hand card becomes the target');
      await screenshot('animal-charades-4-board-portrait');
      const col = t % 6;
      const sameAnimal = col + 6 * ((Math.floor(t / 6) + 1) % 3);
      const neither = ((col + 1) % 6) + 6 * ((Math.floor(t / 6) + 1) % 3);
      for (const [i, n] of [
        [sameAnimal, 1],
        [neither, 2],
      ]) {
        await tap(`g.cards[${i}].root`);
        await tap('g.thisBtn');
        await page.waitForFunction((m) => neo.scene.game.state.misses === m && !neo.scene.game.busy, n, {
          timeout: 25000,
        });
      }
      const glows = await page.evaluate(() =>
        neo.scene.game.cards.flatMap((c, i) => (c.glow.visible ? [i] : [])),
      );
      assert.ok(
        glows.includes(t) && glows.every((i) => i % 6 === col),
        `the target's column glows (${glows})`,
      );
      await tap(`g.cards[${t}].root`);
      await tap('g.thisBtn');
      await waitScreen('reveal');
      assert.equal(
        await page.evaluate(() => neo.scene.game.swapBtn.visible),
        false,
        'no Swap in the family seat',
      );
      await tap('g.finishBtn');
      await finished('animal-charades');
      const family = await page.evaluate(() => {
        const r = kit.store.stats('animal-charades').history.at(-1);
        return [r.level, r.misses, r.hints];
      });
      assert.deepEqual(
        family,
        [4, 2, 1],
        'family: two wrong cards are two misses and the column glow one hint',
      );

      await launch('animal-charades', 4);
      await page.waitForTimeout(800);
      await tap('g.seatButtons[0]');
      await waitScreen('guess');
      await tap('g.cards[g.deal.target].root');
      await waitScreen('reveal');
      await tap('g.swapBtn');
      await waitScreen('show');
      await tap('g.handNodes[1].root');
      await page.waitForFunction(() => neo.scene.game.readyBtn.visible);
      await tap('g.readyBtn');
      await waitScreen('petguess');
      await tap('g.notYetBtn');
      await waitScreen('petguess');
      await tap('g.yesBtn');
      await waitScreen('reveal');
      await tap('g.finishBtn');
      await finished('animal-charades');
      const solo = await page.evaluate(() => {
        const r = kit.store.stats('animal-charades').history.at(-1);
        return [r.level, r.misses, r.hints];
      });
      assert.deepEqual(solo, [4, 0, 0], 'alone: the right card at once, and the Swap turn never counts');
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Animal Charades 4: family seat (Peek, hand, two misses, column glow, reveal) and solo Swap passed',
      );
    }
  }
  return { animalCharadesPlay };
}
