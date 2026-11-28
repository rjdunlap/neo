import { selectValue } from '../selection.mjs';
import assert from 'node:assert/strict';

export function createSuite({ page, log, ready, scene, tap, screenshot, launch, finished, next }) {
  async function expansion() {
    const only = process.env.EXPANSION_ONLY;
    if (only !== undefined)
      selectValue(only, ['size', 'bug', 'story', 'storygrow', 'storywatch'], 'EXPANSION_ONLY');
    // Both the smallest supported band and the upper ladder are exercised through real pointer events.
    const sizeLevels = (process.env.SIZE_LEVELS || '1,2,3,4,5,6,7,8,10,11,17').split(',').map(Number);
    for (const level of sizeLevels.filter(() => !only || only === 'size')) {
      if (process.env.SIZE_PORTRAIT) await page.setViewportSize({ width: 768, height: 1024 });
      await launch('size-parade', level);
      if (level === 16) {
        // Lap's one growing friend: a touch on the sky, the ground or the friend is the move, each a size step; twelve end the round, nothing counted.
        // Sky and ground spots are fractions of the window, clear of the friend in the middle, the tip card at the top centre and the pet's corner.
        await page.evaluate(async () => {
          const spots = () => ({
              sky: [innerWidth * 0.2, innerHeight * 0.3],
              ground: [innerWidth * 0.82, innerHeight * 0.78],
            }),
            g = neo.scene.game;
          await kit.until(() => !g.busy);
          kit.tap(...spots().sky);
          await kit.sleep(400);
          if (g.taps !== 1) throw new Error('A sky touch did not grow the friend');
          kit.tap(...spots().ground);
          await kit.sleep(400);
          if (g.taps !== 2) throw new Error('A ground touch did not grow the friend');
          kit.tapOn(g.choices[0].node, 0, -60 * neo.view.scale);
          await kit.sleep(400);
          if (g.taps !== 3) throw new Error('A touch on the friend did not grow it');
        });
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot('size-parade-portrait-16');
        await page.evaluate(async () => {
          const spots = () => ({
              sky: [innerWidth * 0.2, innerHeight * 0.3],
              ground: [innerWidth * 0.82, innerHeight * 0.78],
            }),
            g = neo.scene.game;
          for (let i = 0; i < 9 && !g.done; i++) {
            kit.tap(...spots()[i % 2 ? 'sky' : 'ground']);
            await kit.sleep(350);
          }
          if (g.taps !== 12) throw new Error(`Portrait touches anywhere reached ${g.taps} of 12`);
        });
        await finished('size-parade');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('size-parade').history.at(-1);
            return [r.misses, r.hints];
          }),
          [0, 0],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          'Size Parade 16: sky, ground and friend touches each grow the friend; twelve end the round, nothing counted',
        );
        continue;
      }
      // A tap on the sky hops the friends and repeats the ask; a right friend on a later spot is told "This spot first!". Neither is a miss.
      await page.evaluate(async () => {
        const g = neo.scene.game;
        await kit.until(() => !g.busy);
        kit.tapOn(g.choices[0].node, 0, -300 * neo.view.scale);
        await kit.sleep(400);
        if (g.lastGroundTap === -Infinity) throw new Error('The sky tap went unanswered');
        if (g.plan.mode === 'line') {
          const right = g.choices.find((c) => c.rank === g.order[g.step]);
          const p = g.slots[g.slots.length - 1].getGlobalPosition();
          await kit.dragTo(right.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          if (!(g.pulse > 0)) throw new Error('A friend on a later spot went unanswered');
          await kit.sleep(550);
          if (g.step !== 0 || right.placed) throw new Error('A friend on a later spot was placed');
        }
        if (g.plan.mode === 'insert') {
          // A drop away from the line goes home, and a touch on a friend in the line hops it: neither is a miss.
          const n = g.choices[0].node,
            home = { ...g.choices[0].drag.home };
          await kit.dragTo(n, g.ground.toGlobal({ x: home.x + 120, y: home.y - 150 }));
          await kit.sleep(650);
          if (Math.abs(n.x - home.x) > 2 || g.openGap !== null)
            throw new Error('A drop away from the line was kept');
          kit.tapOn(g.lineUp[1].node, 0, -60);
          await kit.sleep(300);
        }
        if (g.plan.mode === 'ribbon') {
          // A tap before measuring is a guess; a ribbon let go short of the head stays put unmarked; carried to nowhere it goes home. None is a miss.
          kit.tapOn(g.choices[1].node, 0, -60);
          await kit.sleep(300);
          if (g.guess !== 1) throw new Error('A guess before measuring went unanswered');
          const r = g.ribbon,
            short = g.ground.toGlobal({ x: r.x, y: r.y - 40 });
          await kit.dragTo(r, short);
          await kit.sleep(300);
          if (g.phase !== 'pull' || Math.abs(g.ribbonLen - 76) > 1)
            throw new Error(`A short pull did not stay: ${g.phase} ${g.ribbonLen}`);
        }
        if (g.plan.mode === 'hidden') {
          // A pair test behind the fence (neighbours, so one swap at most and the line stays mixed up) is never a miss.
          const before = g.hidden.join();
          kit.tapOn(g.choices[0].node, 0, -100 * neo.view.scale);
          await kit.sleep(250);
          if (g.picked !== 0) throw new Error('The first tap of a pair held nothing');
          kit.tapOn(g.choices[1].node, 0, -100 * neo.view.scale);
          await kit.sleep(250);
          await kit.until(() => !g.busy);
          const [a, b] = before.split(',').map(Number);
          if (a > b !== (g.hidden.join() !== before))
            throw new Error(`The pair test swapped wrongly: ${before} -> ${g.hidden.join()}`);
        }
        if (g.misses !== 0 || g.hints !== 0)
          throw new Error(`Free touches counted: ${g.misses} misses, ${g.hints} hints`);
      });
      await page.evaluate(async () => {
        const g = neo.scene.game;
        if (g.plan.mode === 'ribbon') {
          // Measure with the ghost finger's own two drags (a drop 8 units off the head still snaps), then the shorter friend twice: a miss each, the second glows the taller.
          for (const phase of ['pull', 'carry']) {
            const t = g.autotouch();
            if (g.phase !== phase) throw new Error(`Expected ${phase}, at ${g.phase}`);
            await kit.dragTo(
              g.ribbon,
              t.to.on.toGlobal({ x: t.to.x, y: t.to.y + (phase === 'pull' ? 8 : 0) }),
            );
            await kit.sleep(400);
          }
          if (g.phase !== 'measured') throw new Error(`The ribbon did not measure: ${g.phase}`);
          if (g.misses !== 0 || g.hints !== 0) throw new Error('Measuring counted');
          const tall = g.autotouch().tap.on,
            short = g.choices.find((c) => c.node !== tall);
          for (let i = 0; i < 2; i++) {
            kit.tapOn(short.node, 0, -50);
            await kit.sleep(400);
          }
          return;
        }
        if (g.plan.mode === 'hidden') {
          // The gate on a mixed-up line, twice: each a miss, the second glows two mixed-up neighbours.
          for (let i = 0; i < 2; i++) {
            kit.tapOn(g.gate);
            await kit.sleep(500);
          }
          if (g.hidden.join() === [...g.hidden].sort().join()) throw new Error('The line sorted itself');
          return;
        }
        if (g.plan.mode === 'insert') {
          // Two drops in a wrong gap: each a miss with the reason, the second glows the right gap.
          const right = g.autotouch().to.x,
            xs = g.lineUp.map((c) => c.node.x),
            step = xs[1] - xs[0];
          const mids = [xs[0] - step / 2, ...xs.slice(1).map((x, i) => (xs[i] + x) / 2), xs[3] + step / 2];
          const wrong = mids.find((m) => Math.abs(m - right) > 1),
            y = neo.view.h - 90 + 40;
          for (let i = 0; i < 2; i++) {
            await kit.dragTo(g.choices[0].node, g.ground.toGlobal({ x: wrong, y }));
            await kit.sleep(900);
          }
          return;
        }
        const act = async (choice) => {
          if (g.plan.mode !== 'line') {
            kit.tapOn(choice.node, 0, -50);
            await kit.sleep(220);
          } else {
            const p = g.slots[g.step].getGlobalPosition();
            await kit.dragTo(choice.node, { x: p.x, y: p.y + 40 * neo.view.scale });
            await kit.sleep(550);
          }
        };
        const wrong = g.choices.find((c) => c.rank !== g.order[g.step]);
        await act(wrong);
        await act(wrong);
      });
      assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, `size ${level} hint`);
      if (level === 4 || level === 8 || level === 10 || level === 11 || level === 17)
        await screenshot(`size-parade-${level}`);
      if (
        level === 8 ||
        level === 10 ||
        level === 11 ||
        level === 12 ||
        level === 13 ||
        level === 14 ||
        level === 15 ||
        (process.env.SIZE_PORTRAIT && level === 7)
      ) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot(`size-parade-portrait-${level}`);
      }
      await page.evaluate(async () => {
        const g = neo.scene.game;
        for (
          let step = 0;
          !g.done && step < (g.plan.mode === 'hidden' ? 60 : g.plan.mode === 'ribbon' ? 20 : 14);
          step++
        ) {
          if (!(await kit.until(() => !g.busy || g.done))) throw new Error('Size question stuck');
          if (g.done) break;
          if (g.plan.mode === 'hidden') {
            // The ghost finger's sweep: pair tests left to right, then the gate, four friends and then five.
            const t = g.autotouch().tap;
            kit.tapOn(t.on, 0, (t.y ?? 0) * neo.view.scale);
            await kit.sleep(t.on === g.gate ? 400 : 650);
            continue;
          }
          if (g.plan.mode === 'ribbon') {
            // The ghost finger's three steps: pull to the head, carry to the stump, tap the taller.
            const t = g.autotouch();
            if ('tap' in t) {
              kit.tapOn(t.tap.on, 0, t.tap.y * neo.view.scale);
              await kit.sleep(500);
            } else {
              await kit.dragTo(g.ribbon, t.to.on.toGlobal({ x: t.to.x, y: t.to.y }));
              await kit.sleep(400);
            }
            continue;
          }
          if (g.plan.mode === 'insert') {
            await kit.sleep(750);
            const to = g.autotouch().to;
            await kit.dragTo(g.choices[0].node, g.ground.toGlobal({ x: to.x, y: to.y + 40 }));
            await kit.sleep(300);
            continue;
          }
          const c = g.choices.find((c) => !c.placed && c.rank === g.order[g.step]);
          if (g.plan.mode !== 'line') {
            kit.tapOn(c.node, 0, -50);
            await kit.sleep(950);
          } else {
            const p = g.slots[g.step].getGlobalPosition();
            await kit.dragTo(c.node, { x: p.x, y: p.y + 40 * neo.view.scale });
            await kit.sleep(220);
          }
        }
      });
      await finished('size-parade');
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('size-parade').history.at(-1);
          return [r.misses, r.hints];
        }),
        [2, 1],
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log(`Size Parade ${level}: comparison/order, mistakes, hint, saved round and sticker passed`);
    }
    for (const level of (process.env.BUG_LEVELS || '1,2,3,4,5,6,7')
      .split(',')
      .map(Number)
      .filter(() => !only || only === 'bug')) {
      await launch('bug-builder', level);
      if (level === 11) {
        // Mend the wing, played as a phone plays it (turned sideways, 844 × 390): a tap on a place that matches its twin
        // and a wrong stamp on the flaw are two misses and the one hint; then tap the flaw and drag on its twin's stamp.
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForTimeout(400);
        await screenshot('bug-builder-11-phone-landscape');
        await page.evaluate(async () => {
          const g = neo.scene.game,
            s = g.mend,
            drop = async (token, i) => {
              const c = g.choices.find((c) => c.token === token),
                p = g.places[i].getGlobalPosition();
              await kit.dragTo(c.node, { x: p.x, y: p.y + 40 * neo.view.scale });
              await kit.sleep(500);
            };
          const r = g.places[0].getBounds();
          if (Math.min(r.width, r.height) < 90 * neo.view.scale) throw new Error('A place is a small target');
          kit.tapOn(g.places.find((_, i) => i !== s.wrong));
          await kit.sleep(300);
          await drop(
            s.tokens.find((t) => t !== s.want),
            s.wrong,
          );
          if (s.misses !== 2 || g.hints !== 1 || s.found)
            throw new Error(`Before mending: ${s.misses} misses, ${g.hints} hints, found ${s.found}`);
          if (g.glow.context.instructions.length === 0) throw new Error('The flaw should glow');
          kit.tapOn(g.places[s.wrong]);
          await kit.sleep(300);
          if (!s.found || s.right[s.wrong] !== null) throw new Error('The tap did not find the flaw');
          if (g.trayGlow.context.instructions.length === 0) throw new Error('The twin stamp should glow');
        });
        await screenshot('bug-builder-11-found');
        await page.evaluate(async () => {
          const g = neo.scene.game,
            s = g.mend,
            c = g.choices.find((c) => c.token === s.want),
            p = g.places[s.wrong].getGlobalPosition();
          await kit.dragTo(c.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          await kit.sleep(300);
          if (!s.done) throw new Error('The twin stamp did not mend the wing');
        });
        await finished('bug-builder');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('bug-builder').history.at(-1);
            return [r.misses, r.hints];
          }),
          [2, 1],
        );
        // A fresh board in a tall 390 × 844 view, for the portrait picture.
        await launch('bug-builder', level);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
        await screenshot('bug-builder-11-portrait');
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          'Bug Builder 11: a matched tap and a wrong stamp (two misses, one hint), find, mend, saved round and sticker passed',
        );
        continue;
      }
      if (level === 10) {
        // Fold a friend, in a tall 390 × 844 viewport (the tall layout): a wrong prediction is never a miss; the wing folds and the round ends.
        // A real phone plays this game turned sideways: keep a picture of the row of cards there first.
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForTimeout(400);
        await screenshot('bug-builder-10-phone-landscape');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
        const before = await page.evaluate(async () => {
          const g = neo.scene.game,
            wrong = g.cards.findIndex((_, i) => i !== g.fold.answer);
          kit.tapOn(g.cards[wrong].node);
          await kit.sleep(200);
          kit.tapOn(g.cards[g.fold.answer].node); // a second tap changes nothing
          await kit.sleep(200);
          if (g.chosen !== wrong) throw new Error(`Chose ${g.chosen}, not ${wrong}`);
          return g.cards.map((c) => c.node.getBounds().width);
        });
        assert.ok(
          Math.min(...before) >= 100 * (await page.evaluate(() => neo.view.scale)) * 0.9,
          'cards are big targets',
        );
        await page.waitForFunction(() => neo.scene.game.folded, null, { timeout: 8000 });
        assert.ok(
          await page.evaluate(() => neo.scene.game.flap.scale.x < -0.98),
          'the wing folded across the line',
        );
        await screenshot('bug-builder-10-portrait');
        await finished('bug-builder');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('bug-builder').history.at(-1);
            return [r.misses, r.hints];
          }),
          [0, 0],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log('Bug Builder 10: unscored prediction, fold, the true bug shown, saved round and sticker passed');
        continue;
      }
      if (level === 9) {
        // A shape sign draws its marks too: relaunch until the seed asks for a shape, and keep a picture of it.
        for (
          let i = 0;
          i < 12 && (await page.evaluate(() => neo.scene.game.count.kind.attr)) !== 'shape';
          i++
        )
          await launch('bug-builder', level);
        // Count a kind, on a phone held upright: two wrong kinds are two misses and the hint; any stamp of the kind counts.
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
        await page.evaluate(async () => {
          const g = neo.scene.game,
            s = g.count,
            right = g.stampFor(), // the first tray stamp of the sign's kind
            drop = async (choice, i) => {
              const p = g.places[i].getGlobalPosition();
              await kit.dragTo(choice.node, { x: p.x, y: p.y + 40 * neo.view.scale });
              await kit.sleep(500);
            };
          // Find a stamp of another kind by trying: the tray's second stamp of the kind lands and is lifted off again.
          let wrong = null;
          for (const c of g.choices.filter((c) => c !== right)) {
            await drop(c, 0);
            if (s.wrongKinds > 0) {
              wrong = c;
              break;
            }
            kit.tapOn(g.places[0]);
            await kit.sleep(400);
          }
          if (!wrong || s.order.length !== 0) throw new Error('A wrong kind landed, or none was in the tray');
          await drop(wrong, 0);
          if (g.misses !== 2 || g.hints !== 1)
            throw new Error(`Wrong kinds: ${g.misses} misses, ${g.hints} hints`);
          if (g.paletteGlow.context.instructions.length === 0)
            throw new Error('A stamp of the kind should glow');
          for (let i = 0; i < s.want; i++) await drop(right, i);
          if (s.order.length !== s.want) throw new Error(`Stamped ${s.order.length} of ${s.want}`);
        });
        await screenshot('bug-builder-9-portrait');
        await page.evaluate(async () => {
          const g = neo.scene.game;
          kit.tapOn(g.check);
          await kit.sleep(300);
          if (!g.done) throw new Error('The right number of the kind did not finish');
        });
        await finished('bug-builder');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('bug-builder').history.at(-1);
            return [r.misses, r.hints];
          }),
          [2, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log('Bug Builder 9: wrong kinds, hint glow, the kind counted, saved round and sticker passed');
        continue;
      }
      if (level === 8) {
        // Count the spots, on a phone held upright: one too many is no miss; two wrong checks bring the hint.
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
        await page.evaluate(async () => {
          const g = neo.scene.game,
            s = g.count,
            stamp = g.choices[0];
          const drop = async (i) => {
            const p = g.places[i].getGlobalPosition();
            await kit.dragTo(stamp.node, { x: p.x, y: p.y + 40 * neo.view.scale });
            await kit.sleep(500);
          };
          await kit.dragTo(stamp.node, { x: (neo.view.w * neo.view.scale) / 2, y: 110 });
          await kit.sleep(500);
          if (g.misses !== 0 || s.order.length !== 0) throw new Error('Outside drop counted');
          for (let i = 0; i <= s.want; i++) await drop(i);
          if (s.order.length !== s.want + 1 || s.overs !== 1)
            throw new Error(`Stamped ${s.order.length} of ${s.want}`);
          if (g.misses !== 0 || g.hints !== 0) throw new Error('One too many counted as a miss');
          await drop(s.want); // a stamped place takes no second stamp
          if (s.order.length !== s.want + 1) throw new Error('A stamped place took a second stamp');
          for (let i = 0; i < 2; i++) {
            kit.tapOn(g.check);
            await kit.sleep(500);
          }
          if (g.misses !== 2 || g.hints !== 1 || g.done)
            throw new Error(`Checks: ${g.misses} misses, ${g.hints} hints`);
          if (g.glow.context.instructions.length === 0) throw new Error('The extra stamp should glow');
        });
        await screenshot('bug-builder-8-portrait');
        await page.evaluate(async () => {
          const g = neo.scene.game,
            s = g.count;
          kit.tapOn(g.places[s.want]);
          await kit.sleep(500);
          if (s.order.length !== s.want || g.done) throw new Error('Tapping a spot did not lift it off');
          kit.tapOn(g.check);
          await kit.sleep(300);
          if (!g.done) throw new Error('The right number did not finish');
        });
        await finished('bug-builder');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('bug-builder').history.at(-1);
            return [r.misses, r.hints];
          }),
          [2, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          'Bug Builder 8: count, one too many, lift-off, wrong checks, hint, saved round and sticker passed',
        );
        continue;
      }
      await page.evaluate(async () => {
        const g = neo.scene.game,
          target = g.targets[0],
          wrong = g.choices.find((c) => c.token !== target.token);
        // Dropping outside the bug is exploration, never a mistake.
        await kit.dragTo(wrong.node, { x: (neo.view.w * neo.view.scale) / 2, y: 110 });
        await kit.sleep(600);
        if (g.misses !== 0) throw new Error('Outside drop counted as a miss');
        for (let i = 0; i < 2; i++) {
          const p = target.node.getGlobalPosition();
          await kit.dragTo(wrong.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          await kit.sleep(600);
        }
      });
      assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, `bug ${level} hint`);
      if ([1, 4].includes(level)) await screenshot(`bug-builder-${level}`);
      if (level === 7) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot('bug-builder-portrait');
      }
      await page.evaluate(async () => {
        const g = neo.scene.game;
        for (const target of g.targets) {
          const c = g.choices.find((c) => c.token === target.token),
            p = target.node.getGlobalPosition();
          await kit.dragTo(c.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          if (!target.filled) throw new Error('Bug spot rejected its matching shape');
          if (!g.done) await kit.sleep(550);
        }
        if (g.plan.mode === 'mirror') {
          // Observe the real finish while the screenshot is taken, through both halves of the fold.
          window.bugFoldProof = {
            min: 1,
            maxDifference: 0,
            reopened: false,
            reference: g.foldReference.visible,
          };
          const sample = () => {
            const [left, right] = g.wings.map((w) => w.scale.x),
              proof = window.bugFoldProof;
            proof.min = Math.min(proof.min, left);
            proof.maxDifference = Math.max(proof.maxDifference, Math.abs(left - right));
            proof.reopened ||= g.finishTime >= 1.1 && left === 1;
            if (g.finishTime < 1.1) requestAnimationFrame(sample);
          };
          sample();
        }
      });
      if (level === 7) {
        await page.waitForFunction(() => neo.scene.game.finishTime >= 0.16);
        await screenshot('bug-builder-fold');
      }
      await finished('bug-builder');
      if (level >= 5) {
        const proof = await page.evaluate(() => window.bugFoldProof);
        assert.ok(proof.min < -0.98, 'wings fold across to their twins');
        assert.equal(proof.maxDifference, 0, 'wings fold together');
        assert.ok(proof.reopened && proof.reference, 'wings reopen with a faint model left visible');
      }
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('bug-builder').history.at(-1);
          return [r.misses, r.hints];
        }),
        [2, 1],
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log(`Bug Builder ${level}: drag, copy/symmetry, mistakes, hint, saved round and sticker passed`);
    }
    // Story Steps 15, One picture grows, on a touch phone: a lap still tap places the only card, then a toddler drop far from the space.
    if (only === 'storygrow') {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const [band, how] of [
        ['lap', 'tap'],
        ['toddler', 'far drop'],
      ]) {
        await launch('story-steps', 15, 'Mia', band);
        await page.evaluate(async (how) => {
          const g = neo.scene.game;
          if (g.choices.length !== 1 || g.slots.length !== 2)
            throw new Error('One picture grows is not two cards with one choice');
          const card = g.choices[0].node;
          if (how === 'tap') kit.tapOn(card);
          else {
            const p = card.getGlobalPosition();
            await kit.drag(kit.line([p.x, p.y], [p.x + 30, p.y - 120]));
          }
          if (!(await kit.until(() => g.done, 3000))) throw new Error(`A ${how} did not place the picture`);
        }, how);
        if (band === 'lap') {
          await page.waitForTimeout(350);
          await screenshot('story-steps-15-grow');
        }
        await finished('story-steps');
        const r = await page.evaluate(() => kit.store.stats('story-steps').history.at(-1));
        assert.deepEqual([r.level, r.misses, r.hints], [15, 0, 0]);
        log(`Story Steps 15 (${band}): a ${how} places the only picture, it grows, no miss, sticker`);
      }
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if (only === 'storywatch') {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('story-steps', 16, 'Mia', 'lap');
      await page.evaluate(async () => {
        const g = neo.scene.game;
        if (g.slots.length !== 3 || g.revealed !== 0)
          throw new Error('Press the picture to watch did not open with three unplayed cards');
        // Tapping a waiting picture still plays the first step in order (a story told, not asked).
        kit.tapOn(g.slots[2]);
        if (!(await kit.until(() => g.revealed === 1 && !g.busy, 3000)))
          throw new Error('Tapping card 3 did not advance step 1');
        // Re-tapping an already-told picture replays without breaking order or counting a miss.
        kit.tapOn(g.slots[0]);
        if (!(await kit.until(() => !g.busy && g.revealed === 1, 3000)))
          throw new Error('Re-tapping card 1 did not stay at step 1');
      });
      await screenshot('story-steps-16-watch-portrait');
      await page.evaluate(async () => {
        const g = neo.scene.game;
        kit.tapOn(g.slots[1]);
        if (!(await kit.until(() => g.revealed === 2 && !g.busy, 3000)))
          throw new Error('Tapping card 2 did not advance step 2');
        kit.tapOn(g.slots[2]);
        if (!(await kit.until(() => g.done, 3000)))
          throw new Error('Tapping card 3 did not finish the story');
      });
      await finished('story-steps');
      const r = await page.evaluate(() => kit.store.stats('story-steps').history.at(-1));
      assert.deepEqual([r.level, r.misses, r.hints], [16, 0, 0]);
      log('Story Steps 16 (lap): three cards play in order when tapped, replay is free, no miss, sticker');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    for (
      let level = Number(process.env.FROM_LEVEL || 1);
      level <= Number(process.env.TO_LEVEL || 11) && (!only || only === 'story');
      level++
    ) {
      await launch('story-steps', level);
      if (level === 11) {
        await page.evaluate(async () => {
          const g = neo.scene.game,
            wrong = g.choices.find((c) => c.ending === 1);
          const p = g.slots[3].getGlobalPosition();
          await kit.dragTo(wrong.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          if (!g.playing || g.slots[3].children.length !== 1) throw new Error('Prediction did not play');
          if (g.misses !== 0 || g.hints !== 0 || g.done) throw new Error('First prediction penalized');
          await kit.until(() => !g.playing, 20000);
        });
        await page.evaluate(async () => {
          const g = neo.scene.game,
            wrong = g.choices.find((c) => c.ending === 1);
          const p = g.slots[3].getGlobalPosition();
          await kit.dragTo(wrong.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          await kit.until(() => !g.playing, 20000);
          if (g.misses !== 1 || g.hints !== 1 || g.unsupported !== 2)
            throw new Error('Repeated prediction accounting');
        });
        await screenshot('story-steps-11');
        await tap('neo.scene.game.slots[2]');
        await tap('neo.scene.game.replay');
        await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 30000 });
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot('story-steps-11-portrait');
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (const s of g.slots)
            if (s.x - 82 < 0 || s.x + 82 > neo.view.w || s.y - 82 < 120) throw new Error('Story strip fit');
          for (const c of g.choices)
            if (c.node.hitArea.width < 100 || c.node.x - 82 < 150 || c.node.y + 82 > neo.view.h)
              throw new Error('Ending tray fit');
          const right = g.choices.find((c) => c.ending === 0),
            p = g.slots[3].getGlobalPosition();
          await kit.dragTo(right.node, { x: p.x, y: p.y + 40 * neo.view.scale });
        });
        await finished('story-steps');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('story-steps').history.at(-1);
            return [r.misses, r.hints];
          }),
          [1, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          'Story Steps 11: free prediction preview, repeated miss/clue hint, picture speech/replay, portrait and supported reward passed',
        );
        continue;
      }
      if (level === 10) {
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const wrong = g.choices.find((c) => c.card.story === g.puzzle.stories[1] && c.card.stage === 0);
          for (let i = 0; i < 2; i++) {
            const p = g.slots[0][0].getGlobalPosition();
            await kit.dragTo(wrong.node, { x: p.x, y: p.y + 40 * neo.view.scale });
            await kit.sleep(550);
          }
        });
        assert.equal(await page.evaluate(() => neo.scene.game.hints), 1);
        await screenshot('story-steps-10');
        await tap('neo.scene.game.anchors[1]');
        await tap('neo.scene.game.replay');
        await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 30000 });
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot('story-steps-10-portrait');
        await page.evaluate(() => {
          const g = neo.scene.game;
          for (const c of g.choices) {
            if (
              c.node.hitArea.width < 100 ||
              c.node.x < 210 ||
              c.node.x + 55 > neo.view.w ||
              c.node.y + 55 > neo.view.h
            )
              throw new Error('Tray fit');
          }
          for (const row of g.slots)
            for (const s of row) {
              if (
                s.x - 82 < 250 ||
                s.x + 82 > neo.view.w ||
                s.y - 82 < 100 ||
                s.y + 82 > g.choices[0].node.y - 60
              )
                throw new Error('Row fit');
            }
        });
        // Finish the bottom story first: the rows must advance independently.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (let r = 1; r >= 0; r--)
            for (let i = 0; i < 3; i++) {
              const card = g.puzzle.rows[r][i];
              const c = g.choices.find((c) => c.card.story === card.story && c.card.stage === card.stage);
              const p = g.slots[r][i].getGlobalPosition();
              await kit.dragTo(c.node, { x: p.x, y: p.y + 40 * neo.view.scale });
              await kit.sleep(250);
              if (!g.placed[r].has(i)) throw new Error('Row did not accept its next card');
            }
        });
        await finished('story-steps');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('story-steps').history.at(-1);
            return [r.misses, r.hints];
          }),
          [2, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          'Story Steps 10: wrong row, hint, row label, replay, portrait, independent row order and supported finish passed',
        );
        continue;
      }
      if (level === 9) {
        const opening = await page.evaluate(() => neo.scene.game.strip.map((c) => c.stage));
        // Read the actual mixed order, then make a harmless experiment and undo it.
        await tap('neo.scene.game.replay');
        await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 30000 });
        assert.deepEqual(await page.evaluate(() => neo.scene.game.strip.map((c) => c.stage)), opening);
        const move = await page.evaluate(async () => {
          const { repairMove } = await import('/src/games/story-steps/logic.ts');
          return repairMove(neo.scene.game.puzzle.sequence, neo.scene.game.strip);
        });
        const experiment = [0, 1, 2, 3].filter((i) => !move.includes(i));
        await tap(`neo.scene.game.slots[${experiment[0]}]`);
        assert.equal(await page.evaluate(() => neo.scene.game.selected), experiment[0]);
        await tap(`neo.scene.game.slots[${experiment[0]}]`);
        assert.equal(
          await page.evaluate(() => neo.scene.game.selected),
          null,
          'second tap cancels selection',
        );
        await tap(`neo.scene.game.slots[${experiment[0]}]`);
        await tap(`neo.scene.game.slots[${experiment[1]}]`);
        await tap('neo.scene.game.undo');
        assert.deepEqual(
          await page.evaluate(() => neo.scene.game.strip.map((c) => c.stage)),
          opening,
          'undo restores the mixed strip',
        );
        for (let i = 0; i < 7; i++) {
          await tap(`neo.scene.game.slots[${experiment[0]}]`);
          await tap(`neo.scene.game.slots[${experiment[1]}]`);
        }
        assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, 'eight experiments offer one hint');
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot('story-steps-9-portrait');
        await page.evaluate(() => {
          const g = neo.scene.game;
          for (const slot of g.slots) {
            if (slot.hitArea.width < 100 || slot.hitArea.height < 100) throw new Error('Small story card');
            if (slot.x < 82 || slot.x > neo.view.w - 82) throw new Error('Story card outside view');
          }
        });
        for (let i = 0; i < 6 && !(await page.evaluate(() => neo.scene.game.done)); i++) {
          const index = await page.evaluate(() => {
            const g = neo.scene.game;
            return g.slots.indexOf(g.autotouch()?.tap.on);
          });
          assert.ok(index >= 0, 'bot proposes a real card tap');
          await tap(`neo.scene.game.slots[${index}]`);
        }
        await finished('story-steps');
        assert.deepEqual(
          await page.evaluate(() => {
            const r = kit.store.stats('story-steps').history.at(-1);
            return [r.misses, r.hints];
          }),
          [0, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          'Story Steps 9: tap swaps, cancellation, undo, current-order replay, hint, portrait and supported finish passed',
        );
        continue;
      }
      await page.evaluate(async () => {
        const g = neo.scene.game,
          target = g.puzzle.sequence[g.next()];
        const wrong = g.choices.find((c) => c.card.story !== target.story || c.card.stage !== target.stage);
        for (let i = 0; i < 2; i++) {
          const p = g.slots[g.next()].getGlobalPosition();
          await kit.dragTo(wrong.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          await kit.sleep(550);
        }
      });
      assert.equal(await page.evaluate(() => neo.scene.game.hints), 1, `story ${level} hint`);
      if (level === 1 || level >= 7) await screenshot(`story-steps-${level}`);
      // Narrating placed cards must not change the puzzle or count as a miss.
      await tap('neo.scene.game.replay');
      await page.waitForFunction(() => !neo.scene.game.playing, null, { timeout: 30000 });
      if (level >= 7) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(300);
        await screenshot('story-steps-portrait');
      }
      await page.evaluate(async () => {
        const g = neo.scene.game;
        while (!g.done) {
          const target = g.puzzle.sequence[g.next()];
          const c = g.choices.find((c) => c.card.story === target.story && c.card.stage === target.stage);
          const p = g.slots[g.next()].getGlobalPosition();
          await kit.dragTo(c.node, { x: p.x, y: p.y + 40 * neo.view.scale });
          await kit.sleep(250);
        }
      });
      await finished('story-steps');
      assert.deepEqual(
        await page.evaluate(() => {
          const r = kit.store.stats('story-steps').history.at(-1);
          return [r.misses, r.hints];
        }),
        [2, 1],
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      log(`Story Steps ${level}: sequence, replay, mistakes, hint, saved round and sticker passed`);
    }
    if (only) return;
    await page.waitForTimeout(500);
    const progress = await page.evaluate(() =>
      ['size-parade', 'bug-builder', 'story-steps'].map((id) => ({
        id,
        plays: kit.store.stats(id).plays,
        stickers: kit.store.data.stickers.filter((s) => s.game === id).length,
      })),
    );
    await page.reload();
    await ready();
    assert.deepEqual(
      await page.evaluate(() =>
        ['size-parade', 'bug-builder', 'story-steps'].map((id) => ({
          id,
          plays: kit.store.stats(id).plays,
          stickers: kit.store.data.stickers.filter((s) => s.game === id).length,
        })),
      ),
      progress,
    );
    // Explore's All games (the age places retired with classic/) holds all three for a toddler.
    const toddler = await page.evaluate(async (band) => {
      const { allGames } = await import('/src/content/explore.ts');
      const { GAMES } = await import('/src/games/registry.ts');
      const { LANDS } = await import('/src/content/lands.ts');
      return allGames(band, GAMES, LANDS).map((g) => g.id);
    }, 'toddler');
    for (const id of ['size-parade', 'bug-builder', 'story-steps']) assert.ok(toddler.includes(id), id);
    log('Expansion save reload, and Explore holding the three for a toddler, passed');
  }

  return { expansion };
}
