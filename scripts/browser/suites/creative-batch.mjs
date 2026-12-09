import { selectValue } from '../selection.mjs';
import assert from 'node:assert/strict';

export function createSuite({ page, log, ready, scene, tap, screenshot, launch, finished, next }) {
  async function creativeBatch() {
    const only = process.env.CREATIVE_ONLY;
    if (only !== undefined) selectValue(only, ['stamps', 'kitchen', 'rhythm', 'tangram'], 'CREATIVE_ONLY');
    const score = (id) =>
      page.evaluate((id) => {
        const r = kit.store.stats(id).history.at(-1);
        return [r.misses, r.hints];
      }, id);
    const fromLevel = Number(process.env.FROM_LEVEL || 1);
    const chosenLevels = process.env.STAMP_LEVELS?.split(',').map(Number);
    const stampLevels =
      chosenLevels?.filter((l) => l < 7) ??
      Array.from({ length: Math.max(0, 7 - fromLevel) }, (_, i) => fromLevel + i);
    const stampAt = (level) => !chosenLevels || chosenLevels.includes(level);
    if ((!only || only === 'stamps') && stampAt(8)) {
      // Level 8, Leaf prints (lap): eight quick pats in the mud are all kept, each a print, and the eighth finishes by itself.
      await launch('stamp-studio', 8);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        if (g.makers.length !== 0 || g.finish.visible)
          throw new Error('Leaf prints shows a choice or an early arrow');
        for (let i = 0; i < 8; i++) {
          const p = g.paper.toGlobal({ x: 120 + (i % 4) * 140, y: 130 + Math.floor(i / 4) * 200 });
          kit.tap(p.x, p.y);
          await kit.sleep(i === 7 ? 150 : 60);
          if (i === 0 && !g.finish.visible) throw new Error('No green arrow after the first print');
          if (i === 6 && g.done) throw new Error('Finished before the eighth pat');
        }
        if (g.prints.length !== 8 || !g.done)
          throw new Error(`Leaf prints kept ${g.prints.length} prints, done ${g.done}`);
        if (g.prints.some((p) => p.maker !== 'leaf' || p.node.destroyed))
          throw new Error('A leaf print is missing');
      });
      await screenshot('stamp-studio-8');
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 0], 'leaf prints count no misses or hints');
    }
    if ((!only || only === 'stamps') && stampAt(9)) {
      // Level 9, Two feet (toddler): duck prints, choose the paw, paw prints, the back arrow, then the green arrow; portrait.
      await launch('stamp-studio', 9);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const g = neo.scene.game,
          at = (x, y) => {
            const p = g.paper.toGlobal({ x, y });
            kit.tap(p.x, p.y);
          };
        if (g.makers.length !== 2 || g.chosen !== 'duck')
          throw new Error('Two feet does not start on the duck foot');
        at(150, 130);
        await kit.sleep(700);
        at(330, 150);
        await kit.sleep(700);
        kit.tapOn(g.makers[1]);
        await kit.sleep(700);
        if (g.chosen !== 'paw') throw new Error('The paw button did not choose the paw');
        at(200, 330);
        await kit.sleep(700);
        at(450, 320);
        await kit.sleep(700);
        at(560, 150);
        await kit.sleep(700);
        if (g.prints.map((p) => p.maker).join() !== 'duck,duck,paw,paw,paw')
          throw new Error(`Prints ${g.prints.map((p) => p.maker)}`);
        kit.tapOn(g.undo);
        await kit.sleep(500);
        if (g.prints.length !== 4) throw new Error('The back arrow did not smooth away the latest print');
      });
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(700);
      await page.evaluate(() => {
        const g = neo.scene.game,
          r = g.sheet.getBounds();
        for (const p of g.prints) {
          const b = p.node.getBounds();
          if (
            b.x < r.x - 1 ||
            b.y < r.y - 1 ||
            b.x + b.width > r.x + r.width + 1 ||
            b.y + b.height > r.y + r.height + 1
          )
            throw new Error('A print left the mud in portrait');
        }
      });
      await screenshot('stamp-studio-9-portrait');
      await page.evaluate(() => kit.tapOn(neo.scene.game.finish));
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 0], 'two feet counts no misses or hints');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(10)) {
      // Level 10, Follow the sparkle (lap, toddler): a tap in the glow lands on its centre, a tap anywhere else (the paper
      // or the teal around it) stamps too, the glow moves on either way, and the fifth stamp finishes the picture.
      await launch('stamp-studio', 10);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const { sparklePixel, pixel, SPARKLE } = await import('/src/games/stamp-studio/logic.ts');
        if (g.spots.length !== 5) throw new Error(`${g.spots.length} sparkle spots`);
        if (g.finish.visible || g.undo.visible || g.choices.some((b) => b.visible))
          throw new Error('Follow the sparkle shows an arrow or the stamp button');
        const glowAt = (i) => sparklePixel(g.spots[i], g.width, g.height);
        const tapPaper = async (x, y) => {
          const p = g.paper.toGlobal({ x, y });
          kit.tap(p.x, p.y);
          await kit.sleep(350);
        };
        const onPaper = (i) => pixel(g.stamps[i].data, g.width, g.height);
        const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1;
        for (let i = 0; i < 5; i++) {
          const c = glowAt(i);
          if (!g.glow.visible || !near(g.glow.position, c))
            throw new Error(`Sparkle ${i + 1} is not glowing at its spot`);
          const b = g.glow.getBounds(),
            sheet = g.sheet.getBounds();
          if (b.width < SPARKLE.across * neo.view.scale - 1)
            throw new Error(`The glow is ${b.width} px wide`);
          if (
            b.x < sheet.x ||
            b.y < sheet.y ||
            b.x + b.width > sheet.x + sheet.width ||
            b.y + b.height > sheet.y + sheet.height
          )
            throw new Error(`Sparkle ${i + 1} reaches off the paper`);
          if (i === 1) {
            // Not the sparkle: the middle of the gap to the next spot is 100 or more units from both.
            const next = glowAt(2),
              away = { x: (c.x + next.x) / 2, y: (c.y + next.y) / 2 };
            await tapPaper(away.x, away.y);
            if (g.stamps.length !== 2 || !near(onPaper(1), away))
              throw new Error('A tap away from the sparkle did not stamp where it fell');
          } else if (i === 2) {
            // The teal below the paper: the stamp lands on the paper's bottom edge.
            await tapPaper(g.width / 2, g.height + 60);
            if (g.stamps.length !== 3 || g.stamps[2].data.y !== 1)
              throw new Error('A tap on the teal did not stamp at the nearest place on the paper');
          } else {
            await tapPaper(c.x + 40, c.y - 40);
            if (g.stamps.length !== i + 1 || !near(onPaper(i), c))
              throw new Error(`A tap in sparkle ${i + 1} did not land on its centre`);
          }
          if (i === 3 && g.done) throw new Error('Finished before the fifth stamp');
        }
        if (!g.done || g.glow.visible) throw new Error(`Five stamps: done ${g.done}, glow ${g.glow.visible}`);
      });
      await screenshot('stamp-studio-10');
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 0], 'follow the sparkle counts no misses or hints');
    }
    if ((!only || only === 'stamps') && stampAt(11)) {
      // Level 11, Stamp a duck! (toddler): three animal asks, wrong stamp still prints and names, glow after two misses, then free.
      await launch('stamp-studio', 11);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        if (g.asks.length !== 3 || new Set(g.asks).size !== 3)
          throw new Error(`Expected 3 distinct asks, got ${g.asks}`);
        if (g.asks[0] === g.plan.kinds[0]) throw new Error('First ask matched the preselected stamp');
        if (g.finish.visible) throw new Error('Finish arrow appeared before the three asks');
        const tapPaper = async (x, y) => {
          const p = g.paper.toGlobal({ x, y });
          kit.tap(p.x, p.y);
          await kit.sleep(300);
        };
        // Two wrong presses with the preselected stamp print both and light the asked button glow.
        await tapPaper(140, 140);
        if (g.stamps.length !== 1 || g.misses !== 1 || g.choiceGlow.visible)
          throw new Error(
            `After 1st wrong press: stamps=${g.stamps.length} misses=${g.misses} glow=${g.choiceGlow.visible}`,
          );
        await tapPaper(280, 140);
        if (g.stamps.length !== 2 || g.misses !== 2 || g.hints !== 1 || !g.choiceGlow.visible)
          throw new Error(
            `After 2nd wrong press: stamps=${g.stamps.length} misses=${g.misses} hints=${g.hints} glow=${g.choiceGlow.visible}`,
          );
        const ask0Btn = g.choices[g.plan.kinds.indexOf(g.asks[0])];
        if (Math.hypot(g.choiceGlow.x - ask0Btn.x, g.choiceGlow.y - ask0Btn.y) > 1)
          throw new Error('Button glow is not behind the asked stamp button');
        // Complete all three asks cleanly, then stamp once freely.
        for (let i = 0; i < 3; i++) {
          const btn = g.choices[g.plan.kinds.indexOf(g.asks[i])];
          kit.tapOn(btn);
          await kit.sleep(420);
          await tapPaper(140 + i * 160, 290);
          if (g.choiceGlow.visible) throw new Error(`Glow stayed on after matching ask ${i + 1}`);
        }
        if (!g.finish.visible) throw new Error('Finish arrow did not appear after three asks');
        await tapPaper(440, 150);
      });
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(500);
      await screenshot('stamp-studio-11-portrait');
      await page.evaluate(() => kit.tapOn(neo.scene.game.finish));
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [2, 1], 'stamp a duck records 2 misses and 1 hint');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(12)) {
      // Level 12, Where does it go? (preschool and up): three place words on the Farm; a stamp elsewhere is no miss, the named
      // place glows after a quiet spell, and a place not found by the green arrow counts as one hint.
      await launch('stamp-studio', 12);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const { placeTarget } = await import('/src/games/stamp-studio/logic.ts');
        const g = neo.scene.game;
        if (g.invites.length !== 3 || new Set(g.invites.map((i) => i.word)).size !== 3)
          throw new Error(`Expected three distinct place words, got ${JSON.stringify(g.invites)}`);
        if (g.scene !== 'farm') throw new Error(`Level 12 is on ${g.scene}, not the farm`);
        const tapAt = async (word) => {
          const t = placeTarget(word, g.width, g.height);
          const p = g.paper.toGlobal(t);
          kit.tap(p.x, p.y);
          await kit.sleep(350);
        };
        // A stamp in another place is part of the picture: no miss, the invitation stays open.
        const other = ['sky', 'grass', 'water'].find((w) => w !== g.invites[0].word);
        await tapAt(other);
        if (g.stamps.length !== 1 || g.inviteIndex !== 0 || g.misses !== 0)
          throw new Error(
            `Off-place stamp: stamps=${g.stamps.length} met=${g.inviteIndex} misses=${g.misses}`,
          );
        if (!g.finish.visible) throw new Error('The green arrow is hidden while invitations are open');
        // A quiet spell lights the named place (not a hint).
        g.idleTime = 12.5;
        await kit.sleep(200);
        if (!g.placeGlow.visible || g.hints !== 0)
          throw new Error('No idle glow of the named place, or it counted');
        for (let i = 0; i < 2; i++) {
          kit.tapOn(g.choices[g.activeKinds.indexOf(g.invites[i].kind)]);
          await kit.sleep(400);
          await tapAt(g.invites[i].word);
          if (g.inviteIndex !== i + 1) throw new Error(`Invitation ${i + 1} (${g.invites[i].word}) not met`);
          if (g.placeGlow.visible) throw new Error('The place glow stayed on after a stamp');
        }
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await screenshot('stamp-studio-12-portrait');
      await page.evaluate(() => kit.tapOn(neo.scene.game.finish));
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 1], 'one place not found counts one hint, no misses');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(13)) {
      // Level 13, Next to, between, above (pre-K and up): two animals printed on plain paper and three spoken relations; a
      // stamp elsewhere is no miss, the relation's zone glows after a quiet spell, and one not met by the arrow is one hint.
      await launch('stamp-studio', 13);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const { anchorPixel, meetsRelation, relationTarget } =
          await import('/src/games/stamp-studio/logic.ts');
        const g = neo.scene.game;
        if (g.invites.length !== 3 || g.anchors.length !== 2 || g.anchorMarks.length !== 2)
          throw new Error(
            `Expected two animals and three relations, got ${JSON.stringify([g.anchors, g.invites])}`,
          );
        if (g.scene) throw new Error(`Level 13 is on ${g.scene}, not plain paper`);
        const pts = () => g.anchors.map((a) => anchorPixel(a, g.width, g.height));
        const tapAt = async (t) => {
          const p = g.paper.toGlobal(t);
          kit.tap(p.x, p.y);
          await kit.sleep(350);
        };
        // A stamp far from what the first relation asks is part of the picture: no miss, the invitation stays open.
        const corner = { x: 80, y: 80 };
        if (meetsRelation(g.invites[0].relation, corner.x, corner.y, pts()))
          throw new Error('The corner unexpectedly meets the first relation');
        await tapAt(corner);
        if (g.stamps.length !== 1 || g.inviteIndex !== 0 || g.misses !== 0)
          throw new Error(
            `Off-relation stamp: stamps=${g.stamps.length} met=${g.inviteIndex} misses=${g.misses}`,
          );
        if (!g.finish.visible) throw new Error('The green arrow is hidden while invitations are open');
        // A tap on a printed animal stamps on the paper there; the animal itself never moves or goes away.
        const before = JSON.stringify(g.anchorMarks.map((m) => m.data));
        await tapAt(pts()[0]);
        kit.tapOn(g.undo);
        await kit.sleep(300);
        if (g.stamps.length !== 1 || JSON.stringify(g.anchorMarks.map((m) => m.data)) !== before)
          throw new Error('Pressing on an animal or undoing moved or removed a printed animal');
        g.idleTime = 12.5;
        await kit.sleep(200);
        if (!g.placeGlow.visible || g.hints !== 0)
          throw new Error('No idle glow of the relation, or it counted');
        for (let i = 0; i < 2; i++) {
          kit.tapOn(g.choices[g.activeKinds.indexOf(g.invites[i].kind)]);
          await kit.sleep(400);
          await tapAt(relationTarget(g.invites[i].relation, pts()));
          if (g.inviteIndex !== i + 1)
            throw new Error(`Invitation ${i + 1} (${JSON.stringify(g.invites[i].relation)}) not met`);
          if (g.placeGlow.visible) throw new Error('The relation glow stayed on after a stamp');
        }
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await screenshot('stamp-studio-13-portrait');
      // Each relation's glow at phone portrait, kept on the paper, then the round as it was.
      for (let i = 0; i < 3; i++) {
        await page.evaluate((i) => {
          const g = neo.scene.game;
          g.inviteIndex = i;
          g.drawPlaceGlow();
          g.idleTime = 12.5;
        }, i);
        await page.waitForTimeout(250);
        await screenshot(`stamp-studio-13-glow-${i}`);
      }
      await page.evaluate(() => {
        const g = neo.scene.game;
        g.inviteIndex = 2;
        g.drawPlaceGlow();
        g.idleTime = 0;
      });
      const kept = await page.evaluate(async () => {
        const g = neo.scene.game;
        kit.tapOn(g.finish);
        await kit.sleep(100);
        return g.wake?.creation.stamps.length ?? -1;
      });
      assert.equal(kept, 5, 'the kept picture holds the two animals and her three stamps');
      await finished('stamp-studio');
      assert.deepEqual(
        await score('stamp-studio'),
        [0, 1],
        'one relation not met counts one hint, no misses',
      );
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(14)) {
      // Level 14, Make a pattern (pre-K and up): a row of six slots across the top; any press fills the nearest empty slot,
      // undo frees it, the next slot glows after a quiet spell, and a full row (pattern or her own) counts nothing.
      await launch('stamp-studio', 14);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await page.evaluate(async () => {
        const { patternNext, slotPixel, unitOf } = await import('/src/games/stamp-studio/logic.ts');
        const g = neo.scene.game;
        const open = () => g.strip().filter((s) => !s).length;
        if (g.strip().length !== 6 || g.scene) throw new Error(`Expected a six-slot row on plain paper`);
        const printed = 6 - open();
        if (printed !== g.anchorMarks.length) throw new Error('The printed start is not in the row');
        const tapPaper = async (x, y) => {
          const p = g.paper.toGlobal({ x, y });
          kit.tap(p.x, p.y);
          await kit.sleep(350);
        };
        // A press low on the paper still fills a top slot; undo frees it again, and the printed start stays.
        await tapPaper(g.width / 2, g.height - 90);
        if (open() !== 6 - printed - 1 || g.stamps[0].slot === undefined)
          throw new Error(`A press did not fill a slot: open=${open()}`);
        kit.tapOn(g.undo);
        await kit.sleep(300);
        kit.tapOn(g.undo);
        await kit.sleep(300);
        if (open() !== 6 - printed || g.anchorMarks.length !== printed)
          throw new Error('Undo did not free the slot, or removed the printed start');
        g.idleTime = 12.5;
        await kit.sleep(200);
        if (!g.placeGlow.visible || g.hints !== 0)
          throw new Error('No idle glow of the next slot, or it counted');
        // Fill the row as the round's unit goes on, choosing each stamp by its button and pressing at the slot.
        for (let next; (next = patternNext(g.strip(), g.pattern.start, g.plan.kinds, g.color));) {
          kit.tapOn(g.choices[g.activeKinds.indexOf(next.item.kind)]);
          await kit.sleep(300);
          await tapPaper(slotPixel(next.slot, g.width).x, slotPixel(next.slot, g.width).y);
        }
        if (open() !== 0 || !unitOf(g.strip()))
          throw new Error(`The row is not a pattern: ${JSON.stringify(g.strip())}`);
      });
      await screenshot('stamp-studio-14-portrait');
      await page.evaluate(() => kit.tapOn(neo.scene.game.finish));
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 0], 'a full row counts no miss and no hint');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(15)) {
      // Level 15, Butterfly paper (school): a fold down the middle; each press prints twice, mirrored, a press on the fold
      // once, undo takes both copies, and the kept picture remembers which are mirrored.
      await launch('stamp-studio', 15);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const tapPaper = async (fx, fy) => {
          const p = g.paper.toGlobal({ x: 70 + fx * (g.width - 140), y: 70 + fy * (g.height - 140) });
          kit.tap(p.x, p.y);
          await kit.sleep(350);
        };
        await tapPaper(0.2, 0.3);
        const [a, b] = g.stamps;
        if (g.stamps.length !== 2 || !b.data.flip || Math.abs(a.data.x + b.data.x - 1) > 1e-6)
          throw new Error(
            `A press did not print a mirrored pair: ${JSON.stringify(g.stamps.map((s) => s.data))}`,
          );
        await tapPaper(0.51, 0.85);
        if (g.stamps.length !== 3 || g.stamps[2].data.x !== 0.5)
          throw new Error('A press on the fold did not print once');
        // Round buttons ignore a second press within 400 ms.
        kit.tapOn(g.undo);
        await kit.sleep(500);
        const afterOne = g.stamps.length;
        kit.tapOn(g.undo);
        await kit.sleep(500);
        if (g.stamps.length !== 0)
          throw new Error(`Undo did not take the pair: ${afterOne} then ${g.stamps.length}`);
        // A small butterfly: a wing pair, a body on the fold, a lower pair in another color.
        kit.tapOn(g.choices[g.activeKinds.indexOf('butterfly')]);
        await kit.sleep(300);
        await tapPaper(0.3, 0.35);
        await tapPaper(0.5, 0.45);
        kit.tapOn(g.colors[1]);
        await kit.sleep(300);
        kit.tapOn(g.choices[g.activeKinds.indexOf('flower')]);
        await kit.sleep(300);
        await tapPaper(0.25, 0.65);
        if (g.stamps.length !== 5) throw new Error(`Expected five stamps, got ${g.stamps.length}`);
      });
      await screenshot('stamp-studio-15-portrait');
      await page.evaluate(() => kit.tapOn(neo.scene.game.finish));
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 0], 'Butterfly paper counts no miss and no hint');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(16)) {
      // Level 16, Wrapping paper (school): a 2 by 2 tile in the top-left corner repeated 3 by 2 across the sheet;
      // taps outside the tile print nothing, undo removes all six copies of a cell, and all four cells fill 24.
      await launch('stamp-studio', 16);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      await page.evaluate(async () => {
        const { tileCellPixel } = await import('/src/games/stamp-studio/logic.ts');
        const g = neo.scene.game;
        const tapCell = async (col, row) => {
          const p = g.paper.toGlobal(tileCellPixel(col, row, g.width, g.height));
          kit.tap(p.x, p.y);
          await kit.sleep(350);
        };
        await tapCell(2, 0);
        if (g.stamps.length !== 0)
          throw new Error(`Tapping outside the 2 by 2 tile printed ${g.stamps.length} stamps`);
        await tapCell(0, 0);
        if (g.stamps.length !== 6) throw new Error(`Expected 6 copies for one cell, got ${g.stamps.length}`);
        kit.tapOn(g.undo);
        await kit.sleep(500);
        if (g.stamps.length !== 0) throw new Error(`Undo did not remove all 6 copies: ${g.stamps.length}`);
        const picks = [
          { col: 0, row: 0, kind: 'star', color: 0 },
          { col: 1, row: 0, kind: 'flower', color: 2 },
          { col: 0, row: 1, kind: 'fish', color: 4 },
          { col: 1, row: 1, kind: 'cat', color: 6 },
        ];
        for (const pick of picks) {
          kit.tapOn(g.choices[g.activeKinds.indexOf(pick.kind)]);
          await kit.sleep(250);
          kit.tapOn(g.colors[pick.color]);
          await kit.sleep(250);
          await tapCell(pick.col, pick.row);
        }
        if (g.stamps.length !== 24) throw new Error(`Expected 24 stamps, got ${g.stamps.length}`);
      });
      await screenshot('stamp-studio-16-portrait');
      await page.evaluate(() => kit.tapOn(neo.scene.game.finish));
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [0, 0], 'Wrapping paper counts no miss and no hint');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(17)) {
      // Level 17, Which foot made this print? (preschool), upright phone: a first-try match, then on the second print one
      // wrong maker (its print stays beside), the same wrong maker again (free), a second wrong maker (the glow and one hint),
      // the match, and the last two prints: 2 misses and 1 hint.
      await launch('stamp-studio', 17);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(700);
      await page.evaluate(async () => {
        const g = neo.scene.game,
          st = g.state,
          button = (m) => g.makers[g.plan.makers.indexOf(m)];
        if (g.makers.length !== 3 || !g.waiting)
          throw new Error('Which foot does not start with a waiting print');
        kit.tapOn(button(st.answers[0]));
        await kit.sleep(300);
        if (st.at !== 1 || st.tally.misses !== 0)
          throw new Error(`First-try match did not count: at ${st.at}`);
        await kit.sleep(1700);
        if (!g.waiting || g.busy) throw new Error('The second print did not come');
        const want = st.answers[1],
          wrong = g.plan.makers.filter((m) => m !== want);
        kit.tapOn(button(wrong[0]));
        await kit.sleep(700);
        if (st.tally.misses !== 1 || st.showing !== wrong[0] || !g.compare)
          throw new Error('A wrong maker did not leave its print beside the waiting one');
        kit.tapOn(button(wrong[0]));
        await kit.sleep(700);
        if (st.tally.misses !== 1) throw new Error('Tapping the showing wrong maker again counted a miss');
        kit.tapOn(button(wrong[1]));
        await kit.sleep(700);
        if (st.tally.misses !== 2 || st.tally.hints !== 1 || g.glowing !== want)
          throw new Error(`The second miss did not glow ${want}: ${g.glowing}`);
      });
      await screenshot('stamp-studio-17-portrait');
      await page.evaluate(async () => {
        const g = neo.scene.game,
          st = g.state,
          button = (m) => g.makers[g.plan.makers.indexOf(m)];
        for (let i = 1; i < 4; i++) {
          kit.tapOn(button(st.answers[i]));
          await kit.sleep(i < 3 ? 2000 : 300);
          if (i === 1 && g.glowing) throw new Error('The glow stayed after the match');
        }
        if (!st.done) throw new Error('The fourth match did not end the round');
      });
      await finished('stamp-studio');
      assert.deepEqual(await score('stamp-studio'), [2, 1], 'Which foot counts two misses and one hint');
      await page.setViewportSize({ width: 1024, height: 768 });
    }
    if ((!only || only === 'stamps') && stampAt(7)) {
      // Level 7, Pat the paper (lap): eight quick pats are all kept and the eighth finishes the picture by itself.
      // The teal around the paper presses too, at the nearest place on it, and no star button or arrow is shown.
      await launch('stamp-studio', 7);
      await page.evaluate(() => {
        if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
      });
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const off = [
          [g.width / 2, g.height + 70],
          [g.width + 40, g.height / 2],
        ];
        for (let i = 0; i < 8; i++) {
          const p = g.paper.toGlobal(
            i < off.length
              ? { x: off[i][0], y: off[i][1] }
              : { x: 80 + (i % 4) * 150, y: 120 + Math.floor(i / 4) * 200 },
          );
          kit.tap(p.x, p.y);
          await kit.sleep(i === 7 ? 150 : 60);
          if (i < off.length && g.stamps.length !== i + 1)
            throw new Error(`A pat off the paper (${off[i]}) pressed no star`);
          if (i === 0) {
            const s = g.stamps[0].data;
            if (s.y !== 1) throw new Error(`A pat below the paper landed at y ${s.y}, not its bottom edge`);
            if (g.finish.visible || g.undo.visible || g.choices.some((b) => b.visible))
              throw new Error('Pat the paper shows an arrow or the star button');
          }
          if (i === 6) {
            if (g.done) throw new Error('Finished before the eighth pat');
          }
        }
        if (g.stamps.length !== 8 || !g.done)
          throw new Error(`Pat the paper kept ${g.stamps.length} pats, done ${g.done}`);
      });
      await screenshot('stamp-studio-7');
      await page
        .waitForFunction(() => neo.scene.finished || neo.scene.celebrating || !neo.scene.game, null, {
          timeout: 8000,
        })
        .catch(() => {});
    }
    if (!only || only === 'stamps')
      for (const level of stampLevels) {
        await launch('stamp-studio', level);
        // The youngest-band co-play tip temporarily covers the color row; dismiss it before testing choices.
        await page.evaluate(() => {
          if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
        });
        await page.waitForTimeout(500);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const say = g.ctx.say;
          g.choiceSpeech = [];
          g.counts = [];
          g.ctx.say = (line, vars) => {
            if (line === 'stamp.kind') g.choiceSpeech.push(vars.kind);
            if (line === 'stamp.count') g.counts.push(vars.n);
            return say(line, vars);
          };
          for (let i = 0; i < 3; i++) {
            kit.tapOn(g.choices[i % g.choices.length]);
            await kit.sleep(420);
            if (g.colors.length) {
              kit.tapOn(g.colors[i % g.colors.length]);
              await kit.sleep(420);
            }
            const p = g.paper.toGlobal({ x: 120 + i * 180, y: 130 + (i % 2) * 170 });
            kit.tap(p.x, p.y);
            await kit.sleep(180);
          }
          if (g.stamps.length !== 3) throw new Error(`Only ${g.stamps.length} stamps`);
          // Counting aloud (levels 1–3, dive slice 3): one number per stamp on the paper.
          if (JSON.stringify(g.counts) !== JSON.stringify(g.plan.count ? ['One', 'Two', 'Three'] : []))
            throw new Error(`Level ${g.ctx.level} counted ${JSON.stringify(g.counts)}`);
          const { STAMP_NAMES, STAMP_COLORS } = await import('/src/games/stamp-studio/logic.ts');
          const expectedNames = [
            ...new Set(
              Array.from({ length: 3 }, (_, i) => STAMP_NAMES[g.plan.kinds[i % g.plan.kinds.length]]),
            ),
          ];
          kit.tapOn(g.choices[0]);
          await kit.sleep(420);
          kit.tapOn(g.choices[0]);
          await kit.sleep(420);
          if (JSON.stringify(g.choiceSpeech) !== JSON.stringify(expectedNames))
            throw new Error('Stamp names repeat or use raw ids');
          if (
            !g.stamps.every(
              (s, i) => s.data.color === (g.plan.color ? STAMP_COLORS[i % STAMP_COLORS.length] : g.color),
            )
          )
            throw new Error('Chosen stamp colors did not reach the paper');
          if (g.plan.move) {
            const s = g.stamps[0],
              p = g.paper.toGlobal({ x: 180, y: 300 + 40 });
            await kit.dragTo(s.node, p, 16);
            await kit.sleep(450);
          }
          if (g.plan.transform) {
            kit.tapOn(g.turn);
            await kit.sleep(450);
            // The size button cycles middle, big, small, middle; it is left on big.
            const sizes = [];
            for (let i = 0; i < 4; i++) {
              kit.tapOn(g.grow);
              await kit.sleep(450);
              sizes.push(g.stamps[0].data.size);
            }
            if (JSON.stringify(sizes) !== '[1.5,0.7,1,1.5]') throw new Error(`Size button gave ${sizes}`);
          }
          // Play the picture (levels 3–6): every stamp sounds once, left to right; nothing is scored.
          if (!!g.plan.play !== g.play.visible)
            throw new Error(`Play button shown ${g.play.visible} at a level with play ${g.plan.play}`);
          if (g.plan.play) {
            kit.tapOn(g.play);
            await kit.until(() => g.played.length === g.stamps.length, 4000);
            await kit.sleep(600);
            const xs = g.played.map((s) => s.x);
            if (g.played.length !== g.stamps.length || xs.some((x, i) => i && x < xs[i - 1]))
              throw new Error(`Play visited ${JSON.stringify(xs)}`);
            if (g.done) throw new Error('Playing the picture finished it');
          }
        });
        if (level === 4) {
          const before = await page.evaluate(() => neo.scene.game.stamps.map((s) => ({ ...s.data })));
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          assert.deepEqual(
            await page.evaluate(() => neo.scene.game.stamps.map((s) => ({ ...s.data }))),
            before,
            'stamp placement survives resize',
          );
        }
        if (level >= 3)
          await page.evaluate(async () => {
            const g = neo.scene.game,
              removed = g.stamps[0];
            const survivors = g.stamps.slice(1).map((s) => ({ ...s.data }));
            kit.tapOn(g.bin);
            await kit.sleep(450); // The preceding drag selected the first stamp.
            if (g.stamps.length !== 2 || !removed.node.destroyed || removed.drag.dragging)
              throw new Error('Bin left a stamp or drag behind');
            if (JSON.stringify(g.stamps.map((s) => s.data)) !== JSON.stringify(survivors))
              throw new Error('Bin removed the latest instead of the selected stamp');
            const next = g.stamps[0],
              p = g.paper.toGlobal({ x: 240, y: 300 + 40 });
            await kit.dragTo(next.node, p, 16);
            await kit.sleep(450);
            if (next.drag.dragging) throw new Error('Drag remained stuck after bin removal');
            const at = g.paper.toGlobal({ x: 100, y: 130 });
            kit.tap(at.x, at.y);
            await kit.sleep(180);
            if (g.stamps.length !== 3) throw new Error('Bin did not leave paper editable');
          });
        await screenshot(`stamp-studio-${level}`);
        await tap('neo.scene.game.undo');
        assert.equal(await page.evaluate(() => neo.scene.game.stamps.length), 2);
        await page.waitForTimeout(450); // Undo's cooldown must expire before the late-edit regression.
        const frozen = await page.evaluate(async () => {
          const g = neo.scene.game,
            before = g.stamps.map((s) => ({ ...s.data }));
          const canvas = document.querySelector('canvas');
          const send = (type, p) =>
            canvas.dispatchEvent(
              new PointerEvent(type, {
                clientX: p.x,
                clientY: p.y,
                pointerId: 2,
                pointerType: 'touch',
                bubbles: true,
                buttons: type === 'pointerup' ? 0 : 1,
              }),
            );
          const held = g.stamps[0],
            start = held.node.getGlobalPosition();
          if (g.plan.move) {
            send('pointerdown', start);
            await kit.sleep(100);
          }
          kit.tapOn(g.finish);
          if (!g.done) throw new Error('Finish did not freeze the picture');
          kit.tapOn(g.undo);
          kit.tapOn(g.turn);
          kit.tapOn(g.grow);
          kit.tapOn(g.bin);
          if (g.plan.move) {
            send('pointermove', { x: start.x + 90, y: start.y + 60 });
            send('pointerup', { x: start.x + 90, y: start.y + 60 });
            if (held.drag.dragging) throw new Error('Finish left a held stamp dragging');
          }
          if (JSON.stringify(g.stamps.map((s) => s.data)) !== JSON.stringify(before))
            throw new Error('A late edit changed the finished picture');
          if (g.stamps.some((s) => s.drag && s.drag.enabled))
            throw new Error('Finished stamps remain draggable');
          return before;
        });
        await finished('stamp-studio');
        // The wake-up: every finished stamp bounced once, in the order it was placed, before the round ended.
        assert.deepEqual(
          await page.evaluate(() => neo.scene.game.woken),
          frozen,
          'the wake-up visits each stamp in order',
        );
        assert.deepEqual(await score('stamp-studio'), [0, 0]);
        await page.waitForFunction(() => !!neo.scene.after?.keep, null, { timeout: 25000 });
        await page.waitForTimeout(800);
        await tap('neo.scene.after.keep');
        assert.deepEqual(
          await page.evaluate(() => kit.store.data.creations.picture.current.stamps),
          frozen,
          'the kept picture is exactly the picture finished before late edits',
        );
        if (level <= 2) {
          await launch('stamp-studio', level);
          await page.evaluate(async () => {
            const g = neo.scene.game;
            for (let i = 0; i < 24; i++) {
              kit.tapOn(g.paper.children[0], 180 + (i % 3) * 100, 150);
              await kit.sleep(180);
              if (i === 3 && g.finish.rotation !== 0) throw new Error('Arrow nudged before five stamps');
              if (i === 4 && Math.abs(g.finish.rotation) < 0.001)
                throw new Error('Arrow did not nudge after five stamps');
              if (i < 23 && g.done) throw new Error('Paper ended below its limit');
            }
            if (!g.done || g.stamps.length !== 24) throw new Error('Full early paper did not finish itself');
            kit.tapOn(g.undo);
            kit.tapOn(g.finish);
            if (g.stamps.length !== 24) throw new Error('Auto-finished paper changed');
          });
          await finished('stamp-studio');
          assert.deepEqual(await score('stamp-studio'), [0, 0]);
        }
        if (level === 4) {
          // Sets button & Farm set (dive slice 6): switch sets, mix stamps, keep last backdrop, verify landscape & portrait.
          await page.setViewportSize({ width: 1024, height: 768 });
          await launch('stamp-studio', 4);
          await page.evaluate(() => {
            if (neo.scene.tip) kit.tapOn(neo.scene.tip, 0, 40);
          });
          await page.waitForTimeout(500);
          await page.evaluate(async () => {
            const g = neo.scene.game;
            const p0 = g.paper.toGlobal({ x: 180, y: 180 });
            kit.tap(p0.x, p0.y);
            await kit.sleep(200);
            if (!g.setsButton.visible || g.setsOpen) throw new Error('Sets button missing or open early');
            kit.tapOn(g.setsButton);
            await kit.sleep(450);
            if (!g.setsOpen || !g.setButtons[2].visible) throw new Error('Sets row did not open');
            kit.tapOn(g.setButtons[2]); // Farm
            await kit.sleep(450);
            if (g.setsOpen || g.choices.length !== 6) throw new Error('Farm set did not apply');
            kit.tapOn(g.choices[1]); // Cow
            await kit.sleep(450);
            const p1 = g.paper.toGlobal({ x: 360, y: 260 });
            kit.tap(p1.x, p1.y);
            await kit.sleep(200);
            kit.tapOn(g.choices[5]); // Barn
            await kit.sleep(450);
            const p2 = g.paper.toGlobal({ x: 240, y: 160 });
            kit.tap(p2.x, p2.y);
            await kit.sleep(200);
            if (g.stamps.length !== 3) throw new Error('Mixed set picture did not keep earlier stamp');
          });
          await screenshot('stamp-studio-4-farm');
          // Garden, Space, Picnic then Town (indexes 3-6): their stamps join the same picture, the backdrop follows the last set.
          for (const [setIndex, stampIndex, name] of [
            [3, 1, 'garden'],
            [4, 1, 'space'],
            [5, 0, 'picnic'],
            [6, 3, 'town'],
          ]) {
            await page.evaluate(
              async ([si, ci, nx]) => {
                const g = neo.scene.game;
                kit.tapOn(g.setsButton);
                await kit.sleep(450);
                kit.tapOn(g.setButtons[si]);
                await kit.sleep(450);
                kit.tapOn(g.choices[ci]);
                await kit.sleep(450);
                const p = g.paper.toGlobal({ x: 420 + nx * 70, y: 200 });
                kit.tap(p.x, p.y);
                await kit.sleep(200);
              },
              [setIndex, stampIndex, setIndex - 3],
            );
            await screenshot(`stamp-studio-4-${name}`);
          }
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          await page.evaluate(async () => {
            const g = neo.scene.game;
            kit.tapOn(g.setsButton);
            await kit.sleep(450);
            if (!g.setsOpen) throw new Error('Sets row did not open in portrait');
          });
          await screenshot('stamp-studio-4-farm-portrait');
          await page.evaluate(async () => {
            const g = neo.scene.game;
            kit.tapOn(g.setsButton);
            await kit.sleep(450);
            kit.tapOn(g.finish);
          });
          await finished('stamp-studio');
          await page.waitForFunction(() => !!neo.scene.after?.keep, null, { timeout: 25000 });
          await page.waitForTimeout(800);
          await tap('neo.scene.after.keep');
          const saved = await page.evaluate(() => kit.store.data.creations.picture.current);
          assert.equal(saved.scene, 'town', 'kept picture remembers the last set chosen (Town)');
          assert.deepEqual(
            saved.stamps.map((s) => s.kind),
            ['star', 'cow', 'barn', 'butterfly', 'moon', 'apple', 'bike'],
            'kept picture preserves mixed stamps from Plain, Farm, Garden, Space, Picnic and Town',
          );
        }
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          `Stamp Studio ${level}: creative choices, arrangement, undo, late editing/held-drag guards, frozen kept picture, saved round and sticker passed`,
        );
      }
    // `KITCHEN_LEVELS=13` (or 14, or 15) plays just that level.
    const kitchenLevels = process.env.KITCHEN_LEVELS
      ? process.env.KITCHEN_LEVELS.split(',').map(Number)
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].filter((l) => l >= fromLevel);
    if (!only || only === 'kitchen')
      for (const level of kitchenLevels) {
        await launch('pet-kitchen', level);
        if (
          level === 4 ||
          level === 6 ||
          level === 10 ||
          level === 11 ||
          level === 13 ||
          level === 14 ||
          level === 15
        ) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
        }
        await screenshot(`pet-kitchen-${level}-start`);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          if (g.plan.mode === 'deal' && g.lapDeal) {
            // Level 10 at lap: one piece on the tray at a time, and a touch anywhere on the counter deals it to the
            // plate with fewer; the next piece comes only after it. A touch while the friends eat only munches.
            const shown = () => g.pieces.filter((p) => p.plate < 0 && p.node.visible).length;
            if (shown() !== 1) throw new Error(`Kitchen lap tray shows ${shown()}`);
            const n = g.pieces.length;
            for (let i = 0; i < n; i++) {
              if (i === 1) kit.tapOn(g.pieces.find((p) => p.plate < 0).node);
              else kit.tap(i % 2 ? neo.view.w - 60 : 60, neo.view.h * 0.3);
              await kit.sleep(450);
              const dealt = g.pieces.filter((p) => p.plate >= 0).length;
              if (dealt !== i + 1) throw new Error(`Kitchen lap touch ${i + 1} dealt ${dealt}`);
              if (i < n - 1 && shown() !== 1)
                throw new Error(`Kitchen lap tray shows ${shown()} after ${i + 1}`);
            }
            const counts = g.counts();
            if (counts[0] !== counts[1]) throw new Error(`Kitchen lap plates ${counts}`);
            kit.tap(neo.view.w / 2, neo.view.h * 0.3);
            await kit.sleep(150);
            if (!g.done || g.misses !== 0 || g.hints !== 0)
              throw new Error(`Kitchen lap deal ${g.done}/${g.misses}/${g.hints}`);
          } else if (g.plan.mode === 'deal') {
            // Level 10: a touch off every piece wiggles one (free), then each tap deals a piece to the plate with fewer.
            kit.tap(40, neo.view.h * 0.2);
            await kit.sleep(300);
            for (const p of g.pieces) {
              kit.tapOn(p.node);
              await kit.sleep(450);
            }
            if (!g.done || g.misses !== 0 || g.hints !== 0)
              throw new Error(`Kitchen deal ${g.done}/${g.misses}/${g.hints}`);
          } else if (g.plan.mode === 'share' && g.ctx.level === 11) {
            // Level 11: the lopsided cut served one piece each is a miss shown as an overlay; the second miss glows the round arrow.
            const bad = g.cutKinds.findIndex((k) => k.lopsided);
            kit.tapOn(g.cuts[bad]);
            await kit.sleep(450);
            for (let i = 0; i < 2; i++) {
              const p = g.plates[i].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
            kit.tapOn(g.serve);
            await kit.sleep(900);
            if (g.misses !== 1 || !g.overlaying)
              throw new Error(`Kitchen 11 overlay ${g.misses}/${g.overlaying}`);
            await kit.sleep(2400);
            if (g.overlaying) throw new Error('Kitchen 11 overlay did not end');
            kit.tapOn(g.serve);
            await kit.sleep(2800);
            if (g.misses !== 2 || g.hints !== 1) throw new Error(`Kitchen 11 hint ${g.misses}/${g.hints}`);
            kit.tapOn(g.recut);
            await kit.sleep(500);
            kit.tapOn(g.cuts[g.cutKinds.findIndex((k) => !k.lopsided)]);
            await kit.sleep(500);
            for (let i = 0; i < 2; i++) {
              const p = g.plates[i].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
          } else if (g.compare) {
            // Level 13: halves served is a miss (the round arrow fixes it); quarters to each ask, serve, then one wrong
            // "more" overlays the two servings before the right plate finishes.
            if (g.bubbles.length !== 2 || !g.plates.every((p) => p.visible))
              throw new Error('Kitchen 13 did not start with two bubbles over two friends');
            kit.tapOn(g.cuts[g.cutKinds.findIndex((k) => k.parts === 2)]);
            await kit.sleep(450);
            kit.tapOn(g.serve);
            await kit.sleep(600);
            if (g.misses !== 1 || g.hints !== 0) throw new Error(`Kitchen 13 halves ${g.misses}/${g.hints}`);
            kit.tapOn(g.recut);
            await kit.sleep(500);
            kit.tapOn(g.cuts[g.cutKinds.findIndex((k) => k.parts === 4)]);
            await kit.sleep(500);
            const need = g.pair.map((r) => (4 * r.numerator) / r.denominator);
            let next = 0;
            for (let i = 0; i < 2; i++)
              for (let n = 0; n < need[i]; n++) {
                const p = g.plates[i].getGlobalPosition();
                await kit.dragTo(g.pieces[next++].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
                await kit.sleep(220);
              }
            kit.tapOn(g.serve);
            await kit.sleep(600);
            if (!g.asking || g.serve.visible || g.recut.visible)
              throw new Error('Kitchen 13 did not ask who has more');
            const more = need[0] > need[1] ? 0 : 1;
            kit.tapOn(g.plates[1 - more]);
            await kit.sleep(700);
            if (g.misses !== 2 || g.hints !== 0 || !g.overlaying)
              throw new Error(`Kitchen 13 wrong more ${g.misses}/${g.hints}/${g.overlaying}`);
            await kit.sleep(1500);
            if (g.overlaying) throw new Error('Kitchen 13 overlay did not end');
            kit.tapOn(g.plates[more]);
            await kit.sleep(900);
            if (!g.done) throw new Error('Kitchen 13 right plate did not finish');
          } else if (g.plan.mode === 'cup') {
            // Level 15: one half served is short (a miss, twice: the half scoop glows); three halves go past the cup line, a
            // fourth scoop past the brim is not poured, and the back arrow takes scoops out (never a miss); then a half and
            // two quarters fill the cup.
            if (g.ingredients.length !== 2 || !g.undo.visible || g.plates.length || g.cuts.length)
              throw new Error('Kitchen 15 did not start with two scoops, the back arrow and no plates');
            kit.tapOn(g.ingredients[0]);
            await kit.sleep(450);
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.serve);
              await kit.sleep(600);
            }
            if (g.misses !== 2 || g.hints !== 1 || g.glow.getLocalBounds().width === 0)
              throw new Error(`Kitchen 15 short ${g.misses}/${g.hints}`);
            const glowX = g.glow.getLocalBounds().x + g.glow.getLocalBounds().width / 2;
            if (Math.abs(glowX - g.ingredients[0].x) > 2)
              throw new Error('Kitchen 15 glow is not on the half scoop');
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.ingredients[0]);
              await kit.sleep(450);
            }
            kit.tapOn(g.ingredients[1]);
            await kit.sleep(450);
            if (g.pours.length !== 3)
              throw new Error(`Kitchen 15 poured past the brim: ${g.pours.join(',')}`);
            const over = g.glow.getLocalBounds();
            if (Math.abs(over.x + over.width / 2 - g.undo.x) > 2)
              throw new Error('Kitchen 15 glow is not on the back arrow when over');
            kit.tapOn(g.undo);
            await kit.sleep(450);
            kit.tapOn(g.undo);
            await kit.sleep(450);
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.ingredients[1]);
              await kit.sleep(450);
            }
            if (g.pours.join(',') !== 'half,quarter,quarter' || g.misses !== 2)
              throw new Error(`Kitchen 15 pours ${g.pours.join(',')}/${g.misses}`);
          } else if (g.plan.mode === 'share' && g.ctx.level === 14) {
            // Level 14: one sandwich cut down and served one half each is a miss while the other is whole (the second miss
            // glows the across picture); then the across cut, a wide half to each friend, and the overlay before the meal.
            if (g.cuts.length !== 2 || !g.plates.every((p) => p.visible) || g.food.children.length !== 2)
              throw new Error(
                'Kitchen 14 did not start with two cut pictures, two plates and two sandwiches',
              );
            kit.tapOn(g.cuts[0]);
            await kit.sleep(450);
            if (g.pieces.length !== 2 || g.food.children.length !== 1 || !g.cuts[1].visible)
              throw new Error('Kitchen 14 first cut did not leave one whole and the other cut picture');
            for (let i = 0; i < 2; i++) {
              const p = g.plates[i].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.serve);
              await kit.sleep(900);
            }
            if (g.misses !== 2 || g.hints !== 1 || g.done)
              throw new Error(`Kitchen 14 hint ${g.misses}/${g.hints}/${g.done}`);
            kit.tapOn(g.cuts[1]);
            await kit.sleep(450);
            if (g.pieces.length !== 4 || g.food.children.length !== 0 || g.cuts[1].visible)
              throw new Error('Kitchen 14 second cut did not cut the last sandwich');
            if (
              g.pieces.slice(0, 2).some((p) => p.shape !== 'tall') ||
              g.pieces.slice(2).some((p) => p.shape !== 'wide')
            )
              throw new Error('Kitchen 14 shapes are not tall then wide');
            for (let i = 2; i < 4; i++) {
              const p = g.plates[i - 2].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
            kit.tapOn(g.serve);
            await kit.sleep(1300);
            if (!g.done || g.misses !== 2 || !g.overlaying)
              throw new Error(`Kitchen 14 overlay ${g.done}/${g.misses}/${g.overlaying}`);
          } else if (g.plan.mode === 'share' && g.ctx.level === 12) {
            // Level 12: halves leave a piece in the tray (a miss, twice); thirds share the six slices out.
            kit.tapOn(g.cuts[0]);
            await kit.sleep(450);
            for (let i = 0; i < 3; i++) {
              const p = g.plates[i].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.serve);
              await kit.sleep(900);
            }
            if (g.misses !== 2 || g.hints !== 1) throw new Error(`Kitchen 12 hint ${g.misses}/${g.hints}`);
            kit.tapOn(g.recut);
            await kit.sleep(500);
            kit.tapOn(g.cuts[1]);
            await kit.sleep(500);
            for (let i = 0; i < 6; i++) {
              const p = g.plates[i % 3].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
          } else if (g.plan.mode === 'share') {
            kit.tapOn(g.cuts[0]);
            await kit.sleep(450);
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.serve);
              await kit.sleep(500);
            }
            if (g.misses !== 2 || g.hints !== 1) throw new Error(`Kitchen hint ${g.misses}/${g.hints}`);
            if (g.pieces.length < g.plates.length) {
              kit.tapOn(g.recut);
              await kit.sleep(500);
              kit.tapOn(g.cuts[1]);
              await kit.sleep(500);
            }
            for (let i = 0; i < g.pieces.length; i++) {
              const p = g.plates[i % g.plates.length].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
          } else if (g.plan.mode === 'fraction') {
            // Serve too little twice to expose the useful glow, then recut in quarters so every named fraction fits.
            kit.tapOn(g.cuts[0]);
            await kit.sleep(450);
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.serve);
              await kit.sleep(500);
            }
            if (g.misses !== 2 || g.hints !== 1)
              throw new Error(`Kitchen fraction hint ${g.misses}/${g.hints}`);
            kit.tapOn(g.recut);
            await kit.sleep(500);
            kit.tapOn(g.cuts[1]);
            await kit.sleep(500);
            const needed = (g.split * g.request.numerator) / g.request.denominator;
            for (let i = 0; i < needed; i++) {
              const p = g.plates[0].getGlobalPosition();
              await kit.dragTo(g.pieces[i].node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
              await kit.sleep(220);
            }
          } else {
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.serve);
              await kit.sleep(500);
            }
            // One extra fruit can be undone without an extra miss.
            kit.tapOn(g.ingredients[0]);
            await kit.sleep(500);
            kit.tapOn(g.undo);
            await kit.sleep(500);
            const multiplier = g.plan.mode === 'half-recipe' ? 0.5 : 2;
            for (let i = 0; i < 2; i++)
              for (let n = 0; n < multiplier * g.base[i]; n++) {
                kit.tapOn(g.ingredients[i]);
                await kit.sleep(450);
              }
          }
        });
        await screenshot(`pet-kitchen-${level}`);
        if (level === 10) {
          await finished('pet-kitchen');
          assert.deepEqual(await score('pet-kitchen'), [0, 0]);
        } else if (level === 14) {
          await finished('pet-kitchen');
          assert.deepEqual(await score('pet-kitchen'), [2, 1]);
        } else if (level === 13) {
          await finished('pet-kitchen');
          assert.deepEqual(await score('pet-kitchen'), [2, 0]);
        } else {
          await tap('neo.scene.game.serve');
          await finished('pet-kitchen');
          assert.deepEqual(await score('pet-kitchen'), [2, 1]);
        }
        await page.setViewportSize({ width: 1024, height: 768 });
        log(`Pet Kitchen ${level}: equal sharing/recipe, retries, hints, saved round and sticker passed`);
      }
    if (!only || only === 'rhythm')
      for (let level = fromLevel; level <= 12; level++) {
        await launch('rhythm-neighbors', level);
        if (level === 6 || level === 7 || level === 9 || level === 10 || level === 11 || level === 12) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
        }
        await screenshot(`rhythm-neighbors-${level}`);
        if (level === 10) {
          // The two tiles, once the bird and the frog have played.
          await page.evaluate(async () => {
            if (!(await kit.until(() => neo.scene.game.tiles.copy.visible, 12000)))
              throw new Error('No tiles');
          });
          await screenshot('rhythm-neighbors-10-tiles');
        }
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const ready = async () => {
            if (!(await kit.until(() => !g.busy, 10000))) throw new Error('Rhythm still busy');
          };
          if (g.plan.knock) {
            // Level 7: the quiet-spell invitation knocks the tree (not the frog); a frog tap croaks and counts nothing; a touch on
            // the tree or on the sky off the frog knocks at once and gets exactly one croak; eight knocks end the round on their
            // own, and a ninth while the ending waits still knocks, uncounted and unanswered.
            let croaks = 0,
              knocks = 0;
            const was = g.sound.bind(g);
            g.sound = (v) => {
              if (v === 0) croaks++;
              if (v < 0) knocks++;
              was(v);
            };
            await kit.sleep(6600);
            if (knocks !== 1 || croaks !== 0 || g.knocks !== 0)
              throw new Error(`Idle invitation ${knocks}/${croaks}/${g.knocks}`);
            const sky = () => kit.tapOn(g.frogs[0], 0, -400);
            kit.tapOn(g.frogs[0]);
            await kit.sleep(250);
            if (croaks !== 1 || g.knocks !== 0) throw new Error(`Frog tap ${croaks}/${g.knocks}`);
            for (let i = 0; i < 8; i++) {
              const before = knocks;
              if (i % 2) sky();
              else kit.tapOn(g.bird);
              if (knocks !== before + 1) throw new Error(`Touch ${i} did not knock at once`);
              await kit.sleep(250);
            }
            sky();
            if (knocks !== 10 || g.knocks !== 8) throw new Error(`Ninth knock ${knocks}/${g.knocks}`);
            if (!(await kit.until(() => g.done, 3000))) throw new Error('Eight knocks did not end the round');
            if (croaks < 9 || g.misses !== 0 || g.hints !== 0)
              throw new Error(`Knock answers ${croaks}/${g.misses}/${g.hints}`);
            return;
          }
          if (g.plan.call) {
            // Level 9: a one-knock call gets two croaks; a five-knock call ends at once and is answered with five; a long pause
            // in between knocks nothing and records nothing; three calls finish with no misses or hints.
            let croaks = 0;
            const was = g.sound.bind(g);
            g.sound = (v) => {
              if (v === 0) croaks++;
              was(v);
            };
            const answered = async (n) => {
              if (!(await kit.until(() => g.phrase >= n || g.done, 12000)))
                throw new Error(`Call ${n} never answered`);
            };
            kit.tapOn(g.bird);
            await answered(1);
            if (croaks !== 2 || g.phrases[0].gaps.length !== 1)
              throw new Error(`One knock got ${croaks} croaks`);
            await kit.sleep(4000);
            if (g.callTimes.length || g.phrases.length !== 1)
              throw new Error('A quiet spell recorded a call');
            for (let i = 0; i < 5; i++) {
              kit.tapOn(g.bird);
              await kit.sleep(i === 2 ? 650 : 350);
            }
            if (!(await kit.until(() => g.busy, 600)))
              throw new Error('Five knocks did not end the call at once');
            await answered(2);
            if (g.phrases[1].voices.length !== 5)
              throw new Error(`Five knocks got ${g.phrases[1].voices.length}`);
            for (let i = 0; i < 3; i++) {
              kit.tapOn(g.bird);
              await kit.sleep(400);
            }
            if (!(await kit.until(() => g.done, 12000))) throw new Error('Three calls did not end the round');
            if (g.misses !== 0 || g.hints !== 0) throw new Error(`Knock a call ${g.misses}/${g.hints}`);
            return;
          }
          if (g.plan.pairs) {
            // Level 10: the tiles wait until the pair has played; a tap on the frog croaks and counts nothing; two wrong tiles
            // are two misses and one hint (the right tile glows); then four right choices end the round.
            const shown = () => kit.until(() => g.tiles.copy.visible || g.done, 12000);
            const right = () => (g.phrases[g.phrase].echo ? g.tiles.copy : g.tiles.answer);
            const wrong = () => (g.phrases[g.phrase].echo ? g.tiles.answer : g.tiles.copy);
            if (!(await shown())) throw new Error('Tiles never appeared');
            kit.tapOn(g.frogs[0]);
            await kit.sleep(150);
            if (g.phrase !== 0 || g.misses !== 0) throw new Error('A frog tap was judged');
            for (let k = 0; k < 2; k++) {
              kit.tapOn(wrong());
              await kit.sleep(200);
              if (!(await shown())) throw new Error('Tiles did not come back after a wrong one');
            }
            if (g.misses !== 2 || g.hints !== 1) throw new Error(`Pairs hint ${g.misses}/${g.hints}`);
            while (!g.done) {
              if (!(await shown())) throw new Error('Tiles never appeared');
              if (g.done) break;
              kit.tapOn(right());
              await kit.sleep(300);
            }
            return;
          }
          if (g.plan.turn) {
            // Level 8: a tap during the call croaks but is not counted; then one tap on the glowing frog answers, three times.
            kit.tapOn(g.frogs[0]);
            await kit.sleep(150);
            if (g.phrase !== 0) throw new Error('A tap during the call was counted');
            while (!g.done) {
              if (!(await kit.until(() => g.waiting || g.done, 10000))) throw new Error('Frog never waited');
              if (g.done) break;
              kit.tapOn(g.frogs[0]);
              await kit.sleep(300);
            }
            return;
          }
          if (g.plan.free) {
            kit.tapOn(g.bird, 0, -30);
            await ready();
            // Eight frog taps end free play by itself (the arrow is the earlier stop the ghost finger shows).
            for (let i = 0; i < 8; i++) {
              kit.tapOn(g.frogs[i % g.frogs.length]);
              await kit.sleep(250);
            }
            if (!g.done || !g.finale) throw new Error('Rhythm free play did not end after eight taps');
            return;
          }
          if (g.plan.own) {
            // Level 11: one note is nudged and kept, the call's own rhythm is an echo and asked again, a help sample is not a
            // hint, and her own rhythm is sung back; three answers finish with no miss and no hint.
            const { GAP_SECONDS } = await import('/src/games/rhythm-neighbors/logic.ts');
            await ready();
            kit.tapOn(g.frogs[0]);
            await kit.sleep(200);
            kit.tapOn(g.submit);
            await kit.sleep(300);
            if (g.taps.length !== 1 || g.phrase !== 0 || g.busy) throw new Error('Level 11 one-note nudge');
            g.taps.length = 0;
            const call = g.phrases[0].call;
            for (let i = 0; i <= call.length; i++) {
              kit.tapOn(g.frogs[0]);
              await kit.sleep(i < call.length ? 1000 * GAP_SECONDS[call[i]] : 200);
            }
            kit.tapOn(g.submit);
            await kit.sleep(200);
            if (g.phrase !== 0 || g.taps.length !== 0 || !g.busy)
              throw new Error('Level 11 echo not asked again');
            await ready();
            kit.tapOn(g.help);
            await kit.sleep(200);
            if (!g.busy || g.hints !== 0) throw new Error('Level 11 sample');
            await ready();
            while (!g.done) {
              await ready();
              if (g.done) break;
              const p = g.phrases[g.phrase];
              for (let i = 0; i < p.voices.length; i++) {
                kit.tapOn(g.frogs[p.voices[i]]);
                await kit.sleep(i < p.gaps.length ? 1000 * GAP_SECONDS[p.gaps[i]] : 450);
              }
              kit.tapOn(g.submit);
              await kit.sleep(300);
              if (!g.busy && !g.done) throw new Error('Level 11 answer not sung back');
            }
            return;
          }
          await ready();
          if (g.plan.timing) {
            // A thinking pause in the middle of a reply empties it with no miss.
            kit.tapOn(g.frogs[g.phrases[0].voices[0]]);
            // The game's own clock can run slow on a busy machine, so wait for the reply to empty rather than for 3 real seconds.
            await kit.until(() => g.taps.length === 0, 9000);
            if (g.taps.length !== 0 || g.misses !== 0)
              throw new Error(`Rhythm pause ${g.taps.length}/${g.misses}`);
          }
          // Two deliberately incomplete submitted phrases, then supported completion.
          for (let k = 0; k < 2; k++) {
            kit.tapOn(g.frogs[0]);
            await kit.sleep(180);
            kit.tapOn(g.submit);
            await ready();
          }
          if (g.misses !== 2 || g.hints !== 1) throw new Error(`Rhythm hint ${g.misses}/${g.hints}`);
          const { GAP_SECONDS } = await import('/src/games/rhythm-neighbors/logic.ts');
          while (!g.done) {
            await ready();
            const p = g.phrases[g.phrase];
            for (let i = 0; i < p.voices.length; i++) {
              kit.tapOn(g.frogs[p.voices[i]]);
              await kit.sleep(i < p.gaps.length ? 1000 * GAP_SECONDS[p.gaps[i]] : 450);
            }
            kit.tapOn(g.submit);
            await kit.sleep(200);
          }
        });
        await finished('rhythm-neighbors');
        assert.deepEqual(
          await score('rhythm-neighbors'),
          level <= 2 || (level >= 7 && level <= 9) || level === 11 ? [0, 0] : [2, 1],
        );
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          `Rhythm Neighbors ${level}: calls, replies, retries, guided timing, saved round and sticker passed`,
        );
      }
    // Level 1 on an upright phone, by taps (P3c): a tapped tray piece is held at home, a second tap on it or a tap on the
    // other piece is free, a tap on the wrong shadow is the same miss a drag gets, the yellow button lets a held piece go
    // and still helps, and both pieces are placed by tap-then-tap. TANGRAM_TAP=only runs this part alone; TANGRAM_TAP=skip leaves it out.
    const tangramTap = process.env.TANGRAM_TAP;
    if (tangramTap !== undefined) selectValue(tangramTap, ['only', 'skip'], 'TANGRAM_TAP');
    if ((!only || only === 'tangram') && tangramTap !== 'skip' && (tangramTap === 'only' || fromLevel <= 1)) {
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('tangram-town', 1);
      await page.waitForTimeout(350);
      const stickers = await page.evaluate(() => kit.store.data.stickers.length);
      const state = () =>
        page.evaluate(() => {
          const g = neo.scene.game;
          return {
            held: g.pieces.map((c) => c.drag.held),
            home: g.pieces.map((c) => Math.hypot(c.node.x - c.drag.home.x, c.node.y - c.drag.home.y) < 2),
            placed: g.pieces.map((c) => c.placed),
            selected: g.pieces.indexOf(g.selected),
            score: [g.misses, g.hints],
          };
        });
      const tapPiece = async (i) => {
        await page.evaluate((i) => kit.tapOn(neo.scene.game.pieces[i].node), i);
        await page.waitForTimeout(350);
      };
      /** Tap the middle of target `k`'s shadow: no lift, the tapped point is the piece's middle. */
      const tapShadow = async (k) => {
        await page.evaluate((k) => {
          const g = neo.scene.game,
            t = g.plan.targets[k],
            p = g.board.toGlobal({ x: t.x, y: t.y });
          kit.tap(p.x, p.y);
        }, k);
        await page.waitForTimeout(700);
      };
      const fits = await page.evaluate(async () => {
        const g = neo.scene.game,
          { hintFor } = await import('/src/games/tangram-town/logic.ts');
        return g.pieces.map((c) => hintFor(c.piece, g.plan.targets, g.filled));
      });
      await tapPiece(0);
      let s = await state();
      assert.deepEqual(
        [s.held, s.home[0], s.selected, s.score],
        [[true, false], true, 0, [0, 0]],
        'a tapped piece is held at home',
      );
      await screenshot('tangram-town-1-phone-held');
      await tapPiece(0);
      s = await state();
      assert.deepEqual(
        [s.held, s.score],
        [
          [false, false],
          [0, 0],
        ],
        'a tap on the held piece lets it go, free',
      );
      await tapPiece(0);
      await tapPiece(1);
      s = await state();
      assert.deepEqual(
        [s.held, s.selected, s.score],
        [[false, true], 1, [0, 0]],
        'a tap on the other piece switches to it',
      );
      // The yellow button never waits behind a held piece: the hold ends and the help is given in the same touch.
      await tapPiece(0);
      await tap('neo.scene.game.help');
      await page.waitForTimeout(350);
      s = await state();
      assert.deepEqual(
        [s.held, s.score],
        [
          [false, false],
          [0, 1],
        ],
        'the yellow button lets go and helps',
      );
      // The wrong shadow refuses the tapped piece as it refuses a dragged one: a miss, and the piece floats home.
      if (fits[0] !== fits[1]) {
        await tapPiece(0);
        await tapShadow(fits[1]);
        await page.waitForTimeout(500);
        s = await state();
        assert.deepEqual(
          [s.held, s.placed, s.home[0], s.score],
          [[false, false], [false, false], true, [1, 1]],
          'the wrong shadow is a miss and the piece goes home',
        );
      }
      const missed = fits[0] !== fits[1] ? 1 : 0;
      // A tap on empty ground is no answer: the piece glides there and floats home, free.
      await tapPiece(0);
      await page.evaluate(() => {
        const p = neo.scene.game.board.toGlobal({ x: 0, y: 400 });
        kit.tap(p.x, p.y);
      });
      await page.waitForTimeout(1000);
      s = await state();
      assert.deepEqual(
        [s.held, s.placed, s.home[0], s.score],
        [[false, false], [false, false], true, [missed, 1]],
        'empty ground is free',
      );
      // The second shadow is tapped beside the first placed piece: its touch circle must not catch the tap.
      for (const i of [0, 1]) {
        await tapPiece(i);
        await tapShadow(
          await page.evaluate(async (i) => {
            const g = neo.scene.game,
              { hintFor } = await import('/src/games/tangram-town/logic.ts');
            return hintFor(g.pieces[i].piece, g.plan.targets, g.filled);
          }, i),
        );
        s = await state();
        if (i === 0)
          assert.deepEqual(
            [s.held, s.placed],
            [
              [false, false],
              [true, false],
            ],
            'tap-then-tap places a piece',
          );
      }
      await finished('tangram-town');
      assert.deepEqual(await score('tangram-town'), [missed, 1]);
      assert.equal(await page.evaluate(() => kit.store.data.stickers.length), stickers + 1, 'one sticker');
      await page.setViewportSize({ width: 1024, height: 768 });
      log(
        'Tangram Town 1 on a phone by taps: hold, let go, switch, help, wrong shadow, empty ground, both placed and one sticker passed',
      );
    }
    if ((!only || only === 'tangram') && tangramTap !== 'only')
      for (let level = fromLevel; level <= Number(process.env.TO_LEVEL || 12); level++) {
        await launch('tangram-town', level);
        if (level === 12) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          await page.evaluate(async () => {
            const g = neo.scene.game,
              L = await import('/src/games/tangram-town/logic.ts');
            if (g.tops.length !== 4 || g.placed.length !== 0)
              throw new Error('A blank board and four stacks');
            // Under two shapes the green arrow only asks for more: no miss, no finish.
            kit.tapOn(g.finishButton);
            await kit.sleep(200);
            if (g.done) throw new Error('The green arrow waits for two shapes');
            // The node rides 40 units above the finger, so the finger aims 40 lower.
            const to = (x, y) => g.board.toGlobal({ x, y: y + 40 });
            await kit.dragTo(g.tops[0].node, to(0, 70), 18);
            await kit.sleep(300);
            const square = g.placed[0];
            if (!square || square.piece.shape !== 'square') throw new Error('The square is on the board');
            const sq = { ...square.piece };
            // A roof dropped a little high and to the side snaps flush onto the square's top edge.
            await kit.dragTo(g.tops[1].node, to(sq.x + 3, sq.y - 118), 18);
            await kit.sleep(300);
            const roof = g.placed[1];
            if (!roof || Math.abs(roof.piece.y - (sq.y - 130)) > 0.5 || Math.abs(roof.piece.x - sq.x) > 0.5)
              throw new Error(
                `The roof snaps flush: ${JSON.stringify(roof?.piece)} on ${JSON.stringify(sq)}`,
              );
            // Turn and flip the picked roof freely (a button takes one tap per 400 ms), then back to how it was.
            const press = async (b) => {
              kit.tapOn(b);
              await kit.sleep(450);
            };
            await press(g.turn);
            await press(g.flip);
            if (roof.piece.turns !== 1 || roof.piece.flip !== true)
              throw new Error('Turn and flip the picked shape');
            for (const b of [g.turn, g.turn, g.turn, g.flip]) await press(b);
            if (roof.piece.turns !== 0 || roof.piece.flip !== false)
              throw new Error('Turned and flipped back');
            // A tap on a stack puts its shape on the board; dragged back down, it leaves.
            kit.tapOn(g.tops[2].node);
            await kit.sleep(300);
            if (g.placed.length !== 3) throw new Error('A tapped stack places a shape');
            const third = g.placed[2];
            await kit.dragTo(
              third.node,
              g.board.toGlobal({ x: third.piece.x, y: L.PICTURE_BOX.bottom + 160 }),
              18,
            );
            await kit.sleep(300);
            if (g.placed.length !== 2 || g.placed.includes(third))
              throw new Error('Dragged off, a shape leaves');
          });
          await screenshot('tangram-town-12-portrait');
          await tap('neo.scene.game.finishButton');
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [0, 0]);
          const made = await page.evaluate(() => neo.scene.made);
          assert.equal(made?.medium, 'tangram', 'the built picture is offered for the treehouse');
          assert.equal(made.pieces.length, 2);
          // Kept on request, it hangs on the picture board in creature play.
          await page.waitForFunction(() => !!neo.scene.after?.keep, null, { timeout: 25000 });
          await page.waitForTimeout(600);
          await tap('neo.scene.after.keep');
          await page.waitForTimeout(300);
          assert.equal(
            await page.evaluate(() => kit.store.data.creations.picture.current?.medium),
            'tangram',
            'the built picture is kept',
          );
          await page.evaluate(async () => {
            neo.go.room();
            await kit.until(() => neo.scene.constructor.name === 'PlayScene', 10000);
          });
          await page.waitForTimeout(800);
          assert.ok(
            await page.evaluate(() => neo.scene.board.children[0]?.children.length === 3),
            'the board draws its frame and two shapes',
          );
          await screenshot('tangram-town-12-kept');
          await page.setViewportSize({ width: 1024, height: 768 });
          log(
            'Tangram Town 12: build and keep, early arrow asked for more, roof snapped flush, turn and flip, tap place, drag off, finished with a picture to keep, portrait passed',
          );
          continue;
        }
        if (level === 11) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          await screenshot('tangram-town-11-portrait');
          await page.evaluate(async () => {
            const g = neo.scene.game;
            if (g.pieces.length !== 2 || g.filled.filter(Boolean).length !== 1)
              throw new Error('Pick the missing piece starts with one shape placed and two in the tray');
            const i = g.filled.indexOf(false),
              t = g.plan.targets[i],
              right = g.pieces.find((p) => p.piece.shape === t.shape),
              wrong = g.pieces.find((p) => p !== right);
            if (!right || !wrong || wrong.piece.shape === t.shape)
              throw new Error('One right and one wrong shape');
            // The wrong shape on the shadow bounces back as a miss.
            await kit.dragTo(wrong.node, g.board.toGlobal({ x: t.x, y: t.y }), 18);
            await kit.sleep(600);
            if (wrong.placed || g.misses !== 1) throw new Error('The wrong shape on the shadow is one miss');
            kit.tapOn(g.help);
            await kit.sleep(200);
            if (g.hints !== 1 || g.selected !== right) throw new Error('The help hand holds the right shape');
            await kit.dragTo(right.node, g.board.toGlobal({ x: t.x + 70, y: t.y + 70 }), 18);
            await kit.sleep(300);
            if (!right.placed || !g.done || wrong.placed)
              throw new Error('The right shape goes home and finishes');
          });
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [1, 1]);
          await page.setViewportSize({ width: 1024, height: 768 });
          log(
            'Tangram Town 11: pick the missing piece, wrong drop a miss, help held the right shape, finished, portrait passed',
          );
          continue;
        }
        if (level === 10) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          await screenshot('tangram-town-10-portrait');
          await page.evaluate(async () => {
            const g = neo.scene.game;
            if (g.pieces.length !== 1 || g.filled.filter(Boolean).length !== 1)
              throw new Error('One piece home starts with one shape placed and one in the tray');
            const c = g.pieces[0],
              i = g.filled.indexOf(false),
              t = g.plan.targets[i];
            // A drop well away from the shadow just comes back: no boing, no miss.
            await kit.dragTo(c.node, g.board.toGlobal({ x: t.x + 160, y: t.y - 160 }), 18);
            await kit.sleep(600);
            if (c.placed || g.misses !== 0) throw new Error('A far drop is never a miss');
            kit.tapOn(g.help);
            await kit.sleep(200);
            if (g.hints !== 1) throw new Error('The help hand counts as help');
            // About 100 from the shadow is still home at this level (76 elsewhere).
            await kit.dragTo(c.node, g.board.toGlobal({ x: t.x + 70, y: t.y + 70 }), 18);
            await kit.sleep(300);
            if (!c.placed || !g.done) throw new Error('A drop within 110 places the one piece and finishes');
          });
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [0, 1]);
          await page.setViewportSize({ width: 1024, height: 768 });
          log(
            'Tangram Town 10: one piece home, far drop free, help counted, wide snap finished, portrait passed',
          );
          continue;
        }
        if (level === 9) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          await tap('neo.scene.game.check');
          await page.waitForTimeout(500);
          await tap('neo.scene.game.check');
          assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints]), [2, 1]);
          await screenshot('tangram-town-9-portrait');
          await page.evaluate(async () => {
            const g = neo.scene.game,
              L = await import('/src/games/tangram-town/logic.ts');
            const i = L.repairMismatches(g.plan.targets, g.pieces)[0];
            if (g.plan.targets[i].shape !== 'parallelogram')
              throw new Error('The wrong shape is the leaning one');
            kit.tapOn(g.nodes[i]);
            await kit.sleep(180);
            // A flip and a flip back are free and leave the piece as it was.
            const flip = g.pieces[i].flip;
            for (let k = 0; k < 2; k++) {
              kit.tapOn(g.flip);
              await kit.sleep(450);
            }
            if (!!g.pieces[i].flip !== !!flip || g.misses !== 2 || g.hints !== 1)
              throw new Error('Free flip revision');
            for (let k = 0; k < 12 && !g.done; k++) {
              const a = L.repairAction(g.plan.targets, g.pieces, g.selected === null ? null : g.selected);
              kit.tapOn(
                'pick' in a ? g.nodes[a.pick] : 'turn' in a ? g.turn : 'flip' in a ? g.flip : g.check,
              );
              await kit.sleep(450);
            }
            if (!g.done) throw new Error('Flip repair did not finish');
          });
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [2, 1]);
          await page.setViewportSize({ width: 1024, height: 768 });
          log(
            'Tangram Town 9: one wrong leaning shape, free flip and back, check, saved round/sticker and portrait passed',
          );
          continue;
        }
        if (level === 8) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          const mismatch = await page.evaluate(async () => {
            const g = neo.scene.game,
              L = await import('/src/games/tangram-town/logic.ts');
            return L.repairMismatches(g.plan.targets, g.pieces);
          });
          assert.equal(mismatch.length, 1, 'Exactly one shape starts wrong');
          await tap('neo.scene.game.check');
          await page.waitForTimeout(500);
          await tap('neo.scene.game.check');
          assert.deepEqual(await page.evaluate(() => [neo.scene.game.misses, neo.scene.game.hints]), [2, 1]);
          await screenshot('tangram-town-8-portrait');
          await page.evaluate(async () => {
            const g = neo.scene.game,
              L = await import('/src/games/tangram-town/logic.ts');
            const i = L.repairMismatches(g.plan.targets, g.pieces)[0],
              other = g.pieces.findIndex((_, j) => j !== i);
            const turns = g.pieces[other].turns;
            kit.tapOn(g.nodes[other]);
            await kit.sleep(180);
            for (let k = 0; k < 4; k++) {
              kit.tapOn(g.turn);
              await kit.sleep(450);
            }
            if (g.pieces[other].turns !== turns || g.misses !== 2 || g.hints !== 1)
              throw new Error('Free turn revision');
            kit.tapOn(g.help);
            await kit.sleep(200);
            if (g.selected !== i || g.hints !== 1) throw new Error('Truthful hint without recount');
            for (let k = 0; k < 12 && !g.done; k++) {
              const a = L.repairAction(g.plan.targets, g.pieces, g.selected);
              kit.tapOn('pick' in a ? g.nodes[a.pick] : 'turn' in a ? g.turn : g.check);
              await kit.sleep(450);
            }
            if (!g.done) throw new Error('Repair check did not finish');
          });
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [2, 1]);
          await page.setViewportSize({ width: 1024, height: 768 });
          log(
            'Tangram Town 8: one mismatch, free turns/restore, truthful hint, check, saved round/sticker and portrait passed',
          );
          continue;
        }
        if (level === 7) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
          await page.evaluate(async () => {
            const g = neo.scene.game,
              c = g.pieces.find((p) => p.piece.shape === 'roof'),
              t = g.plan.targets[1];
            for (let i = 0; i < 2; i++) {
              await kit.dragTo(c.node, g.board.toGlobal({ x: t.x, y: t.y + 40 }), 18);
              await kit.sleep(600);
            }
            if (g.misses !== 2 || g.hints !== 1) throw new Error('Alternative cover wrong-turn/shape help');
          });
          await screenshot('tangram-town-7-portrait');
          // First build with triangles, try the overlapping spare square freely, and ask for compatible help.
          const place = async (indices) =>
            page.evaluate(async (indices) => {
              const g = neo.scene.game,
                L = await import('/src/games/tangram-town/logic.ts');
              for (const i of indices) {
                const t = g.plan.targets[i],
                  c = g.pieces.find((p) => !p.placed && p.piece.shape === t.shape);
                kit.tapOn(c.node);
                await kit.sleep(200);
                for (let k = 0; k < L.turnsToFit(c.piece, t);) {
                  kit.tapOn(g.turn);
                  await kit.sleep(300);
                }
                await kit.dragTo(c.node, g.board.toGlobal({ x: t.x, y: t.y + 40 }), 18);
                await kit.sleep(600);
                if (!g.filled[i]) throw new Error(`Cover slot ${i} not placed`);
              }
            }, indices);
          await place([2]);
          await page.evaluate(async () => {
            const g = neo.scene.game,
              c = g.pieces.find((p) => p.piece.shape === 'square'),
              t = g.plan.targets[1];
            const before = [g.misses, g.hints];
            await kit.dragTo(c.node, g.board.toGlobal({ x: t.x, y: t.y + 40 }), 18);
            await kit.sleep(600);
            if (c.placed || g.misses !== before[0] || g.hints !== before[1])
              throw new Error('Spare wall must return freely');
            kit.tapOn(g.help);
            await kit.sleep(300);
            if (g.selected.piece.shape === 'square') throw new Error('Help contradicts triangle cover');
          });
          await place([3, 0]);
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [2, 2]);
          await page.setViewportSize({ width: 1024, height: 768 });
          await launch('tangram-town', 7);
          await page.waitForTimeout(350);
          await place([1, 0]);
          await finished('tangram-town');
          assert.deepEqual(await score('tangram-town'), [0, 0]);
          assert.equal(
            await page.evaluate(() => neo.scene.game.pieces.filter((p) => !p.placed).length),
            2,
            'Unused triangles remain in tray',
          );
          log(
            'Tangram Town 7: both covers, free spare, compatible help, portrait and one sticker per build passed',
          );
          continue;
        }
        if (level === 5) {
          await page.setViewportSize({ width: 768, height: 1024 });
          await page.waitForTimeout(350);
        }
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const drag = async (c, t) => {
            const p = g.board.toGlobal({ x: t.x, y: t.y + 40 });
            await kit.dragTo(c.node, p, 18);
            await kit.sleep(500);
          };
          const c = g.pieces[0],
            wrong = g.plan.targets.find((t) => t.shape !== c.piece.shape);
          for (let k = 0; k < 2; k++) await drag(c, wrong);
          if (g.misses !== 2 || g.hints !== 1) throw new Error(`Tangram hint ${g.misses}/${g.hints}`);
        });
        await screenshot(`tangram-town-${level}`);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const { hintFor, sameOrientation } = await import('/src/games/tangram-town/logic.ts');
          for (const c of g.pieces) {
            // Touch a piece to select it, then use the real quarter-turn controls.
            kit.tapOn(c.node);
            await kit.sleep(200);
            const i = hintFor(c.piece, g.plan.targets, g.filled),
              t = g.plan.targets[i];
            for (let turn = 0; !sameOrientation(c.piece.shape, c.piece.turns, t.turns); turn++) {
              if (turn >= 4) throw new Error('Cannot turn shape');
              kit.tapOn(g.turn);
              await kit.sleep(450);
            }
            const p = g.board.toGlobal({ x: t.x, y: t.y + 40 });
            await kit.dragTo(c.node, p, 18);
            await kit.sleep(500);
          }
        });
        await finished('tangram-town');
        assert.deepEqual(await score('tangram-town'), [2, 1]);
        await page.setViewportSize({ width: 1024, height: 768 });
        log(
          `Tangram Town ${level}: fit, turns, interchangeable pieces, retries, hint, saved round and sticker passed`,
        );
      }
    const saved = await page.evaluate(() =>
      Object.fromEntries(
        ['stamp-studio', 'pet-kitchen', 'rhythm-neighbors', 'tangram-town'].map((id) => [
          id,
          JSON.stringify(kit.store.stats(id)),
        ]),
      ),
    );
    await page.waitForTimeout(400);
    await page.reload();
    await ready();
    assert.deepEqual(
      await page.evaluate(() =>
        Object.fromEntries(
          ['stamp-studio', 'pet-kitchen', 'rhythm-neighbors', 'tangram-town'].map((id) => [
            id,
            JSON.stringify(kit.store.stats(id)),
          ]),
        ),
      ),
      saved,
      'New rounds survive reload',
    );
  }

  return { creativeBatch };
}
