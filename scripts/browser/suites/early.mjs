import { selectValue } from '../selection.mjs';
import assert from 'node:assert/strict';

export function createSuite({ page, log, scene, tap, screenshot, launch, finished, useCompanion, next }) {
  async function playPaintMatch() {
    const size = page.viewportSize();
    const emulation = await page.context().newCDPSession(page);
    try {
      await emulation.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('rainbow-fingers', 11);
      assert.equal(await page.evaluate(() => neo.turning), true, 'earlier levels still prompt to turn');
      await launch('rainbow-fingers', 12);
      const before = await page.evaluate(() => kit.store.data.stickers.length);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const press = async (node) => {
          // Tap the end of the visible Check label, outside the old circular hit area.
          if (node === g.checkButton) {
            const p = node.toGlobal({ x: 63, y: 57 });
            kit.tap(p.x, p.y);
          } else {
            kit.tapOn(node);
          }
          await kit.sleep(node === g.checkButton ? 440 : 160);
        };
        if (!matchMedia('(pointer: coarse)').matches || !neo.view.upright || neo.turning)
          throw new Error('Level 12 must open for an upright phone without the turn prompt');
        if (g.potNodes.length !== 2 || g.potNodes.some((pot) => pot.hitArea.radius !== 52))
          throw new Error('The two marked pots need 104-unit targets');
        const major = g.sample.share === 1 ? 0 : 1;
        await press(g.potNodes[major]);
        await press(g.checkButton);
        if (g.misses !== 0 || g.hints !== 0 || g.glowTarget)
          throw new Error('The first far check should only speak');
        await press(g.checkButton);
        if (g.misses !== 0 || g.hints !== 1 || g.glowTarget !== g.potNodes[1 - major])
          throw new Error('The second far check should glow the useful pot');
        // Four drops (3:1) are also close enough, even though the demo uses three.
        await press(g.potNodes[major]);
        await press(g.potNodes[major]);
        await press(g.potNodes[1 - major]);
      });
      await screenshot('rainbow-fingers-12-portrait');
      await page.setViewportSize(size);
      await tap('neo.scene.game.checkButton');
      await page.waitForFunction(() => neo.scene.game.current === 1);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const press = async (node) => {
          kit.tapOn(node);
          await kit.sleep(node === g.checkButton ? 440 : 160);
        };
        const major = g.sample.share === 1 ? 0 : 1;
        for (let drop = 0; drop < 6; drop++) await press(g.potNodes[1 - major]);
        const full = g.counts;
        await press(g.potNodes[major]);
        if (g.counts !== full || g.glowTarget !== g.resetButton || g.hints !== 2)
          throw new Error('The seventh drop should preserve the full bowl and glow Start again');
        await press(g.checkButton);
        await press(g.checkButton);
        if (g.glowTarget !== g.resetButton || g.hints !== 2 || g.misses !== 0)
          throw new Error('A dead-end check should keep the reset hint without counting it twice');
        await press(g.resetButton);
        if (g.counts.some(Boolean) || g.glowTarget) throw new Error('Start again did not clear the bowl');
        while (!g.done) {
          const current = g.current;
          const share = g.sample.share;
          for (let i = 0; i < 3 - share; i++) await press(g.potNodes[0]);
          for (let i = 0; i < share; i++) await press(g.potNodes[1]);
          await press(g.checkButton);
          if (!(await kit.until(() => g.done || g.current !== current, 8000)))
            throw new Error('A matching blend did not advance the round');
        }
      });
      await finished('rainbow-fingers');
      const result = await page.evaluate(() => {
        const round = kit.store.stats('rainbow-fingers').history.at(-1);
        return [round.misses, round.hints, kit.store.data.stickers.length];
      });
      assert.deepEqual(result, [0, 2, before + 1]);
      log(
        'Rainbow Fingers 12: alternate match, hint, full bowl, reset, three samples and one sticker passed',
      );
    } finally {
      await page.setViewportSize(size);
      await emulation.send('Emulation.setTouchEmulationEnabled', { enabled: false });
      await emulation.detach();
    }
  }

  async function early() {
    const only = process.env.EARLY_ONLY;
    if (only !== undefined) selectValue(only, ['paint', 'bath'], 'EARLY_ONLY');
    // Rainbow Fingers: free painting, pots, then coloring pages with a wrong color, a hint and mixing.
    await page.evaluate(() => {
      window.toScreen = (x, y) => {
        const p = neo.scene.game.paper.toGlobal({ x, y });
        return [p.x, p.y];
      };
      window.scrubPicture = async (pic) => {
        for (const [cx, cy, r] of pic.thing.circles)
          for (let dy = -r; dy <= r; dy += 24) {
            const w = Math.sqrt(Math.max(0, r * r - dy * dy));
            const a = toScreen(pic.x + (cx - w) * pic.scale, pic.y + (cy + dy) * pic.scale);
            const b = toScreen(pic.x + (cx + w) * pic.scale, pic.y + (cy + dy) * pic.scale);
            await kit.drag(kit.line(a, b, 8), 1, 8);
            if (pic.done) return;
          }
      };
    });
    for (
      let level = Number(process.env.FROM_LEVEL ?? 1);
      level <= (process.env.TO_LEVEL ? Number(process.env.TO_LEVEL) : 6) && (!only || only === 'paint');
      level++
    ) {
      if (level === 12) {
        await playPaintMatch();
        continue;
      }
      // Level 14 (Copy the picture) is played on an upright phone, where the model sits above the copy.
      const landscape = page.viewportSize();
      if (level === 14) await page.setViewportSize({ width: 390, height: 844 });
      await launch('rainbow-fingers', level);
      await page.waitForTimeout(500);
      const coloring = await page.evaluate(() => neo.scene.game.pictures.length > 0);
      if (!coloring && level === 1) {
        // Every touch counts: five pats alone, each a palm-sized splat, bring the frame.
        await page.evaluate(async () => {
          for (let i = 0; i < 5; i++) {
            kit.tap(...toScreen(220 + i * 130, 300));
            await kit.sleep(250);
          }
          if (neo.scene.game.touches.join() !== 'pat,pat,pat,pat,pat')
            throw new Error(`pats not counted: ${neo.scene.game.touches}`);
        });
      } else if (!coloring) {
        await page.evaluate(async () => {
          for (let i = 0; i < 5; i++)
            await kit.drag(kit.line(toScreen(150 + i * 120, 200), toScreen(250 + i * 120, 450), 10), 1, 10);
        });
      } else {
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const pick = async (colors) => {
            for (const c of colors) {
              kit.tapOn(g.potNodes.get(c));
              await kit.sleep(300);
            }
          };
          const center = (pic) =>
            toScreen(
              pic.x + pic.thing.circles[0][0] * pic.scale,
              pic.y + pic.thing.circles[0][1] * pic.scale,
            );
          // Level 11 asks three different mixes from memory, at least one pink or brown, with the white pot there.
          if (g.plan.memory) {
            const colors = g.pictures.map((p) => p.thing.color);
            if (
              new Set(colors).size !== 3 ||
              !colors.some((c) => c === 'pink' || c === 'brown') ||
              !g.potNodes.has('white')
            )
              throw new Error(`Mix it from memory page: ${colors}`);
          }
          // Rainbow paint on the picture only reminds; two wrong colors are misses and light the right pot.
          await kit.drag(kit.line(center(g.picture), [center(g.picture)[0] + 30, center(g.picture)[1]], 4));
          if (g.misses !== 0) throw new Error('Rainbow paint counted as a miss');
          const mixing = ['mix', 'recall-mix', 'wheel'].includes(g.plan.mode);
          const wrong = mixing
            ? g.picture.thing.color === 'green'
              ? ['red']
              : ['blue']
            : [['red', 'blue'].find((c) => c !== g.picture.thing.color)];
          for (let i = 0; i < 2; i++) {
            // The cooldown uses game time, which advances more slowly than wall time on a busy browser.
            if (!(await kit.until(() => g.clock - g.lastNag >= 4.1, 15000)))
              throw new Error('Paint wrong-color cooldown did not expire');
            await pick(wrong);
            await kit.drag(kit.line(center(g.picture), [center(g.picture)[0] + 30, center(g.picture)[1]], 4));
          }
          if (g.misses !== 2 || g.hints !== 1 || g.glowing.length === 0)
            throw new Error(`Paint hint missing: ${g.misses} ${g.hints}`);
          while (g.picture) {
            const pic = g.picture;
            // Start from an empty bowl: the wrong pours above would otherwise sit in level 10's three-pour bowl.
            if (mixing && g.poured.length) {
              kit.tapOn(g.bowl);
              await kit.sleep(300);
            }
            await pick(g.rightPots());
            await scrubPicture(pic);
            if (!(await kit.until(() => g.picture !== pic, 8000)))
              throw new Error(`${pic.thing.id} never finished: ${pic.coverage.covered}`);
          }
        });
      }
      await page.waitForFunction(() => neo.scene.game.frameButton.visible, null, { timeout: 30000 });
      await screenshot(`rainbow-fingers-${level}${level === 14 ? '-portrait' : ''}`);
      await page.waitForTimeout(600);
      await tap('neo.scene.game.frameButton');
      await finished('rainbow-fingers');
      const r = await page.evaluate(() => {
        const r = kit.store.stats('rainbow-fingers').history.at(-1);
        return [r.misses, r.hints];
      });
      assert.deepEqual(r, coloring ? [2, 1] : [0, 0], `paint ${level} score`);
      if (level === 14) await page.setViewportSize(landscape);
      log(
        `Rainbow Fingers ${level}: painting${coloring ? ', wrong colors, hint, every picture' : ''} and sticker passed`,
      );
    }

    // A crease page (levels 1–2, about a third of rounds): relaunch level 1 until one comes up, then check that a pat and a drag on
    // the left show at once on the right, a pat on the crease stays single, and the kept painting holds both sides.
    if (Number(process.env.FROM_LEVEL ?? 1) <= 1 && (!only || only === 'paint')) {
      // Played on an upright phone, where the paper is narrowest.
      const landscape = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      let crease = false;
      for (let i = 0; i < 20 && !crease; i++) {
        await page.evaluate(() => {
          window.__lastScene = neo.scene;
        });
        await launch('rainbow-fingers', 1);
        await page.waitForFunction(
          () => neo.scene !== window.__lastScene && !neo.switching && neo.scene.game,
        );
        crease = await page.evaluate(() => neo.scene.game.kind === 'crease');
      }
      if (!crease) throw new Error('No crease page in 20 level-1 rounds');
      await page.waitForTimeout(500);
      const marks = await page.evaluate(async () => {
        const g = neo.scene.game;
        const { w, h } = g.view;
        const cx = w / 2;
        for (const x of [cx - w * 0.3, cx - w * 0.17, cx, cx - w * 0.23]) {
          kit.tap(...toScreen(x, h * 0.35));
          await kit.sleep(250);
        }
        await kit.drag(
          kit.line(toScreen(cx - w * 0.34, h * 0.5), toScreen(cx - w * 0.14, h * 0.6), 10),
          1,
          10,
        );
        await kit.sleep(1200);
        return g.paintingMarks.map((m) => ({ shape: m.shape, x: m.x, y: m.y }));
      });
      const flowers = marks.filter((m) => m.shape === 'flower');
      // Three pats off the crease make six flowers; the pat on the crease makes one.
      assert.equal(flowers.length, 7, `crease flowers: ${flowers.length}`);
      for (const m of marks) {
        if (Math.abs(m.x - 0.5) < 0.02) continue;
        const twin = marks.some(
          (o) => o.shape === m.shape && Math.abs(o.x - (1 - m.x)) < 1e-6 && Math.abs(o.y - m.y) < 1e-6,
        );
        assert.ok(twin, `crease mark at ${m.x.toFixed(3)} has no mirror`);
      }
      await page.waitForFunction(() => neo.scene.game.frameButton.visible, null, { timeout: 30000 });
      await screenshot('rainbow-fingers-1-crease-portrait');
      await tap('neo.scene.game.frameButton');
      await finished('rainbow-fingers');
      await page.setViewportSize(landscape);
      log(
        'Rainbow Fingers 1 crease page: live mirror both sides, crease pat single, kept painting mirrored, sticker passed',
      );
    }

    // Splish Splash: free scrubbing, one part at a time, pairs, and first-then pairs with a wrong part.
    await page.evaluate(() => {
      window.scrubMud = async (m) => {
        const s = m.sprite.worldTransform.a * 40;
        // Rub until it is clean and then stop, as a person does: more rows over a clean ear can slide into the head's patch and, a few seconds after the wrong-part check, count a second miss.
        // Each row follows the splotch, as a finger follows a bather still landing from its cheer hop.
        for (let dy = -s; dy <= s && !m.clean; dy += s / 3) {
          const p = m.sprite.getGlobalPosition();
          await kit.drag(kit.line([p.x - s * 1.2, p.y + dy], [p.x + s * 1.2, p.y + dy], 8), 1, 8);
        }
      };
    });
    // BATH_SPECIES=river|glider bathes that species instead of the hatched sprout (RW05 slice 2b: its own parts, fewer on a side-on face).
    const bathSpecies = process.env.BATH_SPECIES;
    if (bathSpecies && (!only || only === 'bath')) await useCompanion(bathSpecies);
    // BATH_FROM and BATH_TO play only those levels (default 1-14; 10 is This one!, 11 What do we hear with?, 12 The picture card, 13 Soap, scrub, rinse and 14 Top to bottom, where no friend bathes). BATH_FRIEND=pig|duck|dog|cow|bear|bunny|cat puts that friend in the tub on each naming level (3-8, 11 and 12).
    const bathFriend = process.env.BATH_FRIEND;
    // The dev server's hook puts that friend in the tub on every naming level (each of the seven is only about 1 round in 28).
    if (bathFriend) await page.evaluate((f) => (window.bathFriend = f), bathFriend);
    for (
      let level = Number(process.env.BATH_FROM ?? 1);
      level <= Number(process.env.BATH_TO ?? 14) && (!only || only === 'bath');
      level++
    ) {
      await launch('splish-splash', level);
      // Without BATH_FRIEND, a friend that took the tub is relaunched away, so BATH_SPECIES checks that species' own parts.
      const wanted = bathFriend ?? null;
      for (let tries = 0; (level >= 3 && level <= 8) || level === 11 || level === 12; tries++) {
        if (await page.evaluate((f) => neo.scene.game.friend === f, wanted)) break;
        if (tries >= 40) throw new Error(`No ${wanted ?? 'pet'} in the tub at level ${level}`);
        await launch('splish-splash', level);
      }
      await page.waitForTimeout(500);
      if (bathFriend && level === 6) {
        // The friend in the tub at phone portrait, before any scrubbing.
        const size = page.viewportSize();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(600);
        await screenshot(`splish-splash-${bathFriend}-phone`);
        await page.setViewportSize(size);
        await page.waitForTimeout(400);
      }
      if (level === 12) {
        // The picture card: one picture per step in the card's order, at least 100 units, and the strip at phone portrait.
        const card = await page.evaluate(() => {
          const g = neo.scene.game;
          return {
            parts: g.pictures.map((p) => p.part),
            asked: g.asked(),
            side: Math.min(...g.pictures.map((p) => p.hitArea.width)),
          };
        });
        assert.deepEqual(card.parts, card.asked, 'picture card order');
        assert.ok(card.parts.length === 3 && card.side >= 100, `picture card: ${JSON.stringify(card)}`);
        const size = page.viewportSize();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(600);
        await screenshot('splish-splash-12-card-phone');
        await page.setViewportSize(size);
        await page.waitForTimeout(400);
      }
      if (level === 13) {
        // Soap, scrub, rinse: the soap bar and the shower, before any scrubbing, at phone portrait.
        const size = page.viewportSize();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(600);
        await screenshot('splish-splash-13-phone');
        await page.setViewportSize(size);
        await page.waitForTimeout(400);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          // Scrubbing before the soap: one miss, nothing comes off.
          const m0 = g.muds[0];
          const p = m0.sprite.getGlobalPosition();
          await kit.drag(kit.line([p.x - 12, p.y], [p.x + 12, p.y], 6), 1, 12);
          if (g.misses !== 1 || g.job !== 'soap' || m0.points.length !== m0.total)
            throw new Error(`Scrub before soap: ${g.misses} ${g.job} ${m0.points.length}/${m0.total}`);
          // The shower before the soap, after the nag gap: the second miss on the job glows the soap as its one hint.
          await kit.sleep(4200);
          kit.tapOn(g.shower);
          await kit.sleep(300);
          if (g.misses !== 2 || g.hints !== 1 || !g.soapGlow.visible || g.finished)
            throw new Error(`Second miss: ${g.misses} ${g.hints} ${g.soapGlow.visible} ${g.finished}`);
          kit.tapOn(g.soap);
          await kit.sleep(300);
          if (g.job !== 'scrub' || g.soapGlow.visible || !g.muds.every((m) => m.puffs.length > 0))
            throw new Error(`Soap: ${g.job} ${g.muds.map((m) => m.puffs.length)}`);
          for (let guard = 0; guard < 40 && g.muds.some((m) => !m.clean); guard++) {
            await scrubMud(g.muds.find((m) => !m.clean));
            await kit.sleep(200);
          }
          await kit.sleep(400);
          // All scrubbed and still waiting: the round ends only with the shower.
          if (g.job !== 'rinse' || g.finished) throw new Error(`After scrubbing: ${g.job} ${g.finished}`);
          kit.tapOn(g.shower);
          await kit.sleep(200);
          if (!g.finished) throw new Error('The shower did not rinse');
        });
      }
      if (level === 14) {
        await page.evaluate(async () => {
          const g = neo.scene.game;
          // Top to bottom: wash from the bottom up on purpose. Each part washed above a clean one drips onto it, never a
          // miss; the second drip lights the highest part still muddy as the round's one hint.
          for (const part of [...g.plan.parts].reverse()) {
            for (const m of g.muds.filter((x) => x.part === part && !x.drip && !x.clean)) await scrubMud(m);
            await kit.sleep(300);
            if (g.drips >= 2) break;
          }
          const top = g.plan.parts.find((p) => g.muds.some((m) => m.part === p && !m.drip && !m.clean));
          const lit = !top || g.muds.some((m) => m.part === top && !m.drip && m.glow.visible);
          if (
            g.drips < 2 ||
            g.misses !== 0 ||
            g.hints !== 1 ||
            !lit ||
            !g.muds.some((m) => m.drip && !m.clean)
          )
            throw new Error(
              `Drips: ${g.drips} drips, ${g.misses} misses, ${g.hints} hints, top ${top} lit ${lit}`,
            );
        });
        // The drips on the washed parts, at phone portrait.
        const size = page.viewportSize();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(600);
        await screenshot('splish-splash-14-drips-phone');
        await page.setViewportSize(size);
        await page.waitForTimeout(400);
      }
      const parts = await page.evaluate(async (level) => {
        const g = neo.scene.game;
        if (g.plan.mode === 'pat') {
          // Pat the bubbles: touches far from the mud still wash the nearest patch.
          for (let guard = 0; guard < 20 && !g.finished; guard++) {
            kit.tap(80, 400);
            await kit.sleep(150);
          }
          if (!g.finished)
            throw new Error(
              'PATSTATE ' + JSON.stringify(g.muds.map((m) => [m.pats, m.clean])) + ' ' + g.partIndex,
            );
        }
        // In first-then levels the "then" part is the wrong one to start with. A two-part species asked for both at once has none.
        const wrongPart =
          g.plan.mode === 'parts' &&
          (g.plan.ordered ? g.asked()[1] : g.plan.parts.find((p) => !g.asked().includes(p)));
        if (g.plan.show) {
          // This one!: the asked part sparkles as it is named (again on the duck's replay), then the sparkle ends by itself.
          await kit.sleep(1800);
          kit.tapOn(g.rubberDuck);
          await kit.sleep(300);
          const shown = () => g.muds.some((m) => !m.clean && g.allowed().includes(m.part) && m.glow.visible);
          if (!shown()) throw new Error('This one!: the asked part did not sparkle');
          await kit.sleep(1800);
          if (shown()) throw new Error('This one!: the sparkle did not end');
        }
        if (level === 4) {
          // A quiet spell lights the asked-for glow for free (before the wrong drag, so its nag gap still covers the scrubbing).
          await kit.sleep(7600);
          const lit = g.muds.some((m) => !m.clean && g.allowed().includes(m.part) && m.glow.visible);
          if (!lit || g.hints !== 0 || g.misses !== 0)
            throw new Error(`Quiet glow: ${lit} ${g.misses} ${g.hints}`);
        }
        if (wrongPart) {
          // A short wiggle in the middle, so it can't reach a neighboring part that is allowed.
          const p = g.muds.find((m) => m.part === wrongPart).sprite.getGlobalPosition();
          await kit.drag(kit.line([p.x - 12, p.y], [p.x + 12, p.y], 6), 1, 12);
          if (g.misses !== (g.plan.show ? 0 : 1))
            throw new Error(`Wrong part: ${g.misses} misses on a ${g.plan.show ? 'shown' : 'counted'} level`);
          if (g.muds.find((m) => m.part === wrongPart).clean) throw new Error('Wrong part got washed');
          const askedGlow = () =>
            g.muds.some((m) => !m.clean && g.allowed().includes(m.part) && m.glow.visible);
          if (level === 3) {
            // A second miss on the same question (after the four-second nag gap) lights the asked-for glow as its one hint.
            await kit.sleep(4200);
            await kit.drag(kit.line([p.x - 12, p.y], [p.x + 12, p.y], 6), 1, 12);
            if (g.misses !== 2 || g.hints !== 1 || !askedGlow())
              throw new Error(`Second miss gave no hint: ${g.misses} ${g.hints} ${askedGlow()}`);
          }
        }
        for (let guard = 0; guard < 40 && !g.finished; guard++) {
          const next =
            g.plan.mode !== 'pat' &&
            g.muds.find((m) => !m.clean && (g.plan.mode === 'free' || g.allowed().includes(m.part)));
          if (next) await scrubMud(next);
          await kit.sleep(200);
        }
        if (g.plan.card && !g.pictures.every((p) => p.tick.visible))
          throw new Error('Picture card: a washed step did not tick');
        return !!wrongPart;
      }, level);
      if ([1, 6, 8, 9, 10, 11, 12, 13, 14].includes(level))
        await screenshot(`splish-splash-${level}${bathFriend ? `-${bathFriend}` : ''}`);
      await finished('splish-splash');
      const r = await page.evaluate(() => {
        const r = kit.store.stats('splish-splash').history.at(-1);
        return [r.misses, r.hints];
      });
      assert.deepEqual(
        r,
        level === 3 || level === 13
          ? [2, 1]
          : level === 14
            ? [0, 1]
            : parts && level !== 10
              ? [1, 0]
              : [0, 0],
        `bath ${level} score (misses, hints): ${JSON.stringify(r)}`,
      );
      log(`Splish Splash ${level}: ${parts ? 'wrong part, ' : ''}every part washed, sticker passed`);
      if (level === 13) {
        // Leaving in the middle of the shower: its waits never resolve on a destroyed scene, so no round is saved and nothing throws.
        await launch('splish-splash', 13);
        const before = await page.evaluate(() => kit.store.stats('splish-splash').history.length);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          g.job = 'rinse';
          for (const m of g.muds) m.clean = true;
          kit.tapOn(g.shower);
          await kit.sleep(350);
          if (!g.finished) throw new Error('No shower to leave');
          neo.go.hub();
        });
        await page.waitForTimeout(3000);
        const after = await page.evaluate(() => kit.store.stats('splish-splash').history.length);
        assert.equal(after, before, 'a round left mid-shower saved nothing');
        log('Splish Splash 13: soap, scrub, rinse in order, left mid-shower with nothing saved');
      }
    }
  }

  return { early };
}
