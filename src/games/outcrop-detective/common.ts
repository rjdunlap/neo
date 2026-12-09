import type { Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import type { Deposit, Pattern, Reason, Rock } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** The five layer colours a round draws three from. */
export const LAYER_COLOURS = [
  swatch.peach,
  swatch.teal,
  swatch.yellow,
  swatch.lavender,
  swatch.green,
] as const;
export const DARK = { fill: 0x4a4458, line: 0x2b2440 };
export const SAND = { fill: 0xf3dca0, line: 0xd9b56a };

export interface Look {
  pattern: Record<Deposit, Pattern>;
  colour: Record<Deposit, number>;
  side: 'left' | 'right';
  /** Level 3: the pale rock's colour (a layer colour no layer of this round has), drawn light and speckled. */
  pale?: number;
}

/** The pale rock's paint: its colour's light fill, speckled with its line. */
export const paleOf = (look: Look) => LAYER_COLOURS[look.pale ?? 3];

/** One layer's pattern drawn into a rectangle (x0, y0, w, h), in its colour. */
export function drawPattern(
  g: Graphics,
  p: Pattern,
  x0: number,
  y0: number,
  w: number,
  h: number,
  c: { fill: number; line: number; light: number },
) {
  g.rect(x0, y0, w, h).fill(c.light);
  const s = Math.max(0.5, Math.min(1.2, h / 70));
  const mark = { color: c.line, width: 2.5 * s };
  if (p === 'dotted') {
    for (let y = y0 + 12 * s, row = 0; y < y0 + h - 6 * s; y += 18 * s, row++)
      for (let x = x0 + (row % 2 ? 18 : 9) * s; x < x0 + w - 4 * s; x += 18 * s)
        g.circle(x, y, 3.2 * s).fill(c.line);
  } else if (p === 'striped') {
    for (let y = y0 + 10 * s; y < y0 + h - 4 * s; y += 14 * s)
      g.moveTo(x0 + 3, y)
        .lineTo(x0 + w - 3, y)
        .stroke(mark);
  } else if (p === 'pebbled') {
    let k = 0;
    for (let y = y0 + 12 * s; y < y0 + h - 6 * s; y += 20 * s)
      for (let x = x0 + 12 * s + (k % 3) * 4 * s; x < x0 + w - 8 * s; x += 26 * s, k++)
        g.ellipse(x, y + ((k * 7) % 5) * s, (6 + (k % 3)) * s, 4.5 * s)
          .fill(c.fill)
          .stroke({ color: c.line, width: 1.5 * s });
  } else if (p === 'wavy') {
    for (let y = y0 + 12 * s; y < y0 + h - 6 * s; y += 16 * s) {
      g.moveTo(x0 + 3, y);
      for (let x = x0 + 3; x <= x0 + w - 3; x += 6) g.lineTo(x, y + Math.sin((x - x0) / (8 * s)) * 3.5 * s);
      g.stroke(mark);
    }
  } else {
    const q = 14 * s;
    for (let y = y0 + 3, r = 0; y < y0 + h - q / 2; y += q, r++)
      for (let x = x0 + 3 + (r % 2) * q; x < x0 + w - q / 2; x += 2 * q)
        g.rect(x, y, Math.min(q, x0 + w - 3 - x), Math.min(q, y0 + h - y)).fill(c.fill);
  }
}

/** What a frame shows: the layers bottom to top, how far up the dark rock reaches (in layers), and the sand drift. */
export interface Section {
  layers: Deposit[];
  /** Null: no dark rock (yet). 0: a lump on the floor. 1–3: it cuts that many layers. */
  dark: number | null;
  /** Level 3: the pale rock the same way, and which rock runs unbroken where they cross (null: hidden or not both). */
  pale?: number | null;
  later?: Rock | null;
  sand: boolean;
  /** Level 5: the rock whose top a tall drift (the cap) hides, from just below B's top up through C. */
  cap?: Rock | null;
  /**
   * Level 5: the height (in layers) where the rocks cross, lower than level 3's middle of B, so a strip of the
   * hidden rock shows in B between the crossing drift and the cap.
   */
  low?: boolean;
  /** Level 6: the two rocks stand upright apart and never meet, so neither is drawn cut by the other. */
  apart?: boolean;
  /** Red rings: two layers (the stack is wrong) or the dark rock's contact with a layer. */
  pulse: Reason | null;
}

/** A cross-section in a w × h frame centred on (0, 0). */
export function drawSection(g: Graphics, w: number, h: number, look: Look, s: Section) {
  const x0 = -w / 2;
  const y0 = -h / 2;
  g.roundRect(x0, y0, w, h, 16).fill(swatch.blue.light).stroke({ color: wood.line, width: 4 });
  const floor = y0 + h - 10;
  const lh = (h - 70) / 3;
  const inner = { x: x0 + 10, w: w - 20 };
  g.rect(inner.x, floor, inner.w, 6).fill(wood.line);
  const yOf = (i: number) => floor - (i + 1) * lh;
  s.layers.forEach((d, i) => {
    drawPattern(g, look.pattern[d], inner.x, yOf(i), inner.w, lh, LAYER_COLOURS[look.colour[d]]);
    g.circle(inner.x + 18, yOf(i) + lh / 2, 14)
      .fill(swatch.white.fill)
      .stroke({ color: ink, width: 2 });
  });
  const sign = look.side === 'left' ? -1 : 1;
  const darkX = sign * (s.apart ? 0.22 : 0.18) * w;
  const darkW = Math.max(34, w * 0.15);
  const topOf = (n: number) => (n === 0 ? floor - lh * 0.45 : floor - n * lh);
  /** The pale rock's centre at a height (layers above the floor): it slants across, crossing the dark rock inside B. */
  // Level 5 crosses lower in B and slants more steeply, so the crossing drift stays small and clear of the cap.
  const crossUp = s.low ? 1.1 : 1.5;
  const paleX = (up: number) =>
    s.apart
      ? -sign * 0.22 * w
      : sign * w * Math.min(0.4, s.low ? 0.18 + 0.32 * (up - crossUp) : -0.2 + 0.253 * up);
  const paleW = darkW * 0.85;
  const drawDark = (n: number, gap: boolean) => {
    const top = topOf(n);
    const pts = [
      darkX - darkW / 2 - 6,
      floor,
      darkX - darkW / 2,
      top + 6,
      darkX - darkW / 2 + 6,
      top,
      darkX + darkW / 2 - 6,
      top,
      darkX + darkW / 2,
      top + 6,
      darkX + darkW / 2 + 6,
      floor,
    ];
    // A rock that cuts the other is drawn over it with a thin gap on each side.
    if (gap) g.poly(pts).stroke({ color: swatch.blue.light, width: 10 });
    g.poly(pts).fill(DARK.fill).stroke({ color: DARK.line, width: 3 });
    // Layers laid after the dark rock lie across its flat top.
    if (s.layers.slice(n).length)
      g.moveTo(darkX - darkW / 2 - 4, top)
        .lineTo(darkX + darkW / 2 + 4, top)
        .stroke({ color: DARK.line, width: 3 });
  };
  const drawPale = (n: number, gap: boolean) => {
    const top = topOf(n);
    const up = (floor - top) / lh;
    const [b, t] = [paleX(0), paleX(up)];
    const pts = [b - paleW / 2, floor, t - paleW / 2, top, t + paleW / 2, top, b + paleW / 2, floor];
    const c = paleOf(look);
    if (gap) g.poly(pts).stroke({ color: swatch.blue.light, width: 10 });
    g.poly(pts).fill(c.light).stroke({ color: c.line, width: 3 });
    for (let k = 0.2; k < up; k += 0.35)
      g.circle(paleX(k) + (((k * 37) % 1) - 0.5) * paleW * 0.5, floor - k * lh, 2.4).fill(c.line);
    if (s.layers.slice(n).length)
      g.moveTo(t - paleW / 2 - 4, top)
        .lineTo(t + paleW / 2 + 4, top)
        .stroke({ color: c.line, width: 3 });
  };
  const rocks: [Rock, number][] = [];
  if (s.dark != null) rocks.push(['X', s.dark]);
  if (s.pale != null) rocks.push(['Y', s.pale]);
  // The later rock is drawn last, so it runs unbroken through the earlier one (unless the rocks stand apart).
  if (rocks.length === 2 && s.later === 'X' && !s.apart) rocks.reverse();
  rocks.forEach(([rock, n], i) => (rock === 'X' ? drawDark : drawPale)(n, i === 1 && !!s.later && !s.apart));
  const dots = (x: number, y: number) => {
    for (const [dx, dy] of [
      [-0.6, -0.1],
      [0.3, 0.2],
      [0.8, -0.2],
      [-0.2, 0.35],
    ])
      g.circle(x + dx * darkW, y + dy * lh, 2.5).fill(SAND.line);
  };
  if (s.cap) {
    // A tall drift over one rock's top, wider than the rock, so its edges show only C and sky.
    const cx = s.cap === 'X' ? darkX : paleX(2.4);
    const half = (s.cap === 'X' ? darkW / 2 : paleW / 2) + darkW * 0.4;
    const left = Math.max(inner.x, cx - half);
    const right = Math.min(inner.x + inner.w, cx + half);
    const top = y0 + 14;
    const bottom = floor - 1.85 * lh;
    g.roundRect(left, top, right - left, bottom - top, 22)
      .fill(SAND.fill)
      .stroke({ color: SAND.line, width: 3 });
    dots((left + right) / 2, (top + bottom) / 2);
  }
  if (s.sand && s.low) {
    // Level 5's crossing drift: small, low in B, just over where the two rocks cross.
    const y = floor - crossUp * lh;
    g.ellipse(darkX, y, darkW * 1.25, lh * 0.45)
      .fill(SAND.fill)
      .stroke({ color: SAND.line, width: 3 });
    dots(darkX, y);
  } else if (s.sand) {
    // Level 2's drift over where the dark rock meets B is also where level 3's rocks cross.
    const y = floor - 1.5 * lh;
    g.ellipse(darkX, y + 4, darkW * 1.6, lh * 0.75)
      .fill(SAND.fill)
      .stroke({ color: SAND.line, width: 3 });
    dots(darkX, y);
  }
  if (s.pulse) {
    const ring = { color: swatch.red.fill, width: 6 };
    const p = s.pulse;
    if (p.rule === 'stack') {
      const top = s.layers.indexOf(p.upper);
      const low = s.layers.indexOf(p.lower);
      for (const i of [top, low].filter((i) => i >= 0))
        g.roundRect(inner.x + 2, yOf(i) + 2, inner.w - 4, lh - 4, 8).stroke(ring);
    } else if (p.rule === 'cross') {
      g.circle(darkX, floor - crossUp * lh, Math.max(darkW, lh * 0.55)).stroke(ring);
    } else {
      const i = 'ABC'.indexOf(p.layer);
      const y = p.rule === 'cover' ? floor - i * lh : yOf(i) + lh / 2;
      g.circle(p.rock === 'Y' ? paleX((floor - y) / lh) : darkX, y, Math.max(darkW, lh * 0.55)).stroke(ring);
    }
  }
}
