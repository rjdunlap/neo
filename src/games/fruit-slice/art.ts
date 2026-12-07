import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import type { BackdropStyle } from '../../art/scenery';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { COLOR, fruitArt } from './common';
import { piecesOf, SIGN_W, TOKEN, type Kind, type Mood, type Plan, type Pt, type Sign } from './logic';

// The gameplay's drawing, imported only by `game.ts` so it stays in the lazy chunk; what the listing (`index.ts`)
// also draws stays in `common.ts`.

/** Each mood's sky and hills; the picnic adds a blanket under the basket and the sunset a low half sun. */
export const MOOD_SKY: Record<Mood, BackdropStyle> = {
  morning: {
    sky: [0x9fd8f5, 0xfff6e0],
    hills: [0x9fd8f5, 0x7cc7ec, 0xffe7a3],
    horizon: 0.78,
    clouds: 3,
    sun: true,
    seed: 131,
  },
  picnic: {
    sky: [0xbfe6fb, 0xf3fbe8],
    hills: [0xbfe6fb, swatch.green.fill, swatch.green.light],
    horizon: 0.78,
    clouds: 2,
    sun: true,
    seed: 47,
  },
  sunset: {
    sky: [swatch.orange.light, swatch.pink.light],
    hills: [swatch.pink.light, swatch.pink.fill, swatch.yellow.light],
    horizon: 0.78,
    clouds: 2,
    seed: 88,
  },
};

/** One of an orange's three wedges at level 10: the art behind a 120° sector mask, with a pale pith on its cut edges. */
export function wedgeArt(kind: Kind, a0: number, a1: number): Container {
  const c = new Container();
  const art = fruitArt(kind);
  const mask = new Graphics().moveTo(0, 0).arc(0, 0, 90, a0, a1).lineTo(0, 0).fill(0xffffff);
  art.mask = mask;
  const pith = new Graphics();
  for (const a of [a0, a1]) pith.moveTo(0, 0).lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
  pith.stroke({ width: 5, color: swatch.white.fill, cap: 'round' });
  c.addChild(art, mask, pith);
  return c;
}

/** Level 10's put-back token on (0, 0): a white card with the fruit and one dot per piece it cuts into. */
export function tokenArt(kind: Kind): Container {
  const t = new Container();
  const card = new Graphics()
    .roundRect(-TOKEN / 2 + 2, -TOKEN / 2 + 2, TOKEN - 4, TOKEN - 4, 20)
    .fill(0xffffff)
    .stroke({ width: 5, color: wood.line });
  const art = fruitArt(kind);
  art.scale.set(0.55);
  art.position.set(0, -10);
  const dots = new Graphics();
  const n = piecesOf(kind);
  for (let d = 0; d < n; d++) dots.circle((d - (n - 1) / 2) * 18, 34, 6).fill(ink);
  t.addChild(card, art, dots);
  return t;
}

/** The `n`th little piece in the bowl (counting from 0), seven to a row. */
export function bowlChip(kind: Kind, n: number): Graphics {
  const chip = new Graphics()
    .circle(0, 0, 13)
    .fill(swatch[COLOR[kind]].fill)
    .stroke({ width: 3, color: swatch[COLOR[kind]].line });
  chip.position.set(-48 + (n % 7) * 16, -28 - Math.floor(n / 7) * 14);
  return chip;
}

/** The picnic's red-checked blanket the basket (at `b`) sits on, wider at the front. */
export function drawBlanket(g: Graphics, b: Pt, v: View) {
  const [top, bottom, rows, cols] = [b.y - 30, Math.min(v.h - 6, b.y + 60), 3, 8];
  const xAt = (x: number, y: number) => b.x + x * (0.8 + (0.2 * (y - top)) / (bottom - top));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [y0, y1] = [top + ((bottom - top) * r) / rows, top + ((bottom - top) * (r + 1)) / rows];
      const [x0, x1] = [-200 + (400 * c) / cols, -200 + (400 * (c + 1)) / cols];
      g.poly([xAt(x0, y0), y0, xAt(x1, y0), y0, xAt(x1, y1), y1, xAt(x0, y1), y1]).fill(
        (r + c) % 2 ? swatch.white.fill : swatch.red.fill,
      );
    }
  }
  g.poly([
    xAt(-200, top),
    top,
    xAt(200, top),
    top,
    xAt(200, bottom),
    bottom,
    xAt(-200, bottom),
    bottom,
  ]).stroke({
    width: 4,
    color: swatch.red.line,
    join: 'round',
  });
}

