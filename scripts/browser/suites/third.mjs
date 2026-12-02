import assert from 'node:assert/strict';

export function createSuite({ page, log, ready, scene, screenshot, launch, finished }) {
  async function third() {
    // MUNCH_LEVELS=1,4,7 plays only those Monster Munch levels (no Feelings Faces, no reload check).
    const munchLevels = process.env.MUNCH_LEVELS?.split(',').map(Number);
    if (!munchLevels) {
      // Feelings Faces: free play at lap, then every question level with two mistakes and a hint.
      await launch('feelings-faces', 1);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        for (const i of [1, 0, 2, 3]) {
          kit.tapOn(g.options[i].node);
          await kit.sleep(450);
        }
        kit.tapOn(g.options[1].node);
        await kit.sleep(400);
        if (g.pet.currentMood !== 'sad') throw new Error('Sad bubble did not make the pet sad');
        kit.tapOn(g.pet, 0, -100);
        await kit.sleep(300);
        if (g.pet.currentMood === 'sad') throw new Error('A hug did not cheer the pet up');
      });
      await screenshot('feelings-faces-1');
      await finished('feelings-faces');
      log('Feelings Faces 1: free play, every feeling, a hug, and a sticker passed');
      for (let level = 2; level <= 7; level++) {
        await launch('feelings-faces', level);
        await page.waitForFunction(() => !neo.scene.game.busy);
        await page.waitForTimeout(600); // the cards pop in
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const targets = () =>
            g.plan.mode === 'friends'
              ? g.friends.map((f) => ({ v: f.feeling, n: f.critter }))
              : g.options.map((o) => ({ v: o.value, n: o.node }));
          const wrong = targets().find((t) => t.v !== g.question.answer);
          for (let i = 0; i < 2; i++) {
            kit.tapOn(wrong.n, 0, -30);
            await kit.sleep(300);
          }
        });
        assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, `feelings ${level} hint`);
        if ([2, 5, 6, 7].includes(level)) await screenshot(`feelings-faces-${level}`);
        if (level === 7) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(300);
          await screenshot('feelings-faces-portrait');
        }
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (let step = 0; !g.done && step < 10; step++) {
            if (!(await kit.until(() => !g.busy || g.done, 20000)))
              throw new Error('Feelings question stuck');
            if (g.done) break;
            const t =
              g.plan.mode === 'friends'
                ? g.friends.find((f) => f.feeling === g.question.answer).critter
                : g.options.find((o) => o.value === g.question.answer).node;
            kit.tapOn(t, 0, -30);
            await kit.sleep(300);
          }
        });
        await finished('feelings-faces');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('feelings-faces').history.at(-1);
            return [r.misses, r.hints];
          }),
          [2, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(`Feelings Faces ${level}: choices, mistakes, hint, saved round and sticker passed`);
      }
    }

    // Monster Munch: feeding by tap and drag, refusals, the bell, and fair sharing.
    const feedHelpers = () => {
      window.mm = {
        g: () => neo.scene.game,
        async feed(snack, monster) {
          const m = monster.getGlobalPosition();
          await kit.dragTo(snack.node, { x: m.x, y: m.y - 150 * monster.scale.y * neo.view.scale + 40 });
          await kit.sleep(350);
        },
        free: (food) => mm.g().snacks.find((s) => !s.eatenBy && (!food || s.food === food)),
        // Wait for the round, and for its food to finish popping in.
        ready: async () => {
          await kit.until(() => !mm.g().busy || mm.g().done, 20000);
          await kit.until(
            () => mm.g().snacks.every((s) => s.eatenBy || !s.node.visible || s.node.scale.x > 0.99),
            5000,
          );
        },
      };
    };
    const expected = {
      1: [0, 0],
      2: [0, 0],
      3: [2, 1],
      4: [2, 1],
      5: [2, 1],
      6: [2, 1],
      7: [3, 1],
      8: [2, 1],
      9: [0, 0],
      10: [2, 1],
      11: [5, 1],
      12: [4, 1],
      13: [2, 1],
      14: [2, 1],
    };
    const levels =
      munchLevels ??
      Array.from(
        { length: 11 - Number(process.env.FROM_LEVEL || 1) },
        (_, i) => i + Number(process.env.FROM_LEVEL || 1),
      );
    for (const level of levels) {
      await launch('monster-munch', level);
      if (level === 11)
        await page.evaluate(async () => {
          // Seeded second board exercises four friends and zero leftovers in the real scene.
          const { munchRounds, munchPlan } = await import('/src/games/monster-munch/logic.ts');
          const { Rng } = await import('/src/engine/random.ts');
          let seed = 1;
          for (; seed < 1000; seed++) {
            const r = munchRounds(munchPlan(11), new Rng(seed))[1];
            if (r.monsters === 4 && r.left === 0) {
              neo.scene.game.rounds[1] = r;
              break;
            }
          }
          if (seed === 1000) throw new Error('No seeded four-friend board');
        });
      if (level === 11) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
      }
      // Lunch boxes: upright on the phone (a touch phone when MUNCH_LEVELS=14 alone).
      if (level === 14) {
        await page.evaluate(() => {
          window.munchPortraitReady = window.munchPortraitTaken = false;
        });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
      }
      // U7 R4: the cave's lines and a fair share's `munch.fair` start, and the table (or the pads) opens before they end.
      await page.evaluate(() => {
        const g = neo.scene.game,
          say = g.ctx.say.bind(g.ctx);
        window.munchR4 = [];
        g.ctx.say = (id, vars) => {
          const line = say(id, vars);
          if (id === 'munch.friend-hi' || id === 'munch.not-enough' || id === 'munch.fair') {
            const t = performance.now(),
              o = { id };
            munchR4.push(o);
            void line.then(() => (o.ends = performance.now() - t));
            void kit.until(() => g.done || !g.busy, 8000).then(() => (o.opens = performance.now() - t));
          }
          return line;
        };
      });
      await page.evaluate(feedHelpers);
      await page.waitForTimeout(700);
      if ([1, 3, 6, 7, 9, 10, 13].includes(level)) await screenshot(`monster-munch-${level}`);
      const playing = page.evaluate(async () => {
        const g = mm.g();
        const mode = g.plan.mode;
        if (mode === 'tap' || mode === 'big' || mode === 'count') {
          // Two rounds, a short one first; at 1 every other bite is a tap on the monster itself.
          const sizes = [];
          while (!g.done) {
            await kit.until(() => g.done || (!g.busy && g.snacks.length > 0), 20000);
            if (g.done) break;
            await mm.ready();
            const round = g.round;
            sizes.push(g.snacks.length);
            const m = g.monsters[0];
            if (mode === 'big') {
              // Level 9 (lap): one cookie on the tray at a time, and a touch anywhere feeds it: the room, the monster
              // and the cookie in turn. The next cookie comes only after each bite.
              const shown = () => g.snacks.filter((s) => !s.eatenBy && s.node.visible).length;
              const n = g.snacks.length;
              for (let i = 0; i < n; i++) {
                if (shown() !== 1) throw new Error(`Big bites tray shows ${shown()} before bite ${i + 1}`);
                // Mid-height: for its first seconds the shell's tip card sits at the top centre and takes a touch there.
                if (i % 3 === 0) kit.tap(innerWidth * (round ? 0.9 : 0.3), innerHeight * 0.45);
                else if (i % 3 === 1) kit.tapOn(m, 0, -150 * m.scale.y * neo.view.scale);
                else kit.tapOn(mm.free().node);
                await kit.sleep(450);
                if (m.eaten.length !== i + 1)
                  throw new Error(`Big bites touch ${i + 1} fed ${m.eaten.length}`);
              }
              // A touch during the burp only gets a giggle.
              kit.tap(innerWidth * 0.3, innerHeight * 0.45);
              await kit.sleep(150);
              if (m.eaten.length !== n || g.misses || g.hints)
                throw new Error('A touch during the burp fed or counted');
            } else if (mode === 'tap') {
              for (let i = 0; mm.free(); i++) {
                if (i % 2) kit.tapOn(m, 0, -150 * m.scale.y * neo.view.scale);
                else kit.tapOn(mm.free().node);
                await kit.sleep(350);
              }
              if (m.eaten.length !== sizes.at(-1)) throw new Error('Tapping the monster did not feed it');
            } else {
              // A drop short of the monster is no miss: the cookie goes home.
              const s0 = mm.free();
              await kit.dragTo(s0.node, { x: 250 * neo.view.scale, y: 150 * neo.view.scale });
              await kit.sleep(700);
              if (s0.eatenBy || g.misses) throw new Error('A short drop fed or counted a miss');
              for (const s of g.snacks.slice(0, 2)) {
                kit.tapOn(s.node);
                await kit.sleep(400);
              }
              while (mm.free()) await mm.feed(mm.free(), m);
            }
            await kit.until(() => g.done || g.round > round, 20000);
          }
          if (sizes.join() !== (mode === 'tap' ? '4,6' : mode === 'big' ? '3,3' : '3,5'))
            throw new Error(`Rounds ${sizes}`);
          return;
        }
        let mistakes = 0;
        let guard = 0;
        while (!g.done) {
          if (++guard > 80)
            throw new Error(`Munch stuck: ${g.plan.mode} round ${g.round} ${g.asking}, misses ${g.misses}`);
          await mm.ready();
          if (g.done) break;
          const r = g.current;
          // The food counted or shared this round (levels 4–8 pick it from the whole pool).
          const k = r.kinds[0];
          if (mode === 'sharekind') {
            if (g.pads.length) {
              const food = r.kinds[g.asking === 'second' ? 1 : 0];
              const wrong = g.round === 0 && (mistakes < 2 || (g.asking === 'second' && mistakes === 2));
              kit.tapOn(g.pads.find((p) => (p.value !== r.want[food]) === wrong).node);
              if (wrong) {
                mistakes++;
                await kit.until(() => g.monsters[0].lit >= 0, 8000);
                const lit = g.monsters[0].lit;
                if (g.monsters[0].eaten[lit] !== food) throw new Error('Wrong pad counted the other food');
              }
              await kit.sleep(600);
              continue;
            }
            if (g.round === 0 && g.misses === 0) {
              // Total food alone is insufficient: both kinds must be shared fairly.
              while (mm.free()) await mm.feed(mm.free(), g.monsters[0]);
              await kit.until(() => !g.busy, 8000);
              await kit.sleep(800);
              for (const food of r.kinds)
                if (g.monsters[0].count(food) !== r.want[food])
                  throw new Error('Wrong-kind extras not returned');
            }
            for (const food of r.kinds)
              for (const m of g.monsters)
                while (m.count(food) < r.want[food]) await mm.feed(mm.free(food), m);
            await kit.until(() => g.pads.length > 0, 8000);
            await kit.sleep(450);
          } else if (mode === 'friends') {
            if (g.pads.length) {
              const answer = g.asking === 'friends' ? r.monsters : r.left;
              // One wrong quotient and remainder, with counted visible evidence.
              const wrong =
                g.round === 0 &&
                ((g.asking === 'friends' && mistakes === 3) || (g.asking === 'left' && mistakes === 4));
              kit.tapOn(g.pads.find((p) => (p.value !== answer) === wrong).node);
              if (wrong) mistakes++;
              await kit.sleep(600);
              continue;
            }
            if (g.round === 0 && mistakes === 0) {
              await mm.feed(mm.free(), g.monsters[0]);
              for (let i = 0; i < 2; i++) {
                kit.tapOn(g.bell);
                await kit.sleep(400);
                await mm.ready();
              }
              if (g.misses !== 2 || g.hints !== 1 || g.monsters[0].count(k) !== 1)
                throw new Error('Premature bell did not teach and preserve partial group');
              mistakes = 2;
            }
            // Calling before dealing is also legitimate; shares already owed are reserved.
            while (g.monsters.length < r.monsters) {
              kit.tapOn(g.cave);
              await kit.sleep(400);
              await mm.ready();
            }
            const before = [
              g.misses,
              g.hints,
              g.monsters.length,
              g.snacks.filter((s) => !s.eatenBy).length,
            ].join();
            kit.tapOn(g.cave);
            await kit.sleep(500);
            await mm.ready();
            if (
              [g.misses, g.hints, g.monsters.length, g.snacks.filter((s) => !s.eatenBy).length].join() !==
              before
            )
              throw new Error('Insufficient call changed a share or counted as wrong');
            for (const m of g.monsters) {
              if (m.hitArea.radius * m.scale.x * 2 < 100) throw new Error('Monster target below 100');
              while (m.count(k) < r.want[k]) await mm.feed(mm.free(), m);
            }
            if (g.round === 0 && mistakes === 2) {
              await mm.feed(mm.free(), g.monsters[0]);
              mistakes++;
              if (g.monsters[0].count(k) !== r.want[k]) throw new Error('Full friend accepted an extra');
            }
            if (g.snacks.filter((s) => !s.eatenBy).length !== r.left) throw new Error('Wrong remainder');
            if (g.monsters.length === 4) {
              window.munchPortraitReady = true;
              await kit.until(() => window.munchPortraitTaken, 8000);
            }
            kit.tapOn(g.bell);
            await kit.until(() => g.pads.length > 0, 8000);
            await kit.sleep(450);
          } else if (mode === 'each') {
            const a = g.monsters[0];
            if (a.count('cookie') === 0) await mm.feed(mm.free(), a);
            if (mistakes < 2) {
              await mm.feed(mm.free(), a);
              mistakes++;
              continue;
            }
            for (const m of g.monsters) if (m.count('cookie') === 0) await mm.feed(mm.free(), m);
          } else if (mode === 'eachkind') {
            // A second cookie to the first monster is handed back (a miss); two of them bring the hint glow.
            const a = g.monsters[0];
            await mm.feed(mm.free('cookie'), a);
            while (mistakes < 2) {
              await mm.feed(mm.free('cookie'), a);
              mistakes++;
            }
            for (const m of g.monsters)
              for (const food of ['cookie', 'apple'])
                if (m.count(food) === 0) await mm.feed(mm.free(food), m);
          } else if (mode === 'exact' || mode === 'two') {
            const m = g.monsters[0];
            if (mistakes === 0) {
              kit.tapOn(g.bell);
              await kit.sleep(500);
              mistakes++;
            }
            for (const food of r.kinds) while (m.count(food) < r.want[food]) await mm.feed(mm.free(food), m);
            if (mistakes === 1) {
              await mm.feed(mm.free(k), m);
              mistakes++;
            }
            if (m.count(k) !== r.want[k]) throw new Error('A full monster accepted another of its food');
            kit.tapOn(g.bell);
            await kit.sleep(500);
          } else if (mode === 'share') {
            if (g.pads.length) {
              // Two wrong answers in the first round bring the hint glow.
              const wrong = g.round === 0 && mistakes < 2;
              kit.tapOn(g.pads.find((p) => (p.value !== r.want[k]) === wrong).node);
              await kit.sleep(600);
              if (wrong) {
                mistakes++;
                // A wrong number counts one monster's tummy together, icon by icon.
                if (!(await kit.until(() => g.monsters[0].lit >= 0, 8000)))
                  throw new Error('A wrong pad did not count a tummy');
              }
              continue;
            }
            if (g.round === 1) {
              // Everything to the first monster: not fair, so the extras come back to the tray.
              const all = g.snacks.filter((s) => !s.eatenBy).length;
              for (let i = 0; i < all; i++) await mm.feed(mm.free(), g.monsters[0]);
              await kit.sleep(2200);
              if (g.monsters[0].count(k) !== r.want[k]) throw new Error('Unfair share was not handed back');
            }
            for (const m of g.monsters)
              while (m.count(k) < r.want[k] && mm.free()) await mm.feed(mm.free(), m);
            await kit.until(() => g.pads.length > 0 || g.done, 8000);
            await kit.sleep(400);
          } else if (mode === 'even') {
            if (g.pads.length) {
              kit.tapOn(g.pads.find((p) => p.value === r.want[k]).node);
              await kit.sleep(900);
              continue;
            }
            if (g.round === 0 && mistakes === 0) {
              // The bell while the tummies are uneven is a miss, and the second brings the glow.
              for (let i = 0; i < 2; i++) {
                kit.tapOn(g.bell);
                await kit.sleep(400);
                await mm.ready();
              }
              mistakes = 2;
              if (g.misses !== 2 || g.hints !== 1) throw new Error(`Even it out hint ${g.misses} ${g.hints}`);
            }
            // A tap takes one out of an overfull monster (never a miss); she gives it to one with fewer.
            for (let guardMoves = 0; guardMoves < 12; guardMoves++) {
              const from = g.monsters.find((m) => m.count(k) > r.want[k]);
              if (!from) break;
              const before = from.count(k);
              kit.tapOn(from, 0, -150 * from.scale.y * neo.view.scale);
              await kit.sleep(1000);
              if (from.count(k) !== before - 1) throw new Error('A tap did not take food out of a tummy');
              await mm.feed(
                mm.free(),
                g.monsters.find((m) => m.count(k) < r.want[k]),
              );
            }
            if (g.round === 0 && g.misses === 2) {
              // Everyone holds the same, so the bell is right.
              if (!g.monsters.every((m) => m.count(k) === r.want[k])) throw new Error('Not even after moves');
            }
            kit.tapOn(g.bell);
            await kit.until(() => g.pads.length > 0 || g.done, 8000);
            await kit.sleep(450);
          } else if (mode === 'boxes') {
            if (g.pads.length) {
              // Round 1 (the pet's question): two different wrong pads, a miss each and then the glow, then the right one.
              const c = r.cookies;
              const answer =
                r.question === 'need' ? Math.ceil(c / 4) : r.question === 'full' ? Math.floor(c / 4) : c % 4;
              if (g.lunch.boxes.length !== Math.floor(c / 4) || g.lunch.basket.length !== c % 4)
                throw new Error(
                  `Packed ${g.lunch.boxes.length} boxes, ${g.lunch.basket.length} left of ${c}`,
                );
              if (
                [...g.pads.map((p) => p.value)].sort().join() !==
                [c % 4, Math.floor(c / 4), Math.ceil(c / 4)].sort().join()
              )
                throw new Error('Lunch pads are not the three readings');
              if (g.round === 0 && mistakes === 0 && !window.munchPortraitReady) {
                // The phone screenshot after packing, with the pads up.
                await kit.until(() => g.pads.every((p) => p.node.scale.x > 0.99), 3000);
                window.munchPortraitReady = true;
                await kit.until(() => window.munchPortraitTaken, 8000);
              }
              const wrongs = g.pads.filter((p) => p.value !== answer);
              const wrong = g.round === 0 && mistakes < 2;
              kit.tapOn((wrong ? wrongs[mistakes] : g.pads.find((p) => p.value === answer)).node);
              if (wrong && ++mistakes === 2) {
                await kit.sleep(300);
                if (g.misses !== 2 || g.hints !== 1) throw new Error(`Lunch hint ${g.misses} ${g.hints}`);
              }
              await kit.sleep(wrong ? 1200 : 900);
              continue;
            }
            // Packing: a tap on the stack packs a box; taps while it packs are ignored, never missed.
            kit.tapOn(g.stack);
            kit.tapOn(g.stack);
            await kit.sleep(300);
            if (g.misses > mistakes) throw new Error('A pack counted as a miss');
          } else if (mode === 'leftover') {
            if (g.pads.length) {
              // First how many each, then how many are left over.
              kit.tapOn(g.pads.find((p) => p.value === (g.asking === 'left' ? r.left : r.want[k])).node);
              await kit.sleep(900);
              continue;
            }
            if (g.round === 0 && mistakes === 0) {
              // One cookie to the first monster, then the bell: not fair, so it comes back.
              await mm.feed(mm.free(), g.monsters[0]);
              kit.tapOn(g.bell);
              await kit.sleep(1500);
              await mm.ready();
              if (g.monsters[0].count(k) !== 0) throw new Error('Unfair leftover share was not handed back');
              // Nothing shared yet and plenty left: everyone can have more.
              kit.tapOn(g.bell);
              await kit.sleep(1500);
              await mm.ready();
              mistakes = 2;
              if (g.misses !== 2 || g.hints !== 1) throw new Error(`Leftover hint ${g.misses} ${g.hints}`);
            }
            for (const m of g.monsters)
              while (m.count(k) < r.want[k] && mm.free()) await mm.feed(mm.free(), m);
            if (g.snacks.filter((x) => !x.eatenBy).length !== r.left)
              throw new Error('Leftovers should remain on the tray');
            kit.tapOn(g.bell);
            await kit.until(() => g.pads.length > 0 || g.done, 8000);
            await kit.sleep(400);
          }
          await kit.sleep(300);
        }
      });
      if (level === 14) {
        await page.waitForFunction(() => window.munchPortraitReady, null, { timeout: 90000 });
        await screenshot('monster-munch-14-packed-phone');
        await page.evaluate(() => {
          window.munchPortraitTaken = true;
        });
      }
      if (level === 11) {
        await page.waitForFunction(() => window.munchPortraitReady, null, { timeout: 90000 });
        await screenshot('monster-munch-11-four-friends-portrait');
        await page.evaluate(() => {
          window.munchPortraitTaken = true;
        });
      }
      await playing;
      if (level === 12) await screenshot('monster-munch-12-finished');
      if (level === 13) await screenshot('monster-munch-13-finished');
      await finished('monster-munch');
      const munchTimed = await page.evaluate(() => munchR4);
      if ([7, 8, 11, 12].includes(level)) {
        assert.ok(munchTimed.length >= 1, `R4: ${munchTimed.length} Monster Munch lines timed`);
        // A line cut short by the next one (a quick second call) ends early, so it is timed only when it ran on.
        const late = munchTimed.filter((o) => o.ends !== undefined && o.opens >= o.ends && o.ends > 300);
        assert.equal(
          late.length,
          0,
          `R4: the table waited for a line (${late.map((o) => `${o.id} ${Math.round(o.opens)}/${Math.round(o.ends)}`).join(', ')} ms)`,
        );
        log(
          `Monster Munch ${level}: R4, ${munchTimed.map((o) => `${o.id} opens ${Math.round(o.opens)} ms`).join(', ')}`,
        );
      }
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('monster-munch').history.at(-1);
          return [r.misses, r.hints];
        }),
        expected[level],
        `munch ${level} score`,
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log(`Monster Munch ${level}: feeding, mistakes, hints, saved round and sticker passed`);
    }
    if (munchLevels) return;

    // Both start at lap, so Puddle Lagoon shows them, and progress survives a reload.
    await page.waitForTimeout(500);
    const progress = await page.evaluate(() =>
      ['feelings-faces', 'monster-munch'].map((id) => ({
        id,
        plays: kit.store.stats(id).plays,
        stickers: kit.store.data.stickers.filter((s) => s.game === id).length,
      })),
    );
    await page.reload();
    await ready();
    assert.deepEqual(
      await page.evaluate(() =>
        ['feelings-faces', 'monster-munch'].map((id) => ({
          id,
          plays: kit.store.stats(id).plays,
          stickers: kit.store.data.stickers.filter((s) => s.game === id).length,
        })),
      ),
      progress,
    );
    // Explore's All games (the age places retired with classic/) holds every lap game.
    const lapIds = await page.evaluate(async (band) => {
      const { allGames } = await import('/src/content/explore.ts');
      const { GAMES } = await import('/src/games/registry.ts');
      const { LANDS } = await import('/src/content/lands.ts');
      return allGames(band, GAMES, LANDS).map((g) => g.id);
    }, 'lap');
    for (const id of ['feelings-faces', 'monster-munch']) assert.ok(lapIds.includes(id), id);
    log('Explore holds both new games for lap, and saved progress survives a reload');
  }

  return { third };
}
