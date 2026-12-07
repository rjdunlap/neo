import type { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import type { View } from '../../engine/view';

// Bunny Patches' surroundings, cut from paper: the patches are a raised garden bed on a lawn rather than squares on a
// bare sheet. Scenery only: nothing here takes taps, and it is redrawn behind the board on each resize (the paper pass
// bakes it once it holds still).

const LAWN = 0xd5ecc0;
const BLADE = 0x7fb86a;
const SOIL = 0xb9875f;
const PLANK = wood.fill;
const PLANK_LINE = wood.line;

const hair = (color: number, width: number, alpha: number) => ({
  width,
  color,
  alpha,
  cap: 'round' as const,
  join: 'round' as const,
});

/** A box in view units. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * The lawn and the bed's wooden frame round the board (`board`, its outer edge). `free` is the clear stretch of lawn
 * below or beside the board, if any, where a watering can and a row of carrots stand.
 */
export function drawGarden(
  g: Graphics,
  v: Pick<View, 'w' | 'h'>,
  board: Box,
  headingY: number,
  free: Box | null,
) {
  g.clear()
    .rect(-8, -8, v.w + 16, v.h + 16)
    .fill(LAWN);
  // No tufts or daisies under the bed, the Home and help buttons or the heading.
  tufts(g, v, [
    { left: board.left - 50, top: board.top - 50, right: board.right + 50, bottom: board.bottom + 50 },
    { left: 0, top: 0, right: 150, bottom: 340 },
    { left: 0, top: headingY - 40, right: v.w, bottom: headingY + 36 },
  ]);

  // The raised bed round the board. A board that reaches the screen's edge or its heading (the 8 × 8 meadows) goes
  // without one.
  const t = Math.min(20, board.left - 4, v.w - board.right - 4, board.top - headingY - 24);
  if (t >= 12) bed(g, board, t);

  if (free) {
    const w = free.right - free.left;
    const h = free.bottom - free.top;
    if (w >= 300 && h >= 150) {
      const k = Math.min(1, h / 220, w / 420);
      const cy = (free.top + free.bottom) / 2;
      carrots(g, free.left + w * 0.3, cy + 30 * k, k);
      wateringCan(g, free.left + w * 0.75, cy + 10 * k, k);
    }
  }
}

/** Four planks just outside the board, the long ones over the short ones, a post at each corner and a nail at each end. */
function bed(g: Graphics, { left, top, right, bottom }: Box, t: number) {
  for (const [x, y, w, h] of [
    [left - t, top, t, bottom - top],
    [right, top, t, bottom - top],
    [left - t, top - t, right - left + t * 2, t],
    [left - t, bottom, right - left + t * 2, t],
  ])
    g.rect(x, y, w, h).fill(PLANK).stroke({ width: 3, color: PLANK_LINE });
  for (const [x, y] of [
    [left - t, top - t],
    [right, top - t],
    [left - t, bottom],
    [right, bottom],
  ])
    g.roundRect(x - 3, y - 3, t + 6, t + 6, 5)
      .fill(wood.light)
      .stroke({ width: 3, color: PLANK_LINE });
  for (const [x, y] of [
    [left - t / 2, top + 14],
    [right + t / 2, top + 14],
    [left - t / 2, bottom - 14],
    [right + t / 2, bottom - 14],
  ])
    g.circle(x, y, 2.5).fill(PLANK_LINE);
}

/** Little V-shaped grass tufts and a few daisies scattered over the lawn, none inside the `clear` boxes. */
function tufts(g: Graphics, v: Pick<View, 'w' | 'h'>, clear: Box[]) {
  const daisies: [number, number][] = [];
  let n = 0;
  for (let y = 40; y < v.h; y += 92)
    for (let x = ((y / 92) % 2) * 60 + 30; x < v.w; x += 128) {
      n++;
      const jx = x + ((n * 37) % 50) - 25;
      const jy = y + ((n * 53) % 40) - 20;
      const reach = n % 5 === 2 ? 34 : 12;
      if (
        clear.some((b) => jx + reach > b.left && jx - 12 < b.right && jy + 12 > b.top && jy - 20 < b.bottom)
      )
        continue;
      const s = 0.8 + ((n * 7) % 5) * 0.1;
      g.moveTo(jx - 9 * s, jy - 12 * s)
        .lineTo(jx - 2 * s, jy)
        .lineTo(jx + 1 * s, jy - 16 * s);
      g.moveTo(jx + 2 * s, jy).lineTo(jx + 10 * s, jy - 10 * s);
      if (n % 5 === 2) daisies.push([jx + 26, jy - 8]);
    }
  g.stroke(hair(BLADE, 3, 0.55));
  for (const [x, y] of daisies) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.circle(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.2);
    }
    g.fill(0xffffff);
    g.circle(x, y, 3).fill(swatch.yellow.fill);
  }
}

/** Three carrots growing in a little mound of soil: orange shoulders and feathery tops. */
function carrots(g: Graphics, x: number, y: number, k: number) {
  g.ellipse(x, y + 8 * k, 110 * k, 24 * k)
    .fill(SOIL)
    .stroke({ width: 3, color: 0x8a5d3c });
  for (const dx of [-62, 0, 62]) {
    const cx = x + dx * k;
    // Leaves first, so the carrot's top covers their stems.
    for (const [lx, ly] of [
      [-16, -46],
      [0, -56],
      [16, -46],
    ])
      g.moveTo(cx, y - 6 * k).quadraticCurveTo(cx + lx * 0.3 * k, y - 30 * k, cx + lx * k, y + ly * k);
    g.stroke(hair(swatch.green.line, 6 * k, 1));
    g.ellipse(cx, y - 2 * k, 17 * k, 13 * k)
      .fill(swatch.orange.fill)
      .stroke({ width: 3, color: swatch.orange.line });
  }
}

/** A blue watering can with its spout to the left, as if it has just watered the bed. */
function wateringCan(g: Graphics, x: number, y: number, k: number) {
  const c = swatch.blue;
  // The handle over the top, behind the body.
  g.moveTo(x - 26 * k, y - 34 * k)
    .quadraticCurveTo(x + 6 * k, y - 80 * k, x + 40 * k, y - 30 * k)
    .stroke({ width: 9 * k, color: c.line, cap: 'round' });
  // The spout.
  g.poly([x - 40 * k, y - 4 * k, x - 96 * k, y - 46 * k, x - 102 * k, y - 38 * k, x - 42 * k, y + 16 * k])
    .fill(c.fill)
    .stroke({ width: 3, color: c.line, join: 'round' });
  g.roundRect(x - 112 * k, y - 56 * k, 20 * k, 22 * k, 5 * k)
    .fill(c.light)
    .stroke({ width: 3, color: c.line });
  // The body.
  g.roundRect(x - 46 * k, y - 36 * k, 92 * k, 76 * k, 14 * k)
    .fill(c.fill)
    .stroke({ width: 3, color: c.line });
  g.moveTo(x - 38 * k, y - 14 * k)
    .lineTo(x + 38 * k, y - 14 * k)
    .stroke(hair(c.light, 5 * k, 0.9));
}
