import { Graphics } from 'pixi.js';
import { cheek, ink, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import { domePath } from '../../art/shapes';
import { ORDER_HW, ORDER_SLOT_RADIUS, type Layout, type Pt } from './layout';
import type { StageLook } from './stages';

// The gameplay's drawing, imported only by `game.ts` so it stays in the round's lazy chunk. Each helper draws into the
// `Graphics` it is given (clearing it first) from what it is told, and reads no game state.

/** How many bulbs hang on the garland; each lit one is a bit of progress. */
export const BULBS = 8;

/** The gold of a lit slot and the hint ring. */
const GOLD = 0xffd23f;

/** The picture on an answer button: two matching dots for "same", two unlike ones (a big round one and a small square one) for "different". */
export function dotsArt(same: boolean): Graphics {
  const g = new Graphics();
  if (same) {
    g.circle(-22, 0, 17).fill(0xffffff).stroke({ width: 5, color: swatch.green.line });
    g.circle(22, 0, 17).fill(0xffffff).stroke({ width: 5, color: swatch.green.line });
  } else {
    g.circle(-22, 0, 20).fill(0xffffff).stroke({ width: 5, color: swatch.orange.line });
    g.roundRect(8, -11, 22, 22, 4).fill(swatch.purple.fill).stroke({ width: 5, color: swatch.purple.line });
  }
  g.scale.set(1.35);
  return g;
}

/** The wooden stage the jellies stand on: its board, its skirt and the skirt's dark seams. */
export function drawStage(g: Graphics, l: Layout) {
  const top = l.mountainBase;
  const { x: sx, w: sw, skirt } = l.stage;
  g.clear()
    .roundRect(sx, top - 12, sw, 40, 18)
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line })
    .rect(sx + 18, top + 26, sw - 36, skirt)
    .fill(wood.line);
  for (let i = 0; i < 8; i++)
    g.rect(sx + 18 + i * ((sw - 36) / 8) + 54, top + 26, 5, skirt).fill({ color: 0x000000, alpha: 0.12 });
}

/** A string of bulbs sagging over the stage, centred on `cx`, with the first `lit` of them on. */
export function drawGarland(g: Graphics, l: Layout, look: StageLook, cx: number, lit: number) {
  const { x0, x1, y, sag } = l.garland;
  g.clear()
    .moveTo(x0, y)
    .quadraticCurveTo(cx, y + sag * 2, x1, y)
    .stroke({ width: 4, color: look.string });
  for (let k = 0; k < BULBS; k++) {
    const t = (k + 0.5) / BULBS;
    const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
    const on = k < lit;
    const color = swatch[RAINBOW[k % RAINBOW.length]];
    g.rect(bx - 6, by - 4, 12, 10).fill(look.string);
    if (on) g.circle(bx, by + 20, 26).fill({ color: color.fill, alpha: 0.25 });
    g.circle(bx, by + 20, 15)
      .fill(on ? color.fill : look.bulbOff[0])
      .stroke({ width: 4, color: on ? color.line : look.bulbOff[1] });
  }
}

/** A big arrow pointing back, so "backwards" is something she can see beside the listen-again button. */
export function drawRewind(g: Graphics) {
  g.clear()
    .poly([-60, 0, -10, -42, -10, -18, 60, -18, 60, 18, -10, 18, -10, 42])
    .fill(swatch.purple.fill)
    .stroke({ width: 6, color: swatch.purple.line, join: 'round' });
}

/**
 * A row of `n` dots centred on the graphic's origin, the first `done` of them filled: the notes she has right so far.
 * `room` is how far the row may reach either side; a long tune (up to sixteen notes) packs its dots closer to fit.
 */
export function drawTicks(g: Graphics, n: number, done: number, room: number) {
  g.clear();
  const gap = Math.min(44, (2 * room) / Math.max(1, n - 1));
  const r = Math.min(15, gap * 0.36);
  for (let k = 0; k < n; k++) {
    g.circle((k - (n - 1) / 2) * gap, 0, r)
      .fill(k < done ? swatch.green.fill : 0xffffff)
      .stroke({ width: 4, color: swatch.green.line });
  }
}

