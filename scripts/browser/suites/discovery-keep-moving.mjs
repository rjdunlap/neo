import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, scene, screenshot }) {
  /**
   * D6: Keep moving in a Little surprises mix, both switches on (`DISCOVERY_ONLY=keep-moving`). Speech is off in check
   * servers, so each result's queue keeps its silent pacing and the handoff comes by itself: the script waits, never taps Next.
   */
  async function discoveryKeepMoving() {
    const where = () =>
      page.evaluate(() => ({
        id: neo.scene.mod?.id,
        card: !!neo.scene.helpCard,
        game: !!neo.scene.game,
        finished: !!neo.scene.finished,
        lead: neo.scene.mixRound?.lead ?? null,
      }));
    const play = async () => {
      await page.evaluate(() => {
        const card = neo.scene.helpCard,
          buttons = card.body.children.flatMap((c) => c.children ?? []).filter((c) => c.radius === 62);
        if (buttons.length !== 1) throw Error('Missing intro Play');
        kit.tapOn(buttons[0]);
      });
      await page.waitForFunction(() => !!neo.scene.game && !neo.scene.helpCard);
    };
    const finish = () => page.evaluate(() => neo.scene.finish({ misses: 0, hints: 0 }));
    /** The next stop's scene, opened by the handoff: on its card, or (introduced) straight into its round. */
    const handedTo = (id, card) =>
      page.waitForFunction(
        ([id, card]) =>
          !neo.switching &&
          neo.scene.mod?.id === id &&
          neo.scene.mixRound?.lead === 'keep' &&
          (card ? !!neo.scene.helpCard && !neo.scene.game : !!neo.scene.game && !neo.scene.helpCard),
        [id, card],
        { timeout: 30000 },
      );
    const result = () =>
      page.waitForFunction(
        () => !neo.switching && neo.scene.resultReady && neo.scene.mixControls?.tile.visible,
        undefined,
        { timeout: 15000 },
      );
    const mixState = () =>
      page.evaluate(async () => {
        const { mixMemory } = await import('/src/app/discovery.ts');
        return mixMemory.live(kit.store.data)?.state.items.map((i) => i.state) ?? null;
      });

    await page.evaluate(async () => {
      const { discoveryMemory, introMemory, mixMemory } = await import('/src/app/discovery.ts');
      discoveryMemory.clear();
      introMemory.clear();
      mixMemory.end();
      kit.store.data.games = {};
      kit.store.data.stickers = [];
      kit.store.entry.birth = null;
      kit.store.entry.startBand = 'lap';
      kit.store.data.profile.band = 'lap';
      kit.store.data.settings.howToCards = true;
      kit.store.data.settings.keepMoving = true;
      neo.go.place('lap');
    });
    await scene('ExploreScene');
    await page.evaluate(() => {
      const s = neo.scene;
      s.scroll = 0;
      const p = s.mixSpot.node.toGlobal({ x: 0, y: -70 });
      kit.tap(p.x, p.y);
    });
    await page.waitForFunction(
      () => !neo.switching && neo.scene.mod?.id === 'bubble-pop' && !!neo.scene.helpCard,
    );

    // First mix of the visit: nothing is introduced yet, so each handoff opens the next stop's card and waits for Play.
    await play();
    await page.setViewportSize({ width: 390, height: 844 });
    await finish();
    await result();
    assert.equal(await page.evaluate(() => neo.scene.mixPause?.visible), true, 'Pause on a mix result');
    await screenshot('keep-moving-result-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await handedTo('sing-along-barn', true);
    await page.waitForTimeout(1500);
    assert.deepEqual(await where(), {
      id: 'sing-along-barn',
      card: true,
      game: false,
      finished: false,
      lead: 'keep',
    });
    await play();
    await finish();
    await handedTo('fill-dump', true);
    await play();
    await finish();
    await result();
    // The last stop: All done waits, with no Pause, and nothing presses it.
    assert.deepEqual(await page.evaluate(() => [neo.scene.mixControls.next, neo.scene.mixPause?.visible]), [
      null,
      false,
    ]);
    await page.waitForTimeout(6000);
    assert.deepEqual(await where(), {
      id: 'fill-dump',
      card: false,
      game: true,
      finished: true,
      lead: 'keep',
    });
    assert.deepEqual(await mixState(), ['played', 'played', 'played']);
    log('Keep moving: first mix hands each result to the next card, which waits for Play; All done waits');

    // Again mix: the first stop has its card (no handoff led there); introduced stops after it go straight into their rounds.
    await page.evaluate(() => kit.tapOn(neo.scene.mixControls.tile));
    await page.waitForFunction(
      () => !neo.switching && neo.scene.constructor.name === 'ExploreScene' && !!neo.scene.mix.sheet?.ending,
    );
    await page.evaluate(() => kit.tapOn(neo.scene.mix.sheet.againButton));
    await page.waitForFunction(
      () => !neo.switching && neo.scene.mod?.id === 'bubble-pop' && !!neo.scene.helpCard,
    );
    await play();
    await finish();
    await handedTo('sing-along-barn', false);
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), 4);
    await finish();
    // Pause holds this result and the rest of the mix; the Next stop tile still works by a press, onto an ordinary card.
    await result();
    await page.waitForTimeout(300); // a frame or two, as a finger would take
    await page.evaluate(() => kit.tapOn(neo.scene.mixPause));
    await page.waitForTimeout(6000);
    assert.deepEqual(await where(), {
      id: 'sing-along-barn',
      card: false,
      game: true,
      finished: true,
      lead: 'keep',
    });
    assert.equal(
      await page.evaluate(async () =>
        (await import('/src/app/discovery.ts')).mixMemory.paused(kit.store.data),
      ),
      true,
    );
    await page.evaluate(() => kit.tapOn(neo.scene.mixControls.tile));
    await page.waitForFunction(
      () => !neo.switching && neo.scene.mod?.id === 'fill-dump' && !!neo.scene.helpCard && !neo.scene.game,
    );
    assert.equal(await page.evaluate(() => neo.scene.mixRound.lead ?? null), null);
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), 5);
    log(
      'Keep moving: Again mix goes straight into an introduced stop; Pause holds the result and the rest of the mix',
    );
    assert.deepEqual(errors, []);
  }

  return { discoveryKeepMoving };
}