/** The sunset's sun sinks behind the far hills, so about half of it shows. */
export function drawLowSun(g: Graphics, v: View) {
  g.circle(v.w * 0.28, v.h * MOOD_SKY.sunset.horizon - 130, 90).fill(swatch.yellow.fill);
}

/** The basket the fruit are tossed from, on (0, 0); its weave darkens at sunset. */
export function basketArt(mood: Mood): Graphics {
  const weave = mood === 'sunset' ? swatch.brown.line : wood.line;
  const g = new Graphics()
    .moveTo(-110, -40)
    .lineTo(110, -40)
    .lineTo(90, 40)
    .lineTo(-90, 40)
    .closePath()
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line, join: 'round' });
  for (let x = -80; x <= 80; x += 32) g.moveTo(x, -36).lineTo(x * 0.85, 36);
  g.moveTo(-100, 0).lineTo(100, 0).stroke({ width: 3, color: weave, alpha: 0.6 });
  g.roundRect(-118, -50, 236, 16, 8).fill(wood.light).stroke({ width: 4, color: wood.line });
  return g;
}

/** The teal bowl the cut halves land in, on (0, 0). */
export function bowlArt(): Graphics {
  return new Graphics()
    .moveTo(-80, -40)
    .bezierCurveTo(-78, 30, 78, 30, 80, -40)
    .closePath()
    .fill(swatch.teal.fill)
    .stroke({ width: 5, color: swatch.teal.line, join: 'round' })
    .ellipse(0, -40, 80, 12)
    .fill(swatch.teal.light)
    .stroke({ width: 4, color: swatch.teal.line })
    .roundRect(-26, 22, 52, 12, 6)
    .fill(swatch.teal.line);
}

/** The bowl's yellow lid, on while the bowl holds what the sign asks and waits to be sent. */
export function drawLid(g: Graphics, on: boolean) {
  g.clear();
  if (!on) return;
  g.ellipse(0, -48, 86, 26)
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.yellow.line })
    .circle(0, -74, 12)
    .fill(swatch.yellow.light)
    .stroke({ width: 4, color: swatch.yellow.line });
}

/** The first swipe's white arrow through a fruit at `at`, grown to `k` (0 to 1) of its length. */
export function drawSwipeArrow(g: Graphics, at: Pt, k: number) {
  const x0 = at.x - 110,
    x1 = at.x - 110 + 220 * Math.min(1, k * 1.3);
  g.moveTo(x0, at.y).lineTo(x1, at.y).stroke({ width: 10, color: 0xffffff, alpha: 0.85, cap: 'round' });
  g.poly([x1, at.y - 18, x1 + 24, at.y, x1, at.y + 18]).fill({ color: 0xffffff, alpha: 0.85 });
}

/** A still board's hint: a pulsing dashed yellow line from `a` to `b`. */
export function drawHintLine(g: Graphics, a: Pt, b: Pt, clock: number) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len,
    uy = (b.y - a.y) / len;
  for (let d = 0; d < len; d += 36) {
    const e = Math.min(len, d + 20);
    g.moveTo(a.x + ux * d, a.y + uy * d).lineTo(a.x + ux * e, a.y + uy * e);
  }
  g.stroke({
    width: 8,
    color: swatch.yellow.fill,
    alpha: 0.6 + 0.3 * Math.sin(clock * 5),
    cap: 'round',
  });
}

/** A still board's stroke so far: one straight glowing line from where it started. */
export function drawLineTrail(g: Graphics, start: Pt, last: Pt) {
  g.moveTo(start.x, start.y)
    .lineTo(last.x, last.y)
    .stroke({ width: 16, color: swatch.yellow.fill, alpha: 0.35, cap: 'round' });
  g.moveTo(start.x, start.y)
    .lineTo(last.x, last.y)
    .stroke({ width: 6, color: 0xffffff, alpha: 0.95, cap: 'round' });
  g.circle(start.x, start.y, 10).fill(0xffffff);
}

