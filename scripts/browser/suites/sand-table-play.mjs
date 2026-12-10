import assert from 'node:assert/strict';

export function createSuite({ page, log, scene, tap, screenshot, launch, finished }) {
  /** Sand Table: level 1 (pour, scoop, flag); level 3 in portrait (spill into the pail and back, an empty-bucket pour, a requested hint, Show); level 4 in portrait (breeze, one wrong pad, one hint, the right pad). */
  async function sandTablePlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('sand-table').history.at(-1);
        return [r.misses, r.hints];
      });
    const st = () =>
      page.evaluate(() => {
        const s = neo.scene.game.state;
        return { bucket: s.bucket, pail: s.pail, sum: s.h.reduce((a, b) => a + b, 0), flag: s.flag };
      });
    const tap = async (name, i = 0) => {
      await page.evaluate(
        ([name, i]) => kit.tapOn(neo.scene.game[name][i] ?? neo.scene.game[name]),
        [name, i],
      );
      await page.waitForTimeout(450);
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    // `SAND_TABLE_PHONE=1` (batch `sand-table upright`): level 3 on a phone held upright, so the upright layout is the one
    // played rather than the turn prompt: pour into the middle bay, scoop it back, tap the flag.
    if (process.env.SAND_TABLE_PHONE === '1') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      await launch('sand-table', 3, 'Mia', 'school');
      await page.waitForTimeout(600);
      assert.equal(
        await page.evaluate(() => neo.view.upright === true && neo.turning === false),
        true,
        'level 3 plays upright, no turn prompt',
      );
      await tap('bayNodes', 1);
      assert.ok((await st()).sum > 0, 'a pour landed on the tray');
      await tap('paddleNodes', 1);
      await screenshot('sand-table-3-upright');
      await tap('flagNode');
      await finished('sand-table');
      assert.deepEqual(await score(), [0, 0]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log('Sand Table 3 upright phone (390 × 844): pour, scoop, flag, saved 0/0; passed');
      return;
    }
    // `SAND_TABLE_ONLY=5` (batch `sand-table 3`): level 5 on a phone held upright: the plain run, the top mat, the mat run,
    // one wrong pad (the plain cup), the counting hint, the right pad; saved 1 miss, 1 hint. `SAND_TABLE_ONLY=7` plays level 7
    // the same way with the crest mat (two grains against three), the wrong pad Same and the matching hint.
    const fairLevel = Number(process.env.SAND_TABLE_ONLY);
    if (fairLevel === 5 || fairLevel === 7) {
      const close = fairLevel === 7;
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      await launch('sand-table', fairLevel, 'Mia', 'school');
      await page.waitForTimeout(600);
      const five = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          const f = g.state.fair;
          return {
            upright: neo.view.upright === true,
            playing: g.playing,
            plain: !!f.plain,
            matRun: !!f.matRun,
            top: f.top,
            laid: f.laid,
            cards: g.matCards.map((c) => c.visible),
            pads: g.fairPads.map((p) => p.visible),
            kinds: g.fairKinds,
            cups: { ...g.cupCount },
            quiz: { ...g.state.quiz },
            pairs: g.cupPairs,
          };
        });
      assert.equal((await five()).upright, true, `level ${fairLevel} plays upright`);
      await tap('bayNodes', 1);
      assert.equal((await five()).plain, false, 'a tray tap before the plain run does not blow');
      await tap('matCards', 0);
      assert.equal((await five()).laid, null, 'no mat before the plain run');
      await tap('breezeNode');
      await page.waitForFunction(() => !neo.scene.game.playing && neo.scene.game.matCards[0].visible, null, {
        timeout: 10000,
      });
      let v = await five();
      assert.equal(v.cups.plain, 3, 'three grains in the plain cup');
      await tap('matCards', v.top);
      assert.equal((await five()).laid, v.top);
      await tap('breezeNode');
      await page.waitForFunction(() => !neo.scene.game.playing && neo.scene.game.fairPads[0].visible, null, {
        timeout: 10000,
      });
      v = await five();
      assert.equal(
        v.cups.mat,
        close ? 2 : 1,
        close ? 'just one fewer: two grains' : 'one grain in the mat cup',
      );
      await screenshot(`sand-table-${fairLevel}-upright`);
      await tap('fairPads', v.kinds.indexOf(close ? 'same' : 'plain'));
      assert.equal((await five()).quiz.misses, 1);
      await page.evaluate(() => neo.scene.game.askForHint());
      await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 15000 });
      assert.equal((await five()).quiz.hints, 1);
      if (close) {
        assert.equal((await five()).pairs, 2, 'the matching hint joined two pairs');
        await screenshot('sand-table-7-match');
      }
      await tap('fairPads', v.kinds.indexOf('mat'));
      await finished('sand-table');
      assert.deepEqual(await score(), [1, 1]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        close
          ? 'Sand Table 7 upright phone (390 × 844): plain run, crest mat, mat run (3 vs 2), wrong pad Same, matching hint, right pad, saved 1/1; passed'
          : 'Sand Table 5 upright phone (390 × 844): plain run, top mat, mat run, wrong pad, counting hint, right pad, saved 1/1; passed',
      );
      return;
    }
    // `SAND_TABLE_ONLY=6` (batch `sand-table 3`): level 6 on a phone held upright: A + C (a third piece refused), Test breeze
    // (both goals missed, one miss), the dotted-path hint, then A off and D on, and the test that keeps the path and builds the
    // dune; saved 1 miss, 1 hint.
    if (process.env.SAND_TABLE_ONLY === '6') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      await launch('sand-table', 6, 'Mia', 'school');
      await page.waitForTimeout(600);
      const six = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          const r = g.state.dune;
          return {
            upright: neo.view.upright === true,
            placed: [...r.placed],
            last: r.last?.outcome ?? null,
            quiz: { ...g.state.quiz },
          };
        });
      const settled = () =>
        page.waitForFunction(() => !neo.scene.game.playing && !neo.scene.game.duneShown, null, {
          timeout: 20000,
        });
      assert.equal((await six()).upright, true, 'level 6 plays upright');
      await tap('spotPads', 0);
      await tap('spotPads', 2);
      await tap('spotPads', 1);
      assert.deepEqual((await six()).placed, [0, 2], 'a third piece is refused');
      await tap('breezeNode');
      // the test's result holds on the tray before it smooths back
      await page.waitForFunction(
        () => {
          const g = neo.scene.game;
          return g.duneShown && g.target && g.target.join() === g.duneShown.after.join();
        },
        null,
        { timeout: 20000 },
      );
      await page.waitForTimeout(700);
      await screenshot('sand-table-6-upright');
      await settled();
      let v = await six();
      assert.equal(v.last, 'both', 'A + C misses both goals');
      assert.equal(v.quiz.misses, 1);
      assert.deepEqual(v.placed, [0, 2], 'the pieces stay after a test');
      await page.evaluate(() => neo.scene.game.askForHint());
      await settled();
      assert.equal((await six()).quiz.hints, 1, 'the dotted-path hint counts once');
      await tap('spotPads', 0);
      await tap('spotPads', 3);
      assert.deepEqual((await six()).placed, [2, 3]);
      await tap('breezeNode');
      await finished('sand-table');
      assert.deepEqual(await score(), [1, 1]);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Sand Table 6 upright phone (390 × 844): A + C, third piece refused, failed test, path hint, C + D, both goals met, saved 1/1; passed',
      );
      return;
    }
    await launch('sand-table', 1, 'Mia', 'toddler');
    await page.waitForTimeout(800);
    assert.equal((await st()).flag, false);
    await tap('bayNodes', 0);
    let a = await st();
    assert.equal(a.bucket, 33);
    assert.equal(a.flag, true);
    await tap('paddleNodes', 0);
    a = await st();
    assert.equal(a.bucket, 36);
    await tap('flagNode');
    await finished('sand-table');
    assert.deepEqual(await score(), [0, 0]);
    // Level 1 at lap: no scoop paddle, a touch on the sky, the bucket or the frame pours onto the one heap, and the round
    // finishes after eight pours without the flag.
    // The shell's grown-up tip sits over the bucket (top centre) for its first nine seconds, and a touch there closes it.
    await page.evaluate(() => {
      kit.store.data.settings.coplayHints = false;
    });
    await launch('sand-table', 1, 'Mia', 'lap');
    await page.waitForTimeout(800);
    const lap = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          pours: g.state.pours,
          bucket: g.state.bucket,
          paddle: g.paddleNodes[0].visible,
          flag: g.flagNode.visible,
        };
      });
    a = await lap();
    assert.equal(a.paddle, false, 'no scoop at lap');
    // mid-height at the sides (the sky beside the tray, the frame), then the bucket and the sand
    const spots = [
      [0.04, 0.5],
      [0.96, 0.5],
      [0.04, 0.3],
    ];
    for (let i = 0; i < 8; i++) {
      if (i < 3) await page.evaluate(([x, y]) => kit.tap(innerWidth * x, innerHeight * y), spots[i]);
      else if (i % 2) await page.evaluate(() => kit.tapOn(neo.scene.game.bucket));
      else await page.evaluate(() => kit.tapOn(neo.scene.game.bayNodes[0]));
      await page.waitForTimeout(450);
      a = await lap();
      assert.equal(a.pours, i + 1, `touch ${i + 1} poured`);
      assert.ok(a.bucket > 0, 'the bucket never runs dry');
      assert.equal(a.flag, false, 'no flag at lap');
    }
    await screenshot('sand-table-1-lap');
    await finished('sand-table');
    assert.deepEqual(await score(), [0, 0]);
    await launch('sand-table', 3);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);
    for (let k = 0; k < 40 && (await st()).pail === 0; k++) await tap('bayNodes', 0);
    assert.ok((await st()).pail > 0, 'a spill reached the pail');
    await screenshot('sand-table-3-portrait');
    await tap('pailNode');
    assert.equal((await st()).pail, 0);
    await page.evaluate(() => {
      neo.scene.game.state.bucket = 0;
      neo.scene.game.state.h.fill(0);
      neo.scene.game.state.pail = 0;
      neo.scene.game.state.h[0] = 0;
    });
    const before = await st();
    await tap('bayNodes', 1);
    assert.equal((await st()).sum, before.sum, 'an empty-bucket pour moves nothing');
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(500);
    await tap('flagNode');
    await finished('sand-table');
    assert.deepEqual(await score(), [0, 0]);
    // Level 4 (school) in portrait: Breeze, one wrong pad, the dotted-path hint, the right pad; saved 1 miss, 1 hint.
    await launch('sand-table', 4);
    await page.waitForTimeout(600);
    const four = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        const s = g.state;
        return {
          puffed: !!s.puff,
          playing: g.playing,
          pads: g.padNodes.map((p) => p.visible),
          wind: s.wind,
          before: s.puff?.before,
          after: s.puff?.after,
          bays: s.plan.bays,
          quiz: { ...s.quiz },
        };
      });
    assert.equal((await four()).puffed, false);
    await tap('bayNodes', 1);
    assert.equal((await four()).puffed, false, 'a tray tap before the puff does not blow or pour');
    await tap('breezeNode');
    await page.waitForFunction(() => !neo.scene.game.playing && neo.scene.game.padNodes[0].visible, null, {
      timeout: 8000,
    });
    let f = await four();
    const sums = (h) => f.bays.map(([a, b]) => h.slice(a, b + 1).reduce((x, y) => x + y, 0));
    const gained = sums(f.after).map((v, i) => v - sums(f.before)[i]);
    const right = gained.findIndex((d) => d > 0);
    const wrong = gained.findIndex((d) => d <= 0);
    await screenshot('sand-table-4-portrait');
    await tap('padNodes', wrong);
    assert.deepEqual((await four()).quiz.misses, 1);
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 8000 });
    assert.equal((await four()).quiz.hints, 1);
    await tap('padNodes', right);
    await finished('sand-table');
    assert.deepEqual(await score(), [1, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Sand Table 1, 3 and 4: pour, scoop, flag, spill and pail, empty bucket, requested hint, Show, portrait; level 4 breeze, wrong pad, path hint, right pad, saved 1/1 passed',
    );
  }

  return { sandTablePlay };
}
