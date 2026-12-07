import { selectValue } from '../selection.mjs';
import assert from 'node:assert/strict';

export function createSuite({ page, log, ready, scene, tap, screenshot, launch, finished, next }) {
  async function originals() {
    const only = process.env.ORIGINALS_ONLY;
    if (only !== undefined)
      selectValue(
        only,
        ['bubbles', 'scenes', 'jelly', 'jellysets', 'peekaboo', 'ducks', 'shapes', 'fill', 'garden'],
        'ORIGINALS_ONLY',
      );
    const score = (id) =>
      page.evaluate((id) => {
        const r = kit.store.stats(id).history.at(-1);
        return [r.misses, r.hints];
      }, id);
    const portrait = async (on) => {
      await page.setViewportSize(on ? { width: 768, height: 1024 } : { width: 1024, height: 768 });
      await page.waitForTimeout(300);
    };

    // Bubble Pop: moving bubbles tapped where they are, two wrong pops in a row, then the glow.
    // BUBBLE_LEVELS=13 plays only the counting-sequence level 13; levels 10 and 11 (pairs) are the `bonds` case.
    const bubbleLevels = process.env.BUBBLE_LEVELS?.split(',').map(Number) ?? [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14,
    ];
    for (const level of bubbleLevels) {
      if (only && only !== 'bubbles') break;
      if (level === 9 || level === 13) await portrait(true);
      await launch('bubble-pop', level);
      await page.waitForTimeout(400);
      const mode = await page.evaluate(() => neo.scene.game.plan.mode);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const v = () => g.view;
        const live = () =>
          g.bubbles.filter(
            (b) =>
              !b.popped &&
              !b.rainbow &&
              b.y > b.r + 110 &&
              b.y < v().h - b.r - 10 &&
              b.x > b.r &&
              b.x < v().w - b.r,
          );
        const right = (b) => g.right(b);
        // Two misses in a row on a wrong bubble well clear of any right one.
        if (g.plan.mode !== 'free') {
          // A spot on a wrong bubble that is out of reach of every right one (allowing for drift before the tap lands).
          const spot = (b) => {
            for (const [dx, dy] of [
              [0, 0],
              [0.7, 0],
              [-0.7, 0],
              [0, 0.7],
              [0, -0.7],
              [0.5, 0.5],
              [-0.5, 0.5],
              [0.5, -0.5],
              [-0.5, -0.5],
            ]) {
              const p = { x: b.x + dx * b.r, y: b.y + dy * b.r };
              if (
                g.bubbles.every(
                  (o) =>
                    o === b || o.popped || !right(o) || Math.hypot(o.x - p.x, o.y - p.y) > o.r * 1.2 + 30,
                )
              )
                return p;
            }
          };
          for (let k = 0; k < 2; k++) {
            let at;
            await kit.until(() => live().some((b) => !right(b) && (at = spot(b))), 30000);
            if (!at)
              throw new Error(
                `Bubble: no wrong bubble to tap; target ${g.target}, view ${g.view.w}x${g.view.h}, bubbles ${g.bubbles.map((b) => `${b.color}${b.popped ? '!' : ''}@${Math.round(b.x)},${Math.round(b.y)}`).join(' ')}`,
              );
            const p = g.layer.toGlobal(at);
            kit.tap(p.x, p.y);
            await kit.sleep(350);
          }
          if (g.misses !== 2 || g.hints !== 1 || !g.bubbles.some((b) => !b.popped && right(b) && b.glow > 0))
            throw new Error(`Bubble hint: ${g.misses} ${g.hints}`);
        }
        if (g.plan.mode === 'count') {
          // A wrong bubble drifting over the right one: a finger on both pops the right one, no miss.
          const want = g.bubbles.find((b) => right(b));
          const over = g.bubbles.find((b) => !b.popped && !right(b));
          const saved = [want.vx, want.vy, over.vx, over.vy];
          want.vx = want.vy = over.vx = over.vy = 0;
          want.position.set(g.view.w / 2, g.view.h / 2);
          over.position.set(want.x + want.r * 0.9, want.y);
          g.layer.addChild(over);
          await kit.sleep(100); // hit-testing uses the transforms from the last drawn frame
          const at = g.layer.toGlobal({ x: want.x + want.r * 0.5, y: want.y });
          kit.tap(at.x, at.y);
          await kit.sleep(300);
          if (g.misses !== 2 || !want.popped || g.nextNumber !== g.run[1])
            throw new Error(`Bubble overlap: ${g.misses} ${want.popped} ${g.nextNumber}`);
          [over.vx, over.vy] = saved.slice(2);
        }
        for (let guard = 0; guard < 400 && g.phase === 'play'; guard++) {
          const b = live().find(right);
          if (b) kit.tapOn(b);
          await kit.sleep(b ? 160 : 120);
        }
        // The rainbow bubble floats up; pop it.
        await kit.until(() => g.bubbles.some((b) => b.rainbow && b.y < v().h - 150), 6000);
        const rainbow = g.bubbles.find((b) => b.rainbow);
        kit.tapOn(rainbow);
      });
      await screenshot(`bubble-pop-${level}`);
      await finished('bubble-pop');
      assert.deepEqual(
        await score('bubble-pop'),
        mode === 'free' ? [0, 0] : [2, 1],
        `bubbles ${level} score`,
      );
      if (level === 9 || level === 13) await portrait(false);
      log(
        `Bubble Pop ${level} (${mode}): moving taps, mistakes, hint, rainbow, saved score and sticker passed`,
      );
    }

    // Bubble Pop's scenes: a round draws one of four (shore, bath, night, sea); each is shown with plain bubbles and with five colors.
    if (!only || only === 'bubbles' || only === 'scenes') {
      for (const scenery of ['shore', 'bath', 'night', 'sea']) {
        for (const level of [2, 6]) {
          let found = false;
          for (let tries = 0; tries < 60 && !found; tries++) {
            await launch('bubble-pop', level);
            found = await page.evaluate((want) => neo.scene.game.backdrop.scene === want, scenery);
          }
          assert.ok(found, `Bubble Pop: a ${scenery} round turned up at level ${level}`);
          await page.waitForTimeout(2600);
          assert.equal(
            await page.evaluate(() =>
              neo.scene.game.backdrop.children.every(
                (c) =>
                  c.eventMode === 'none' || c.eventMode === 'passive' || c.constructor.name === 'Backdrop',
              ),
            ),
            true,
            `${scenery}: the scene takes no touches`,
          );
          await screenshot(`bubble-pop-scene-${scenery}-${level}`);
        }
      }
      log('Bubble Pop scenes: shore, bath, night and sea each shown at level 2 and 6, taking no touches');
    }

    // Jelly Drums: free play notes, copying tunes, Same or different?, Lowest to highest, Which jelly sang?, Follow the glow, Echo jellies, and Finish the song (which takes the copy-the-tune bot's path on the ending).
    const jellyLevels =
      process.env.JELLY_LEVELS?.split(',').map(Number) ?? Array.from({ length: 18 }, (_, i) => i + 1);
    for (const level of jellyLevels) {
      if (only && only !== 'jelly') break;
      await launch('jelly-drums', level);
      await page.waitForTimeout(400);
      const mode = await page.evaluate(() => neo.scene.game.plan.mode);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const hit = async (i) => {
          kit.tapOn(g.jellies[i], 0, -50);
          await kit.sleep(140);
        };
        if (g.plan.mode === 'free') {
          for (let n = 0; n < g.plan.goal; n++) await hit(n % 5);
          return;
        }
        if (g.plan.mode === 'answer') {
          // Echo jellies: a touch is answered by the same jelly with a ripple, and eight touches finish.
          await hit(2);
          await kit.sleep(700);
          if (!g.ripples.length) throw new Error('Echo jellies: no ripple after a touch');
          for (let n = 1; n < g.plan.goal; n++) await hit(n % 5);
          if (g.misses !== 0 || g.hints !== 0) throw new Error(`Echo jellies counted ${g.misses} ${g.hints}`);
          return;
        }
        if (g.plan.mode === 'wake') {
          for (let n = 0; n < g.plan.goal; n++) {
            kit.tap(300 + ((n * 97) % 400), 300);
            await kit.sleep(140);
          }
          return;
        }
        const turn = () => kit.until(() => g.phase === 'turn' || g.phase === 'done', 20000);
        if (g.plan.mode === 'follow') {
          for (let t = 0; t < g.plan.goal; t++) {
            await turn();
            for (let k = 0; k < g.plan.length; k++) {
              await turn();
              if (t === 0 && k === 0) {
                // A different jelly is only music: no miss, no hint.
                await hit(g.tune[0] === 4 ? 3 : 4);
                if (g.misses !== 0 || g.hints !== 0 || g.at !== 0)
                  throw new Error(`Jelly follow wrong jelly counted: ${g.misses} ${g.hints} ${g.at}`);
              }
              await hit(g.tune[g.at]);
            }
            await kit.until(() => g.phase === 'turn' || g.phase === 'done', 6000);
          }
          if (g.misses !== 0 || g.hints !== 0)
            throw new Error(`Jelly follow counted: ${g.misses} ${g.hints}`);
          return;
        }
        if (g.plan.mode === 'which') {
          for (let t = 0; t < g.plan.goal; t++) {
            await turn();
            if (t === 0) {
              kit.tapOn(g.again);
              await kit.until(() => g.phase === 'listen', 2000);
              await turn();
              if (g.misses !== 0 || g.hints !== 0)
                throw new Error(`Jelly which listen-again counted: ${g.misses} ${g.hints}`);
              const wrong = g.whichTarget === 0 ? 4 : 0;
              for (let k = 0; k < 2; k++) {
                await turn();
                await hit(wrong);
              }
              await turn();
              if (g.misses !== 2 || g.hints !== 1 || g.jellies[g.whichTarget].glowLeft <= 0)
                throw new Error(`Jelly which hint: ${g.misses} ${g.hints}`);
            }
            await hit(g.whichTarget);
            await kit.until(() => g.phase !== 'turn', 3000);
          }
          return;
        }
        if (g.plan.mode === 'order') {
          const dragToSlot = async (itemIndex, slotIndex) => {
            const item = g.orderJellies[itemIndex];
            const slot = g.lay.orderSlots[slotIndex];
            const to = g.ctx.stage.toGlobal({ x: slot.x, y: slot.y + 40 });
            await kit.dragTo(item.jelly, to, 12);
          };
          for (let t = 0; t < g.plan.goal; t++) {
            await turn();
            const lineup = g.lineups[t];
            if (t === 0) {
              // Tapping a jelly to listen is free: no miss, no hint.
              kit.tapOn(g.orderJellies[0].jelly, 0, -45);
              await kit.sleep(200);
              if (g.misses !== 0 || g.hints !== 0)
                throw new Error(`Jelly order listen tap counted: ${g.misses} ${g.hints}`);
              const wrongIdx = lineup.byPitch[1];
              for (let k = 0; k < 2; k++) {
                await dragToSlot(wrongIdx, 0);
                await kit.sleep(550);
              }
              if (g.misses !== 2 || g.hints !== 1 || g.orderJellies[lineup.byPitch[0]].jelly.glowLeft <= 0)
                throw new Error(`Jelly order hint: ${g.misses} ${g.hints}`);
            }
            for (let step = 0; step < g.plan.length - 1; step++) {
              await dragToSlot(lineup.byPitch[step], step);
              await kit.sleep(280);
            }
            await kit.until(() => g.tunesDone > t || g.phase === 'done', 10000);
          }
          return;
        }
        if (g.plan.mode === 'compare') {
          // Same or different?: listen-again is free, two wrong buttons are two misses and one hint (the right one rings), then every pair right.
          const right = () => (g.pair.same ? 'same' : 'different');
          const wrong = () => (g.pair.same ? 'different' : 'same');
          for (let t = 0; t < g.plan.goal; t++) {
            await turn();
            if (t === 0) {
              kit.tapOn(g.again);
              await kit.until(() => g.phase === 'listen', 2000);
              await turn();
              if (g.misses !== 0 || g.hints !== 0)
                throw new Error(`Jelly pair listen-again counted: ${g.misses} ${g.hints}`);
              for (let k = 0; k < 2; k++) {
                kit.tapOn(g.choices[wrong()]);
                await kit.until(() => g.phase === 'listen', 2000);
                await turn();
              }
              if (g.misses !== 2 || g.hints !== 1) throw new Error(`Jelly pair hint: ${g.misses} ${g.hints}`);
            }
            kit.tapOn(g.choices[right()]);
            await kit.until(() => g.phase !== 'turn', 3000);
          }
          return;
        }
        for (let t = 0; t < g.plan.goal; t++) {
          await turn();
          if (t === 0) {
            // The listen-again button replays the tune for free: no miss, no hint.
            kit.tapOn(g.again);
            await kit.until(() => g.phase === 'listen', 2000);
            await turn();
            if (g.misses !== 0 || g.hints !== 0)
              throw new Error(`Jelly listen-again counted: ${g.misses} ${g.hints}`);
            for (let k = 0; k < 2; k++) {
              await turn();
              await hit((g.answer[0] + 1) % 5);
            }
            await turn();
            if (g.misses !== 2 || g.hints !== 1 || g.jellies[g.answer[0]].glowLeft <= 0)
              throw new Error(`Jelly hint: ${g.misses} ${g.hints}`);
          }
          const tune = [...g.answer];
          for (const i of tune) await hit(i);
          await kit.until(() => g.phase !== 'turn', 3000);
        }
      });
      await screenshot(`jelly-drums-${level}`);
      await finished('jelly-drums');
      if (level <= 3) {
        // Free play taps all five jellies in order, so the biggest and littlest both sang.
        const found = await page.evaluate(() => kit.store.data.journal.found);
        assert.ok(found.includes('jelly-drums:low-high'), `jelly ${level} files low and high`);
        // Only level 3's sparkle (three neighbours in a row) files the scale entry.
        assert.equal(found.includes('jelly-drums:scale'), level === 3, `jelly ${level} scale entry`);
      }
      assert.deepEqual(
        await score('jelly-drums'),
        mode === 'free' || mode === 'wake' || mode === 'follow' || mode === 'answer' ? [0, 0] : [2, 1],
        `jelly ${level} score`,
      );
      log(
        `Jelly Drums ${level} (${mode}): notes, tunes, mistakes, slow replay, hint, saved score and sticker passed`,
      );
    }

    // Jelly Drums' sound sets: a round draws the marimba (Music Mountain), bells (the moon stage) or a soft hum (the beach);
    // each is played and shown on a phone upright (free play) and sideways (a tune level). Only `jellysets` runs as a touch
    // phone (see the fixture), so the upright layout is the phone's.
    if (only === 'jellysets') {
      for (const set of ['marimba', 'bells', 'hum']) {
        for (const [w, h, level, name] of [
          [390, 844, 1, 'upright'],
          [844, 390, 5, 'sideways'],
        ]) {
          await page.setViewportSize({ width: w, height: h });
          let found = false;
          for (let tries = 0; tries < 40 && !found; tries++) {
            await launch('jelly-drums', level);
            found = await page.evaluate((want) => neo.scene.game.sounds === want, set);
          }
          assert.ok(found, `Jelly Drums: a ${set} round turned up at level ${level}`);
          await page.waitForTimeout(400);
          assert.equal(
            await page.evaluate(() => neo.view.upright === true),
            name === 'upright',
            `${set} ${name} view`,
          );
          const lit = await page.evaluate(async () => {
            const g = neo.scene.game;
            for (let n = 0; n < 12; n++) {
              kit.tapOn(g.jellies[n % 5], 0, -50);
              await kit.sleep(140);
            }
            return g.lit;
          });
          if (level === 1) assert.ok(lit > 0, `Jelly Drums ${set}: notes light the garland`);
          await screenshot(`jelly-drums-set-${set}-${name}`);
        }
      }
      await portrait(false);
      log('Jelly Drums sound sets: marimba, bells and hum each played and shown upright and sideways');
    }

    // Peekaboo Barn: tapping hiding places; wrong friends say hello and hide again.
    const peekLevels = process.env.PEEK_LEVELS?.split(',').map(Number) ?? [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
    ];
    for (const level of peekLevels.filter((n) => n >= 1 && n <= 19 && (!only || only === 'peekaboo'))) {
      await launch('peekaboo-barn', level);
      if (level === 1) {
        // {pet} hides too: force the surprise on the first reveal; the pet comes out, its written name shows, no miss.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy, 10000);
          g.petAt = 0;
          g.pool.length && (g.spots[0].eventMode = 'none');
          g.freeTap(g.spots[0]);
        });
        await page.waitForTimeout(900);
        const shown = await page.evaluate(() => {
          const spot = neo.scene.game.spots[0];
          return { isPet: spot.isPet, pose: spot.pose, tag: spot.tag.visible ? spot.tag.text : null };
        });
        assert.ok(
          shown.isPet && shown.pose === 'out' && shown.tag,
          `Peekaboo 1: pet reveal ${JSON.stringify(shown)}`,
        );
        await screenshot('peekaboo-barn-1-pet');
        log(`Peekaboo Barn 1: the pet hid too, its name "${shown.tag}" written under it`);
        await launch('peekaboo-barn', level);
      }
      if (level === 19) {
        // Hide it yourself: drag to one house, tap-then-tap to another, drop far from the third; the seeker looks in
        // an empty house first, never twice in one house, and ends at hers. Nothing is ever a miss.
        await portrait(true);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy && g.hider?.visible, 10000);
        });
        await screenshot('peekaboo-barn-19-portrait');
        const looks = await page.evaluate(async () => {
          const g = neo.scene.game;
          const { COVER_NAMES } = await import('/src/games/peekaboo-barn/logic.ts');
          const seen = [];
          const say = g.ctx.say.bind(g.ctx);
          g.ctx.say = (id, vars) => {
            seen.push({ id, cover: vars?.cover });
            return say(id, vars);
          };
          const toGlobal = (x, y) => g.ctx.stage.toGlobal({ x, y });
          for (let hide = 0; hide < 3; hide++) {
            await kit.until(() => !g.busy && g.hider?.visible, 15000);
            const house = g.spots[hide];
            const from = g.hider.getGlobalPosition();
            if (hide === 0) {
              const to = toGlobal(house.x, house.y - 80);
              await kit.drag(kit.line([from.x, from.y - 80], [to.x, to.y], 12));
            } else if (hide === 1) {
              kit.tap(from.x, from.y - 80);
              await kit.sleep(300);
              if (!g.hiderDrag.held) throw new Error('Hide it yourself: a tap did not pick the animal up');
              kit.tapOn(house, 0, -110);
            } else {
              // Let go high in the sky over the right edge: the nearest house across still takes it.
              const to = toGlobal(g.view.w - 20, 120);
              await kit.drag(kit.line([from.x, from.y - 80], [to.x, to.y], 12));
            }
            await kit.until(() => g.busy, 3000);
            const at = seen.length;
            await kit.until(
              () => seen.slice(at).some((s) => s.id === 'peek.hide.found') || g.finished,
              30000,
            );
            const round = seen
              .slice(at)
              .filter((s) => s.id === 'peek.hide.empty')
              .map((s) => s.cover);
            const hidden = seen.slice(at).find((s) => s.id === 'peek.hide.hidden');
            // Each hide lands where she put it: the first house, the second, then the rightmost from the sky.
            if (hidden?.cover !== COVER_NAMES[house.kind])
              throw new Error(
                `Hide it yourself: hid behind ${hidden?.cover}, not the ${COVER_NAMES[house.kind]}`,
              );
            if (!round.length || new Set(round).size !== round.length || round.includes(hidden.cover))
              throw new Error(`Hide it yourself: seeker looked in ${round.join(', ')} for ${hidden.cover}`);
          }
          return seen.filter((s) => s.id === 'peek.hide.hidden').map((s) => s.cover);
        });
        await finished('peekaboo-barn');
        assert.deepEqual(await score('peekaboo-barn'), [0, 0], 'peekaboo 19 score');
        log(
          `Peekaboo Barn 19 (hide): hid behind ${looks.join(', ')}; empty looks first, no misses, sticker passed`,
        );
        await portrait(false);
        continue;
      }
      if (level === 15) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.evaluate(async () => {
          const g = neo.scene.game;
          window.peekPairSpeech = [];
          const say = g.ctx.say.bind(g.ctx);
          g.ctx.say = (id, vars) => {
            peekPairSpeech.push({ id, vars });
            return say(id, vars);
          };
          await kit.until(() => !g.busy && !g.unasked, 10000);
          if (g.spots.length !== 4 || g.spots.some((s) => s.pose !== 'out'))
            throw new Error('Guess who: the four choices must show both features');
        });
        await screenshot('peekaboo-barn-15-phone-portrait');
      }
      if (level === 1)
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy, 10000);
          await kit.until(() => g.nudgeCount > 0, 7500);
          if (g.done || g.hints || g.misses) throw new Error('idle nudge changed round accounting');
          const s = g.spots[0];
          kit.tapOn(s, 0, -110);
          await kit.sleep(450);
          if (s.pose !== 'out' || s.opening.amount < 0.99)
            throw new Error('cover did not open with the touch');
        });
      if (level === 16)
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy, 10000);
          if (g.spots.length !== 1) throw new Error('One door has more than one house');
          // Quiet for six seconds: it opens by itself, and that does not count.
          await kit.until(() => g.spots[0].pose !== 'hidden', 9000);
          if (g.done) throw new Error('self-opening counted toward the round');
          await kit.until(() => g.spots[0].pose === 'hidden', 6000);
          // Touch far from the house: it still opens, and that does count.
          const far = g.ctx.stage.toGlobal({ x: g.view.w - 60, y: 80 });
          kit.tap(far.x, far.y);
          await kit.sleep(450);
          if (g.spots[0].pose !== 'out' || g.done !== 1)
            throw new Error('a touch anywhere did not open the door');
        });
      if (level === 17) {
        // Where did it go? The animal walks in in front of the two houses, then exactly one house holds it.
        await portrait(true);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => g.walker?.trot >= 1, 10000);
          if (g.spots.length !== 2 || g.spots.some((s) => !s.empty))
            throw new Error('Where did it go: a house holds someone before the animal has hidden');
        });
        await screenshot('peekaboo-barn-17-portrait');
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy, 10000);
          const held = g.spots.filter((s) => !s.empty);
          if (g.walker || held.length !== 1 || held[0].animal !== g.target || held[0].pose !== 'hidden')
            throw new Error('Where did it go: the animal is not hidden behind exactly one house');
        });
        await portrait(false);
      }
      if (level === 18) {
        // Who says moo?: the ask is the sound in words, never the animal's name, and both animals peek.
        await portrait(true);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy, 10000);
          if (
            g.spots.length !== 2 ||
            g.spots.some((s) => s.pose !== 'peek') ||
            g.spots.some((s) => s.animal === 'bunny')
          )
            throw new Error('Who says moo: two peeking animals, no bunny');
        });
        await screenshot('peekaboo-barn-18-portrait');
        // Two wrong taps: the right animal glows round its peeking head.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy && !g.asking, 10000);
          for (let i = 0; i < 2; i++) {
            kit.tapOn(
              g.spots.find((s) => s.animal !== g.target),
              0,
              -110,
            );
            await kit.sleep(300);
            await kit.until(() => !g.busy, 10000);
          }
          if (!g.spots.find((s) => s.animal === g.target).clueGlow?.visible)
            throw new Error('Who says moo: no glow after two misses');
        });
        await screenshot('peekaboo-barn-18-hint-portrait');
        await portrait(false);
        await launch('peekaboo-barn', level);
      }
      if (level === 5) {
        await portrait(true);
        await screenshot('peekaboo-barn-5-portrait');
        await portrait(false);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy, 10000);
          const [a, b] = g.spots;
          const x = (a.x + b.x) / 2;
          const y = a.y - 110 * a.scale.x;
          if (a.x - 130 * a.scale.x < 150) throw new Error('cover overlaps pet corner');
          const point = g.ctx.stage.toGlobal({ x: x - 1, y });
          kit.tap(point.x, point.y);
          await kit.sleep(100);
          if (a.pose !== 'out' || b.pose === 'out') throw new Error('neighbor tap picked the farther cover');
        });
        // The tap above may be right or wrong; start a fresh round for the standard accounting proof.
        await launch('peekaboo-barn', level);
      }
      await page.waitForTimeout(400);
      const mode = await page.evaluate(() => neo.scene.game.plan.mode);
      if (mode === 'top') {
        // Whose ears? Only the tops show, and no two look alike: the screenshot is the check that every top reads.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          await kit.until(() => !g.busy && !g.unasked, 10000);
          if (g.spots.some((s) => s.pose !== 'top')) throw new Error('not every animal shows its top');
        });
        await page.waitForTimeout(500);
        await screenshot(`peekaboo-barn-${level}-tops-${await page.evaluate(() => neo.scene.game.setting)}`);
      }
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const pairMode = g.plan.mode === 'pair';
        // Guess who and Who says moo? speak their ask while the places are open; the bot hears it out.
        const waitAsk = pairMode || g.plan.mode === 'sound';
        const tapChoice = (spot) => {
          if (!pairMode) return kit.tapOn(spot, 0, -110);
          const point = spot.toGlobal({ x: 0, y: -230 });
          kit.tap(point.x, point.y);
        };
        // An empty house (Where did it go?) holds nobody, whatever animal it held before.
        const holds = (s) => !s.empty && s.animal === g.target;
        const tapSpot = async (s) => {
          tapChoice(s);
          await kit.sleep(300);
        };
        if (g.plan.mode === 'free') {
          for (let guard = 0; guard < 200 && !g.finished; guard++) {
            const s = g.spots.find((s) => s.pose === 'hidden');
            if (s) await tapSpot(s);
            else await kit.sleep(200);
          }
          return;
        }
        // The next ask waits behind a right find's line (U7 R4); a tap before it only says the ask, so wait for it.
        const ready = () =>
          kit.until(() => (!g.busy && !g.unasked && (!waitAsk || !g.asking)) || g.finished, 15000);
        // U7 R4: from a right find's line to the next question's places being open, at the find levels.
        const say = g.ctx.say.bind(g.ctx);
        window.peekR4 = [];
        g.ctx.say = (id, vars) => {
          if (
            ['peek.yes', 'peek.hasit', 'peek.feelsit', 'peek.sound.yes'].includes(id) &&
            g.done < g.plan.goal
          ) {
            const t = performance.now();
            void kit
              .until(() => !g.busy, 8000)
              .then(() => peekR4.push(performance.now() - t))
              .catch(() => peekR4.push(Infinity));
          }
          return say(id, vars);
        };
        // Level 9 asks by a clue: the asked animal's name would give the answer away.
        const instruct = g.ctx.instruct.bind(g.ctx);
        window.peekAsks = [];
        g.ctx.instruct = (id, vars) => {
          peekAsks.push(id);
          if (pairMode && g.done === 1) {
            const misses = g.misses;
            const spot = g.spots.find((s) => s.animal !== g.target);
            tapChoice(spot);
            if (g.misses !== misses) throw new Error('Guess who: tap judged while clues were speaking');
          }
          return instruct(id, vars);
        };
        for (let q = 0; q < g.plan.goal; q++) {
          await ready();
          if (g.plan.mode === 'swap') {
            // Switcheroo: the asked friend's house moved, and every house rests at its place, left to right.
            const right = g.spots.find((s) => s.animal === g.target);
            if (g.startOrder.indexOf(right) === g.spots.indexOf(right))
              throw new Error('Switcheroo: the house did not move');
            if (g.swapping || g.spots.some((s, i) => Math.abs(s.x - g.slots[i].x) > 1 || s.alpha < 1))
              throw new Error('Switcheroo: a house is not at rest in its place');
          }
          if (q === 0) {
            const wrong = g.spots.filter((s) => !holds(s));
            let first = wrong[0];
            let second = first;
            if (pairMode) {
              const { pairFeedback } = await import('/src/games/peekaboo-barn/logic.ts');
              first = wrong.find((s) => pairFeedback(s.animal, g.pair));
              second = wrong.find((s) => !pairFeedback(s.animal, g.pair));
            }
            await tapSpot(first);
            await ready();
            await tapSpot(second);
            await ready();
            const right = g.spots.find(holds);
            if (g.misses !== 2 || g.hints !== 1 || !right.hint)
              throw new Error(`Peekaboo hint: ${g.misses} ${g.hints}`);
            if (g.plan.mode === 'pair' && !right.clueGlow?.visible)
              throw new Error('Guess who: the answer has no glow');
          }
          const before = g.done;
          await tapSpot(g.spots.find(holds));
          await kit.until(() => g.done > before, 3000);
        }
      });
      if (mode === 'find') {
        const opens = await page.evaluate(() => window.peekR4 ?? []);
        assert.ok(opens.length >= 2, `R4: ${opens.length} finds timed`);
        // The look, the hiding and the deal take about 1.6–2 s; the line and the ask awaited would add 2 s or more.
        assert.ok(
          opens.every((ms) => ms < 2600),
          `R4: the next question waited for the find's line (${opens.map(Math.round).join(', ')} ms)`,
        );
        log(
          `Peekaboo Barn ${level}: R4, next places open ${opens.map(Math.round).join(', ')} ms after peek.yes`,
        );
      }
      if (mode === 'sound') {
        const asks = await page.evaluate(() => window.peekAsks ?? []);
        assert.ok(
          asks.length && asks.every((id) => id === 'peek.sound.ask'),
          `Peekaboo Barn 18 asks: ${asks.join(', ')}`,
        );
        log(`Peekaboo Barn 18: asked by sound only (${asks.length} asks)`);
      }
      if (mode === 'clue') {
        const asks = await page.evaluate(() => window.peekAsks ?? []);
        assert.ok(
          asks.length && asks.every((id) => id === 'peek.whohas' || id === 'peek.whofeels'),
          `Peekaboo Barn 9 asks: ${asks.join(', ')}`,
        );
        log(`Peekaboo Barn 9: asked by clue only (${asks.join(', ')})`);
      }
      if (mode === 'pair') {
        const { asks, feedback, done } = await page.evaluate(() => ({
          asks: window.peekAsks,
          feedback: window.peekPairSpeech.filter(
            ({ id }) => id === 'peek.pair.one' || id === 'peek.pair.neither',
          ),
          done: neo.scene.game.done,
        }));
        assert.equal(done, 5);
        assert.ok(asks.length && asks.every((id) => id === 'peek.pair.ask'));
        assert.deepEqual(
          feedback.map(({ id }) => id),
          ['peek.pair.one', 'peek.pair.neither'],
        );
      } else {
        await screenshot(`peekaboo-barn-${level}`);
      }
      await finished('peekaboo-barn');
      assert.deepEqual(
        await score('peekaboo-barn'),
        mode === 'free' ? [0, 0] : [2, 1],
        `peekaboo ${level} score`,
      );
      log(`Peekaboo Barn ${level} (${mode}): mistakes, hint, saved score and sticker passed`);
      if (mode === 'pair') await portrait(false);
    }

    // Duck Pond seats (slice 7, opt-in with DUCK_SEATS=1): no level deals them yet, so seat ducks on a level-8 round by
    // hand. Landscape: nineteen ducks in two ten-frames and pads up to 20. Portrait: the split bridge with eight a side.
    if (process.env.DUCK_SEATS && (!only || only === 'ducks')) {
      const seat = (how) =>
        page.evaluate(async (how) => {
          const L = await import('/src/games/duck-pond/logic.ts');
          const g = neo.scene.game;
          await kit.until(() => g.pads.length === 3, 30000);
          g.busy = true;
          for (const d of g.swimmers) d.destroy();
          g.swimmers = [];
          g.clearPads();
          g.plan = { ...g.plan, padMax: 20, split: how.split };
          g.resize(g.view);
          const s = how.split ? L.splitSeats(how.left, how.right) : L.frameSeats(how.n);
          await g.arrive(s.slots.length, s.slots, s);
          g.showSign(s.slots.length, false);
          g.showPads(s.slots.length);
          await kit.sleep(900);
          const problems = [];
          for (const p of g.pads) {
            const b = p.getBounds();
            if (b.width < 100 * neo.view.scale * 0.95) problems.push(`pad ${p.value} is ${b.width}px`);
          }
          if (g.swimmers.length !== s.slots.length) problems.push(`${g.swimmers.length} ducks seated`);
          if (problems.length) throw new Error(problems.join('; '));
          return g.pads.map((p) => p.value);
        }, how);
      await portrait(false);
      await launch('duck-pond', 8);
      log(`Duck Pond twenty seats, pads ${await seat({ n: 19 })}`);
      await screenshot('duck-pond-twenty-seats-landscape');
      await portrait(true);
      await launch('duck-pond', 8);
      log(`Duck Pond split bridge, pads ${await seat({ split: true, left: 8, right: 8 })}`);
      await screenshot('duck-pond-split-seats-portrait');
      await portrait(false);
    }

    // Duck Pond: tapping ducks in, stopping at a number, and answering on lily pads.
    const duckTop = await page.evaluate(
      async () => (await import('/src/games/duck-pond/logic.ts')).PLANS.length,
    );
    const duckLevels =
      process.env.DUCK_LEVELS?.split(',').map(Number) ?? Array.from({ length: duckTop }, (_, i) => i + 1);
    for (const level of duckLevels.filter((n) => n >= 1 && n <= duckTop && (!only || only === 'ducks'))) {
      const pairsPhone = level === 19 && only === 'ducks' && process.env.DUCK_LEVELS === '19';
      if (pairsPhone) await page.setViewportSize({ width: 390, height: 844 });
      else if (level === 5 || level === 7 || level === 9 || level === 19 || level === duckTop)
        await portrait(true);
      await launch('duck-pond', level);
      await page.waitForTimeout(400);
      const mode = await page.evaluate(() => neo.scene.game.plan.mode);
      const stop = await page.evaluate(() => !!neo.scene.game.plan.stop);
      await page.waitForFunction(() => !neo.scene.game.busy);
      // The painted still loads only under ?paintedpets; in the paper look the drawn duck is the duck.
      const painted = await page.evaluate(
        async () => !(await import('/src/art/creatures/paper/index.ts')).PAPER_CREATURES,
      );
      if (mode !== 'pairs' && painted)
        await page.waitForFunction(() =>
          [...neo.scene.game.bank, ...neo.scene.game.swimmers].every((d) =>
            d.critter.craft.children.some((c) => c.texture?.width === 451),
          ),
        );
      const duckTargets = await page.evaluate(() =>
        [...neo.scene.game.bank, ...neo.scene.game.swimmers].map((d) => [
          d.hitArea.x,
          d.hitArea.y,
          d.hitArea.radius,
        ]),
      );
      assert(
        duckTargets.every(
          ([x, y, radius]) =>
            x === 0 &&
            // Level 17's peekers are tapped higher, over the reeds, with a smaller circle.
            (mode === 'peek'
              ? y === -60 && radius === 54
              : y === -46 &&
                (mode === 'every'
                  ? radius >= 53 && radius < 56
                  : radius === (mode === 'bye' || mode === 'pairs' ? 53 : 72))),
        ),
        'Duck sprite preserves hit circles',
      );
      if (level === duckTop && mode !== 'pairs') await screenshot(`duck-pond-${level}-illustrated-portrait`);
      const revealShot =
        mode === 'hide'
          ? (async () => {
              await page.waitForFunction(
                () =>
                  neo.scene.game.round === 0 &&
                  neo.scene.game.signText.text.includes('=') &&
                  neo.scene.game.swimmers.every((d) => d.critter.visible),
                null,
                { timeout: 60000 },
              );
              await screenshot(`duck-pond-${level}-reveal-portrait`);
            })()
          : null;
      // Level 7: one portrait screenshot of the first scattered round, if one is dealt.
      const scatterShot =
        level === 7
          ? page
              .waitForFunction(
                () => neo.scene.game.layoutKind === 'scatter' && neo.scene.game.pads.length === 3,
                null,
                { timeout: 90000 },
              )
              .then(() => page.waitForTimeout(800))
              .then(() => screenshot(`duck-pond-${level}-scatter-portrait`))
              .catch(() => log('Duck Pond 7: no scattered round was dealt this run'))
          : null;
      // Level 7: one portrait screenshot of the first mixed pond (ducks and frogs), once its pads are out.
      const mixedShot =
        level === 7
          ? page
              .waitForFunction(() => neo.scene.game.mixed && neo.scene.game.pads.length === 3, null, {
                timeout: 90000,
              })
              .then(() => page.waitForTimeout(800))
              .then(() => screenshot(`duck-pond-${level}-mixed-portrait`))
              .catch(() => log('Duck Pond 7: no mixed round was dealt this run'))
          : null;
      // Level 5: one portrait screenshot of the check and the bank while the one-too-many pond is counted.
      const stopShot =
        level === 5
          ? page
              .waitForFunction(
                () => neo.scene.game.check?.visible && neo.scene.game.misses === 1 && neo.scene.game.busy,
                null,
                { timeout: 60000 },
              )
              .then(() => page.waitForTimeout(400))
              .then(() => screenshot(`duck-pond-${level}-stop-portrait`))
          : null;
      // Level 16: one portrait screenshot of the card row filling, with the glow on a duck, on the last total.
      const everyShot =
        mode === 'every'
          ? page
              .waitForFunction(
                () => neo.scene.game.every?.total === 6 && neo.scene.game.every.found.size >= 3,
                null,
                { timeout: 120000 },
              )
              .then(() => page.waitForTimeout(700))
              .then(() => screenshot(`duck-pond-${level}-every-way-portrait`))
          : null;
      if (mode === 'pairs') {
        let photographed = false;
        const rounds = await page.evaluate(() => neo.scene.game.plan.rounds);
        for (let r = 0; r < rounds; r++) {
          const answer = await page.evaluate(
            async ({ r, pairsPhone }) => {
              const g = neo.scene.game;
              if (pairsPhone && !g.view.upright) throw new Error('Pairs: expected the upright board');
              const tapDuckBody = (duck) => {
                const at = duck.toGlobal(duck.hitArea);
                kit.tap(at.x, at.y);
              };
              const { pairSeat, pairsAnswer } = await import('/src/games/duck-pond/logic.ts');
              if (!(await kit.until(() => !g.busy && g.round === r, 20000)))
                throw new Error(`Pairs: question ${r + 1} did not open`);
              if (r < 3) {
                if (g.bank.length !== g.want || g.swimmers.length) throw new Error('Pairs: start on bank');
                await kit.sleep(500);
                for (let i = 0; i < g.want; i++) {
                  tapDuckBody(g.bank[0]);
                  await kit.sleep(180);
                  if (g.swimmers.length !== i + 1) throw new Error(`Pairs: tap ${i + 1} did not send a duck`);
                }
                if (!(await kit.until(() => !g.busy && g.pairButtons, 10000)))
                  throw new Error('Pairs: answer buttons did not open');
              } else if (g.bank.length || g.swimmers.length !== g.want) {
                throw new Error('Pairs: last two questions start with ducks already in line');
              }
              if (g.swimmers.some((d, i) => d.hopping || d.pondOffset !== pairSeat(i)))
                throw new Error('Pairs: ducks did not settle in column order');
              if (r === 0) {
                tapDuckBody(g.swimmers[0]);
                await kit.sleep(200);
                if (g.bank.length || g.swimmers.length !== g.want || g.misses)
                  throw new Error('Pairs: touching a lined-up duck must be free');
                for (let m = 1; m <= 2; m++) {
                  kit.tapOn(g.pairButtons.odd);
                  await kit.sleep(500);
                  await kit.until(() => !g.busy, 15000);
                  const hint = m === 2;
                  const glows = g.cmpRing.width > 0;
                  if (g.misses !== m || g.hints !== Number(hint) || glows !== hint)
                    throw new Error(`Pairs: expected ${m} misses and ${Number(hint)} hints`);
                }
              }
              return pairsAnswer(g.want);
            },
            { r, pairsPhone },
          );
          if (!photographed && answer === 'odd') {
            await screenshot('duck-pond-19-pairs-portrait');
            photographed = true;
          }
          await page.evaluate(
            async ({ r, answer }) => {
              const g = neo.scene.game;
              kit.tapOn(g.pairButtons[answer]);
              if (
                !(await kit.until(() => g.sign.visible && g.signText.text === `${g.want} is ${answer}`, 5000))
              )
                throw new Error('Pairs: sign did not explain the answer');
              if (!(await kit.until(() => g.round > r || g.finished, 20000)))
                throw new Error('Pairs: correct answer did not advance');
            },
            { r, answer },
          );
        }
        assert.ok(photographed, 'Pairs shows an odd number of ducks');
        await finished('duck-pond');
        assert.deepEqual(await score('duck-pond'), [2, 1], 'Pairs misses and hints');
        assert.equal(
          await page.evaluate(() => kit.store.data.stickers.filter((s) => s.game === 'duck-pond').length),
          1,
        );
        log('Duck Pond Pairs: five questions, one hint, one sticker');
        await portrait(false);
        continue;
      }
      if (mode === 'first') {
        // Level 20: the start is unknown. Question 1 takes two wrong pads (each played forwards on the sign; the second
        // glows the right pad and counts one hint); the last two stories swim away.
        const rounds = await page.evaluate(() => neo.scene.game.plan.rounds);
        for (let r = 0; r < rounds; r++) {
          await page.evaluate(async (r) => {
            const g = neo.scene.game;
            const L = await import('/src/games/duck-pond/logic.ts');
            // The pads pop up from nothing; a touch lands once they have grown.
            const grown = () => g.pads.length === 3 && g.pads.every((p) => p.scale.x > 0.99);
            if (!(await kit.until(() => !g.busy && g.round === r && grown(), 30000)))
              throw new Error(`First: question ${r + 1} did not open`);
            const s = g.firstStory;
            if (s.away !== r >= 3) throw new Error(`First: question ${r + 1} away=${s.away}`);
            if (g.signText.text !== L.firstSign(s, true))
              throw new Error(`First: sign reads ${g.signText.text}`);
            const ribbons = g.swimmers.filter((d) => d.critter.visible).length;
            if (ribbons !== (s.away ? 0 : s.change))
              throw new Error(`First: ${ribbons} ducks seen before the answer`);
            if (r === 0) {
              const wrong = g.pads.filter((p) => p.value !== s.start);
              for (let m = 1; m <= 2; m++) {
                kit.tapOn(wrong[m - 1]);
                const said = L.forwardSentence(s, wrong[m - 1].value);
                if (!(await kit.until(() => g.signText.text === said, 4000)))
                  throw new Error(`First: wrong pad did not play forwards (${g.signText.text})`);
                await kit.until(() => !g.busy, 15000);
                if (g.misses !== m || g.hints !== Number(m === 2))
                  throw new Error(`First: expected ${m} misses and ${Number(m === 2)} hints`);
              }
              if (!g.pads.find((p) => p.value === s.start).glowing)
                throw new Error('First: no glow after two misses');
            }
          }, r);
          if (r === 0) await screenshot('duck-pond-20-first-portrait');
          if (r === 3) await screenshot('duck-pond-20-swam-away-portrait');
          await page.evaluate(async (r) => {
            const g = neo.scene.game;
            const L = await import('/src/games/duck-pond/logic.ts');
            const s = g.firstStory;
            kit.tapOn(g.pads.find((p) => p.value === s.start));
            const whole = L.numberSentence(s.start, s.change, s.away);
            if (!(await kit.until(() => g.signText.text === whole, 20000)))
              throw new Error(`First: the sign did not write ${whole}`);
            if (!(await kit.until(() => g.round > r || g.finished, 20000)))
              throw new Error('First: correct answer did not advance');
          }, r);
        }
        await finished('duck-pond');
        assert.deepEqual(await score('duck-pond'), [2, 1], 'Who was here first misses and hints');
        assert.equal(
          await page.evaluate(() => kit.store.data.stickers.filter((s) => s.game === 'duck-pond').length),
          1,
        );
        log('Duck Pond Who was here first: five stories, two swam away, one hint, one sticker');
        await portrait(false);
        continue;
      }
      await page.evaluate(async () => {
        window.__duckLayouts = [];
        const g = neo.scene.game;
        const ready = () => kit.until(() => !g.busy || g.finished, 20000);
        const tapDuck = async () => {
          const d = g.bank.find((d) => !d.resting);
          kit.tapOn(d, 0, -46);
          await kit.sleep(380);
        };
        if (g.plan.mode === 'friends') {
          // Lap's one big duck: nothing holds the first touch (not the line), a touch anywhere brings a friend, a touch
          // during a swim-in brings the next, and after the fifth a touch only quacks. Nothing counts. (The pet's corner keeps
          // its own touch, so the spots stay off the bottom-left.)
          if (!g.bigDuck || g.swimmers.length) throw new Error('level 13 must start with only the big duck');
          const spot = (i) =>
            [
              [60, neo.view.h * 0.2],
              [neo.view.w - 60, neo.view.h * 0.9],
              [neo.view.w / 2, neo.view.h * 0.15],
              [neo.view.w * 0.3, neo.view.h * 0.85],
              [neo.view.w * 0.75, neo.view.h * 0.35],
            ][i];
          for (let i = 0; i < 5; i++) {
            const [x, y] = spot(i);
            const at = g.touch.toGlobal({ x, y });
            kit.tap(at.x, at.y);
            await kit.sleep(i < 2 ? 1100 : 150);
            if (g.friends !== i + 1 || g.swimmers.length !== i + 1)
              throw new Error(`touch ${i + 1} brought ${g.friends} friends (${g.swimmers.length} swimming)`);
            if (g.signText.text !== String(i + 1))
              throw new Error(`the sign shows ${g.signText.text} after ${i + 1}`);
          }
          const q = g.quackAt;
          const mid = g.touch.toGlobal({ x: neo.view.w / 2, y: neo.view.h * 0.5 });
          kit.tap(mid.x, mid.y);
          await kit.sleep(100);
          if (g.friends !== 5 || g.quackAt === q)
            throw new Error('a touch after the fifth must quack and bring no one');
          await kit.until(() => g.finished, 20000);
          if (g.misses || g.hints) throw new Error('nothing on level 13 may count');
          return;
        }
        if (g.plan.mode === 'every') {
          // Level 16: she finds every way. Total 3: an empty side is no split (no card, the pet asks her to send some), a keep
          // makes a card, a repeat makes none, and the mirror is a new card. Total 6: two repeats in a row glow one duck (one hint).
          const L = await import('/src/games/duck-pond/logic.ts');
          const right = () => g.every.right.filter(Boolean).length;
          const settle = () => kit.until(() => g.swimmers.every((d) => !d.hopping), 5000);
          const cross = async (side) => {
            const d = g.every[side].find((x) => x && !x.hopping);
            kit.tapOn(d, 0, -46);
            await kit.sleep(120);
            await settle();
          };
          const setRight = async (n) => {
            while (right() < n) await cross('left');
            while (right() > n) await cross('right');
          };
          // The Check button ignores a second tap within its 400 ms cooldown (RoundButton). Headless speech ends at once, so
          // the game can be ready again sooner: wait out the cooldown, or a repeat keep is silently dropped.
          let keptAt = 0;
          const keep = async () => {
            await kit.sleep(Math.max(0, keptAt + 450 - performance.now()));
            kit.tapOn(g.check);
            keptAt = performance.now();
            await kit.sleep(300);
            await ready();
          };
          for (let r = 0; r < g.plan.rounds; r++) {
            await ready();
            const e = g.every;
            const total = e.total;
            if (total !== 3 + r) throw new Error(`Every way: total ${total} in round ${r}`);
            if (g.swimmers.length !== total)
              throw new Error(`Every way: ${g.swimmers.length} ducks for ${total}`);
            if (g.cardRow.children.length !== 1) throw new Error('Every way: cards before the first keep');
            if (r === 0 && right() !== 0) throw new Error('Every way: the first round starts on the left');
            if (r === 0) {
              await setRight(0);
              await keep();
              if (e.found.size !== 0 || g.cardRow.children.length !== 1)
                throw new Error('Every way: an empty side must not make a card');
              await setRight(1);
              if (g.signText.text !== `${total - 1} and 1`) throw new Error(`Sign reads ${g.signText.text}`);
              await keep();
              if (e.found.size !== 1 || g.cardRow.children.length !== 2)
                throw new Error('Every way: a keep must make a card');
              await keep();
              if (e.found.size !== 1 || e.again !== 1 || g.cardRow.children.length !== 2)
                throw new Error('Every way: a repeat must make no card');
              await setRight(2);
              await keep();
              await kit.until(() => g.round > r || g.finished, 20000);
              if (g.hints !== 0 || g.misses !== 0)
                throw new Error(`Every way: ${g.misses} misses, ${g.hints} hints`);
              continue;
            }
            if (r === 3) {
              await setRight(1);
              await keep();
              await keep();
              await keep();
              if (g.hints !== 1 || !g.swimmers.some((d) => d.glowing))
                throw new Error(`Every way: two repeats must glow a duck (${g.hints} hints)`);
            }
            for (let guard = 0; guard < 60 && g.every && g.every.total === total; guard++) {
              const mv = L.everyMove(total, right(), g.every.found);
              if (mv === 'check') await keep();
              else if (mv) await cross(mv);
              else break;
            }
            await kit.until(() => g.round > r || g.finished, 20000);
          }
          await kit.until(() => g.finished, 30000);
          if (g.misses !== 0 || g.hints !== 1)
            throw new Error(`Every way: ${g.misses} misses, ${g.hints} hints`);
          return;
        }
        if (g.plan.mode === 'compare') {
          // Level 18: which side has more? The first round is paired up before the question. In round 2 two wrong answers
          // pair the ducks, light the spare ones and count one hint; every right answer is the bot's own tap.
          const L = await import('/src/games/duck-pond/logic.ts');
          const tapAnswer = (a) =>
            kit.tapOn(a === 'same' ? g.cmp.same : g.cmp.sides.find((s) => s.side === a).area);
          for (let r = 0; r < g.plan.rounds; r++) {
            await kit.until(() => (!g.busy && g.cmp) || g.finished, 30000);
            const c = g.cmp;
            if (c.left.length !== c.round.left || c.right.length !== c.round.right)
              throw new Error(
                `Which side: ${c.left.length} and ${c.right.length} ducks for ${c.round.left} and ${c.round.right}`,
              );
            if (c.paired !== (r === 0))
              throw new Error(`Which side: round ${r} paired ${c.paired} at the question`);
            const answer = L.compareAnswer(c.round);
            if (r === 1) {
              const wrong = ['left', 'right', 'same'].filter((x) => x !== answer);
              tapAnswer(wrong[0]);
              await kit.sleep(200);
              await ready();
              const glowing = [...c.left, ...c.right].filter((d) => d.glowing).length;
              if (!c.paired || glowing !== Math.abs(c.left.length - c.right.length))
                throw new Error(`Which side: a wrong answer paired ${c.paired}, ${glowing} spare glowing`);
              tapAnswer(wrong[1]);
              await kit.sleep(200);
              await ready();
              if (g.misses !== 2 || g.hints !== 1)
                throw new Error(`Which side: ${g.misses} misses, ${g.hints} hints`);
            }
            kit.tapOn(g.autotouch().tap.on);
            await kit.until(() => g.round > r || g.finished, 30000);
          }
          await kit.until(() => g.finished, 30000);
          return;
        }
        for (let r = 0; r < g.plan.rounds; r++) {
          await ready();
          if (g.plan.mode === 'along') {
            while (g.bank.length && !g.busy) await tapDuck();
            await kit.until(() => g.round > r || g.finished, 15000);
            continue;
          }
          if (g.plan.mode === 'bye') {
            const before = g.swimmers.length;
            let lost = 0;
            for (let tries = 0; g.swimmers.length && !g.busy && tries < 12; tries++) {
              const n = g.swimmers.length;
              kit.tapOn(g.swimmers[0], 0, -46);
              await kit.sleep(450);
              if (g.swimmers.length === n) {
                lost++;
                window.__lost =
                  (window.__lost || '') +
                  JSON.stringify([
                    tries,
                    n,
                    g.busy,
                    g.swimmers.map((d) => [Math.round(d.x), Math.round(d.y), d.swimming]),
                  ]);
              }
            }
            if (lost) throw new Error(`Bye-bye ducks: ${lost} taps did nothing ${window.__lost}`);
            if (g.swimmers.length > 0 && !g.busy)
              throw new Error(
                'Bye-bye ducks: a duck stayed ' +
                  g.swimmers.length +
                  ' ' +
                  g.busy +
                  ' ' +
                  g.swimmers.map((d) => Math.round(d.x) + ',' + Math.round(d.y)).join(' '),
              );
            await kit.until(() => g.round > r || g.finished, 20000);
            if (before !== 5) throw new Error(`Bye-bye ducks began with ${before}`);
            continue;
          }
          if (g.plan.mode === 'make' && g.plan.stop) {
            // Levels 4–5: she stops. Round one: one duck too many and the check is a miss (no hint yet); a duck tapped on the
            // pond hops back for free; the check with the number wins. Later rounds: up to the number, then the check.
            const want = g.want;
            const until = async (n) => {
              while (g.swimmers.length < n && !g.busy) await tapDuck();
              await kit.until(() => [...g.swimmers, ...g.bank].every((d) => !d.hopping), 5000);
            };
            await kit.until(() => g.check.visible, 5000);
            if (g.bank.length <= want) throw new Error(`Stop: a bank of ${g.bank.length} for ${want}`);
            if (r === 0) {
              await until(want + 1);
              const misses = g.misses;
              kit.tapOn(g.check);
              await kit.sleep(300);
              await ready();
              if (g.misses !== misses + 1 || g.hints !== 0 || g.round !== 0)
                throw new Error(`Stop one too many: ${g.misses} ${g.hints} round ${g.round}`);
              const back = g.swimmers[g.swimmers.length - 1];
              kit.tapOn(back, 0, -46);
              await kit.sleep(150);
              await kit.until(() => !back.hopping, 5000);
              if (g.swimmers.length !== want || !g.bank.includes(back) || g.misses !== misses + 1)
                throw new Error(`Stop undo: ${g.swimmers.length} of ${want}, misses ${g.misses}`);
              const ids = g.swimmers.map((d) => d.pondOffset.join());
              if (new Set(ids).size !== ids.length) throw new Error('Stop: two ducks share a place');
            }
            await until(want);
            if (g.swimmers.length !== want) throw new Error(`Stop made ${g.swimmers.length} of ${want}`);
            kit.tapOn(g.check);
            await kit.until(() => g.round > r || g.finished, 15000);
            continue;
          }
          if (g.plan.mode === 'make') {
            const want = g.want;
            while (g.swimmers.length < want && !g.busy) await tapDuck();
            if (g.swimmers.length !== want || !g.bank.every((d) => d.resting))
              throw new Error(`Ducks made ${g.swimmers.length} of ${want}`);
            await kit.until(() => g.round > r || g.finished, 15000);
            continue;
          }
          await kit.until(() => g.pads.length === 3 && !g.busy, 10000);
          await kit.sleep(700); // the pads grow in from nothing
          if (r === 0) {
            const wrong = g.pads.find((p) => p.value !== g.answer);
            for (let k = 0; k < 2; k++) {
              kit.tapOn(wrong);
              await kit.sleep(500);
              await ready();
              // Slice 2: one miss is a boing and a spoken count, with no glow and no hint yet.
              if (k === 0 && (g.misses !== 1 || g.hints !== 0 || g.pads.some((p) => p.glowing)))
                throw new Error(
                  `Duck one miss: ${g.misses} ${g.hints} glow ${g.pads.some((p) => p.glowing)}`,
                );
            }
            if (g.misses !== 2 || g.hints !== 1 || !g.pads.find((p) => p.value === g.answer).glowing)
              throw new Error(`Duck hint: ${g.misses} ${g.hints}`);
          }
          if (g.plan.layouts) {
            // Levels 6–7: the pond holds exactly the answer (an empty pond is 0), the pads may start at 0 and carry dots.
            // A mixed round (ducks and frogs) shows both kinds and the answer is the count of the asked kind.
            const asked = g.mixed
              ? g.swimmers.filter((d) => d.kind === g.mixed.ask).length
              : g.swimmers.length;
            if (asked !== g.answer || (g.mixed && !g.swimmers.some((d) => d.kind !== g.mixed.ask)))
              throw new Error(`Pond shows ${g.swimmers.length}, answer ${g.answer}`);
            if (g.mixed) (window.__duckLayouts ??= []).push(`mixed-${g.mixed.ask}`);
            if (!g.plan.layouts.includes(g.layoutKind) && !(g.answer === 0 && g.layoutKind === 'none'))
              throw new Error(`Layout ${g.layoutKind} not in level ${level}`);
            (window.__duckLayouts ??= []).push(g.answer === 0 ? 'zero' : g.layoutKind);
          }
          if (g.plan.mode === 'double') {
            // Level 14: the two sides of the bridge, equal or one apart, every duck seated on its own side.
            const { left, right } = g.sides;
            if (g.swimmers.length !== left + right || g.answer !== left + right)
              throw new Error(`Doubles: ${g.swimmers.length} ducks for ${left} + ${right}`);
            if (Math.abs(left - right) !== (r >= g.plan.rounds - g.plan.near ? 1 : 0))
              throw new Error(`Doubles round ${r}: ${left} + ${right}`);
            if (g.swimmers.some((d, i) => (i < left ? d.pondOffset[0] >= 0 : d.pondOffset[0] <= 0)))
              throw new Error('Doubles: a duck on the wrong side of the bridge');
          }
          if (g.plan.mode === 'teen') {
            // Level 15: a full ten in the left frame and the ones in the right; in all, then past ten, turn about.
            const { ones, ask } = g.teen;
            if (g.swimmers.length !== 10 + ones || ask !== (r % 2 ? 'ones' : 'total'))
              throw new Error(`Teen round ${r}: ${g.swimmers.length} ducks, ${ask}, ones ${ones}`);
            if (g.answer !== (ask === 'total' ? 10 + ones : ones)) throw new Error(`Teen answer ${g.answer}`);
            if (g.swimmers.some((d, i) => (i < 10 ? d.pondOffset[0] >= 0 : d.pondOffset[0] <= 0)))
              throw new Error('Teen: a duck in the wrong frame');
          }
          if (g.plan.mode === 'hide' && g.swimmers.filter((d) => !d.critter.visible).length !== g.answer)
            throw new Error('Hidden count differs from answer');
          kit.tapOn(g.pads.find((p) => p.value === g.answer));
          if (g.plan.mode === 'hide') {
            await kit.until(
              () => g.swimmers.every((d) => d.critter.visible) && g.signText.text.includes('='),
              20000,
            );
            const { HIDING_SLOTS, numberSentence } = await import('/src/games/duck-pond/logic.ts');
            if (g.signText.text !== numberSentence(g.want - g.answer, g.answer))
              throw new Error('Wrong whole-part sentence');
            if (
              g.swimmers.some(
                (d, i) => d.pondOffset[0] !== HIDING_SLOTS[i][0] || d.pondOffset[1] !== HIDING_SLOTS[i][1],
              )
            )
              throw new Error('Reveal left a duck under the bridge');
          }
          if (g.plan.mode === 'teen') {
            const { numberSentence } = await import('/src/games/duck-pond/logic.ts');
            const want = numberSentence(10, g.teen.ones);
            await kit.until(() => g.sign.visible && g.signText.text === want, 30000);
          }
          if (g.plan.mode === 'double') {
            const { left, right } = g.sides;
            const { numberSentence } = await import('/src/games/duck-pond/logic.ts');
            // The sign keeps the last round's text while hidden, so wait for this round's sentence on a shown sign.
            await kit.until(() => g.sign.visible && g.signText.text === numberSentence(left, right), 30000);
          }
          await kit.until(() => g.round > r || g.finished, 20000);
        }
      });
      if (revealShot) await revealShot;
      if (scatterShot) await scatterShot;
      if (mixedShot) await mixedShot;
      if (stopShot) await stopShot;
      if (everyShot) await everyShot;
      const layoutsSeen = await page.evaluate(() => window.__duckLayouts);
      if (layoutsSeen.length) log(`Duck Pond ${level} layouts dealt: ${layoutsSeen.join(', ')}`);
      await screenshot(`duck-pond-${level}`);
      await finished('duck-pond');
      assert.deepEqual(
        await score('duck-pond'),
        stop
          ? [1, 0]
          : mode === 'every'
            ? [0, 1]
            : mode === 'along' || mode === 'make' || mode === 'bye' || mode === 'friends'
              ? [0, 0]
              : [2, 1],
        `ducks ${level} score`,
      );
      if (level === 5 || level === 7 || level === 9 || level === duckTop) await portrait(false);
      log(
        `Duck Pond ${level} (${mode}): counting along, stopping at a number, answers, mistakes, hint, saved score and sticker passed`,
      );
    }

    // Shape Sorter: pieces dragged into holes, two wrong holes, then the right hole glows.
    const shapeLevels =
      process.env.SHAPE_LEVELS?.split(',').map(Number) ?? Array.from({ length: 8 }, (_, i) => i + 1);
    // Level 9, the tap-in entry, plays once at lap and once at toddler (in portrait), where it opens the ladder.
    // Level 10 (Round or square) is toddler's; 11 (Big, middle, little) plays in portrait for its wider three-size lid.
    const shapeRuns = shapeLevels
      .filter((n) => n >= 1 && n <= 14 && (!only || only === 'shapes'))
      .flatMap((n) =>
        n === 9
          ? [
              [9, 'lap'],
              [9, 'toddler'],
            ]
          : n === 10
            ? [[10, 'toddler']]
            : [[n, undefined]],
      );
    for (const [level, shapeBand] of shapeRuns) {
      const upright = level === 8 || level === 11 || level === 12 || level === 14 || level === 9;
      if (upright) await portrait(true);
      await launch('shape-sorter', level, 'Mia', shapeBand);
      await page.waitForTimeout(400);
      const shapeStickers = await page.evaluate(() => kit.store.data.stickers.length);
      if (level === 12 || level === 14) await screenshot(`shape-sorter-${level}-start-portrait`);
      if (level === 9) await screenshot(`shape-sorter-9-${shapeBand}-start-portrait`);
      const holes = await page.evaluate(async () => {
        const g = neo.scene.game;
        // Pieces ride above the finger, so aim the finger just below the hole.
        const into = async (piece, hole) => {
          await kit.dragTo(piece.view, g.box.toGlobal({ x: hole.x, y: hole.y + 40 }), 12);
          await kit.sleep(450);
        };
        // By kind (a clue), or the piece's own hole: its kind and, at the sized level, its size.
        const { fits } = await import('/src/games/shape-sorter/logic.ts');
        const holeFor = (k) => g.box.holes.find((h) => (typeof k === 'string' ? h.kind === k : fits(h, k)));
        if (g.plan.turning) {
          const { turnFits, turnNext } = await import('/src/games/shape-sorter/logic.ts');
          const p = g.pieces.find((p) => p.kind !== 'circle');
          const angle = p.view.rotation;
          // A second finger cannot steal the tap, and cancellation submits neither a turn nor a drop.
          const global = p.view.getGlobalPosition();
          p.view.emit('pointerdown', { pointerId: 301, global });
          p.view.emit('pointerdown', { pointerId: 302, global });
          p.view.emit('globalpointermove', { pointerId: 302, global: { x: global.x + 200, y: global.y } });
          if (p.tapStart?.pointerId !== 301 || p.tapMoved)
            throw new Error('Shape turn: second finger stole the tap');
          window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 301 }));
          await kit.sleep(500);
          if (p.drag.dragging || p.view.rotation !== angle || g.misses || g.hints)
            throw new Error('Shape turn: cancellation changed play');
          // A real tap advances one notch for free, leaving the piece at its floor spot.
          const pos = { x: p.view.x, y: p.view.y };
          kit.tapOn(p.view);
          await kit.sleep(200);
          if (
            Math.abs(p.view.rotation - turnNext(angle)) > 1e-6 ||
            p.view.x !== pos.x ||
            p.view.y !== pos.y ||
            g.misses
          )
            throw new Error('Shape turn: tap must turn one notch in place');
          // Keep turning until off-fit again so two right-hole orientation misses can teach and align.
          for (let n = 0; turnFits(p.kind, p.view.rotation) && n < 12; n++) {
            kit.tapOn(p.view);
            await kit.sleep(180);
          }
          const wrong = g.box.holes.find((h) => !fits(h, p));
          await into(p, wrong);
          await into(p, wrong);
          if (g.misses !== 2 || g.hints !== 1 || !holeFor(p).glow.visible)
            throw new Error('Shape turn: wrong-hole support');
          await into(p, holeFor(p));
          if (
            g.misses !== 3 ||
            g.hints !== 1 ||
            !g.pieces.includes(p) ||
            Math.hypot(p.view.x - (g.box.x + holeFor(p).x), p.view.y - (g.box.y + holeFor(p).y)) > 1
          )
            throw new Error('Shape turn: misaligned piece must wait at its hole');
          await into(p, holeFor(p));
          if (g.misses !== 4 || g.hints !== 2 || !turnFits(p.kind, p.view.rotation) || !g.pieces.includes(p))
            throw new Error('Shape turn: second orientation miss must self-align once');
          // Tapping while it waits on a hole must turn rather than accidentally swallow it.
          kit.tapOn(p.view);
          await kit.sleep(200);
          if (!g.pieces.includes(p) || g.misses !== 4)
            throw new Error('Shape turn: a tap on the hole posted the piece');
          for (let guard = 0; guard < 30 && g.pieces.length; guard++) {
            const next = g.pieces[0];
            if (!turnFits(next.kind, next.view.rotation)) {
              kit.tapOn(next.view);
              await kit.sleep(180);
            } else await into(next, holeFor(next));
          }
          if (g.pieces.length) throw new Error('Shape turn: tap then carry did not finish');
          return g.box.holes.length;
        }
        if (g.plan.clue) {
          await kit.until(() => g.clueReady || g.finished, 10000);
          let checkedHint = false;
          while (g.pieces.length) {
            await kit.until(() => g.clueReady || g.finished, 10000);
            if (g.finished) break;
            if (!checkedHint) {
              const wrong = g.pieces.find((p) => p.kind !== g.asked);
              // Its own hole first: it fits but is not the one asked for, so it is named and comes back (a miss); then the asked hole.
              await into(wrong, holeFor(wrong.kind));
              if (g.misses !== 1 || !g.pieces.includes(wrong))
                throw new Error('Shape clue: a fitting but unasked shape comes back as one miss');
              await into(wrong, holeFor(g.asked));
              if (g.misses !== 2 || g.hints !== 1 || !holeFor(g.asked).glow.visible)
                throw new Error(`Shape clue hint: ${g.misses} ${g.hints}`);
              checkedHint = true;
            }
            const asked = g.asked;
            await into(
              g.pieces.find((p) => p.kind === asked),
              holeFor(asked),
            );
            await kit.until(() => g.clueReady || g.finished, 10000);
          }
          return g.box.holes.length;
        }
        if (g.plan.lap) {
          // Lap: one big circle out at a time; a touch on the box, the floor or the wall, or a long drag let go far away,
          // hops it in, and the next rolls out. Nothing counts.
          const out = () => g.pieces.filter((p) => p.view.visible);
          if (g.pieces.length !== 3 || out().length !== 1)
            throw new Error('Shape 9 lap: one circle out of three');
          kit.tapOn(g.box, 0, 40);
          await kit.sleep(1100);
          if (g.pieces.length !== 2 || out().length !== 1 || g.pieces[0].out !== 'waiting')
            throw new Error(
              `Shape 9 lap: a box touch puts it in and the next rolls out (${g.pieces.length})`,
            );
          kit.tap(innerWidth * 0.06, innerHeight * 0.3);
          await kit.sleep(1100);
          if (g.pieces.length !== 1) throw new Error('Shape 9 lap: a wall touch puts it in');
          const p = g.pieces[0];
          await kit.dragTo(p.view, g.box.toGlobal({ x: -g.box.w, y: g.box.lidH + 200 }), 40);
          await kit.sleep(1100);
          if (g.pieces.length || g.misses || g.hints)
            throw new Error('Shape 9 lap: a far let-go puts it in, free');
          return g.box.holes.length;
        }
        if (g.plan.everyTouch) {
          // Every touch answers and none counts: the box giggles, the floor wiggles the nearest piece, a far drop plops and the box leans.
          kit.tapOn(g.box, 0, 40);
          await kit.sleep(300);
          if (!(g.box.yum > 0)) throw new Error('Shape 1: a tap on the box gulps');
          const p0 = g.pieces[0];
          const at = g.layer.toGlobal({ x: p0.view.x + 30, y: p0.view.y - 60 });
          kit.tap(at.x, at.y);
          await kit.sleep(100);
          if (!g.pieces.some((p) => p.wiggle > 0)) throw new Error('Shape 1: a floor tap wiggles a piece');
          await kit.dragTo(p0.view, g.box.toGlobal({ x: -g.box.w, y: g.box.lidH + 200 }), 12);
          await kit.sleep(150);
          if (!(g.box.leanLeft > 0)) throw new Error('Shape 1: a far drop leans the box');
          await kit.sleep(500);
          if (g.misses || g.hints || g.pieces.length !== 3)
            throw new Error(`Shape 1: touches are free: ${g.misses} ${g.hints} ${g.pieces.length}`);
        }
        if (g.plan.tapIn) {
          // A tap on a piece hops it into the hole by itself; the last one goes in by a drag, which still works.
          for (const n of [2, 1]) {
            kit.tapOn(g.pieces[0].view);
            await kit.sleep(900);
            if (g.pieces.length !== n)
              throw new Error(`Shape 9: a tap puts a piece in (${g.pieces.length} left)`);
          }
        }
        if (g.box.holes.length > 1) {
          const piece =
            g.plan.attribute === 'count'
              ? g.pieces.find((p) =>
                  fits(
                    g.box.holes.find((h) => h.attribute === 4),
                    p,
                  ),
                )
              : g.pieces[0];
          const wrong = g.box.holes.find((h) => !fits(h, piece));
          await into(piece, wrong);
          await into(piece, wrong);
          if (g.misses !== 2 || g.hints !== 1 || !holeFor(piece).glow.visible)
            throw new Error(`Shape hint: ${g.misses} ${g.hints}`);
          if (g.plan.attribute === 'count') {
            // Wrong drops on a four-corner shape light its four dots in order; the shared target accepts either kind.
            const { CORNERS } = await import('/src/games/shape-sorter/logic.ts');
            const fours = g.pieces.filter((p) => CORNERS[p.kind] === 4);
            if (new Set(fours.map((p) => p.kind)).size < 2 || new Set(fours.map(holeFor)).size !== 1)
              throw new Error('Shape count: need two kinds sharing 4');
            const target = holeFor(piece);
            if (target.dots.length) {
              g.box.update(0.01);
              if (target.dots[0].alpha !== 1 || target.dots.at(-1).alpha !== 0.18)
                throw new Error('Shape count: dots must light in order');
            }
          }
        }
        for (let guard = 0; guard < 20 && g.pieces.length; guard++) {
          const p = g.pieces[0];
          await into(p, holeFor(p));
        }
        return g.box.holes.length;
      });
      await screenshot(`shape-sorter-${level}${shapeBand ? `-${shapeBand}` : ''}`);
      await finished('shape-sorter');
      assert.deepEqual(
        await score('shape-sorter'),
        level === 12 ? [4, 2] : holes > 1 ? [2, 1] : [0, 0],
        `shapes ${level} score`,
      );
      assert.equal(
        await page.evaluate(() => kit.store.data.stickers.length),
        shapeStickers + 1,
        'one shape sticker',
      );
      if (upright) await portrait(false);
      log(
        `Shape Sorter ${level}${shapeBand ? ` (${shapeBand})` : ''}: dragging into holes, wrong holes, glow hint, saved score and sticker passed`,
      );
    }

    // Fill and Dump: a basket tipped out and scooped back by taps; then filled to a stated number, a wrong check twice, and the glow.
    const fillLevels = (process.env.FILL_LEVELS || '1,2,3,4,5,6,7,8,9').split(',').map(Number);
    for (const level of !only || only === 'fill' ? fillLevels : []) {
      if (level === 4) await portrait(true);
      await launch('fill-dump', level);
      await page.waitForTimeout(400);
      if (level <= 2) {
        // Busy window: touches while the basket tips are answered (squish, wiggle) and never counted.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          if (g.state.target !== null || g.busy) throw new Error('Level 1-2 starts as a tip-out');
          kit.tapOn(g.basket.front);
          await kit.sleep(500);
          if (!g.busy) throw new Error('A full basket tips');
          const before = JSON.stringify(g.state);
          kit.tapOn(g.basket.front);
          await kit.sleep(100);
          if (!(g.basket.pop > 0)) throw new Error('A touch on the tipping basket squishes it');
          const landed = g.pieces.find((p) => p.view.eventMode === 'static');
          if (landed) {
            kit.tapOn(landed.view);
            await kit.sleep(100);
            if (!g.wiggles.has(landed.i)) throw new Error('A landed fruit wiggles when touched');
          }
          if (JSON.stringify(g.state) !== before) throw new Error('A busy touch must not change the round');
          while (g.busy) await kit.sleep(100);
          await kit.sleep(500);
          if (g.wiggles.size) throw new Error('Wiggles settle');
        });
      }
      if (level === 5) {
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const hit = async (on, y = 0) => {
            kit.tapOn(on, 0, y);
            await kit.sleep(300);
          };
          const pull = async (amount) => {
            const a = g.jug.toGlobal({ x: 0, y: 0 });
            const b = g.jug.toGlobal({ x: amount * 240, y: 0 });
            await kit.drag(kit.line([a.x, a.y], [b.x, b.y]));
            await kit.sleep(150);
          };
          await hit(g.tick);
          if (g.state.misses) throw new Error('An empty pour check is a reminder');
          await pull(1.25);
          if (Math.abs(g.state.cup - 1) > 0.001 || Math.abs(g.state.tray - 0.25) > 0.001)
            throw new Error('Overflow must be caught');
          await hit(g.tick);
          await hit(g.tick);
          if (g.state.misses !== 2 || g.state.hints !== 1) throw new Error('Pour hint accounting');
        });
        await portrait(true);
        await screenshot('fill-dump-5-portrait');
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (let guard = 0; guard < 20 && !g.state.done; guard++) {
            const intent = g.autotouch();
            if (intent?.tap) kit.tapOn(intent.tap.on, intent.tap.x || 0, intent.tap.y || 0);
            else if (intent?.drag) {
              const a = intent.drag.on.toGlobal({ x: intent.drag.x || 0, y: intent.drag.y || 0 });
              const b = intent.to.on.toGlobal({ x: intent.to.x || 0, y: intent.to.y || 0 });
              await kit.drag(kit.line([a.x, a.y], [b.x, b.y]));
            }
            await kit.sleep(300);
          }
          if (!g.state.done) throw new Error('Pour supported completion');
        });
        await finished('fill-dump');
        assert.deepEqual(await score('fill-dump'), [2, 1]);
        await portrait(false);
        log(
          'Fill and Dump 5: pour displacement, caught overflow, two wrong checks, one hint, resize, recovery, three cups and one sticker passed',
        );
        continue;
      }
      if (level === 9) {
        // How many cups: scoop and pour by taps, free reminders while filling, two wrong picks (one hint), then the bot.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const hit = async (on) => {
            kit.tapOn(on, 0, -60);
            await kit.sleep(250);
            await kit.until(() => !g.move, 3000);
          };
          if (!g.bowls || !g.tub) throw new Error('Level 9 is the cups game');
          await hit(g.bowls[0]); // An empty cup: a reminder, not a miss.
          await hit(g.tub);
          await hit(g.tub); // Already full: nothing changes.
          if (!g.state.scooped || g.state.misses) throw new Error('Cups: scooping is free');
          await hit(g.bowls[0]);
          if (g.state.poured[0] !== 1 || g.state.scooped) throw new Error('Cups: one pour, one tally');
          while (g.state.phase === 'fill') {
            const next = g.autotouch();
            if (!next) {
              await kit.sleep(100);
              continue;
            }
            await hit(next.tap.on);
          }
          const p = g.state.pairs[0];
          if (g.state.poured[0] !== p[0].cups || g.state.poured[1] !== p[1].cups)
            throw new Error('Cups: the tallies match the pours');
          const more = p[0].cups > p[1].cups ? 0 : 1;
          await hit(g.bowls[1 - more]);
          // Both tallies are counted aloud; the bowls wait for the recount to end.
          await kit.until(() => g.pulse === null, 12000);
          await hit(g.bowls[1 - more]);
          if (g.state.misses !== 2 || g.state.hints !== 1 || !g.state.helped)
            throw new Error(`Cups: wrong picks ${g.state.misses} ${g.state.hints}`);
        });
        await page.waitForTimeout(1500);
        await portrait(true);
        await screenshot('fill-dump-9-portrait');
        await portrait(false);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (let guard = 0; guard < 120 && !g.state.done; guard++) {
            const intent = g.autotouch();
            if (intent?.tap) {
              kit.tapOn(intent.tap.on, intent.tap.x || 0, intent.tap.y || 0);
              await kit.sleep(250);
              await kit.until(() => !g.move, 3000);
            } else await kit.sleep(150);
          }
          if (!g.state.done || g.state.round !== 2) throw new Error('Cups: two pairs completed');
        });
        await finished('fill-dump');
        assert.deepEqual(await score('fill-dump'), [2, 1]);
        log(
          'Fill and Dump 9: scoop and pour by taps, free reminders, tallies match pours, two wrong picks, one hint, portrait and two pairs passed',
        );
        continue;
      }
      if (level === 7) {
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const hit = async (on, y = 0) => {
            kit.tapOn(on, 0, y);
            await kit.sleep(300);
          };
          const pull = async (amount) => {
            const a = g.jug.toGlobal({ x: 0, y: -60 });
            const b = g.jug.toGlobal({ x: amount * 240 + 1, y: -60 });
            await kit.drag(kit.line([a.x, a.y], [b.x, b.y]));
            await kit.sleep(150);
          };
          await hit(g.cup, -60); // A smaller-container guess is free.
          if (g.state.misses || g.state.phase !== 'pour') throw new Error('Capacity guess must be free');
          await pull(0.4);
          await hit(g.tick);
          if (g.state.phase !== 'pour' || g.state.misses) throw new Error('Partial experiments are free');
          await hit(g.tray); // Return the partial experiment.
          await pull(2);
          if (Math.abs(g.state.cup - 1) > 0.001 || Math.abs(g.state.tray - 1) > 0.001)
            throw new Error('Capacity spill evidence');
          await hit(g.tick);
          await hit(g.cup, -60);
          await hit(g.cup, -60);
          if (g.state.misses !== 2 || g.state.hints !== 1 || !g.state.helped)
            throw new Error('Capacity supported answer accounting');
          // A re-pour preserves both the water and the existing one-hint accounting.
          await hit(g.tray);
          await pull(2);
          await hit(g.tick);
          if (g.state.hints !== 1 || Math.abs(g.state.jug + g.state.cup + g.state.tray - 2) > 0.001)
            throw new Error('Capacity re-pour conservation');
        });
        await portrait(true);
        await screenshot('fill-dump-7-portrait');
        await portrait(false);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (let guard = 0; guard < 16 && !g.state.done; guard++) {
            const intent = g.autotouch();
            if (intent?.tap) kit.tapOn(intent.tap.on, intent.tap.x || 0, intent.tap.y || 0);
            else if (intent?.drag) {
              const a = intent.drag.on.toGlobal({ x: intent.drag.x || 0, y: intent.drag.y || 0 });
              const b = intent.to.on.toGlobal({ x: intent.to.x || 0, y: intent.to.y || 0 });
              await kit.drag(kit.line([a.x, a.y], [b.x, b.y]));
            }
            await kit.sleep(300);
          }
          if (!g.state.done || g.state.round !== 3) throw new Error('Capacity three-pair completion');
        });
        await finished('fill-dump');
        assert.deepEqual(await score('fill-dump'), [2, 1]);
        log(
          'Fill and Dump 7: free prediction/partial pour/re-pour, conserved spill, two wrong answers, one evidence hint, portrait and three pairs passed',
        );
        continue;
      }
      if (level === 8) {
        // Tricky pairs: a free guess, a full pour, two wrong answers (one hint), a re-pour, then three pairs by the bot.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const hit = async (on, y = 0) => {
            kit.tapOn(on, 0, y);
            await kit.sleep(300);
          };
          const pourAll = async () => {
            const a = g.jug.toGlobal({ x: 0, y: -60 });
            const b = g.jug.toGlobal({ x: g.state.jug * 240 + 1, y: -60 });
            await kit.drag(kit.line([a.x, a.y], [b.x, b.y]));
            await kit.sleep(150);
          };
          if (!g.tricky) throw new Error('Level 8 is the tricky pairs');
          await hit(g.jug, -60); // Any guess is free.
          if (g.state.misses || g.state.phase !== 'pour') throw new Error('Tricky guess must be free');
          await pourAll();
          await hit(g.tick);
          if (g.state.phase !== 'answer') throw new Error('A full pour is the evidence');
          const wrong = g.autotouch().tap.on === g.jug ? g.cup : g.jug;
          await hit(wrong, -60);
          await hit(wrong, -60);
          if (g.state.misses !== 2 || g.state.hints !== 1 || !g.state.helped)
            throw new Error('Tricky supported answer accounting');
        });
        await portrait(true);
        await screenshot('fill-dump-8-portrait');
        await portrait(false);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          for (let guard = 0; guard < 20 && !g.state.done; guard++) {
            const intent = g.autotouch();
            if (intent?.tap) kit.tapOn(intent.tap.on, intent.tap.x || 0, intent.tap.y || 0);
            else if (intent?.drag) {
              const a = intent.drag.on.toGlobal({ x: intent.drag.x || 0, y: intent.drag.y || 0 });
              const b = intent.to.on.toGlobal({ x: intent.to.x || 0, y: intent.to.y || 0 });
              await kit.drag(kit.line([a.x, a.y], [b.x, b.y]));
            }
            await kit.sleep(300);
          }
          if (!g.state.done || g.state.round !== 3) throw new Error('Tricky three-pair completion');
        });
        await finished('fill-dump');
        assert.deepEqual(await score('fill-dump'), [2, 1]);
        log(
          'Fill and Dump 8: free guess, full pour, two wrong answers, one hint, portrait and three tricky pairs passed',
        );
        continue;
      }
      if (level === 6) {
        // Full and empty: the grass is free, two taps on the wrong basket are two misses and glow the right one, then the requests finish.
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const idle = () => kit.until(() => !g.busy, 8000);
          const hit = async (side) => {
            kit.tapOn(g.baskets[side].front, 0, -75);
            await kit.sleep(300);
          };
          await idle();
          kit.tapOn(g.floor, neo.view.w - 30, neo.view.h - 30);
          await kit.sleep(200);
          if (g.state.misses) throw new Error('Full and empty: the grass is never wrong');
          const right = g.autotouch().tap.on === g.baskets[0].front ? 0 : 1;
          await hit(1 - right);
          await hit(1 - right);
          if (g.state.misses !== 2 || g.state.hints !== 1 || g.glow?.side !== right)
            throw new Error(`Full and empty hint: ${g.state.misses} ${g.state.hints} ${g.glow?.side}`);
        });
        await portrait(true);
        await screenshot('fill-dump-6-portrait');
        await portrait(false);
        // U7 R4: a right basket's line starts, and the fresh pair opens before it ends (the next request waits behind it).
        await page.evaluate(() => {
          const g = neo.scene.game,
            say = g.ctx.say.bind(g.ctx);
          window.fillR4 = [];
          g.ctx.say = (id, vars) => {
            const line = say(id, vars);
            if (id === 'fill.pair.out' || id === 'fill.pair.in') {
              const at = g.state.round,
                t = performance.now(),
                o = { last: g.state.done };
              fillR4.push(o);
              void line.then(() => (o.ends = performance.now() - t));
              void kit
                .until(() => g.finished || (!g.busy && g.state.round === at), 8000)
                .then(() => (o.opens = performance.now() - t));
            }
            return line;
          };
        });
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const idle = () => kit.until(() => !g.busy, 8000);
          for (let guard = 0; guard < 12 && !g.state.done; guard++) {
            await idle();
            const intent = g.autotouch();
            if (intent) {
              kit.tapOn(intent.tap.on, intent.tap.x, intent.tap.y);
              await kit.sleep(300);
            }
          }
          if (!g.state.done || g.state.misses !== 2)
            throw new Error(`Full and empty finish: ${JSON.stringify(g.state)}`);
        });
        await finished('fill-dump');
        assert.deepEqual(await score('fill-dump'), [2, 1]);
        const fillOpens = (await page.evaluate(() => fillR4)).filter((o) => !o.last);
        assert.ok(fillOpens.length >= 2, `R4: ${fillOpens.length} baskets timed`);
        // The bot's next tap says the waiting request, which cuts the line, so the yardstick is the shortest line's muted
        // length ("Filled up!": 600 + 10 × 45 = 1050 ms) rather than when it ended.
        assert.ok(
          fillOpens.every((o) => o.opens < 1000),
          `R4: the pair waited for the basket's line (${fillOpens.map((o) => `${Math.round(o.opens)}/${Math.round(o.ends)}`).join(', ')} ms)`,
        );
        log(
          `Fill and Dump 6: R4, the fresh pair opens ${fillOpens.map((o) => Math.round(o.opens)).join(', ')} ms into the line`,
        );
        log(
          'Fill and Dump 6: free grass, two wrong baskets, one glow hint, four alternating requests and one sticker passed',
        );
        continue;
      }
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const idle = () => kit.until(() => !g.busy && g.flying === 0, 8000);
        const hit = async (obj, dy = 0) => {
          kit.tapOn(obj, 0, dy);
          await kit.sleep(250);
        };
        const basket = () => hit(g.basket.front, -75);
        const outside = () => g.pieces.find((p) => !g.state.inside[p.i]);
        const ground = () => kit.tapOn(g.floor, neo.view.w - 15, neo.view.h - 15);
        if (g.state.target === null) {
          const before = JSON.stringify(g.state);
          await kit.until(() => g.invitation?.target === 'basket', 7500);
          if (JSON.stringify(g.state) !== before) throw new Error('Idle basket invitation must be unscored');
          ground();
          await idle();
          if (g.state.dumps !== 1 || g.invitation)
            throw new Error('Ground tips the full basket and clears its invitation');
          await kit.until(() => typeof g.invitation?.target === 'number', 7500);
          if (g.state.misses || g.state.hints) throw new Error('Idle fruit invitation must be unscored');
          const at = { x: neo.view.w - 15, y: neo.view.h - 15 };
          const nearest = g.pieces
            .filter((p) => !g.state.inside[p.i])
            .sort(
              (a, b) =>
                Math.hypot(g.spots[a.i].x - at.x, g.spots[a.i].y - at.y) -
                Math.hypot(g.spots[b.i].x - at.x, g.spots[b.i].y - at.y),
            )[0].i;
          ground();
          if (!g.state.inside[nearest] || g.invitation)
            throw new Error('Ground scoops nearest fruit and clears its invitation');
          for (let guard = 0; guard < 60 && !g.state.done; guard++) {
            await idle();
            if (guard % 2 === 0) {
              ground();
              await kit.sleep(250);
            } else if (g.state.order.length === g.state.plan.pieces) await basket();
            else await hit(outside().view);
          }
          if (!g.state.done || g.state.misses || g.state.hints)
            throw new Error(`Fill tip-out: ${JSON.stringify(g.state)}`);
        } else {
          const n = g.state.target;
          const before = JSON.stringify(g.state);
          ground();
          if (JSON.stringify(g.state) !== before || g.floor.eventMode === 'static')
            throw new Error('Counting ignores ground taps');
          await hit(g.tick); // nothing in yet: said again, no miss
          if (g.state.misses) throw new Error('Fill: an empty check is not a miss');
          const extrasShown = () => g.sign.extras.getLocalBounds().width > 0;
          if (!g.sign || g.sign.x === 0 || extrasShown())
            throw new Error('Fill: the count sign starts beside the basket with no extras');
          for (let k = 0; k <= n; k++) {
            await idle();
            await hit(outside().view);
          }
          await idle();
          if (!extrasShown()) throw new Error('Fill: one piece too many hangs below the count sign');
          await hit(g.tick);
          await hit(g.tick);
          if (g.state.misses !== 2 || g.state.hints !== 1 || g.glow?.target !== 'basket')
            throw new Error(`Fill hint: ${g.state.misses} ${g.state.hints} ${g.glow?.target}`);
          await basket();
          await idle();
          if (g.state.order.length !== n) throw new Error('Fill: the basket takes one back out');
          if (extrasShown()) throw new Error('Fill: the extra dot leaves with the piece');
          await hit(g.tick);
        }
      });
      await screenshot(`fill-dump-${level}`);
      await finished('fill-dump');
      assert.deepEqual(await score('fill-dump'), level <= 2 ? [0, 0] : [2, 1], `fill ${level} score`);
      if (level === 4) await portrait(false);
      log(
        `Fill and Dump ${level}: tipping, scooping, counting, the check, glow hint, saved score and sticker passed`,
      );
    }

    // Color Garden: fruit and balloons dragged into baskets, including the edge of a crowded basket.
    for (const level of !only || only === 'garden'
      ? (process.env.GARDEN_LEVELS?.split(',').map(Number) ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
      : []) {
      if (level === 6 || level >= 9) await portrait(true);
      await launch('color-garden', level);
      await page.waitForTimeout(400);
      if (level === 9) {
        assert.equal(await page.evaluate(() => neo.scene.game.plan.tap), true, 'Level 9 is a tap entry');
        await screenshot('color-garden-9-portrait');
      }
      if (level === 10) {
        assert.equal(await page.evaluate(() => neo.scene.game.plan.big), true, 'Level 10 is one big fruit');
        await screenshot('color-garden-10-portrait');
      }
      if (level === 11) {
        // Three baskets of one color: light, middle and dark, each with something to catch.
        const tones = await page.evaluate(() => {
          const g = neo.scene.game;
          return { tones: g.plan.tones, keys: g.baskets.map((b) => b.key), items: g.items.map((i) => i.key) };
        });
        assert.equal(tones.tones, true, 'Level 11 sorts tones');
        assert.equal(new Set(tones.keys.map((k) => k.split('-')[1])).size, 1, `One color: ${tones.keys}`);
        assert.deepEqual(tones.keys.map((k) => k.split('-')[0]).sort(), ['dark', 'light', 'middle']);
        for (const k of tones.keys) assert.ok(tones.items.includes(k), `Something for ${k}`);
        await screenshot('color-garden-11-portrait');
      }
      if (level === 12) {
        // A 2×2 grid: two colors as columns, the fruit row behind the balloon row, something for every basket.
        const grid = await page.evaluate(() => {
          const g = neo.scene.game;
          return {
            both: g.plan.both,
            keys: g.baskets.map((b) => b.key),
            spots: g.baskets.map((b) => [Math.round(b.x), Math.round(b.y)]),
            items: g.items.map((i) => i.key),
          };
        });
        assert.equal(grid.both, true, 'Level 12 sorts two ways at once');
        assert.deepEqual(
          grid.keys.map((k) => k.split('-')[1]),
          ['fruit', 'fruit', 'balloon', 'balloon'],
        );
        assert.equal(grid.spots[0][0], grid.spots[2][0], `Columns line up: ${grid.spots}`);
        assert.ok(grid.spots[0][1] < grid.spots[2][1], 'The fruit row stands behind');
        for (const k of grid.keys) assert.ok(grid.items.includes(k), `Something for ${k}`);
        await screenshot('color-garden-12-portrait');
      }
      const baskets = await page.evaluate(async () => {
        const g = neo.scene.game;
        if (g.plan.big) {
          // One big fruit shows; a touch on the sky, a basket, the tree or the grass hops it to its own basket, and the next grows.
          const shown = () => g.items.filter((i) => i.view.visible);
          if (g.items.length !== 6 || g.baskets.length !== 2 || shown().length !== 1)
            throw new Error('Garden big deal');
          const first = g.items[0];
          await kit.sleep(400);
          const r = first.view.getBounds();
          // Logical size: global bounds over the stage's scale.
          const size = Math.min(r.width, r.height) / g.catcher.worldTransform.a;
          if (size < 150) throw new Error(`Big fruit too small: ${size}`);
          const v = g.view;
          const at = (x, y) => {
            const p = g.catcher.toGlobal({ x, y });
            kit.tap(p.x, p.y);
          };
          const spots = [
            () => at(v.w * 0.85, 40),
            () => kit.tapOn(g.baskets[1], 0, -40),
            () => kit.tapOn(first.view, 0, 0),
            () => at(v.w * 0.3, v.h * 0.7),
          ];
          const targets = g.items.map((i) => ({
            view: i.view,
            basket: g.baskets.find((b) => b.key === i.key),
          }));
          for (let n = 0; n < 6; n++) {
            const before = g.items.length;
            spots[n % spots.length]();
            await kit.until(() => g.items.length === before - 1);
            if (g.items.length && shown().length !== 1) throw new Error('The next fruit did not grow');
            await kit.sleep(350);
          }
          await kit.until(() => g.sorted === 6);
          if (g.misses || g.hints) throw new Error('Garden big is not free exploration');
          for (const { view, basket } of targets)
            if (view.parent !== basket.inside) throw new Error('Big fruit hopped to another color');
          return 0;
        }
        if (g.plan.tap) {
          if (g.items.length !== 4 || g.baskets.length !== 2) throw new Error('Garden tap deal');
          for (const i of g.items) {
            if (i.drag || i.view.hitArea.radius * i.view.scale.x < 50)
              throw new Error('Garden tap target or drag');
          }
          // Basket/background touches are free; rapid taps and a repeated tap cannot place twice.
          await kit.tapOn(g.baskets[0]);
          const targets = g.items.map((i) => ({
            view: i.view,
            basket: g.baskets.find((b) => b.key === i.key),
          }));
          const first = g.items[0];
          await kit.tapOn(first.view);
          await kit.tapOn(first.view);
          for (const i of [...g.items]) await kit.tapOn(i.view);
          await kit.until(() => g.sorted === 4);
          if (g.misses || g.hints || g.baskets.some((b) => b.glowing))
            throw new Error('Garden tap is not free exploration');
          for (const { view, basket } of targets)
            if (view.parent !== basket.inside) throw new Error('Fruit hopped to another color');
          for (const b of g.baskets)
            for (const v of b.inside.children) {
              if (v.eventMode !== 'none') throw new Error('Sorted fruit still accepts taps');
            }
          return 0;
        }
        const into = async (item, basket, dx = 0) => {
          await kit.dragTo(item.view, basket.parent.toGlobal({ x: basket.x + dx, y: basket.y - 20 }), 12);
          await kit.sleep(450);
        };
        const basketFor = (color) => g.baskets.find((b) => b.key === color);
        if (g.baskets.length > 1) {
          const item = g.items[0];
          // Level 12: the basket of the same color in the other row, so a front drop must not land behind (or the reverse).
          const wrong = g.plan.both
            ? g.baskets.find((b) => b.key !== item.key && b.key.split('-')[0] === item.key.split('-')[0])
            : g.baskets.find((b) => b.key !== item.key);
          await into(item, wrong);
          await into(item, wrong);
          if (g.misses !== 2 || g.hints !== 1 || !basketFor(item.key).glowing)
            throw new Error(`Garden hint: ${g.misses} ${g.hints}`);
        }
        if (g.baskets.length === 6) {
          // Right at the edge of a basket, leaning toward its neighbour: it still lands in that basket.
          const item = g.items.find((i) => {
            const k = g.baskets.indexOf(basketFor(i.key));
            return k > 0;
          });
          const basket = basketFor(item.key);
          const before = g.sorted;
          await into(item, basket, -(basket.w / 2 - 6));
          if (g.sorted !== before + 1 || g.misses !== 2)
            throw new Error(`Garden edge drop: ${g.sorted} ${g.misses}`);
        }
        for (let guard = 0; guard < 20 && g.items.length; guard++) {
          const i = g.items[0];
          await into(i, basketFor(i.key));
        }
        return g.baskets.length;
      });
      await screenshot(`color-garden-${level}`);
      await finished('color-garden');
      assert.deepEqual(await score('color-garden'), baskets > 1 ? [2, 1] : [0, 0], `garden ${level} score`);
      if (level === 6 || level >= 9) await portrait(false);
      log(
        level === 10
          ? 'Color Garden 10: one big fruit, touches on sky, basket, tree and grass each hop it home, the next grows, zero misses/hints, saved score and sticker passed'
          : level === 9
            ? 'Color Garden 9: rapid taps, own baskets, inert repeated/basket taps, zero misses/hints, saved score and sticker passed'
            : `Color Garden ${level}: dragging into baskets, crowded edges, wrong baskets, glow hint, saved score and sticker passed`,
      );
    }

    // Everything played above survives a reload.
    await page.reload();
    await ready();
    const saved = await page.evaluate(() =>
      ['bubble-pop', 'jelly-drums', 'peekaboo-barn', 'duck-pond', 'shape-sorter', 'color-garden'].map(
        (id) => [id, kit.store.stats(id).history.length],
      ),
    );
    const want = {
      'bubble-pop': 12,
      'jelly-drums': 16,
      'peekaboo-barn': 12,
      'duck-pond': 9,
      'shape-sorter': 8,
      'color-garden': 10,
    };
    for (const [id, n] of saved) if (!only) assert.ok(n >= want[id], `${id} history after reload: ${n}`);
    log(`Original six: round history after reload ${saved.map(([id, n]) => `${id} ${n}`).join(', ')}`);
  }

  return { originals };
}
