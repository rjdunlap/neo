import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function forecastDetectivePlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('forecast-detective').history.at(-1);
        return [r.misses, r.hints];
      });
    const state = () => page.evaluate(() => neo.scene.game.state);
    const flap = async (k) => {
      await page.evaluate((k) => kit.tapOn(neo.scene.game.flaps[k].node), k);
      await page.waitForTimeout(250);
    };
    const pick = async (a) => {
      const i = (await state()).answers.indexOf(a);
      assert.ok(i >= 0, `card ${a} on the board`);
      await page.evaluate((i) => kit.tapOn(neo.scene.game.cardNodes[i]), i);
      await page.waitForTimeout(200);
    };
    const checkBtn = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.checkBtn));
      await page.waitForTimeout(400);
    };
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1 (authored: wind from Hill Isle, Hill Isle rain, Lighthouse Isle sun, warm).
    await launch('forecast-detective', 1, 'Mia', 'school');
    await page.waitForTimeout(600);
    let s = await state();
    assert.deepEqual([s.case.wind, s.case.west, s.case.east, s.case.temp], ['west', 'rain', 'sun', 'warm']);
    assert.deepEqual(s.answers, ['sunny', 'cloudy', 'rainy', 'snowy'], "no Can't tell yet at level 1");
    await flap('temp');
    await pick('cloudy');
    await checkBtn();
    s = await state();
    assert.deepEqual([s.misses, s.hints], [0, 0], 'a not-yet Check is free');
    await checkBtn();
    assert.equal((await state()).misses, 0, 'the same Check again counts nothing');
    await pick('snowy');
    await checkBtn();
    assert.equal((await state()).misses, 1, "snowy when it's warm is ruled out: a miss");
    await flap('wind');
    await flap('west');
    s = await state();
    assert.deepEqual(s.possible, ['rainy'], 'the wind, its postcard and the thermometer decide');
    await pick('sunny');
    await checkBtn();
    await page.waitForFunction(() => neo.scene.game.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.misses, s.hints], [2, 1], 'the second miss glows: one hint');
    assert.deepEqual(s.crossed.sort(), ['cloudy', 'snowy', 'sunny'], 'the ruled-out cards are crossed');
    await screenshot('forecast-detective-1-glow');
    await pick('rainy');
    await checkBtn();
    assert.equal((await state()).busy, true, 'the reveal runs');
    await finished('forecast-detective');
    assert.deepEqual(await score(), [2, 1], 'level 1 saved 2 misses, 1 hint');

    // Level 2 in portrait (authored: the Lighthouse Isle postcard didn't come; wind from it; Hill Isle sun; warm).
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await launch('forecast-detective', 2, 'Mia', 'school');
    await page.waitForTimeout(600);
    s = await state();
    assert.deepEqual([s.case.missing, s.case.wind, s.answers.length], ['east', 'east', 5]);
    await flap('east');
    assert.deepEqual((await state()).open, [], 'the missing flap stays shut');
    await flap('wind');
    await flap('west');
    await flap('temp');
    await pick('sunny');
    await checkBtn();
    s = await state();
    assert.deepEqual(
      [s.misses, s.possible.length],
      [1, 3],
      "one weather when the clues can't tell is an overclaim",
    );
    await screenshot('forecast-detective-2-portrait');
    await pick('cant-tell');
    await checkBtn();
    await finished('forecast-detective');
    assert.deepEqual(await score(), [1, 0], 'level 2 saved 1 miss, 0 hints');

    // Level 3 on a phone held upright (authored: wind from Lighthouse Isle, Hill Isle rain, Lighthouse Isle sun, freezing).
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('forecast-detective', 3, 'Mia', 'school');
    await page.waitForTimeout(600);
    s = await state();
    assert.deepEqual(
      [s.case.wind, s.case.west, s.case.east, s.case.temp],
      ['east', 'rain', 'sun', 'freezing'],
    );
    assert.deepEqual([s.answers.length, s.stamps], [4, 2], "four cards, no Can't tell yet, two stamps");
    await flap('temp');
    assert.equal((await state()).stamps, 1, 'one flap sent, one stamp left');
    await flap('west');
    s = await state();
    assert.deepEqual([s.misses, s.busy], [1, true], 'rain + freezing cannot decide: a dead end, one miss');
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.open, s.stamps], [[], 2], 'the dead end closes both flaps and the stamps come back');
    await flap('wind');
    await flap('east');
    s = await state();
    assert.deepEqual(
      [s.possible, s.locked, s.stamps],
      [['sunny'], true, 0],
      'wind + Lighthouse Isle decides',
    );
    await flap('temp');
    s = await state();
    assert.deepEqual([s.open.length, s.misses], [2, 1], 'a locked flap stays shut and counts nothing');
    await screenshot('forecast-detective-3-upright');
    await pick('snowy');
    await checkBtn();
    await page.waitForFunction(() => neo.scene.game.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual(
      [s.misses, s.hints, s.glowTarget],
      [2, 1, 'card'],
      'the second miss glows the answer: one hint',
    );
    await pick('sunny');
    await checkBtn();
    assert.equal((await state()).busy, true, 'the reveal runs');
    await finished('forecast-detective');
    assert.deepEqual(await score(), [2, 1], 'level 3 saved 2 misses, 1 hint');

    // Level 4, still upright (authored: wind from Lighthouse Isle, Hill Isle sun, Lighthouse Isle rain, freezing).
    await launch('forecast-detective', 4, 'Mia', 'school');
    await page.waitForTimeout(600);
    s = await state();
    assert.deepEqual(
      [s.case.wind, s.case.west, s.case.east, s.case.temp],
      ['east', 'sun', 'rain', 'freezing'],
    );
    assert.deepEqual([s.answers.length, s.stamps], [4, 3], 'four cards, three stamps');
    await flap('wind');
    await flap('west');
    assert.equal((await state()).stamps, 1, 'two flaps sent, one stamp left');
    await flap('east');
    s = await state();
    assert.deepEqual(
      [s.misses, s.busy, [...s.possible].sort()],
      [1, true, ['rainy', 'snowy']],
      'the wind and both postcards leave rain or snow: a dead end, one miss',
    );
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.open, s.stamps], [[], 3], 'the dead end closes all three and the stamps come back');
    await flap('wind');
    await flap('east');
    await pick('rainy');
    await checkBtn();
    assert.deepEqual(
      [(await state()).misses, (await state()).hints],
      [1, 0],
      'rainy is still possible: free',
    );
    await pick('sunny');
    await checkBtn();
    await page.waitForFunction(() => neo.scene.game.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual(
      [s.misses, s.hints, s.glowTarget, s.open.length],
      [2, 1, 'temp', 2],
      'the second miss glows the thermometer and closes nothing: one hint',
    );
    await flap('temp');
    s = await state();
    assert.deepEqual([s.possible, s.locked, s.stamps], [['snowy'], true, 0], 'the thermometer decides: snow');
    await flap('west');
    s = await state();
    assert.deepEqual([s.open.length, s.misses], [3, 2], 'a locked flap stays shut and counts nothing');
    await screenshot('forecast-detective-4-upright');
    await pick('snowy');
    await checkBtn();
    assert.equal((await state()).busy, true, 'the reveal runs');
    await finished('forecast-detective');
    assert.deepEqual(await score(), [2, 1], 'level 4 saved 2 misses, 1 hint');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    log(
      "Forecast Detective 1–4: level 1 a free not-yet Check (repeat free), snowy ruled out by warm, sunny ruled out by the wind's postcard, the glow and crosses, rainy to the reveal 2/1; level 2 portrait, the missing flap, an overclaimed sunny, then Can't tell yet 1/0; level 3 upright phone, a thermometer + Hill Isle dead end, a locked flap, wind + Lighthouse Isle, a ruled-out snowy and the glow, sunny to the reveal 2/1; level 4 upright, a rain-or-snow dead end, a free rainy, a ruled-out sunny glowing the thermometer, a locked flap, snowy to the reveal 2/1; passed",
    );
  }
  return { forecastDetectivePlay };
}
