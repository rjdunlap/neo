// Daily device check driver (docs/device-checks/). Dev server running; usage:
//   node scripts/device-check.cjs <up|side|laptop|pad> <url> <out.json> <game-id|@daily>...
// Screens: @daily (Today's six), @home (the yard), @map (the island map), @land:<id> (a place).
// Env: SHOTS=<dir> saves a screenshot per run, DSF=2 for 2x pictures, WAIT=<ms> before measuring (default 4000).
const { chromium } = require('playwright');
const [setup, url, out, ...ids] = process.argv.slice(2);
const SETUPS = {
  up: {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    insets: [47, 0, 34, 0],
    phone: true,
  },
  side: {
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    insets: [0, 47, 21, 47],
    phone: true,
  },
  laptop: { viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false, insets: [0, 0, 0, 0] },
  pad: {
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
    insets: [0, 0, 0, 0],
    pad: true,
  },
};
const S = SETUPS[setup];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({
    viewport: S.viewport,
    hasTouch: S.hasTouch,
    isMobile: S.isMobile,
    deviceScaleFactor: Number(process.env.DSF || 1),
  });
  await ctx.addInitScript(
    ({ insets, pad }) => {
      const [t, r, b, l] = insets;
      const st = document.createElement('style');
      st.textContent = `#safe-area{padding:${t}px ${r}px ${b}px ${l}px !important} :root{--safe-top:${t}px;--safe-right:${r}px;--safe-bottom:${b}px;--safe-left:${l}px}`;
      document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
      window.__errs = [];
      window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
      window.addEventListener('unhandledrejection', (e) =>
        window.__errs.push('rejection: ' + String(e.reason?.message ?? e.reason)),
      );
      if (pad) {
        const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false }));
        window.__pad = {
          id: 'Standard pad',
          index: 0,
          connected: true,
          mapping: 'standard',
          timestamp: 0,
          axes: [0, 0, 0, 0],
          buttons,
        };
        navigator.getGamepads = () => [window.__pad, null, null, null];
      }
    },
    { insets: S.insets, pad: !!S.pad },
  );
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => errs.push('pageerror: ' + String(e.message).slice(0, 200)));
  await page.goto(url);
  await page.waitForSelector('.chooser__place', { timeout: 60000 });
  await page.locator('.chooser__place').first().click();
  await page.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit, null, {
    timeout: 60000,
  });
  await sleep(2500);
  await page.evaluate(() => {
    kit.store.data.settings.howToCards = false;
  });
  const plan = await page.evaluate(async (ids) => {
    const { gameById } = await import('/src/games/registry.ts');
    return ids.map((id) => {
      if (id.startsWith('@')) return { id, runs: [{ level: 0, band: null }] };
      const g = gameById(id);
      if (!g) return { id, missing: true };
      let top = { level: 0, band: null },
        first = null;
      for (const b of g.bands) {
        const r = g.levels(b);
        if (!first && r.min <= 1) first = { level: r.min, band: b };
        if (r.max >= top.level) top = { level: r.max, band: b };
      }
      first ??= { level: g.levels(g.bands[0]).min, band: g.bands[0] };
      const runs = [first];
      if (top.level !== first.level) runs.push(top);
      return {
        id,
        runs,
        upright: !!g.upright,
        uprightLevels: g.uprightLevels ?? null,
        inputs: g.inputs ?? null,
      };
    });
  }, ids);
  const results = [];
  const press = async (i, ms = 120) => {
    await page.evaluate((i) => {
      __pad.buttons[i].pressed = true;
      __pad.buttons[i].value = 1;
      __pad.timestamp++;
    }, i);
    await sleep(ms);
    await page.evaluate((i) => {
      __pad.buttons[i].pressed = false;
      __pad.buttons[i].value = 0;
      __pad.timestamp++;
    }, i);
    await sleep(150);
  };
  for (const p of plan) {
    if (p.missing) {
      results.push({ id: p.id, missing: true });
      continue;
    }
    for (const run of p.runs) {
      errs.length = 0;
      const rec = { id: p.id, level: run.level, band: run.band, setup };
      try {
        await page
          .evaluate(
            ({ id, band, level }) => {
              window.__errs = [];
              if (!id.startsWith('@')) {
                const s = kit.store.stats(id);
                s.level = level;
                s.pinned = level;
              }
              if (id === '@daily') {
                neo.go.hub();
                setTimeout(() => neo.go.daily(), 1500);
              } else if (id === '@home') {
                // The first place on "Who's playing?" plays as a guest, and a guest's Home is the six: adopt it.
                const e = kit.store.entry;
                if (e?.guest) kit.store.setGuest(e.id, false);
                neo.go.hub();
              } else if (id === '@map') neo.go.explore('places');
              else if (id.startsWith('@land:')) neo.go.land(id.slice(6));
              else neo.go.game(id, band, undefined, false, undefined, level);
            },
            { id: p.id, band: run.band, level: run.level },
          )
          .catch(() => {});
        if (p.id.startsWith('@')) {
          await sleep(p.id === '@daily' ? 1700 : 300);
          await page.waitForFunction(
            () => !neo.switching && neo.scene && neo.scene.constructor.name !== 'GameScene',
            null,
            { timeout: 30000 },
          );
          rec.scene = await page.evaluate(() => neo.scene.constructor.name);
        } else
          await page.waitForFunction(
            () => !neo.switching && neo.scene?.constructor?.name === 'GameScene',
            null,
            { timeout: 30000 },
          );
        await sleep(Number(process.env.WAIT || 4000));
        Object.assign(
          rec,
          await page.evaluate(async (phone) => {
            const { touchSpots, jumpTarget } = await import('/src/app/pad-pointer.ts');
            const W = innerWidth,
              H = innerHeight,
              ins = neo.insets;
            const safe = { x0: ins.left, y0: ins.top, x1: W - ins.right, y1: H - ins.bottom };
            const turning = document.documentElement.classList.contains('turning');
            const stage = neo.pixi.stage;
            const spots = touchSpots(stage, { w: W, h: H });
            const small = [],
              off = [],
              miss = [];
            const boundary = neo.pixi.renderer.events.rootBoundary;
            for (const s of spots) {
              const c = s.ref;
              if (!c) continue;
              const sc = Math.hypot(c.worldTransform.a, c.worldTransform.b) || 1;
              let w, h, bx, by;
              const hit = c.hitArea;
              if (hit && hit.radius !== undefined) {
                w = h = 2 * hit.radius * sc;
                bx = s.x - w / 2;
                by = s.y - h / 2;
              } else if (hit && hit.width !== undefined) {
                w = hit.width * sc;
                h = hit.height * sc;
                bx = s.x - w / 2;
                by = s.y - h / 2;
              } else {
                const b = c.getBounds();
                w = b.width;
                h = b.height;
                bx = b.x;
                by = b.y;
              }
              const name = (c.label || c.constructor.name) + '@' + Math.round(s.x) + ',' + Math.round(s.y);
              if (phone && Math.min(w, h) < 40) small.push(name + ' ' + Math.round(w) + 'x' + Math.round(h));
              if (s.x < safe.x0 || s.x > safe.x1 || s.y < safe.y0 || s.y > safe.y1) off.push(name);
              const got = boundary.hitTest(s.x, s.y);
              let ok = false;
              for (let q = got; q; q = q.parent)
                if (q === c) {
                  ok = true;
                  break;
                }
              if (!ok) miss.push(name);
            }
            const tiny = [];
            const walk = (o) => {
              if (!o.visible || o.alpha <= 0.02 || o.destroyed) return;
              if (typeof o.text === 'string' && o.style && o.text && o.text.trim()) {
                const fs = Number(o.style?.fontSize) || 0;
                const sc = Math.hypot(o.worldTransform.a, o.worldTransform.b);
                const px = fs * sc;
                const b = o.getBounds();
                const onScreen = b.x < W && b.y < H && b.x + b.width > 0 && b.y + b.height > 0;
                if (onScreen && px > 0 && px < (phone ? 11 : 12))
                  tiny.push(o.text.slice(0, 30).replace(/\n/g, ' ') + ' ' + px.toFixed(1) + 'px');
              }
              for (const ch of o.children ?? []) walk(ch);
            };
            walk(stage);
            // pad arrow-jump reach (BFS)
            let reach = null;
            if (spots.length > 1) {
              const seen = new Set([0]);
              const q = [0];
              const short = Math.min(W, H);
              while (q.length) {
                const i = q.shift();
                for (let d = 0; d < 4; d++) {
                  const t = jumpTarget(spots, spots[i], d, short);
                  const j = t ? spots.indexOf(t) : -1;
                  if (j >= 0 && !seen.has(j)) {
                    seen.add(j);
                    q.push(j);
                  }
                }
              }
              reach = seen.size + '/' + spots.length;
            }
            return {
              turning,
              spots: spots.length,
              small: [...new Set(small)].slice(0, 6),
              off: off.slice(0, 6),
              miss: miss.slice(0, 6),
              tiny: [...new Set(tiny)].slice(0, 6),
              reach,
            };
          }, !!S.phone),
        );
        if (S.pad) {
          await press(15, 200);
          await sleep(300);
          rec.padHand = await page.evaluate(() => {
            const sc = neo.scene;
            const ptr = sc.pointer ?? neo.padPointer;
            const ctl = !!sc.game?.control;
            return { pointer: !!ptr && !!ptr.layer?.visible && ptr.layer.parent != null, control: ctl };
          });
          await press(0);
          await press(9);
          await sleep(400);
          rec.paused = await page.evaluate(() => neo.paused);
          await press(9);
          await sleep(400);
          rec.resumed = await page.evaluate(() => !neo.paused);
          if (!rec.resumed) {
            await press(1);
            await sleep(300);
            rec.resumedB = await page.evaluate(() => !neo.paused);
          }
        }
        if (process.env.SHOTS)
          await page.screenshot({ path: `${process.env.SHOTS}/${setup}-${p.id}-${run.level}.png` });
      } catch (e) {
        rec.fail = String(e.message).slice(0, 200);
      }
      rec.errors = [...new Set([...errs, ...(await page.evaluate(() => window.__errs).catch(() => []))])]
        .filter((e) => !/favicon|Failed to load resource|speechSynthesis|AudioContext/.test(e))
        .slice(0, 4);
      results.push(rec);
      console.log(JSON.stringify(rec));
    }
  }
  require('fs').writeFileSync(out, JSON.stringify(results, null, 1));
  await browser.close();
})();
