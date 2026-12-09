import assert from 'node:assert/strict';

/**
 * Outcrop Detective at 390 × 625 with captions, through Lantern Lake's page. Level 1: a wrong Check (one miss), Show a
 * hint (one hint), taps to the fitting ribbon, Play, Check and Yes. Level 2: two drags that return their card (off the ribbon, and a cancelled touch), drags to a fitting ribbon, Yes (a miss; the ribbon
 * becomes the other story), Not enough to tell, an uninformative look (a miss; misses glow per step, so nothing glows yet),
 * the lens closed by a tap, the sand look, the one fitting ribbon and Check. One sticker each, back to the same page.
 */
export function createSuite({ page, ready, scene, finished, screenshot, log }) {
  async function outcropDetectivePlay() {
    const id = 'outcrop-detective';
    const portrait = { width: 390, height: 625 };
    const landscape = { width: 625, height: 390 };
    await ready();
    const tap = async (expression) => {
      const { x, y } = await page.evaluate((expression) => {
        const node = Function(`return (${expression})`)();
        const area = node.hitArea;
        const p = area
          ? node.toGlobal({ x: area.x + (area.width ?? 0) / 2, y: area.y + (area.height ?? 0) / 2 })
          : node.getGlobalPosition();
        return { x: p.x, y: p.y };
      }, expression);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(145);
    };
    const centre = (expression) =>
      page.evaluate((expression) => {
        const node = Function(`return (${expression})`)();
        const area = node.hitArea;
        const p = node.toGlobal({ x: area.x + area.width / 2, y: area.y + area.height / 2 });
        return { x: p.x, y: p.y };
      }, expression);
    /** Drags with the mouse from one node to another node (or a point); `cancel` ends it with a system pointercancel. */
    const drag = async (from, to, { cancel = false } = {}) => {
      const a = await centre(from);
      const b = typeof to === 'string' ? await centre(to) : to;
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
      await page.mouse.move(b.x, b.y, { steps: 4 });
      if (cancel)
        await page.evaluate(() =>
          document
            .querySelector('canvas')
            .dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })),
        );
      await page.mouse.up();
      await page.waitForTimeout(600);
    };
    const game = 'neo.scene.game';
    const state = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          ribbon: g.s.ribbon.join(''),
          step: g.s.step,
          record: g.s.record,
          truth: g.s.round.truth,
          cross: g.s.round.cross,
          hidden: g.s.round.hidden,
          brushed: g.s.brushed.join('+'),
          looked: g.s.looked.join('+'),
          picked: g.picked,
          looks: g.s.round.looks,
          misses: g.s.misses,
          hints: g.s.hints,
          glow: g.glow,
          lens: g.lensOpen,
          built: g.built,
        };
      });
    const swapTo = async (target, how = 'tap') => {
      for (let i = 0; i < target.length; i++) {
        const r = (await state()).ribbon;
        if (r[i] === target[i]) continue;
        if (how === 'drag') {
          await drag(`${game}.cards[${r.indexOf(target[i])}].node`, `${game}.cards[${i}].node`);
          continue;
        }
        await tap(`${game}.cards[${i}].node`);
        await tap(`${game}.cards[${r.indexOf(target[i])}].node`);
      }
      assert.equal((await state()).ribbon, target);
    };
    const stickers = () =>
      page.evaluate((id) => kit.store.data.stickers.filter((s) => s.game === id).length, id);
    const launch = async (level) => {
      await page.setViewportSize(landscape);
      await page.evaluate(
        ({ id, level }) => {
          kit.store.entry.birth = null;
          kit.store.entry.startBand = kit.store.data.profile.band = 'grownup';
          kit.store.data.settings.showWords = true;
          kit.store.data.settings.howToCards = false;
          kit.store.stats(id).pinned = level;
          if (neo.scene.constructor.name !== 'LandScene' || neo.scene.land?.id !== 'lantern-lake')
            neo.go.land('lantern-lake');
        },
        { id, level },
      );
      await scene('LandScene');
      while (await page.evaluate((id) => !neo.scene.showing.some(({ mod }) => mod.id === id), id)) {
        const current = await page.evaluate(() => neo.scene.page);
        assert.equal(
          await page.evaluate(
            () => neo.scene.nextArrow.visible || neo.scene.page < neo.scene.pages.length - 1,
          ),
          true,
          'Outcrop Detective is on a Lantern Lake page',
        );
        await page.evaluate(() => neo.scene.turnPage(1));
        await page.waitForFunction((current) => neo.scene.page !== current, current, { timeout: 5000 });
        await page.waitForTimeout(300);
      }
      const landPage = await page.evaluate(() => neo.scene.page);
      await tap(`neo.scene.showing.find(({ mod }) => mod.id === '${id}').node`);
      await scene('GameScene');
      await page.waitForFunction(() => neo.scene.game && neo.scene.place.mode !== 'none');
      await page.setViewportSize(portrait);
      await page.waitForFunction(() => neo.view.upright);
      return landPage;
    };
    const done = async (landPage, want) => {
      await finished(id);
      const last = await page.evaluate((id) => {
        const { misses, hints, level } = kit.store.stats(id).history.at(-1);
        return { misses, hints, level };
      }, id);
      assert.deepEqual(last, want);
      await page.waitForFunction(() => neo.scene.after?.home);
      await tap('neo.scene.after.home');
      await scene('LandScene');
      assert.deepEqual(await page.evaluate(() => [neo.scene.land.id, neo.scene.page]), [
        'lantern-lake',
        landPage,
      ]);
    };

    const before = await stickers();
    // OUTCROP_LEVELS=6 plays level 6 alone; the default plays levels 1 to 6.
    const levels = (process.env.OUTCROP_LEVELS ?? '1,2,3,4,5,6').split(',').map(Number);
    let landPage;
    let s;
    if (levels.includes(1) || levels.includes(2)) {
      // Level 1.
      landPage = await launch(1);
      s = await state();
      assert.equal(s.step, 'order');
      assert.notEqual(s.ribbon, 'ABXC');
      await tap(`${game}.checkButton.node`);
      await tap(`${game}.checkButton.node`); // the same wrong ribbon again: free
      s = await state();
      assert.deepEqual([s.misses, s.hints], [1, 0]);
      // Show a hint (the pause sheet's action): one card moves, one hint.
      const r0 = s.ribbon;
      await page.evaluate(() => neo.scene.game.askForHint());
      s = await state();
      assert.notEqual(s.ribbon, r0);
      assert.equal(s.hints, 1);
      await swapTo('ABXC');
      await tap(`${game}.play.node`);
      await page.waitForFunction(() => neo.scene.game.built === 4 && !neo.scene.game.playing, null, {
        timeout: 30000,
      });
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure');
      await tap(`${game}.answers[0].node`);
      await done(landPage, { misses: 1, hints: 1, level: 1 });

      // Level 2.
      landPage = await launch(2);
      s = await state();
      assert.deepEqual([s.step, s.record], ['order', 'sand']);
      // Drag-to-swap: a release off the ribbon and a cancelled touch return the card; a drag onto a card swaps the two.
      const r2 = s.ribbon;
      await drag(`${game}.cards[0].node`, await centre(`${game}.play.node`));
      await drag(`${game}.cards[0].node`, `${game}.cards[2].node`, { cancel: true });
      s = await state();
      assert.deepEqual([s.ribbon, s.misses], [r2, 0], 'an off-ribbon or cancelled drag changes nothing');
      assert.deepEqual(
        await page.evaluate(() =>
          neo.scene.game.cards.map((b, i) => b.node.x === neo.scene.game.cardDrags[i].home.x),
        ),
        [true, true, true, true],
        'every card is back in its place',
      );
      await swapTo('ABXC', 'drag');
      assert.equal((await state()).misses, 0, 'a drag is never a miss');
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure');
      await tap(`${game}.answers[0].node`); // Yes: a miss, and the ribbon becomes the other story that fits
      s = await state();
      assert.deepEqual([s.misses, s.ribbon], [1, 'AXBC']);
      await tap(`${game}.answers[1].node`);
      s = await state();
      assert.equal(s.step, 'look');
      const wrong = s.looks.findIndex((l) => l !== 'look-sand');
      await tap(`${game}.lookCards[${wrong}].node`); // a preview: free
      assert.equal((await state()).misses, 1);
      await tap(`${game}.lookButton.node`);
      s = await state();
      assert.deepEqual([s.misses, s.hints, s.lens], [2, 0, true]);
      await tap(`${game}.cards[0].node`); // any tap closes the lens
      assert.equal((await state()).lens, false);
      await tap(`${game}.lookCards[${s.looks.indexOf('look-sand')}].node`);
      await tap(`${game}.lookButton.node`);
      await tap(`${game}.cards[0].node`);
      s = await state();
      assert.deepEqual([s.step, s.record, s.lens], ['again', 'sand-off', false]);
      await screenshot('outcrop-detective-portrait');
      await swapTo(s.truth === 'cut' ? 'ABXC' : 'AXBC');
      await tap(`${game}.checkButton.node`);
      await done(landPage, { misses: 2, hints: 0, level: 2 });
      assert.equal(await stickers(), before + 2);
      log(
        'outcrop detective: level 1 one miss one hint, level 2 two misses no hint, two stickers, same Lantern Lake page',
      );
    }

    if (levels.includes(3)) {
      // Level 3 (grown-up): five cards, two rocks, sand on the crossing. A wrong Check, Show a hint, a wrong Yes, Not
      // enough to tell, an uninformative look, the crossing look, the one fitting story and Check: one sticker.
      const stickers0 = await stickers();
      landPage = await launch(3);
      s = await state();
      assert.deepEqual([s.step, s.record, s.ribbon.length], ['order', 'sand', 5]);
      await screenshot('outcrop-detective-3-portrait');
      await tap(`${game}.checkButton.node`);
      s = await state();
      assert.deepEqual([s.misses, s.hints], [1, 0]);
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.equal((await state()).hints, 1);
      await swapTo('ABXYC');
      await tap(`${game}.play.node`);
      await page.waitForFunction(() => neo.scene.game.built === 5 && !neo.scene.game.playing, null, {
        timeout: 40000,
      });
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure');
      await tap(`${game}.answers[0].node`); // Yes: a miss, and the ribbon becomes the other story that fits
      s = await state();
      assert.deepEqual([s.misses, s.ribbon], [2, 'ABYXC']);
      await tap(`${game}.answers[1].node`);
      s = await state();
      assert.equal(s.step, 'look');
      const wrong3 = s.looks.findIndex((l) => l !== 'look-cross');
      await tap(`${game}.lookCards[${wrong3}].node`);
      await tap(`${game}.lookButton.node`);
      s = await state();
      assert.deepEqual([s.misses, s.lens], [3, true]);
      await tap(`${game}.cards[0].node`);
      await tap(`${game}.lookCards[${s.looks.indexOf('look-cross')}].node`);
      await tap(`${game}.lookButton.node`);
      await screenshot('outcrop-detective-3-crossing');
      await tap(`${game}.cards[0].node`);
      s = await state();
      assert.deepEqual([s.step, s.record], ['again', 'sand-off']);
      await screenshot('outcrop-detective-3-sand-off');
      await swapTo(s.cross === 'pale-cuts-dark' ? 'ABXYC' : 'ABYXC');
      await tap(`${game}.checkButton.node`);
      await done(landPage, { misses: 3, hints: 1, level: 3 });
      assert.equal(await stickers(), stickers0 + 1);
      log(
        'outcrop detective level 3: five cards and two rocks at 390 × 625, a wrong Check, a hint, a wrong Yes, an uninformative look, the crossing look, three misses one hint, one sticker',
      );
    }

    if (levels.includes(4)) {
      // Level 4 (grown-up): sand on the crossing, but C decides. A wrong Check, a hint, swap to the fitting
      // ribbon, Play, Check, a wrong Not enough to tell (plays swapped story + red C ring), Yes, one sticker.
      const stickers0 = await stickers();
      landPage = await launch(4);
      s = await state();
      assert.deepEqual([s.step, s.record, s.ribbon.length], ['order', 'sand', 5]);
      await tap(`${game}.checkButton.node`);
      s = await state();
      assert.deepEqual([s.misses, s.hints], [1, 0]);
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.equal((await state()).hints, 1);
      const fit4 = s.cross === 'pale-cuts-dark' ? 'ABXCY' : 'ABYCX';
      await swapTo(fit4);
      await tap(`${game}.play.node`);
      await page.waitForFunction(() => neo.scene.game.built === 5 && !neo.scene.game.playing, null, {
        timeout: 40000,
      });
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure');
      await tap(`${game}.answers[1].node`); // Not enough to tell: a miss, plays swapped story and pulses C
      await page.waitForFunction(
        () =>
          neo.scene.game.pulse?.rule === 'cut' &&
          neo.scene.game.pulse?.layer === 'C' &&
          !neo.scene.game.playing,
        null,
        { timeout: 40000 },
      );
      s = await state();
      assert.deepEqual([s.misses, s.step, s.ribbon], [2, 'sure', fit4]);
      await screenshot('outcrop-detective-4-portrait');
      await tap(`${game}.answers[0].node`); // Yes, only this story: closes directly
      await done(landPage, { misses: 2, hints: 1, level: 4 });
      assert.equal(await stickers(), stickers0 + 1);
      log(
        'outcrop detective level 4: sand on the crossing while C decides at 390 × 625, wrong Check, hint, wrong Not enough to tell with C ring, Yes, one sticker',
      );
    }

    if (levels.includes(5)) {
      // Level 5 (grown-up): two drifts. A wrong Check, a hint, the middle story, a wrong Yes, Not enough to tell,
      // where the dark rock meets A (a miss), the crossing look, Check (still two stories), Not enough to tell again,
      // the brushed card ignored, the cap look, the final Check: three misses, one hint, one sticker.
      const stickers0 = await stickers();
      landPage = await launch(5);
      s = await state();
      assert.deepEqual([s.step, s.brushed, s.ribbon.length], ['order', '', 5]);
      await screenshot('outcrop-detective-5-portrait');
      const truth5 = s.hidden === 'X' ? 'ABYXC' : 'ABXYC';
      await tap(`${game}.checkButton.node`);
      assert.deepEqual([(await state()).misses, (await state()).hints], [1, 0]);
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.equal((await state()).hints, 1);
      await swapTo(truth5);
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure');
      await tap(`${game}.answers[0].node`); // Yes: a miss, and the ribbon becomes another story that fits
      s = await state();
      assert.equal(s.misses, 2);
      assert.notEqual(s.ribbon, truth5);
      await tap(`${game}.answers[1].node`);
      s = await state();
      assert.equal(s.step, 'look');
      await tap(`${game}.lookCards[${s.looks.indexOf('look-low')}].node`);
      await tap(`${game}.lookButton.node`);
      s = await state();
      assert.deepEqual([s.misses, s.lens], [3, true]);
      await tap(`${game}.cards[0].node`);
      await tap(`${game}.lookCards[${s.looks.indexOf('look-cross')}].node`);
      await tap(`${game}.lookButton.node`);
      await tap(`${game}.cards[0].node`);
      s = await state();
      assert.deepEqual([s.step, s.brushed], ['again', 'cross']);
      await screenshot('outcrop-detective-5-crossing-off');
      await swapTo(truth5);
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure'); // two stories still fit
      await tap(`${game}.answers[1].node`);
      s = await state();
      assert.equal(s.step, 'look');
      await tap(`${game}.lookCards[${s.looks.indexOf('look-cross')}].node`); // brushed: not a target
      assert.equal((await state()).picked, null);
      await tap(`${game}.lookCards[${s.looks.indexOf('look-cap')}].node`);
      await tap(`${game}.lookButton.node`);
      await screenshot('outcrop-detective-5-cap-lens');
      await tap(`${game}.cards[0].node`);
      s = await state();
      assert.deepEqual([s.step, s.brushed], ['again', 'cross+cap']);
      await swapTo(truth5);
      await tap(`${game}.checkButton.node`);
      await done(landPage, { misses: 3, hints: 1, level: 5 });
      assert.equal(await stickers(), stickers0 + 1);
      log(
        'outcrop detective level 5: two drifts at 390 × 625, wrong Check, hint, wrong Yes, look-low, crossing look, still two stories, brushed card ignored, cap look, three misses one hint, one sticker',
      );
    }

    if (levels.includes(6)) {
      // Level 6 (grown-up): two rocks apart, nothing hidden. A wrong Check, a hint, a fitting ribbon, Play,
      // wrong Yes (swaps to other story), Not enough to tell, One more look with look-gap (free), No look can tell:
      // two misses, one hint, one sticker.
      const stickers0 = await stickers();
      landPage = await launch(6);
      s = await state();
      assert.deepEqual([s.step, s.record, s.ribbon.length], ['order', 'seen', 5]);
      await screenshot('outcrop-detective-6-portrait');
      await tap(`${game}.checkButton.node`);
      assert.deepEqual([(await state()).misses, (await state()).hints], [1, 0]);
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.equal((await state()).hints, 1);
      await swapTo('ABXYC');
      await tap(`${game}.play.node`);
      await page.waitForFunction(() => neo.scene.game.built === 5 && !neo.scene.game.playing, null, {
        timeout: 40000,
      });
      await tap(`${game}.checkButton.node`);
      assert.equal((await state()).step, 'sure');
      await tap(`${game}.answers[0].node`); // Yes: a miss, swaps to ABYXC and plays
      await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 40000 });
      s = await state();
      assert.deepEqual([s.misses, s.ribbon, s.step], [2, 'ABYXC', 'sure']);
      await tap(`${game}.answers[1].node`); // Not enough to tell -> decide
      assert.equal((await state()).step, 'decide');
      await tap(`${game}.answers[0].node`); // One more look (free) -> look
      s = await state();
      assert.deepEqual([s.step, s.misses], ['look', 2]);
      await tap(`${game}.lookCards[${s.looks.indexOf('look-gap')}].node`);
      await tap(`${game}.lookButton.node`);
      s = await state();
      assert.deepEqual([s.misses, s.lens, s.step, s.looked], [2, true, 'decide', 'look-gap']);
      await tap(`${game}.cards[0].node`);
      assert.equal((await state()).lens, false);
      await tap(`${game}.answers[1].node`); // No look can tell -> closes
      await done(landPage, { misses: 2, hints: 1, level: 6 });
      assert.equal(await stickers(), stickers0 + 1);
      log(
        'outcrop detective level 6: rocks apart at 390 × 625, wrong Check, hint, wrong Yes, Not enough to tell, One more look with look-gap, No look can tell, two misses one hint, one sticker',
      );
    }
  }
  return { outcropDetectivePlay };
}
