import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function lanternLakePlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const tap = async (kind, key) => {
      await page.evaluate(
        ({ kind, key }) => {
          const game = neo.scene.game;
          const target =
            kind === 'flap' ? game.flaps[key].node : kind === 'card' ? game.cardNodes[key] : game.checkBtn;
          kit.tapOn(target);
        },
        { kind, key },
      );
      await page.waitForTimeout(230);
    };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('forecast-detective', 6, 'Mia', 'grownup');
    await page.waitForTimeout(600);
    assert.deepEqual((await state()).answer, ['sunny', 'snowy']);
    assert.equal((await state()).stamps, 4);

    await tap('card', 0);
    await tap('check');
    assert.equal((await state()).misses, 0, 'an empty answer row is free');
    for (const flap of ['wind', 'nearWest', 'nearEast', 'farEast']) await tap('flap', flap);
    assert.deepEqual([(await state()).misses, (await state()).busy], [1, true]);
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    assert.deepEqual([(await state()).open, (await state()).stamps], [[], 4]);

    for (const flap of ['wind', 'nearWest', 'farWest']) await tap('flap', flap);
    await tap('card', 4);
    await tap('check');
    await page.waitForFunction(() => neo.scene.game.state.glowOn, null, { timeout: 15000 });
    let s = await state();
    assert.deepEqual([s.misses, s.hints, s.glowTarget], [2, 1, 'temp']);
    await tap('check');
    assert.equal((await state()).misses, 2, 'the same pair and same evidence counts once');
    await tap('flap', 'nearEast');
    s = await state();
    assert.deepEqual(
      [s.open, s.glowTarget, s.misses, s.hints],
      [['wind', 'nearWest', 'farWest'], 'temp', 2, 1],
      'the glow puts back the off-route postcard without using the last stamp',
    );
    await screenshot('forecast-detective-6-lantern-lake-upright');

    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(400);
    assert.deepEqual((await state()).open, ['wind', 'nearWest', 'farWest']);
    await tap('flap', 'temp');
    s = await state();
    assert.deepEqual([s.possible, s.stamps], [['sunny/snowy'], 0]);
    await tap('card', 7);
    await tap('check');
    assert.equal((await state()).busy, true);
    await finished('forecast-detective');
    const result = await page.evaluate(() => kit.store.stats('forecast-detective').history.at(-1));
    assert.deepEqual([result.misses, result.hints], [2, 1]);
    log(
      'Lantern Lake level 6: empty-row Check, four-flap dead end, lake-rule miss, repeat free, thermometer glow, upright screenshot, rotation, two-day reveal and saved 2 misses / 1 hint passed',
    );
  }

  async function windTurnsPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const tap = async (kind, key) => {
      await page.evaluate(
        ({ kind, key }) => {
          const game = neo.scene.game;
          const target =
            kind === 'flap' ? game.flaps[key].node : kind === 'card' ? game.cardNodes[key] : game.checkBtn;
          kit.tapOn(target);
        },
        { kind, key },
      );
      await page.waitForTimeout(230);
    };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('forecast-detective', 8, 'Mia', 'grownup');
    await page.waitForTimeout(600);
    let s = await state();
    assert.deepEqual([s.level, s.answer, s.stamps], [8, ['cloudy', 'rainy'], 5]);
    assert.deepEqual([s.case.wind, s.case.turn], ['west', 'east']);

    // Cards run sunny, cloudy, rainy, snowy in each row: tomorrow 0–3, the day after 4–7.
    // (1) The level 6 habit: tonight's vane, Reed, Pine and the thermometer leave the day after open. Free.
    for (const flap of ['wind', 'nearWest', 'farWest', 'temp']) await tap('flap', flap);
    await tap('card', 1);
    await tap('card', 5);
    await tap('check');
    s = await state();
    assert.deepEqual(
      [s.misses, s.possible.sort()],
      [0, ['cloudy/cloudy', 'cloudy/rainy']],
      'a not-yet is free',
    );
    // (2) Tomorrow night's vane as the fifth flap: a dead end, one miss, the flaps close.
    await tap('flap', 'turn');
    assert.deepEqual([(await state()).misses, (await state()).busy], [1, true]);
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    assert.deepEqual([(await state()).open, (await state()).stamps], [[], 5]);

    // (3) Both vanes and the two postcards they name; a sunny day after breaks the lake rule. Second miss, glow.
    for (const flap of ['wind', 'turn', 'nearWest', 'farEast']) await tap('flap', flap);
    assert.equal(
      await page.evaluate(() => neo.scene.game.turnMarks[0].visible),
      true,
      'the turned-wind arrow shows',
    );
    await tap('card', 4);
    await tap('check');
    await page.waitForFunction(() => neo.scene.game.state.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.glowTarget], [2, 1, 'temp']);
    await screenshot('forecast-detective-8-wind-turns-upright');

    // (4) The thermometer decides: cloudy, then rainy.
    await tap('flap', 'temp');
    s = await state();
    assert.deepEqual([s.possible, s.stamps], [['cloudy/rainy'], 0]);
    await tap('card', 6);
    await tap('check');
    assert.equal((await state()).busy, true);
    await finished('forecast-detective');
    const result = await page.evaluate(() => kit.store.stats('forecast-detective').history.at(-1));
    assert.deepEqual([result.misses, result.hints], [2, 1]);
    log(
      "Lantern Lake level 8: the level 6 route left undecided (free not-yet), a five-flap dead end with tomorrow night's vane, the turned-wind arrow, a lake-rule miss glowing the thermometer, upright phone screenshot, two-day reveal and saved 2 misses / 1 hint passed",
    );
  }

  async function thirdDayPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const tap = async (kind, key) => {
      await page.evaluate(
        ({ kind, key }) => {
          const game = neo.scene.game;
          const target =
            kind === 'flap' ? game.flaps[key].node : kind === 'card' ? game.cardNodes[key] : game.checkBtn;
          kit.tapOn(target);
        },
        { kind, key },
      );
      await page.waitForTimeout(230);
    };
    // Cards run sunny, cloudy, rainy, snowy in each row: tomorrow 0–3, the day after 4–7, the third day 8–11.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('forecast-detective', 7, 'Mia', 'grownup');
    await page.waitForTimeout(600);
    let s = await state();
    assert.deepEqual([s.level, s.answer, s.stamps], [7, ['cloudy', 'cloudy', 'snowy'], 5]);

    for (const flap of ['wind', 'nearEast', 'farEast', 'outerEast', 'nearWest']) await tap('flap', flap);
    assert.deepEqual(
      [(await state()).misses, (await state()).busy],
      [1, true],
      'five that cannot decide: a dead end',
    );
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    assert.deepEqual([(await state()).open, (await state()).stamps], [[], 5]);

    for (const flap of ['wind', 'nearEast', 'farEast', 'outerEast']) await tap('flap', flap);
    await tap('card', 1);
    await tap('check');
    assert.equal((await state()).misses, 1, 'an empty row is free');
    await tap('card', 4);
    await tap('card', 11);
    await tap('check');
    await page.waitForFunction(() => neo.scene.game.state.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual(
      [s.misses, s.hints, s.glowTarget],
      [2, 1, 'temp'],
      'a sunny day after is ruled out by the lake',
    );
    await tap('check');
    assert.equal((await state()).misses, 2, 'the same Check again counts nothing');
    await tap('flap', 'temp');
    s = await state();
    assert.deepEqual([s.possible, s.stamps], [['cloudy/cloudy/snowy'], 0]);
    await tap('card', 5);
    await screenshot('forecast-detective-7-third-day-upright');
    await tap('check');
    assert.equal((await state()).busy, true);
    await finished('forecast-detective');
    const result = await page.evaluate(() => kit.store.stats('forecast-detective').history.at(-1));
    assert.deepEqual([result.misses, result.hints], [2, 1]);
    log(
      'Lantern Lake level 7: five-flap dead end, empty-row Check free, lake-rule miss on the day after, repeat free, thermometer glow, three-day reveal and saved 2 misses / 1 hint passed',
    );
  }

  async function turningThreePlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const tap = async (kind, key) => {
      await page.evaluate(
        ({ kind, key }) => {
          const game = neo.scene.game;
          const target =
            kind === 'flap' ? game.flaps[key].node : kind === 'card' ? game.cardNodes[key] : game.checkBtn;
          kit.tapOn(target);
        },
        { kind, key },
      );
      await page.waitForTimeout(230);
    };
    // Cards run sunny, cloudy, rainy, snowy in each row: tomorrow 0–3, the day after 4–7, the third day 8–11.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('forecast-detective', 9, 'Mia', 'grownup');
    await page.waitForTimeout(600);
    let s = await state();
    assert.deepEqual([s.level, s.answer, s.stamps], [9, ['cloudy', 'cloudy', 'snowy'], 7]);
    assert.deepEqual([s.case.wind, s.case.turn, s.case.third], ['east', 'west', 'east']);

    // (1) Level 7's route: tonight's vane, Bell, Owl, Gull and the thermometer settle tomorrow only. Free.
    for (const flap of ['wind', 'nearEast', 'farEast', 'outerEast', 'temp']) await tap('flap', flap);
    for (const card of [1, 5, 9]) await tap('card', card);
    await tap('check');
    assert.equal((await state()).misses, 0, 'a not-yet is free');
    // (2) Both later vanes make seven that cannot decide (Pine Isle is shut): a dead end, one miss.
    await tap('flap', 'turn');
    await tap('flap', 'third');
    assert.deepEqual([(await state()).misses, (await state()).busy], [1, true]);
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    assert.deepEqual([(await state()).open, (await state()).stamps], [[], 7]);

    // (3) The three vanes and the postcards they name; a sunny day after breaks the lake rule. Second miss, glow.
    for (const flap of ['wind', 'turn', 'third', 'nearEast', 'farWest', 'outerEast']) await tap('flap', flap);
    assert.deepEqual(
      await page.evaluate(() => neo.scene.game.turnMarks.map((m) => m.visible)),
      [true, true],
      'both turned-wind arrows show',
    );
    await tap('card', 4);
    await tap('card', 11);
    await tap('check');
    await page.waitForFunction(() => neo.scene.game.state.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.misses, s.hints, s.glowTarget], [2, 1, 'temp']);

    // (4) The thermometer decides: cloudy, cloudy, snowy.
    await tap('flap', 'temp');
    s = await state();
    assert.deepEqual([s.possible, s.stamps], [['cloudy/cloudy/snowy'], 0]);
    await tap('card', 5);
    await screenshot('forecast-detective-9-turning-three-upright');
    await tap('check');
    assert.equal((await state()).busy, true);
    await finished('forecast-detective');
    const result = await page.evaluate(() => kit.store.stats('forecast-detective').history.at(-1));
    assert.deepEqual([result.misses, result.hints], [2, 1]);
    log(
      "Lantern Lake level 9: level 7's route left undecided (free not-yet), a seven-flap dead end with both later vanes, both turned-wind arrows, a lake-rule miss glowing the thermometer, upright phone screenshot, three-night reveal and saved 2 misses / 1 hint passed",
    );
  }

  async function forecastDetectivePlay() {
    if (process.env.FORECAST_LEVEL === '9') return turningThreePlay();
    if (process.env.FORECAST_LEVEL === '6') return lanternLakePlay();
    if (process.env.FORECAST_LEVEL === '7') return thirdDayPlay();
    if (process.env.FORECAST_LEVEL === '8') return windTurnsPlay();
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

    // Level 5, still upright (authored: wind from Windmill Isle; Hill Isle rain, Windmill Isle cloud, Lighthouse Isle sun; warm).
    await launch('forecast-detective', 5, 'Mia', 'school');
    await page.waitForTimeout(600);
    s = await state();
    assert.deepEqual(
      [s.case.wind, s.case.west, s.case.north, s.case.east, s.case.temp],
      ['north', 'rain', 'cloud', 'sun', 'warm'],
    );
    assert.deepEqual([s.answers.length, s.stamps], [4, 3], 'four cards, three stamps');
    await flap('wind');
    await flap('west');
    await flap('east');
    s = await state();
    assert.deepEqual(
      [s.misses, s.busy, s.possible.length],
      [1, true, 4],
      'the wind and the two wrong postcards leave all four: a dead end, one miss',
    );
    await page.waitForFunction(() => !neo.scene.game.state.busy, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual([s.open, s.stamps], [[], 3], 'the dead end closes all three and the stamps come back');
    await flap('temp');
    await flap('wind');
    await pick('snowy');
    await checkBtn();
    await page.waitForFunction(() => neo.scene.game.glowOn, null, { timeout: 15000 });
    s = await state();
    assert.deepEqual(
      [s.misses, s.hints, s.glowTarget, s.open.length],
      [2, 1, 'north', 2],
      'snowy when warm is a miss; the second glows Windmill Isle and closes nothing: one hint',
    );
    await flap('north');
    s = await state();
    assert.deepEqual([s.possible, s.locked], [['cloudy'], true], 'the postcard the wind names decides');
    await screenshot('forecast-detective-5-upright');
    await pick('cloudy');
    await checkBtn();
    assert.equal((await state()).busy, true, 'the reveal runs');
    await finished('forecast-detective');
    assert.deepEqual(await score(), [2, 1], 'level 5 saved 2 misses, 1 hint');

    // Level 5 sideways, a seeded round: the wind, the postcard it names, the thermometer only for rain, then Check.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(600);
    await launch('forecast-detective', 5, 'Mia', 'school');
    await page.waitForTimeout(600);
    s = await state();
    assert.equal(s.case.north !== undefined, true, 'a three-island world');
    await flap('wind');
    await flap(s.case.wind);
    const rain = s.case[s.case.wind] === 'rain';
    if (rain) await flap('temp');
    s = await state();
    assert.equal(s.possible.length, 1, 'the route decides');
    assert.equal(
      s.open.length,
      rain ? 3 : 2,
      rain ? 'rain upwind needs the thermometer' : 'two flaps are enough',
    );
    await screenshot('forecast-detective-5-sideways');
    await pick(s.possible[0]);
    await checkBtn();
    await finished('forecast-detective');
    assert.deepEqual(await score(), [0, 0], 'level 5 seeded round saved 0 misses, 0 hints');
    log(
      "Forecast Detective 1–5: level 1 a free not-yet Check (repeat free), snowy ruled out by warm, sunny ruled out by the wind's postcard, the glow and crosses, rainy to the reveal 2/1; level 2 portrait, the missing flap, an overclaimed sunny, then Can't tell yet 1/0; level 3 upright phone, a thermometer + Hill Isle dead end, a locked flap, wind + Lighthouse Isle, a ruled-out snowy and the glow, sunny to the reveal 2/1; level 4 upright, a rain-or-snow dead end, a free rainy, a ruled-out sunny glowing the thermometer, a locked flap, snowy to the reveal 2/1; level 5 upright, a wind + two wrong postcards dead end, a ruled-out snowy glowing Windmill Isle, cloudy to the reveal 2/1, then a seeded sideways round on the wind's route 0/0; passed",
    );
  }
  return { forecastDetectivePlay };
}
