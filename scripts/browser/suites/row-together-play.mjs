import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  const id = 'row-together';
  const upright = { width: 390, height: 844 };
  const waitForTrip = (index) =>
    page.waitForFunction((i) => neo.scene.game.tripIndex === i && neo.scene.game.phase === 'rowing', index, {
      timeout: 18000,
    });
  const padTap = async (side) => {
    const at = await page.evaluate((side) => {
      const { x, y } = neo.scene.game.pads[side].toGlobal({ x: 0, y: 0 });
      return { x, y };
    }, side);
    await page.touchscreen.tap(at.x, at.y);
  };
  const berth = () => page.evaluate(() => neo.scene.game.trip.berth);
  const stickers = () =>
    page.evaluate((key) => kit.store.data.stickers.filter((s) => s.game === key).length, id);
  const round = () =>
    page.evaluate((key) => {
      const { misses, hints, level } = kit.store.stats(key).history.at(-1);
      return { misses, hints, level };
    }, id);

  // ROW_LEVELS=5 (comma-separated) plays only those levels.
  const only = process.env.ROW_LEVELS?.split(',').map(Number);
  const runs = (level) => !only || only.includes(level);

  async function rowTogetherPlay() {
    await page.setViewportSize(upright);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      kit.store.data.settings.coplayHints = false;
    });
    let expected = await stickers();

    if (runs(1)) {
      await launch(id, 1);
      await waitForTrip(0);
      assert.equal(await page.evaluate(() => neo.view.upright), true);
      // Tap an empty patch away from both the drawn river and raft.
      await page.waitForTimeout(450);
      await page.touchscreen.tap(350, 580);
      await page.waitForFunction(() => neo.scene.game.state.rowed, null, { timeout: 2000 });
      assert.equal(await page.evaluate(() => neo.scene.game.state.heading), 0);
      await waitForTrip(1);
      assert.equal(await page.evaluate(() => neo.scene.game.state.rowed), false);
      await finished(id); // Watch the current finish the second trip.
      assert.deepEqual(await round(), { level: 1, misses: 0, hints: 0 });
      assert.equal(await stickers(), ++expected);
    }

    if (runs(2)) {
      await launch(id, 2, 'Mia', 'toddler');
      await waitForTrip(0);
      await page.waitForTimeout(450);
      await padTap('left');
      await padTap('right');
      await page.waitForFunction(() => neo.scene.game.note === 2);
      assert.equal(await page.evaluate(() => neo.scene.game.state.heading), 0);
      await page.waitForFunction(() => neo.scene.game.state.petActive);
      await padTap('right');
      await page.waitForFunction(() => neo.scene.game.note === 4);
      assert.equal(await page.evaluate(() => neo.scene.game.state.heading), 0);
      await waitForTrip(1);
      await finished(id);
      assert.deepEqual(await round(), { level: 2, misses: 0, hints: 0 });
      assert.equal(await stickers(), ++expected);
    }

    if (runs(3)) {
      await launch(id, 3);
      await waitForTrip(0);
      await page.waitForTimeout(450);
      for (let i = 0; i < 2; i++) {
        // The oar at the jetty's side turns away. One touch is sufficient to count this assisted docking.
        await padTap(await berth());
        await page.waitForFunction(() => neo.scene.game.state.phase === 'drifting', null, { timeout: 12000 });
        assert.equal(await page.evaluate(() => neo.scene.game.score.misses), i + 1);
        await waitForTrip(i + 1);
      }
      const help = await page.evaluate(() => {
        const g = neo.scene.game;
        return { side: g.glowSide, visible: g.glow.visible, hints: g.score.hints, misses: g.score.misses };
      });
      assert.deepEqual(help, {
        side: (await berth()) === 'right' ? 'left' : 'right',
        visible: true,
        hints: 1,
        misses: 2,
      });
      await screenshot('row-together-portrait');
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForFunction(() => !neo.view.upright);
      for (let i = 0; i < 2; i++) {
        const side = (await berth()) === 'right' ? 'left' : 'right';
        for (let j = 0; j < 5; j++) {
          await padTap(side);
          await page.waitForTimeout(690);
        }
        await page.waitForFunction(() => neo.scene.game.phase === 'delivered', null, { timeout: 12000 });
        assert.equal(await page.evaluate(() => neo.scene.game.state.direct), true);
        if (i === 0) await waitForTrip(3);
      }
      await finished(id);
      assert.deepEqual(await round(), { level: 3, misses: 2, hints: 2 });
      assert.equal(await stickers(), ++expected);
    }

    const tapArrow = async () => {
      const at = await page.evaluate(() => neo.scene.game.arrow.toGlobal({ x: 0, y: 0 }));
      await page.touchscreen.tap(at.x, at.y);
    };

    if (runs(4)) {
      // Level 4, Lily pads: two contacts after rowing, then two helped trips that clear the pad on each side.
      await page.setViewportSize(upright);
      await page.waitForFunction(() => neo.view.upright);
      await launch(id, 4, 'Mia', 'preschool');
      const lilyTrip = async (index, oarFor) => {
        await waitForTrip(index);
        await page.waitForFunction(() => neo.scene.game.gap === 0, null, { timeout: 6000 });
        for (const at of [400, 800, 800]) {
          await page.waitForTimeout(at);
          await padTap(await page.evaluate(oarFor));
        }
        await page.waitForFunction(() => neo.scene.game.arrow.visible, null, { timeout: 15000 });
        // Waiting at the dock keeps the next trip still.
        await page.waitForTimeout(1200);
        assert.equal(await page.evaluate(() => neo.scene.game.tripIndex), index);
        return page.evaluate(() => ({ leaf: neo.scene.game.state.leaf, score: { ...neo.scene.game.score } }));
      };
      const wrongOar = () => (neo.scene.game.trip.pad.x > 0 ? 'left' : 'right');
      const steeringOar = () => (neo.scene.game.trip.pad.x > 0 ? 'right' : 'left');
      for (let i = 0; i < 2; i++) {
        const trip = await lilyTrip(i, wrongOar);
        assert.equal(trip.leaf, 'miss');
        assert.equal(trip.score.misses, i + 1);
        await tapArrow();
      }
      await waitForTrip(2);
      assert.equal(
        await page.evaluate(() => neo.scene.game.glow.visible && neo.scene.game.opening.visible),
        true,
      );
      await screenshot('row-together-lily-pads-help');
      for (let i = 2; i < 4; i++) {
        const trip = await lilyTrip(i, steeringOar);
        assert.equal(trip.leaf, null);
        assert.deepEqual([trip.score.misses, trip.score.hints], [2, i - 1]);
        if (i === 3) await screenshot('row-together-lily-pads-dock');
        await tapArrow();
      }
      await finished(id);
      assert.deepEqual(await round(), { level: 4, misses: 2, hints: 2 });
      assert.equal(await stickers(), ++expected);
    }

    if (runs(5)) {
      // Level 5, Follow the picture: two wrong channels (one each side of the mirror), then two helped trips.
      await page.setViewportSize(upright);
      await page.waitForFunction(() => neo.view.upright);
      await launch(id, 5, 'Mia', 'prek');
      const forkTrip = async (index, oarFor) => {
        await waitForTrip(index);
        await page.waitForFunction(() => neo.scene.game.gap === 0, null, { timeout: 15000 });
        for (const at of [300, 800, 800]) {
          await page.waitForTimeout(at);
          await padTap(await page.evaluate(oarFor));
        }
        await page.waitForFunction(() => neo.scene.game.state.channel !== null, null, { timeout: 12000 });
        const channel = await page.evaluate(() => neo.scene.game.state.channel);
        if (index === 0) await screenshot('row-together-fork-wrong-channel');
        await page.waitForFunction(() => neo.scene.game.arrow.visible, null, { timeout: 20000 });
        // Waiting at the dock keeps the next trip still, with its board already showing.
        await page.waitForTimeout(1200);
        assert.equal(await page.evaluate(() => neo.scene.game.tripIndex), index);
        return page.evaluate(
          (channel) => ({
            took: channel === neo.scene.game.trip.berth ? 'picture' : 'other',
            direct: neo.scene.game.state.direct,
            score: { ...neo.scene.game.score },
          }),
          channel,
        );
      };
      // The near oar turns the raft toward the other channel; the far oar toward the picture's sign.
      const nearOar = () => neo.scene.game.trip.berth;
      const farOar = () => (neo.scene.game.trip.berth === 'left' ? 'right' : 'left');
      const sides = [];
      for (let i = 0; i < 2; i++) {
        sides.push(await berth());
        const trip = await forkTrip(i, nearOar);
        assert.deepEqual([trip.took, trip.direct, trip.score.misses], ['other', false, i + 1]);
        await tapArrow();
      }
      await waitForTrip(2);
      assert.equal(
        await page.evaluate(() => neo.scene.game.glow.visible && neo.scene.game.channel.visible),
        true,
      );
      await screenshot('row-together-fork-help');
      for (let i = 2; i < 4; i++) {
        sides.push(await berth());
        const trip = await forkTrip(i, farOar);
        assert.deepEqual([trip.took, trip.direct], ['picture', true]);
        assert.deepEqual([trip.score.misses, trip.score.hints], [2, i - 1]);
        if (i === 3) await screenshot('row-together-fork-dock');
        await tapArrow();
      }
      // The four authored trips put the picture on both sides, so both sides were rowed cleanly or missed.
      assert.ok(sides.includes('left') && sides.includes('right'));
      await finished(id);
      assert.deepEqual(await round(), { level: 5, misses: 2, hints: 2 });
      assert.equal(await stickers(), ++expected);
    }
    if (runs(6)) {
      // Level 6, Just enough: two wrong crates (trip 1's is one short), then two helped trips that count on.
      await page.setViewportSize(upright);
      await page.waitForFunction(() => neo.view.upright);
      await launch(id, 6, 'Mia', 'school');
      const ready = (i) =>
        page.waitForFunction(
          (i) =>
            neo.scene.game.tripIndex === i &&
            neo.scene.game.phase === 'ready' &&
            neo.scene.game.arrow.visible,
          i,
          { timeout: 30000 },
        );
      const loadTrip = async (index, oarFor) => {
        await ready(index);
        // Nothing moves while she counts.
        await page.waitForTimeout(900);
        assert.equal(await page.evaluate(() => neo.scene.game.state.frame), 0);
        if (index === 0) await screenshot('row-together-load-start');
        if (index === 2) await screenshot('row-together-load-help');
        if (index === 1)
          // Make trip 2's other crate one too many, so the round also shows the too-many correction.
          await page.evaluate(() => {
            const g = neo.scene.game;
            const other = g.trip.goal === 'left' ? 'right' : 'left';
            g.trip.load[other] = g.trip.load.want - g.trip.load.have + 1;
            g.crates[other].set(g.trip.load[other]);
          });
        await tapArrow();
        await page.waitForFunction(
          () => neo.scene.game.phase === 'rowing' && neo.scene.game.gap === 0,
          null,
          {
            timeout: 5000,
          },
        );
        for (const at of [300, 800, 800]) {
          await page.waitForTimeout(at);
          await padTap(await page.evaluate(oarFor));
        }
        await page.waitForFunction(() => neo.scene.game.phase === 'delivered', null, { timeout: 20000 });
        const load = await page.evaluate(() => ({ ...neo.scene.game.trip.load }));
        const channel = await page.evaluate(() => neo.scene.game.state.channel);
        const got = load.have + load[channel];
        if (index === 1) {
          await page.waitForFunction(() => neo.scene.game.slotState.extra > 0, null, { timeout: 8000 });
          await screenshot('row-together-load-extra');
        }
        if (index === 0) {
          await page.waitForFunction(() => neo.scene.game.slotState.blink, null, { timeout: 8000 });
          await page.waitForTimeout(700);
          await screenshot('row-together-load-short');
        }
        // The jetty correction always ends with the order filled and nothing extra left over, then the next trip.
        await page.waitForFunction(
          (want) => {
            const { filled, extra, blink } = neo.scene.game.slotState;
            return filled === want && extra === 0 && !blink;
          },
          load.want,
          { timeout: 20000 },
        );
        const score = await page.evaluate(() => ({ ...neo.scene.game.score }));
        await page.waitForFunction(
          (i) => neo.scene.game.tripIndex !== i || neo.scene.game.phase === 'done',
          index,
          {
            timeout: 20000,
          },
        );
        return { load, got, score };
      };
      const nearOar = () => neo.scene.game.trip.goal;
      const farOar = () => (neo.scene.game.trip.goal === 'left' ? 'right' : 'left');
      const results = [];
      for (let i = 0; i < 2; i++) {
        const trip = await loadTrip(i, nearOar);
        assert.notEqual(trip.got, trip.load.want);
        assert.equal(trip.score.misses, i + 1);
        results.push(trip.got < trip.load.want ? 'short' : 'extra');
      }
      assert.deepEqual(results, ['short', 'extra']);
      for (let i = 2; i < 4; i++) {
        await ready(i);
        assert.equal(
          await page.evaluate(() => neo.scene.game.glow.visible && neo.scene.game.channel.visible),
          true,
        );
        const trip = await loadTrip(i, farOar);
        assert.equal(trip.got, trip.load.want);
        assert.deepEqual([trip.score.misses, trip.score.hints], [2, i - 1]);
        if (i === 3) assert.ok(trip.load.want > 10);
      }
      await finished(id);
      assert.deepEqual(await round(), { level: 6, misses: 2, hints: 2 });
      assert.equal(await stickers(), ++expected);
      log(`Row Together level 6: wrong crates ${results.join(' and ')}, two helped trips past ten`);
    }
    log(
      'Row Together: free watching, both oars, pet fallback, two misses and two glows, rotation, lily pads with two contacts and two helped trips, follow the picture with two wrong channels and two helped trips, a sticker per level',
    );
  }
  return { rowTogetherPlay };
}