/** Couch play's teal ring around a jelly at (x, y) of half-width `hw` (scaled), faint while the jellies sing. */
export function drawFocus(g: Graphics, x: number, y: number, hw: number, bright: boolean) {
  const h = hw * 1.55;
  g.clear()
    .roundRect(x - hw - 22, y - h - 34, hw * 2 + 44, h + 58, 28)
    .stroke({ width: 8, color: swatch.teal.line, alpha: bright ? 1 : 0.4 });
}

/** The answer ripples: rings that widen and fade as `age` runs from 0 to 1 second. */
export function drawRipples(g: Graphics, ripples: readonly { x: number; y: number; age: number }[]) {
  g.clear();
  for (const r of ripples)
    g.circle(r.x, r.y, 40 + r.age * 100).stroke({ width: 8, color: swatch.purple.line, alpha: 1 - r.age });
}

/** Level 12's help after two misses: a gold ring round the right answer button of radius `radius`. */
export function drawHintRing(g: Graphics, x: number, y: number, radius: number) {
  g.clear()
    .circle(x, y, radius + 12)
    .stroke({ width: 9, color: GOLD });
}

/** Level 13's wooden shelf under the slots. */
export function drawOrderShelf(g: Graphics, slots: readonly Pt[], scale: number) {
  if (!slots.length) return;
  const left = slots[0].x - (ORDER_HW + 24) * scale;
  const right = slots[slots.length - 1].x + (ORDER_HW + 24) * scale;
  const y = slots[0].y;
  g.clear()
    .roundRect(left, y - 8 * scale, right - left, 24 * scale, 12 * scale)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
}

/**
 * Level 13's slots: the first `filled` hold a jelly (green rim), and slot `lit` (or none, with -1) is the gold target,
 * its glow wider while `pulse` (a tap on the wrong slot).
 */
export function drawOrderSlots(
  g: Graphics,
  slots: readonly Pt[],
  scale: number,
  filled: number,
  lit: number,
  pulse: boolean,
) {
  g.clear();
  const r = ORDER_SLOT_RADIUS * scale;
  slots.forEach((p, k) => {
    const on = k === lit;
    const full = k < filled;
    const cy = p.y - 40 * scale;
    if (on) g.circle(p.x, cy, r + (pulse ? 14 : 8)).fill({ color: GOLD, alpha: 0.25 });
    g.circle(p.x, cy, r)
      .fill({ color: full ? 0xfff8e6 : 0xffffff, alpha: on ? 0.55 : full ? 0.25 : 0.2 })
      .stroke({ width: on ? 6 : 4, color: on ? GOLD : full ? swatch.green.line : wood.line });
  });
}

/** Level 13's fifth jelly, asleep beside the shelf: closed eyes, soft cheeks and two floating "z"s, drawn at the origin. */
export function drawSleeper(g: Graphics, color: ColorName) {
  const hw = 52;
  const h = 68;
  const sw = swatch[color];
  g.clear();
  domePath(g, hw, h)
    .fill({ color: sw.fill, alpha: 0.85 })
    .stroke({ width: 5, color: sw.line, join: 'round' });
  for (const side of [-1, 1]) {
    const ex = side * hw * 0.3;
    const ey = -h * 0.45;
    g.moveTo(ex - 9, ey)
      .quadraticCurveTo(ex, ey + 7, ex + 9, ey)
      .stroke({ width: 4, color: ink, cap: 'round' });
    g.ellipse(side * hw * 0.52, -h * 0.3, hw * 0.12, h * 0.06).fill({ color: cheek, alpha: 0.45 });
  }
  for (const [zx, zy, sz] of [
    [18, -h - 14, 10],
    [34, -h - 32, 13],
  ]) {
    g.moveTo(zx, zy)
      .lineTo(zx + sz, zy)
      .lineTo(zx, zy + sz)
      .lineTo(zx + sz, zy + sz)
      .stroke({ width: 3, color: sw.line, cap: 'round', join: 'round' });
  }
}