/** The swipe's fading white ribbon with sparkles, from points stamped `t` that live `life` seconds. */
export function drawRibbon(
  g: Graphics,
  trail: readonly { x: number; y: number; t: number }[],
  clock: number,
  life: number,
) {
  for (let i = 1; i < trail.length; i++) {
    const p = trail[i - 1],
      q = trail[i];
    const a = 1 - (clock - q.t) / life;
    g.moveTo(p.x, p.y)
      .lineTo(q.x, q.y)
      .stroke({ width: 4 + 12 * a, color: 0xffffff, alpha: 0.8 * a, cap: 'round' });
  }
  // Sparkles along the ribbon.
  for (let i = 0; i < trail.length; i += 3) {
    const p = trail[i];
    const a = 1 - (clock - p.t) / life;
    g.circle(p.x, p.y, 4 * a + 1).fill({ color: swatch.yellow.fill, alpha: a });
  }
}

/**
 * The sign's card and what it asks for, added to `sign` (centred on 0, 0): the kind, a fruit trio, two rows with what
 * is left, the two-line cover, a line board's count, or a count with its dots (in twos when `s.per` is 2). `linesUsed`
 * pales the cover's drawn line; `lineN` is a line board's fruit count.
 */
export function fillSign(
  sign: Container,
  mode: Plan['mode'],
  s: Sign | undefined,
  linesUsed: number,
  lineN: number,
) {
  const card = new Graphics()
    .roundRect(-SIGN_W / 2, -SIGN_W / 2, SIGN_W, SIGN_W, 22)
    .fill(0xffffff)
    .stroke({ width: 6, color: wood.line });
  sign.addChild(card);
  const add = (c: Container, x: number, y: number, scale = 1) => {
    c.position.set(x, y);
    c.scale.set(c.scale.x * scale);
    sign.addChild(c);
  };
  if (mode === 'kind') add(fruitArt(s!.rows[0].kind!), 0, 4, 0.9);
  else if (mode === 'fruit') {
    add(fruitArt('apple'), -36, -24, 0.5);
    add(fruitArt('pear'), 36, -24, 0.5);
    add(fruitArt('grapes'), 0, 30, 0.5);
  } else if (mode === 'two') {
    s!.rows.forEach((r, i) => {
      const y = i === 0 ? -36 : 36;
      add(fruitArt(r.kind!), -40, y, 0.5);
      add(label(r.cut >= r.n ? '✓' : String(r.n - r.cut), 52, ink), 30, y);
    });
  } else if (mode === 'cover') {
    // Two lines; the one already drawn turns pale.
    [-30, 30].forEach((y, i) => {
      const used = i < linesUsed;
      const g = new Graphics()
        .moveTo(-58, y + 12)
        .lineTo(58, y - 12)
        .stroke({ width: 10, color: used ? 0xd8d8d8 : swatch.yellow.line, cap: 'round' });
      for (const x of [-30, 0, 30])
        g.circle(x, y + 12 - (x + 58) * (24 / 116), 9).fill(used ? 0xe8e8e8 : swatch.red.fill);
      add(g, 0, 0);
    });
  } else if (mode === 'line') {
    add(label(String(lineN), 64, ink), 0, -26);
    const g = new Graphics()
      .moveTo(-60, 40)
      .lineTo(60, 20)
      .stroke({ width: 6, color: swatch.yellow.line, cap: 'round' });
    for (const x of [-30, 10]) g.circle(x, 35 - (x + 60) / 6, 9).fill(swatch.red.fill);
    add(g, 0, 0);
  } else if (s) {
    // A count: the numeral and its dots (in twos at level 8).
    const n = s.rows[0].n;
    add(label(String(n), 64, ink), 0, -28);
    const dots = new Graphics();
    const per = s.per;
    const cols = Math.min(6, Math.ceil(n / (per > 1 ? 2 : 1)));
    for (let i = 0; i < n; i++) {
      const k = per > 1 ? Math.floor(i / 2) : i;
      const col = k % cols,
        row = Math.floor(k / cols);
      const dx = per > 1 ? (i % 2 ? 5 : -5) : 0;
      dots.circle(-((cols - 1) * 22) / 2 + col * 22 + dx, 28 + row * 22, per > 1 ? 6 : 8).fill(ink);
    }
    add(dots, 0, 0);
  }
}
