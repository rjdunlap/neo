import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, scene, tap, screenshot, launch, finished }) {
  async function fruitSumsPlay() {
    const tap = async (expr) => {
      await page.evaluate(expr);
      await page.waitForTimeout(320);
    };
    const landed = () =>
      page.waitForFunction(() => neo.scene.game.landed.every(Boolean), null, { timeout: 10000 });
    const idle = () =>
      page.waitForFunction(() => !neo.scene.game.busy || neo.scene.game.finished, null, { timeout: 30000 });
    const wayFor = (n) =>
      page.evaluate((n) => {
        const g = neo.scene.game,
          t = g.tray;
        const found = [];
        for (let a = 0; a < t.length; a++)
          for (let b = 0; b < t.length; b++) {
            if (a === b) continue;
            if (t[a] + t[b] === g.target) found.push({ a, op: 'plus', b });
            if (g.plan.ops.includes('minus') && t[a] - t[b] === g.target) found.push({ a, op: 'minus', b });
          }
        const wrong = [];
        for (let a = 0; a < t.length; a++)
          for (let b = a + 1; b < t.length; b++) if (t[a] + t[b] !== g.target) wrong.push({ a, b });
        return { found, wrong, n };
      }, n);
    const build = async (way) => {
      await tap(`kit.tapOn(neo.scene.game.tiles[${way.a}])`);
      await tap(`kit.tapOn(neo.scene.game.tiles[${way.b}])`);
      if (way.op) await tap(`kit.tapOn(neo.scene.game.leaves.get('${way.op}'))`);
      await tap('kit.tapOn(neo.scene.game.check)');
    };
    // U7 R4: a found way's line starts, and the boxes clear with input open before it ends ("another way" waits behind it).
    const hookR4 = () =>
      page.evaluate(() => {
        const g = neo.scene.game,
          say = g.ctx.say.bind(g.ctx);
        window.sumsR4 = [];
        g.ctx.say = (id, vars) => {
          const right = /^fsums\.right\d?$/.test(String(id));
          // Headless device speech can fail at once (no voices), ending a line before the fruit's hop; then R4 would be
          // measured against a line that never played. A way's line here lasts at least as long as a short spoken line.
          const line = right ? Promise.all([say(id, vars), kit.sleep(1500)]).then(() => {}) : say(id, vars);
          if (right) {
            const at = g.found.length,
              t = performance.now(),
              o = { last: g.finished };
            sumsR4.push(o);
            void line.then(() => (o.ends = performance.now() - t));
            void kit
              .until(() => g.finished || (!g.busy && g.found.length === at), 8000)
              .then(() => ((o.opens = performance.now() - t), (o.last ||= g.finished)));
          }
          return line;
        };
      });
    const checkR4 = async (level) => {
      const opens = (await page.evaluate(() => sumsR4)).filter((o) => !o.last);
      assert.ok(opens.length >= 1, `R4: ${opens.length} ways timed`);
      assert.ok(
        opens.every((o) => o.opens < o.ends),
        `R4: the tree waited for the found way's line (${opens.map((o) => `${Math.round(o.opens)}/${Math.round(o.ends)}`).join(', ')} ms)`,
      );
      log(
        `Fruit Sums ${level}: R4, boxes clear ${opens.map((o) => Math.round(o.opens)).join(', ')} ms after the way's line`,
      );
    };
    // FROM_LEVEL=4 starts at level 4; FROM_LEVEL=7 plays only the newest level.
    const from = Number(process.env.FROM_LEVEL ?? 1);
    if (from <= 3) await levelsOneToThree();
    if (from <= 4) await levelFour();
    if (from <= 5) await levelFive();
    if (from <= 6) await levelSix();
    if (from <= 7) await levelSeven();
    await levelEight();
    assert.deepEqual(errors, []);
    log(
      `Fruit Sums: ${from <= 3 ? 'levels 1 and 3, no-pick check, two misses and one hint that glows the start fruit, its partner and the check, the same sum the other way round, two ways to finish, a take away by leaf, portrait in the cove look; ' : ''}${from <= 4 ? 'level 4 with the sum on the sign, one wrong total, the sign\'s own pair as the same way when the tray holds it, two ways written "x + y = p + q", portrait; ' : ''}${from <= 5 ? 'level 5 portrait, one wrong pair as a miss, three pairs into the basket until the tree is empty; ' : ''}${from <= 6 ? 'level 6 portrait with three boxes, a two-fruit check as no miss, two wrong totals and one hint that glows a pair making ten, its third fruit and the check, the same three in another order as the same way, two ways; ' : ''}${from <= 7 ? 'level 7 portrait with three leaves, one wrong product as a miss, a times way written with ×, then a way with another sign; ' : ''}level 8 on a 390 × 844 phone with four leaves, a free regrow, two all-plus trees as misses and one hint, the glow's joins to the number on two trees; one sticker per round passed`,
    );

    async function levelEight() {
      // Level 8 (grown-ups): join all four fruit into the number. Adding them all is never it, so two all-plus trees are two
      // misses and light the hint; the regrow button is free; the glow's joins then finish both trees.
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('fruit-sums', 8);
      await landed();
      await page.waitForTimeout(500);
      assert.deepEqual(await page.evaluate(() => [...neo.scene.game.leaves.keys()]), [
        'plus',
        'minus',
        'times',
        'divide',
      ]);
      const left = () => page.evaluate(() => neo.scene.game.vals().filter((v) => v !== null).length);
      // One join, then the tree button: every fruit is back, and nothing is a miss.
      await build({ a: 0, b: 1, op: 'plus' });
      await idle();
      assert.equal(await left(), 3);
      assert.match(await page.evaluate(() => neo.scene.game.foundText.text), /\+/);
      await tap(`kit.tapOn(neo.scene.game.tiles[2])`);
      await screenshot('fruit-sums-8-phone-join');
      await tap(`kit.tapOn(neo.scene.game.tiles[2])`);
      await tap('kit.tapOn(neo.scene.game.regrow)');
      assert.deepEqual(
        await page.evaluate(() => [
          neo.scene.game.vals().length,
          neo.scene.game.steps.length,
          neo.scene.game.misses,
        ]),
        [4, 0, 0],
      );
      assert.equal(await left(), 4);
      for (let miss = 1; miss <= 2; miss++) {
        for (const b of [1, 2, 3]) {
          await build({ a: 0, b, op: 'plus' });
          await idle();
        }
        await page.waitForFunction(() => neo.scene.game.vals().every((v) => v !== null), null, {
          timeout: 15000,
        });
        assert.equal(await page.evaluate(() => neo.scene.game.misses), miss);
      }
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.hinted, neo.scene.game.hints]), [true, 1]);
      await screenshot('fruit-sums-8-phone-hint');
      const followGlow = async () => {
        const tree = await page.evaluate(() => neo.scene.game.tree);
        for (let guard = 0; guard < 30; guard++) {
          await idle();
          const at = await page.evaluate(() => {
            const g = neo.scene.game;
            return g.finished ? null : g.glowing();
          });
          if (await page.evaluate((tree) => neo.scene.game.finished || neo.scene.game.tree !== tree, tree))
            return;
          assert.ok(at, 'the glow shows a step');
          if ('tile' in at) await tap(`kit.tapOn(neo.scene.game.tiles[${at.tile}])`);
          else if ('leaf' in at) await tap(`kit.tapOn(neo.scene.game.leaves.get('${at.leaf}'))`);
          else if ('regrow' in at) await tap('kit.tapOn(neo.scene.game.regrow)');
          else await tap('kit.tapOn(neo.scene.game.check)');
        }
        throw new Error('the glow did not finish the tree');
      };
      await followGlow();
      await page.waitForFunction(
        () => neo.scene.game.treesDone === 1 && neo.scene.game.landed.every(Boolean),
        null,
        {
          timeout: 15000,
        },
      );
      assert.equal(await left(), 4);
      await page.waitForTimeout(300);
      await screenshot('fruit-sums-8-phone-second-tree');
      await followGlow();
      await finished('fruit-sums');
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.treesDone]), [2, 2]);
    }

    async function levelsOneToThree() {
      // Level 1: a check before anything is picked says so and is no miss; two wrong totals earn two misses and one hint with a glowing fruit;
      // the same sum the other way round is the same way (no miss); a second, different way ends the round with one sticker.
      await launch('fruit-sums', 1);
      await hookR4();
      await tap('kit.tapOn(neo.scene.game.check)');
      await landed();
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints]), [0, 0]);
      const plan = await wayFor();
      const unslot = async () => {
        for (const k of ['slotA', 'slotB'])
          if (await page.evaluate((k) => neo.scene.game[k] !== null, k))
            await tap(`kit.tapOn(neo.scene.game.tiles[neo.scene.game['${k}']])`);
      };
      for (let i = 0; i < 2; i++) {
        await unslot();
        await build({ a: plan.wrong[i].a, b: plan.wrong[i].b });
        assert.equal(await page.evaluate(() => neo.scene.game.checkMade.visible), true);
      }
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints, neo.scene.game.hinted]),
        [2, 1, true],
      );
      await screenshot('fruit-sums-1');
      // Take the two wrong fruit back out, then follow the glow: the start fruit, then its partner, then the check.
      await unslot();
      const glowing = () => page.evaluate(() => neo.scene.game.glowing());
      const g1 = await glowing();
      assert.ok('tile' in g1, 'a start fruit glows');
      await tap(`kit.tapOn(neo.scene.game.tiles[${g1.tile}])`);
      const g2 = await glowing();
      assert.ok('tile' in g2 && g2.tile !== g1.tile, 'then its partner glows');
      await tap(`kit.tapOn(neo.scene.game.tiles[${g2.tile}])`);
      assert.ok('check' in (await glowing()), 'then the check glows');
      assert.equal(
        await page.evaluate(() => neo.scene.game.hints),
        1,
        'the partner glow is the same one hint',
      );
      const first = { a: g1.tile, b: g2.tile };
      await tap('kit.tapOn(neo.scene.game.check)');
      await idle();
      assert.equal(await page.evaluate(() => neo.scene.game.found.length), 1);
      await build({ a: first.b, b: first.a });
      assert.equal(
        await page.evaluate(() => [neo.scene.game.found.length, neo.scene.game.misses].join()),
        '1,2',
      );
      const t = await page.evaluate(() => neo.scene.game.tray);
      const key = (w) => [Math.min(t[w.a], t[w.b]), Math.max(t[w.a], t[w.b])].join();
      const second = (await wayFor()).found.find((w) => key(w) !== key(first));
      assert.ok(second, 'a second way exists');
      await build({ a: second.a, b: second.b });
      await finished('fruit-sums');
      await checkR4(1);
      // Level 3: a take away is built with the leaf; portrait layout holds, shown in the cove sunset look (relaunched until the round picks it).
      await page.setViewportSize({ width: 768, height: 1024 });
      for (let i = 0; i < 15; i++) {
        await launch('fruit-sums', 3);
        if ((await page.evaluate(() => neo.scene.game.look)) === 'cove') break;
      }
      assert.equal(await page.evaluate(() => neo.scene.game.look), 'cove');
      await landed();
      await page.waitForTimeout(500);
      await screenshot('fruit-sums-3-portrait-cove');
      const l3 = await wayFor();
      const minus = l3.found.find((w) => w.op === 'minus'),
        plus = l3.found.find((w) => w.op === 'plus');
      assert.ok(minus && plus, 'level 3 offers both signs');
      await build(minus);
      await idle();
      await build(plus);
      await finished('fruit-sums');
    }

    async function levelFour() {
      // Level 4: the sign holds a sum; one wrong total is a miss that says both amounts, the sign's own pair (when the tray holds it)
      // is the same way and no miss, and two other pairs finish, each written against the sign's sum.
      await page.setViewportSize({ width: 768, height: 1024 });
      await launch('fruit-sums', 4);
      await landed();
      await page.waitForTimeout(500);
      const sign = await page.evaluate(() => neo.scene.game.signSum);
      assert.ok(Array.isArray(sign) && sign.length === 2, 'the sign holds a sum');
      await screenshot('fruit-sums-4-portrait');
      const l4 = await wayFor();
      const t4 = await page.evaluate(() => neo.scene.game.tray);
      const k = (w) => [Math.min(t4[w.a], t4[w.b]), Math.max(t4[w.a], t4[w.b])].join();
      const signKey = [Math.min(...sign), Math.max(...sign)].join();
      await build(l4.wrong[0]);
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.checkMade.visible]), [
        1,
        true,
      ]);
      for (const kk of ['slotA', 'slotB'])
        if (await page.evaluate((kk) => neo.scene.game[kk] !== null, kk))
          await tap(`kit.tapOn(neo.scene.game.tiles[neo.scene.game['${kk}']])`);
      const own = l4.found.find((w) => k(w) === signKey);
      if (own) {
        await build({ a: own.a, b: own.b });
        assert.deepEqual(
          await page.evaluate(() => [neo.scene.game.found.length, neo.scene.game.misses]),
          [0, 1],
        );
      }
      const ways = [];
      for (const w of l4.found)
        if (k(w) !== signKey && !ways.some((v) => k(v) === k(w))) ways.push({ a: w.a, b: w.b });
      assert.ok(ways.length >= 2, 'two ways besides the sign');
      await build(ways[0]);
      await idle();
      const text = await page.evaluate(() => neo.scene.game.foundText.text);
      assert.ok(text.endsWith(`= ${sign[0]} + ${sign[1]}`), `found line reads against the sign: ${text}`);
      await build(ways[1]);
      await finished('fruit-sums');
      log(`Fruit Sums level 4: sign ${sign.join(' + ')}, tray ${t4.join(',')}, own pair in tray: ${!!own}`);
    }

    async function levelFive() {
      // Level 5: six fruit make three pairs; one wrong pair is a miss and the fruit stay; each right pair drops into the basket and
      // leaves the tree, and the round ends with one sticker once the tree is empty.
      await page.setViewportSize({ width: 768, height: 1024 });
      await launch('fruit-sums', 5);
      await hookR4();
      await landed();
      const t5 = await page.evaluate(() => [
        neo.scene.game.target,
        neo.scene.game.tray,
        neo.scene.game.clear,
      ]);
      assert.equal(t5[2], true, 'level 5 clears the tree');
      const pairOnTree = () =>
        page.evaluate(() => {
          const g = neo.scene.game,
            t = g.tray;
          let right = null,
            wrong = null;
          for (let a = 0; a < t.length; a++)
            for (let b = a + 1; b < t.length; b++) {
              if (g.gone[a] || g.gone[b]) continue;
              if (t[a] + t[b] === g.target) right ??= { a, b };
              else wrong ??= { a, b };
            }
          return { right, wrong };
        });
      const first = await pairOnTree();
      assert.ok(first.wrong, 'a wrong pair to try');
      await build(first.wrong);
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.checkMade.visible]), [
        1,
        true,
      ]);
      for (const kk of ['slotA', 'slotB'])
        if (await page.evaluate((kk) => neo.scene.game[kk] !== null, kk))
          await tap(`kit.tapOn(neo.scene.game.tiles[neo.scene.game['${kk}']])`);
      for (let pair = 1; pair <= 3; pair++) {
        const { right } = await pairOnTree();
        assert.ok(right, `a right pair is on the tree before pair ${pair}`);
        await build(right);
        if (pair < 3) {
          await idle();
          assert.equal(await page.evaluate(() => neo.scene.game.gone.filter(Boolean).length), pair * 2);
          if (pair === 1) await screenshot('fruit-sums-5-portrait-basket');
        }
      }
      await finished('fruit-sums');
      await checkR4(5);
      log(`Fruit Sums level 5: make ${t5[0]}, tray ${t5[1].join(',')}, cleared in three pairs`);
    }

    async function levelSeven() {
      // Level 7: three leaves; a times that makes another number is a miss, then a times way and a way with another sign finish.
      await page.setViewportSize({ width: 768, height: 1024 });
      await launch('fruit-sums', 7);
      await landed();
      await page.waitForTimeout(500);
      assert.deepEqual(await page.evaluate(() => [...neo.scene.game.leaves.keys()]), [
        'plus',
        'minus',
        'times',
      ]);
      const ways = await page.evaluate(() => {
        const g = neo.scene.game,
          t = g.tray,
          out = { times: null, other: null, wrong: null };
        for (let a = 0; a < t.length; a++)
          for (let b = 0; b < t.length; b++) {
            if (a === b) continue;
            if (!out.times && t[a] * t[b] === g.target) out.times = { a, b, op: 'times' };
            if (!out.wrong && t[a] * t[b] !== g.target) out.wrong = { a, b, op: 'times' };
          }
        for (let a = 0; a < t.length; a++)
          for (let b = 0; b < t.length; b++) {
            if (a === b || out.other) continue;
            if (t[a] + t[b] === g.target) out.other = { a, b, op: 'plus' };
            else if (t[a] - t[b] === g.target) out.other = { a, b, op: 'minus' };
          }
        return out;
      });
      assert.ok(
        ways.times && ways.other && ways.wrong,
        'a times way, a way with another sign and a wrong product',
      );
      await build(ways.wrong);
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.checkMade.visible]), [
        1,
        true,
      ]);
      for (const k of ['slotA', 'slotB'])
        if (await page.evaluate((k) => neo.scene.game[k] !== null, k))
          await tap(`kit.tapOn(neo.scene.game.tiles[neo.scene.game['${k}']])`);
      await tap(`kit.tapOn(neo.scene.game.leaves.get('times'))`); // the leaf is still chosen: tapping it again clears it
      await build(ways.times);
      await idle();
      assert.equal(await page.evaluate(() => neo.scene.game.found.length), 1);
      assert.match(await page.evaluate(() => neo.scene.game.foundText.text), /×/);
      await build(ways.other);
      await page.waitForTimeout(400);
      await screenshot('fruit-sums-7-portrait');
      await finished('fruit-sums');
    }

    async function levelSix() {
      // Level 6: three boxes and two plus signs. A check with two fruit asks for a third and is no miss; two wrong threes are two
      // misses and one hint, whose glow leads through a pair that makes ten, then the third fruit, then the check; the same three
      // numbers in another order are the same way; a second, different three ends the round with one sticker.
      await page.setViewportSize({ width: 768, height: 1024 });
      await launch('fruit-sums', 6);
      await landed();
      const g6 = await page.evaluate(() => {
        const g = neo.scene.game,
          t = g.tray,
          right = [],
          wrong = [];
        for (let i = 0; i < t.length; i++)
          for (let j = i + 1; j < t.length; j++)
            for (let k = j + 1; k < t.length; k++)
              (t[i] + t[j] + t[k] === g.target ? right : wrong).push([i, j, k]);
        return { three: g.three, target: g.target, tray: t, right, wrong };
      });
      assert.equal(g6.three, true, 'level 6 has three boxes');
      const unslot = async () => {
        for (const kk of ['slotA', 'slotB', 'slotC'])
          if (await page.evaluate((kk) => neo.scene.game[kk] !== null, kk))
            await tap(`kit.tapOn(neo.scene.game.tiles[neo.scene.game['${kk}']])`);
      };
      const build3 = async (w) => {
        for (const i of w) await tap(`kit.tapOn(neo.scene.game.tiles[${i}])`);
        await tap('kit.tapOn(neo.scene.game.check)');
      };
      await tap(`kit.tapOn(neo.scene.game.tiles[${g6.wrong[0][0]}])`);
      await tap(`kit.tapOn(neo.scene.game.tiles[${g6.wrong[0][1]}])`);
      await tap('kit.tapOn(neo.scene.game.check)');
      assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.slotC]), [0, null]);
      await unslot();
      for (let i = 0; i < 2; i++) {
        await unslot();
        await build3(g6.wrong[i]);
        assert.equal(await page.evaluate(() => neo.scene.game.checkMade.visible), true);
      }
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints, neo.scene.game.hinted]),
        [2, 1, true],
      );
      await unslot();
      await page.waitForTimeout(300);
      await screenshot('fruit-sums-6-portrait-hint');
      const glowing = () => page.evaluate(() => neo.scene.game.glowing());
      const followed = [];
      for (let step = 0; step < 3; step++) {
        const g = await glowing();
        assert.ok(g && 'tile' in g, `step ${step + 1} glows a fruit`);
        followed.push(g.tile);
        await tap(`kit.tapOn(neo.scene.game.tiles[${g.tile}])`);
      }
      assert.equal(
        g6.tray[followed[0]] + g6.tray[followed[1]],
        10,
        'the glow starts with a pair that makes ten',
      );
      assert.ok('check' in (await glowing()), 'then the check glows');
      assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'the whole glow is one hint');
      await tap('kit.tapOn(neo.scene.game.check)');
      await idle();
      assert.equal(await page.evaluate(() => neo.scene.game.found.length), 1);
      await build3([followed[2], followed[0], followed[1]]);
      assert.deepEqual(
        await page.evaluate(() => [neo.scene.game.found.length, neo.scene.game.misses]),
        [1, 2],
      );
      const key = (w) =>
        w
          .map((i) => g6.tray[i])
          .sort((x, y) => x - y)
          .join();
      const second = g6.right.find((w) => key(w) !== key(followed));
      assert.ok(second, 'a second three exists');
      await build3(second);
      await idle();
      const text = await page.evaluate(() => neo.scene.game.foundText.text);
      assert.match(text, /^\d+ \+ \d+ \+ \d+ = \d+ +\d+ \+ \d+ \+ \d+ = \d+$/, `found line: ${text}`);
      await finished('fruit-sums');
      log(`Fruit Sums level 6: make ${g6.target}, tray ${g6.tray.join(',')}, found ${text}`);
    }
  }

  return { fruitSumsPlay };
}
