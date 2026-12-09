import assert from 'node:assert/strict';

export function createSuite({ page, log, scene, screenshot, launch, finished }) {
  async function memory() {
    const levels =
      process.env.MEMORY_LEVELS?.split(',').map(Number) ?? Array.from({ length: 15 }, (_, i) => i + 1);
    // The toddler window: the hidden four-card round (level 1), played from the toddler band, on a narrow upright phone.
    if (levels.includes(1)) {
      const original = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('memory-match', 1, 'Mia', 'toddler');
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        const g = neo.scene.game;
        if (g.cards.length !== 4 || g.views.some((v) => v.matched))
          throw new Error('Toddler round is not four hidden cards');
        if (g.ctx.band !== 'toddler') throw new Error(`Toddler launch played at ${g.ctx.band}`);
        const scale = neo.view.scale;
        for (const v of g.views) {
          const b = v.node.getBounds();
          if (b.x < 0 || b.y < 0 || b.x + b.width > neo.view.w * scale || b.y + b.height > neo.view.h * scale)
            throw new Error('Toddler card outside the screen');
          if (v.node.scale.x * 140 < 100) throw new Error('Toddler card below 100 units');
        }
      });
      await screenshot('memory-toddler-portrait');
      await page.evaluate(async () => {
        const g = neo.scene.game;
        for (let pair = 0; pair < 2; pair++) {
          const ids = g.cards.map((c, i) => (c.pair === pair ? i : -1)).filter((i) => i >= 0);
          kit.tapOn(g.views[ids[0]].node);
          await kit.sleep(180);
          kit.tapOn(g.views[ids[1]].node);
          if (!(await kit.until(() => !g.locked))) throw new Error('Toddler pair stayed locked');
        }
      });
      await finished('memory-match');
      await page.setViewportSize(original);
      log('Memory Match toddler round: four cards, upright fit and reward passed');
    }
    // Level 15, Picture friends: the toddler entry, every card face up; two misses glow the friend, nothing flips.
    if (levels.includes(15)) {
      const original = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await launch('memory-match', 15, 'Mia', 'toddler');
      await page.waitForTimeout(250);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        if (g.ctx.level !== 15 || g.cards.length !== 4) throw new Error('Level 15 is not four cards');
        if (g.views.some((v) => !v.front.visible || v.back.visible))
          throw new Error('Level 15 card dealt face down');
        if (g.seen.size !== 4) throw new Error('Level 15 cards not all seen');
        const lines = [];
        const say = g.ctx.say.bind(g.ctx);
        g.ctx.say = (id, vars) => {
          lines.push(id);
          return say(id, vars);
        };
        const partner = g.cards.findIndex((c, i) => i !== 0 && c.pair === g.cards[0].pair);
        const wrong = g.cards.findIndex((c) => c.pair !== g.cards[0].pair);
        for (let miss = 1; miss <= 2; miss++) {
          kit.tapOn(g.views[0].node);
          await kit.sleep(200);
          if (g.first !== 0 || !(g.views[0].node.scale.x > g.views[1].node.scale.x))
            throw new Error('First card not lifted');
          kit.tapOn(g.views[wrong].node);
          if (!(await kit.until(() => !g.locked))) throw new Error('Level 15 miss stayed locked');
          if (g.misses !== miss) throw new Error(`Level 15 miss ${miss} counted ${g.misses}`);
          if (g.views.some((v) => !v.front.visible)) throw new Error('Level 15 miss flipped a card');
          if (g.first !== null) throw new Error('Level 15 miss kept the selection');
          await kit.sleep(250);
        }
        if (g.hints !== 1 || g.hintAt !== partner) throw new Error('Two misses did not glow the friend');
        if (!lines.includes('memory.friend-wrong') || !lines.includes('memory.friend-hint'))
          throw new Error(`Level 15 lines: ${lines.join(', ')}`);
        g.ctx.say = say;
      });
      await screenshot('memory-picture-friends-hint');
      await page.evaluate(async () => {
        const g = neo.scene.game;
        for (let pair = 0; pair < 2; pair++) {
          const ids = g.cards.map((c, i) => (c.pair === pair ? i : -1)).filter((i) => i >= 0);
          kit.tapOn(g.views[ids[0]].node);
          await kit.sleep(250);
          kit.tapOn(g.views[ids[1]].node);
          if (!(await kit.until(() => !g.locked))) throw new Error('Level 15 pair stayed locked');
          await kit.sleep(250);
        }
        if (g.hintAt !== null) throw new Error('A match did not clear the glow');
      });
      await finished('memory-match');
      await page.setViewportSize(original);
      log(
        'Memory Match level 15 Picture friends: face up, two misses glow the friend, both pairs, sticker passed',
      );
    }
    for (const level of levels.filter((l) => l !== 15)) {
      const original = page.viewportSize();
      if (level === 10) await page.setViewportSize({ width: 390, height: 844 });
      await launch('memory-match', level);
      await page.evaluate(async () => {
        const g = neo.scene.game;
        const lines = [];
        const say = g.ctx.say.bind(g.ctx);
        g.ctx.say = (id, vars) => {
          lines.push({ id, vars });
          return say(id, vars);
        };
        kit.tapOn(g.views[0].node);
        await kit.sleep(200);
        const before = [g.first, g.seen.size, g.misses, g.hints, g.remaining];
        kit.tapOn(g.views[0].node);
        await kit.sleep(200);
        if (JSON.stringify(before) !== JSON.stringify([g.first, g.seen.size, g.misses, g.hints, g.remaining]))
          throw new Error('Replay changed memory state');
        if (
          lines.length !== 2 ||
          lines.some((l) => l.id !== 'memory.card') ||
          !lines[0].vars.card ||
          lines[0].vars.card !== lines[1].vars.card
        )
          throw new Error('Card reveal/replay did not name its contents');
        const partner = g.cards.findIndex((c, i) => i !== 0 && c.pair === g.cards[0].pair);
        kit.tapOn(g.views[partner].node);
        await kit.until(() => !g.locked);
        g.ctx.say = say;
      });
      await launch('memory-match', level);
      if (level === 1 || level === 8 || level === 10 || level === 12 || level === 13 || level === 14) {
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const first = g.views.findIndex((v) => !v.matched),
            partner = g.cards.findIndex((c, i) => i !== first && c.pair === g.cards[first].pair);
          const wrong = g.cards.findIndex((c, i) => !g.views[i].matched && c.pair !== g.cards[first].pair);
          const pair = async (a, b) => {
            kit.tapOn(g.views[a].node);
            await kit.sleep(180);
            kit.tapOn(g.views[b].node);
            await kit.until(() => !g.locked);
          };
          await pair(first, wrong);
          if (g.misses !== 0) throw new Error('Unseen memory partner counted as a miss');
          await pair(partner, wrong);
          await pair(first, wrong);
          if (g.misses !== 2) throw new Error('Expected exactly two known misses');
          if (g.hints !== 1 || g.hintAt !== partner || !g.seen.has(g.hintAt))
            throw new Error('Hint lacks seen-partner evidence');
          const glow = g.hintAt;
          await pair(wrong, first);
          if (g.hintAt !== glow || g.hints !== 1) throw new Error('Hint moved or charged again');
          const unseen = g.cards.findIndex(
            (c, i) =>
              !g.views[i].matched &&
              !g.seen.has(g.cards.findIndex((other, j) => j !== i && other.pair === c.pair)),
          );
          if (unseen >= 0) {
            const misses = g.misses;
            await pair(unseen, first);
            if (g.misses !== misses || g.hintAt !== glow || g.hints !== 1)
              throw new Error('Exploration moved the known-partner hint');
          }
        });
        assert.ok(await page.evaluate(() => neo.scene.game.hints >= 1));
      }
      if (level === 12) {
        const original = page.viewportSize();
        for (const viewport of [
          { width: 1024, height: 768 },
          { width: 768, height: 1024 },
          { width: 1366, height: 768 },
          { width: 768, height: 1366 },
        ]) {
          await page.setViewportSize(viewport);
          await page.waitForTimeout(150);
          await page.evaluate(async () => {
            const g = neo.scene.game;
            const { clockFace } = await import('/src/games/memory-match/art.ts');
            for (const v of g.views) {
              if (v.node.scale.x * 140 < 140) throw new Error('Clock target below 140');
              const global = v.node.getBounds(),
                scale = neo.view.scale;
              const b = {
                x: global.x / scale,
                y: global.y / scale,
                width: global.width / scale,
                height: global.height / scale,
              };
              if (b.x < 150 || b.y < 90 || b.x + b.width > neo.view.w || b.y + b.height > neo.view.h - 100)
                throw new Error('Clock board clearance');
            }
            for (let time = 0; time < 720; time += 30)
              for (const side of [0, 1]) {
                const face = clockFace(time, side),
                  b = face.getLocalBounds();
                if (b.minX < -70 || b.maxX > 70 || b.minY < -70 || b.maxY > 70)
                  throw new Error('Clock art outside card');
                const scale = g.views[0].node.scale.x;
                if ((side ? face.style.fontSize : face.children[1].style.fontSize) * scale < (side ? 32 : 14))
                  throw new Error('Clock text too small');
                if (!side && 112 * scale < 112) throw new Error('Dial too small');
                face.destroy({ children: true });
              }
          });
        }
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(150);
        await page.evaluate(() => {
          for (const v of neo.scene.game.views) {
            v.front.visible = true;
            v.back.visible = false;
          }
        });
        await screenshot('memory-clock-portrait');
        await page.setViewportSize(original);
        await page.waitForTimeout(150);
        await screenshot('memory-clock-landscape');
        await page.evaluate(async () => {
          const g = neo.scene.game,
            { clockFace } = await import('/src/games/memory-match/art.ts');
          const sheet = new g.ctx.stage.constructor();
          for (const child of g.ctx.stage.children) if (child !== g.background) child.visible = false;
          neo.scene.ui.visible = false;
          for (let time = 0; time < 720; time += 30)
            for (const side of [0, 1]) {
              const face = clockFace(time, side),
                i = (time / 30) * 2 + side;
              face.position.set(80 + (i % 8) * 122, 65 + Math.floor(i / 8) * 125);
              sheet.addChild(face);
            }
          g.ctx.stage.addChild(sheet);
          g.artSheet = sheet;
        });
        await screenshot('memory-clock-all-times');
        await page.evaluate(() => {
          const g = neo.scene.game;
          g.artSheet.destroy({ children: true });
          for (const child of g.ctx.stage.children) child.visible = true;
          neo.scene.ui.visible = true;
        });
        await page.evaluate(() => {
          for (const v of neo.scene.game.views) {
            v.front.visible = v.matched;
            v.back.visible = !v.matched;
          }
        });
      }
      if (level === 13) {
        // Same total: a groups card against the wrong number names its groups and their total; faces upright on a phone.
        const original = page.viewportSize();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(150);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const lines = [];
          const say = g.ctx.say.bind(g.ctx);
          g.ctx.say = (id, vars) => {
            lines.push({ id, vars });
            return say(id, vars);
          };
          const open = (i) => !g.views[i].matched;
          const groups = g.cards.findIndex((c, i) => open(i) && c.side === 0);
          const number = g.cards.findIndex(
            (c, i) => open(i) && c.side === 1 && c.pair !== g.cards[groups].pair,
          );
          if (groups >= 0 && number >= 0) {
            kit.tapOn(g.views[groups].node);
            await kit.sleep(180);
            kit.tapOn(g.views[number].node);
            await kit.until(() => !g.locked);
            const sum = g.sums[g.cards[groups].pair];
            const line = lines.find((l) => l.id === 'memory.total-mix');
            if (!line || !line.vars.groups.includes(' and ') || line.vars.other === line.vars.total)
              throw new Error(`Level 13 mismatch did not explain the groups: ${JSON.stringify(lines)}`);
            if (sum.a + sum.b !== sum.total) throw new Error('Level 13 sum does not add up');
          }
          g.ctx.say = say;
          for (const v of g.views) {
            if (v.node.scale.x * 140 < 100) throw new Error('Level 13 card below 100 units');
            const b = v.node.getBounds(),
              scale = neo.view.scale;
            if (
              b.x < 0 ||
              b.y < 0 ||
              b.x + b.width > neo.view.w * scale ||
              b.y + b.height > neo.view.h * scale
            )
              throw new Error('Level 13 card outside the screen');
            v.front.visible = true;
            v.back.visible = false;
          }
        });
        await screenshot('memory-total-portrait');
        await page.evaluate(() => {
          for (const v of neo.scene.game.views) {
            v.front.visible = v.matched;
            v.back.visible = !v.matched;
          }
        });
        await page.setViewportSize(original);
        await page.waitForTimeout(150);
      }
      if (level === 14) {
        // Same share: the hint cuts the hinted pair's first card into its partner's pieces; a mismatch says which shades
        // more; faces fit upright on a phone.
        const original = page.viewportSize();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(150);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          const hinted = g.cards[g.hintAt].pair;
          g.views.forEach((v, i) => {
            const c = g.cards[i];
            if (c.side === 0 && !v.split) throw new Error('Level 14 first card has no overlay');
            if (c.side === 1 && v.split) throw new Error('Level 14 partner card has an overlay');
            if (v.split && v.split.visible !== (v.matched || c.pair === hinted))
              throw new Error('Level 14 overlay not on the hinted or matched pair only');
          });
          const lines = [];
          const say = g.ctx.say.bind(g.ctx);
          g.ctx.say = (id, vars) => {
            lines.push({ id, vars });
            return say(id, vars);
          };
          const open = (i) => !g.views[i].matched;
          const a = g.cards.findIndex((c, i) => open(i)),
            b = g.cards.findIndex((c, i) => open(i) && c.pair !== g.cards[a].pair);
          if (b >= 0) {
            kit.tapOn(g.views[a].node);
            await kit.sleep(180);
            kit.tapOn(g.views[b].node);
            await kit.until(() => !g.locked);
            const line = lines.find((l) => l.id === 'memory.share-mix');
            if (!line || ![line.vars.first, line.vars.second].includes(line.vars.bigger))
              throw new Error(`Level 14 mismatch did not compare the shares: ${JSON.stringify(lines)}`);
          }
          g.ctx.say = say;
          for (const v of g.views) {
            if (v.node.scale.x * 140 < 100) throw new Error('Level 14 card below 100 units');
            const r = v.node.getBounds(),
              scale = neo.view.scale;
            if (
              r.x < 0 ||
              r.y < 0 ||
              r.x + r.width > neo.view.w * scale ||
              r.y + r.height > neo.view.h * scale
            )
              throw new Error('Level 14 card outside the screen');
            v.front.visible = true;
            v.back.visible = false;
          }
        });
        await screenshot('memory-share-portrait');
        await page.evaluate(() => {
          for (const v of neo.scene.game.views) {
            v.front.visible = v.matched;
            v.back.visible = !v.matched;
          }
        });
        await page.setViewportSize(original);
        await page.waitForTimeout(150);
      }
      if (level === 10) {
        await page.evaluate(async () => {
          const { NUMBER_WORDS } = await import('/src/games/memory-match/logic.ts');
          const g = neo.scene.game;
          if (g.cards.length !== 10 || new Set(g.cards.map((card) => card.pair)).size !== 5)
            throw new Error('Number words should deal five distinct pairs');
          for (const [pair, word] of NUMBER_WORDS.entries()) {
            for (const side of [0, 1]) {
              const face = g.face({ pair, side });
              const expected = side ? String(pair + 1) : word;
              const bounds = face.getLocalBounds();
              if (face.text !== expected || bounds.width > 116 || bounds.height > 116)
                throw new Error(
                  `Number word face did not fit: ${expected}, ${bounds.width}×${bounds.height}`,
                );
              face.destroy();
            }
          }
          for (const [i, v] of g.views.entries()) {
            const card = g.cards[i];
            const word = NUMBER_WORDS[card.pair];
            if (
              g.labelOf(i) !== word ||
              v.front.children[1].text !== (card.side ? String(card.pair + 1) : word)
            )
              throw new Error('Number word cards disagree with their spoken identity');
            if (v.node.scale.x * 140 < 100) throw new Error('Number word card below 100 units');
            v.front.visible = true;
            v.back.visible = false;
          }
        });
        await screenshot('memory-number-words-portrait');
        await page.evaluate(() => {
          for (const v of neo.scene.game.views) {
            v.front.visible = v.matched;
            v.back.visible = !v.matched;
          }
        });
      }
      await page.evaluate(async () => {
        const g = neo.scene.game;
        for (const pair of new Set(g.cards.map((card) => card.pair))) {
          const ids = g.cards.map((c, i) => (c.pair === pair ? i : -1)).filter((i) => i >= 0);
          if (g.views[ids[0]].matched) continue;
          kit.tapOn(g.views[ids[0]].node);
          await kit.sleep(180);
          kit.tapOn(g.views[ids[1]].node);
          if (!(await kit.until(() => !g.locked))) throw new Error('Memory pair stayed locked');
        }
      });
      await finished('memory-match');
      if (level === 12) {
        await launch('memory-match', level);
        await page.evaluate(async () => {
          const g = neo.scene.game;
          kit.tapOn(g.views[0].node);
          await kit.sleep(200);
          const wrong = g.cards.findIndex((c) => c.pair !== g.cards[0].pair);
          kit.tapOn(g.views[wrong].node);
          neo.go.hub();
        });
        await scene('HomeScene');
        await page.waitForTimeout(1500);
      }
      if (level === 10) await page.setViewportSize(original);
      log(`Memory Match level ${level}: matching and reward passed`);
    }
  }

  return { memory };
}
