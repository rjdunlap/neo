import assert from 'node:assert/strict';

export function createSuite({ page, launch, finished, screenshot, log }) {
  async function meltFreezePlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('melt-freeze').history.at(-1);
        return [r.misses, r.hints];
      });
    const tally = () => page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints]);
    const settle = async () => {
      await page.waitForTimeout(250);
      await page.waitForFunction(() => neo.scene.finished || !neo.scene.game.busy, null, { timeout: 20000 });
      await page.waitForTimeout(200);
    };
    const tool = async (which) => {
      await page.evaluate(
        (which) => kit.tapOn(which === 'sun' ? neo.scene.game.sunButton : neo.scene.game.snowButton),
        which,
      );
      await settle();
    };
    const state = () => page.evaluate(() => neo.scene.game.things.map((t) => t.state));
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 7: can it go back? The authored four (butter puddle, toast, lolly puddle, popped kernel): the snowflake test
    // is free, a wrong bin is one miss and runs the test, Show a hint counts once, filing first runs the test itself.
    const sortPlay = async () => {
      await page.setViewportSize({ width: 1024, height: 768 });
      await launch('melt-freeze', 7);
      await settle();
      const sort = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          return {
            index: g.sort.index,
            tested: g.sort.tested,
            on: g.things.filter((t) => t.node.visible).map((t) => [t.id, t.state]),
            filed: g.filed,
          };
        });
      const bin = async (which) => {
        await page.evaluate((which) => kit.tapOn(neo.scene.game.bins[which]), which);
        await settle();
      };
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.sort.things, !!neo.scene.game.sunButton.parent]),
        [['butter', 'bread', 'lolly', 'kernel'], false],
        'the authored first round, and no sun',
      );
      assert.deepEqual(await sort(), {
        index: 0,
        tested: false,
        on: [['butter', 'melted']],
        filed: { back: [], stuck: [] },
      });
      assert.equal(
        await page.evaluate(() => neo.scene.instruction?.id),
        'meltfreeze.instruct.sort',
        'the question is the instruction',
      );
      await tool('snow');
      assert.deepEqual((await sort()).on, [['butter', 'solid']], 'the snowflake makes the puddle hard again');
      await tool('snow');
      assert.deepEqual(await tally(), [0, 0], 'testing is free, however often');
      await bin('back');
      assert.deepEqual(
        await sort().then((s) => [s.index, s.on, s.filed.back]),
        [1, [['bread', 'cooked']], ['butter']],
        'the butter is filed under goes back and the toast arrives',
      );
      // The toast, filed under goes back before testing: one miss, the game runs the test, and it comes back.
      await bin('back');
      assert.deepEqual(
        await sort().then((s) => [s.index, s.tested, s.on]),
        [1, true, [['bread', 'cooked']]],
        'a wrong bin runs the test and the toast stays on the table',
      );
      assert.deepEqual(await tally(), [1, 0], 'a wrong bin is one miss');
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      assert.deepEqual(await tally(), [1, 1], 'Show a hint counts once per thing');
      assert.equal(await page.evaluate(() => neo.scene.game.glowBin), 'stuck', 'the right bin glows');
      await bin('stuck');
      // The lolly puddle, filed under goes back without a test: right, and the game shows the freeze first.
      await bin('back');
      assert.deepEqual(
        await sort().then((s) => [s.index, s.on, s.filed]),
        [3, [['kernel', 'cooked']], { back: ['butter', 'lolly'], stuck: ['bread'] }],
        'three filed, the popped kernel on the table',
      );
      assert.deepEqual(await tally(), [1, 1], 'filing before testing is not a miss');
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(800);
      await screenshot('melt-freeze-7-portrait');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(800);
      await screenshot('melt-freeze-7-phone');
      await tool('snow');
      assert.deepEqual((await sort()).on, [['kernel', 'cooked']], 'the popped kernel stays popped');
      await bin('stuck');
      await finished('melt-freeze');
      assert.deepEqual(await score(), [1, 1]);
      const found = await page.evaluate(() =>
        kit.store.data.journal.found.filter((k) => k.startsWith('melt-freeze:')),
      );
      for (const id of ['melt-freeze:goes-back', 'melt-freeze:cant-go-back'])
        assert.ok(found.includes(id), `${id} joins the journal`);
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Melt and Freeze 7: the snowflake test is free, a wrong bin is one miss and runs the test, one counted hint, filing first, portrait and phone, both journal entries passed',
      );
    };
    if (process.env.MELT_SORT === '1') return sortPlay();
    // Level 8: water changes form, on a phone held upright. Two too-early snowflakes are previews and misses, the second
    // glows the sun (one hint); a dimmed tool counts nothing; the cloud's sun is a preview; Show a hint counts once per step.
    const statesPlay = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('melt-freeze', 8);
      await settle();
      const at = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          return {
            scene: g.round.scene,
            shown: g.shown,
            filled: [...g.round.filled],
            glow: g.round.glow,
            collect: g.buttons.collect.visible,
          };
        });
      const use = async (which) => {
        await page.evaluate((which) => kit.tapOn(neo.scene.game.buttons[which]), which);
        await settle();
      };
      const asked = () => page.evaluate(() => neo.scene.instruction?.id);
      assert.deepEqual(await at(), {
        scene: 'puddle',
        shown: 'puddle',
        filled: [],
        glow: false,
        collect: false,
      });
      assert.equal(await asked(), 'meltstates.warm');
      await use('snow');
      assert.deepEqual(await at(), {
        scene: 'puddle',
        shown: 'puddle',
        filled: [],
        glow: false,
        collect: false,
      });
      assert.deepEqual(await tally(), [1, 0], 'the early ice is shown, then the puddle comes back: one miss');
      await use('snow');
      assert.deepEqual(await tally(), [2, 1], 'a second miss at the step glows the sun and counts one hint');
      assert.equal((await at()).glow, true);
      await use('sun');
      assert.deepEqual(await at(), {
        scene: 'vapor',
        shown: 'vapor',
        filled: [],
        glow: false,
        collect: false,
      });
      assert.equal(await asked(), 'meltstates.cool');
      await use('sun');
      assert.deepEqual(await tally(), [2, 1], 'the dimmed sun counts nothing');
      await use('snow');
      assert.deepEqual(await at(), {
        scene: 'cloud',
        shown: 'cloud',
        filled: ['cloud'],
        glow: false,
        collect: true,
      });
      await screenshot('melt-freeze-8-phone');
      await use('sun');
      assert.deepEqual((await at()).shown, 'cloud', 'the drops go into the air, then the cloud comes back');
      assert.deepEqual(await tally(), [3, 1]);
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      await page.evaluate(() => neo.scene.game.askForHint());
      await settle();
      assert.deepEqual(await tally(), [3, 2], 'Show a hint counts once per step');
      // Turning the phone mid-round redraws the same step without a new count.
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(600);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      assert.deepEqual(await at(), {
        scene: 'cloud',
        shown: 'cloud',
        filled: ['cloud'],
        glow: true,
        collect: true,
      });
      await use('collect');
      assert.deepEqual((await at()).filled, ['cloud', 'puddle']);
      assert.equal(await asked(), 'meltstates.freeze');
      await use('snow');
      await finished('melt-freeze');
      assert.deepEqual(await score(), [3, 2]);
      const found = await page.evaluate(() => kit.store.data.journal.found);
      assert.ok(found.includes('melt-freeze:water-states'), 'the water states join the journal');
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Melt and Freeze 8: previews restore the scene and count, the cue glows after two, a dimmed tool and a repeated hint count nothing, a turn redraws the step, the strip fills in order and the journal entry is filed',
      );
    };
    if (process.env.MELT_STATES === '1') return statesPlay();

    // Level 9, the sealed jar, on a phone: the sun waits for a guess, a guess changes freely, Show a hint counts once,
    // a surprising guess melts to the same level reading, a turn redraws the result, Replay changes nothing, Done files it.
    const jarPlay = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('melt-freeze', 9);
      await settle();
      const at = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          const r = g.round;
          return {
            phase: r.phase,
            guess: r.guess,
            contents: r.contents,
            after: r.after,
            jarLeft: r.jarLeft,
            sun: g.sunButton.visible,
            done: g.doneButton.visible,
            afterShown: g.readings[1].children.at(-1).children[0].visible,
          };
        });
      const tap = async (which) => {
        await page.evaluate(
          (which) =>
            kit.tapOn(
              which.startsWith('card:') ? neo.scene.game.cards[which.slice(5)] : neo.scene.game[which],
            ),
          which,
        );
        await settle();
      };
      const asked = () => page.evaluate(() => neo.scene.instruction?.id);
      assert.deepEqual(await at(), {
        phase: 'guess',
        guess: null,
        contents: 'ice',
        after: null,
        jarLeft: true,
        sun: true,
        done: false,
        afterShown: false,
      });
      assert.equal(await asked(), 'meltjar.predict');
      await tap('sunButton');
      assert.equal((await at()).phase, 'guess', 'the sun waits for a guess');
      await page.evaluate(() => neo.scene.game.askForHint());
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.deepEqual(await tally(), [0, 1], 'Show a hint counts once');
      await tap('card:up');
      assert.equal(await asked(), 'meltjar.test');
      await tap('card:down');
      assert.equal((await at()).guess, 'down', 'a guess changes freely before the test');
      await tap('sunButton');
      assert.deepEqual(await at(), {
        phase: 'after',
        guess: 'down',
        contents: 'water',
        after: 'level',
        jarLeft: true,
        sun: false,
        done: true,
        afterShown: true,
      });
      assert.equal(await asked(), 'meltjar.result');
      await screenshot('melt-freeze-9-phone');
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(600);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      assert.deepEqual((await at()).after, 'level', 'a turn redraws the same result');
      await tap('replayButton');
      assert.deepEqual(await at(), {
        phase: 'after',
        guess: 'down',
        contents: 'water',
        after: 'level',
        jarLeft: true,
        sun: false,
        done: true,
        afterShown: true,
      });
      assert.deepEqual(await tally(), [0, 1], 'Replay counts nothing');
      await tap('doneButton');
      await finished('melt-freeze');
      assert.deepEqual(await score(), [0, 1]);
      const found = await page.evaluate(() => kit.store.data.journal.found);
      assert.ok(found.includes('melt-freeze:sealed-jar'), 'the sealed jar joins the journal');
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Melt and Freeze 9: the sun waits for a guess, guesses change freely, a hint counts once, a surprising guess sees the same level reading, a turn and Replay change nothing, Done finishes with no misses and files the journal entry',
      );
    };
    if (process.env.MELT_JAR === '1') return jarPlay();

    // Level 10, warm one tray, on a phone: Try waits for a setting, Off and Both each show what they did and count one miss,
    // the chocolate's setting glows after two, Try again puts both trays back, a turn redraws the shown outcome, the right
    // setting finishes the first case and mirrors the trays, a menu hint counts once in the second case, the journal entry.
    const dialPlay = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('melt-freeze', 10);
      await settle();
      const at = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          const r = g.round;
          return {
            index: r.index,
            chocolateLeft: r.chocolateLeft,
            setting: r.setting,
            phase: r.phase,
            left: r.stateAt('left'),
            right: r.stateAt('right'),
            glow: r.glow,
            again: g.againButton.visible,
          };
        });
      const tap = async (which) => {
        await page.evaluate(
          (which) =>
            kit.tapOn(
              which.startsWith('dial:') ? neo.scene.game.dial[which.slice(5)] : neo.scene.game[which],
            ),
          which,
        );
        await settle();
      };
      const asked = () => page.evaluate(() => neo.scene.instruction?.id);
      const cold = { phase: 'choose', left: 'solid', right: 'solid', glow: false, again: false };
      assert.deepEqual(await at(), { index: 0, chocolateLeft: true, setting: null, ...cold });
      assert.equal(await asked(), 'meltdial.instruct');
      await tap('tryButton');
      assert.deepEqual(await tally(), [0, 0], 'Try waits for a setting');
      await tap('dial:off');
      await tap('tryButton');
      assert.deepEqual(await at(), {
        index: 0,
        chocolateLeft: true,
        setting: 'off',
        ...cold,
        phase: 'shown',
        again: true,
      });
      assert.deepEqual(await tally(), [1, 0], 'Off counts one miss');
      await tap('againButton');
      await tap('dial:both');
      await tap('tryButton');
      assert.deepEqual(await at(), {
        index: 0,
        chocolateLeft: true,
        setting: 'both',
        phase: 'shown',
        left: 'melted',
        right: 'melted',
        glow: true,
        again: true,
      });
      assert.deepEqual(await tally(), [2, 1], 'Both is a second miss, and the cue counts one hint');
      await screenshot('melt-freeze-10-phone');
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(600);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      assert.deepEqual(
        [(await at()).left, (await at()).right, await tally()],
        ['melted', 'melted', [2, 1]],
        'a turn redraws the same outcome and counts nothing',
      );
      await tap('againButton');
      assert.deepEqual(await at(), { index: 0, chocolateLeft: true, setting: 'both', ...cold, glow: true });
      await tap('dial:left');
      await tap('tryButton');
      assert.deepEqual(await at(), { index: 1, chocolateLeft: false, setting: null, ...cold });
      await page.evaluate(() => neo.scene.game.askForHint());
      await page.evaluate(() => neo.scene.game.askForHint());
      assert.deepEqual(await tally(), [2, 2], 'a menu hint counts once in the second case');
      await tap('dial:right');
      await tap('tryButton');
      await finished('melt-freeze');
      assert.deepEqual(await score(), [2, 2]);
      const found = await page.evaluate(() => kit.store.data.journal.found);
      assert.ok(found.includes('melt-freeze:one-warm-tray'), 'warm one tray joins the journal');
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Melt and Freeze 10: Try waits for a setting, Off and Both show their outcome and count, the cue glows after two, a turn and Try again change nothing, the chocolate side finishes each mirrored case, the journal entry is filed',
      );
    };
    if (process.env.MELT_DIAL === '1') return dialPlay();

    // Level 5: the lap opening, with real canvas touches on the background and the ice.
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('melt-freeze', 5);
    const lap = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          warmth: g.warmth,
          busy: g.busy,
          snow: g.snowButton.visible,
          sun: !!g.sunButton.parent,
          ice: g.things.map((t) => [t.id, t.state]),
        };
      });
    const tapLap = (target) =>
      page.evaluate((target) => {
        const g = neo.scene.game;
        if (target === 'ice') {
          const p = g.things[0].node.toGlobal({ x: 0, y: -40 });
          kit.tap(p.x, p.y);
        } else {
          const p = g.ctx.stage.toGlobal({ x: g.view.w * 0.85, y: g.view.h * target });
          kit.tap(p.x, p.y);
        }
      }, target);
    await page.waitForTimeout(1600);
    assert.deepEqual(await lap(), {
      warmth: 0,
      busy: false,
      snow: false,
      sun: false,
      ice: [['ice', 'solid']],
    });
    await screenshot('melt-freeze-5-portrait');
    await tapLap(0.23);
    assert.equal((await lap()).warmth, 1, 'a touch above the table warms the ice');
    await page.waitForTimeout(120);
    await tapLap('ice');
    assert.deepEqual(await lap(), {
      warmth: 2,
      busy: false,
      snow: false,
      sun: false,
      ice: [['ice', 'solid']],
    });
    await page.waitForTimeout(120);
    await tapLap(0.85);
    assert.deepEqual(await lap(), {
      warmth: 3,
      busy: true,
      snow: false,
      sun: false,
      ice: [['ice', 'melted']],
    });
    await page.waitForTimeout(120);
    await tapLap(0.23);
    assert.equal((await lap()).snow, false, 'the snowflake waits until the melt animation ends');
    await settle();
    assert.equal((await lap()).snow, true);
    await tapLap(0.23);
    assert.deepEqual(await state(), ['melted'], 'a background tap leaves the puddle melted');
    await page.evaluate(() => kit.tapOn(neo.scene.game.snowButton));
    assert.deepEqual(await state(), ['solid'], 'the snowflake freezes the puddle');
    await finished('melt-freeze');
    assert.deepEqual(await score(), [0, 0]);
    log(
      'Melt and Freeze 5: portrait playfield taps melt the cube, then the snowflake freezes it for a sticker',
    );
    if (process.env.MELT_LAP === '1') return;
    await page.setViewportSize({ width: 1024, height: 768 });

    // Level 1: the ice cube; a repeated sun is a no-change, never counted.
    await launch('melt-freeze', 1);
    await settle();
    assert.deepEqual(await state(), ['solid']);
    await tool('sun');
    assert.deepEqual(await state(), ['melted'], 'the sun melts the ice');
    await tool('sun');
    assert.deepEqual(await state(), ['melted'], 'a second sun changes nothing');
    await tool('snow');
    await finished('melt-freeze');
    assert.deepEqual(await score(), [0, 0], 'level 1 has nothing to get wrong');

    // Level 3: the authored requests; the wrong tool is one miss each, Show a hint counts once, the right tool finishes.
    await launch('melt-freeze', 3);
    await settle();
    assert.deepEqual(
      await page.evaluate(() => neo.scene.game.round.requests.map((r) => [r.thing, r.to])),
      [
        ['ice', 'melted'],
        ['butter', 'solid'],
        ['chocolate', 'melted'],
      ],
      'the authored first round',
    );
    await tool('snow');
    assert.deepEqual(await tally(), [1, 0], 'the snowflake on hard ice: one miss');
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(300);
    assert.deepEqual(await tally(), [1, 1], 'Show a hint counts one');
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(300);
    assert.deepEqual(await tally(), [1, 1], 'a second hint on the same request counts nothing more');
    // U7 R4: "Same thing, just changed!" (2.4 s when muted) never holds the next request. The melt (about 1.3 s), the
    // exit and the next thing's arrival (0.85 s) come to about 2.2 s; with the line awaited it was about 4.6 s.
    await page.evaluate(() => kit.tapOn(neo.scene.game.sunButton));
    await page.waitForFunction(() => neo.scene.game.round.index === 1 && !neo.scene.game.busy, null, {
      timeout: 3400,
    });
    // A guide tap while the lesson still plays says the waiting ice request, not the last one; a second says nothing new.
    const guide = await page.evaluate(() => {
      const g = neo.scene.game;
      const waiting = g.unasked;
      const first = g.sayWaitingAsk();
      return { waiting, first, after: g.unasked, again: g.sayWaitingAsk() };
    });
    assert.deepEqual(
      guide,
      { waiting: true, first: true, after: false, again: false },
      'R4: the guide says the waiting request',
    );
    await settle();
    assert.equal(await page.evaluate(() => neo.scene.game.round.index), 1, 'the ice request is met');
    await tool('snow');
    await tool('sun');
    await finished('melt-freeze');
    assert.deepEqual(await score(), [1, 1]);

    // Level 4: two trays; the sun melts two of four and the snowflake hardens them again; a portrait screenshot of the tray.
    await launch('melt-freeze', 4);
    await settle();
    assert.deepEqual(
      await page.evaluate(() => neo.scene.game.things.map((t) => t.id)),
      ['ice', 'butter', 'stone', 'spoon'],
      'the authored first tray',
    );
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    await tool('sun');
    assert.deepEqual(await state(), ['melted', 'melted', 'solid', 'solid'], 'two melt, two stay');
    await screenshot('melt-freeze-4-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(500);
    await tool('snow');
    await settle();
    assert.equal(
      await page.evaluate(() => neo.scene.game.tray),
      1,
      'the second tray arrives after both tools',
    );
    await tool('snow');
    await tool('sun');
    await finished('melt-freeze');
    assert.deepEqual(await score(), [0, 0], 'level 4 counts nothing');
    const found = await page.evaluate(() =>
      kit.store.data.journal.found.filter((k) => k.startsWith('melt-freeze:')).sort(),
    );
    assert.deepEqual(
      found,
      ['melt-freeze:butter', 'melt-freeze:chocolate', 'melt-freeze:ice', 'melt-freeze:stays'],
      'the journal has every changer and the things that stayed',
    );
    log(
      'Melt and Freeze 1, 3 and 4: ice melts and freezes, a wrong tool and one counted hint, two trays, portrait, journal entries passed',
    );

    // Level 6: will it melt? The authored four; the sun waits for a guess, a changed mind is free, one guess is a
    // surprise, Show a hint is not counted, and nothing is ever a miss. A portrait screenshot with a card picked.
    await launch('melt-freeze', 6);
    await settle();
    const predict = () =>
      page.evaluate(() => {
        const g = neo.scene.game;
        return {
          things: g.predict.things,
          index: g.predict.index,
          guess: g.predict.guess,
          on: g.things.map((t) => [t.id, t.state]),
          snow: !!g.snowButton.parent,
        };
      });
    const card = (guess) => page.evaluate((guess) => kit.tapOn(neo.scene.game.guessCards[guess]), guess);
    assert.deepEqual(await predict(), {
      things: ['lolly', 'shell', 'chocolate', 'spoon'],
      index: 0,
      guess: null,
      on: [['lolly', 'solid']],
      snow: false,
    });
    assert.equal(
      await page.evaluate(() => neo.scene.instruction?.id),
      'meltfreeze.instruct.predict',
      'the question is the instruction',
    );
    await tool('sun');
    assert.deepEqual((await predict()).on, [['lolly', 'solid']], 'the sun waits for a guess');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(800);
    await card('stays');
    await page.waitForTimeout(200);
    await card('melts');
    assert.equal((await predict()).guess, 'melts', 'a tap on the other card changes her mind');
    assert.equal(
      await page.evaluate(() => neo.scene.instruction?.id),
      'meltfreeze.predict.test',
      'once she has guessed, the sun is the instruction',
    );
    await page.waitForTimeout(400);
    await screenshot('melt-freeze-6-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(500);
    await tool('sun');
    assert.deepEqual(
      await predict().then((p) => [p.index, p.on]),
      [1, [['shell', 'solid']]],
      'the lolly melted',
    );
    // The shell: she thinks it melts. A surprise, and not a miss.
    await page.evaluate(() => neo.scene.game.askForHint());
    await page.waitForTimeout(300);
    await card('melts');
    await tool('sun');
    assert.deepEqual(
      await page.evaluate(() => neo.scene.game.predict.record.map((r) => [r.thing, r.guess, r.result])),
      [
        ['lolly', 'melts', 'melts'],
        ['shell', 'melts', 'stays'],
      ],
    );
    assert.deepEqual(await tally(), [0, 0], 'a surprise and a hint count nothing');
    await card('melts');
    await tool('sun');
    await card('stays');
    await tool('sun');
    await finished('melt-freeze');
    assert.deepEqual(await score(), [0, 0], 'level 6 counts nothing');
    assert.deepEqual(
      await page.evaluate(() =>
        kit.store.data.journal.found.filter((k) => k.startsWith('melt-freeze:')).sort(),
      ),
      [
        'melt-freeze:butter',
        'melt-freeze:chocolate',
        'melt-freeze:ice',
        'melt-freeze:lolly',
        'melt-freeze:stays',
      ],
      'the lolly she watched melt joins the journal',
    );
    log(
      'Melt and Freeze 6: the sun waits for a guess, a changed mind, a surprise and a hint count nothing, portrait, the lolly entry passed',
    );
    await sortPlay();
  }
  return { meltFreezePlay };
}
