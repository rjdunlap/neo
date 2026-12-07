import type { View } from '../../engine/view';
import { CELLS, COLS } from './logic';

export interface Point {
  x: number;
  y: number;
}

/**
 * Where Common Ground puts things, as a pure function of the view so a test can check both orientations. The floor is 3 × 2
 * cells of `min(160, (w − 80) / 3)` units, never under 100. Upright the tray sits under the room and the Visit button
 * bottom right, leaving the pet's bottom-left corner clear; sideways the tray stands in a column at the right.
 */
export function roomLayout(v: View, cardH = 120) {
  const upright = v.h > v.w;
  const cell = Math.max(100, Math.min(160, (v.w - 80) / COLS));
  const floorW = cell * COLS,
    floorH = cell * 2;
  const cx = upright ? v.w / 2 : v.w * 0.4;
  const top = upright ? 390 : 285;
  const floor = { cx, cy: top + floorH / 2, cell, w: floorW, h: floorH, top, left: cx - floorW / 2 };
  const cellCenter = (i: number): Point => ({
    x: floor.left + (i % COLS) * cell + cell / 2,
    y: top + Math.floor(i / COLS) * cell + cell / 2,
  });
  const cells = Array.from({ length: CELLS }, (_, i) => cellCenter(i));
  const bw = Math.min(330, (v.w - 60) / 2 - 6),
    bh = cardH,
    by = upright ? 215 : 180 - (cardH - 120) / 2;
  const gap = bw + 14;
  const bubbles = [
    { x: (upright ? v.w / 2 : cx) - gap / 2, y: by, w: bw, h: bh },
    { x: (upright ? v.w / 2 : cx) + gap / 2, y: by, w: bw, h: bh },
  ];
  const fixture = {
    x: cx,
    y: top - 26,
    bottomY: top + floorH + 28,
    w: Math.min(220, floorW * 0.5),
  };
  const piece = Math.min(110, cell * 0.72);
  const tray = upright
    ? [0, 1, 2].map((i) => ({ x: v.w / 2 - 190 + i * 190 + 40, y: v.h - 200 }))
    : [0, 1, 2].map((i) => ({ x: v.w - 190, y: 240 + i * 150 }));
  const visit = upright ? { x: v.w - 110, y: v.h - 90 } : { x: v.w - 190, y: v.h - 100 };
  const undo = { x: visit.x - 150, y: visit.y };
  const friendStart = { x: floor.left - 62, y: top + floorH * 0.82 };
  return { upright, floor, cells, bubbles, fixture, piece, tray, visit, undo, friendStart };
}

/** The cell whose centre is nearest `(x, y)`, or -1 when the point is more than half a cell outside the floor. */
export function cellAt(l: ReturnType<typeof roomLayout>, x: number, y: number): number {
  const f = l.floor,
    m = f.cell / 2;
  if (x < f.left - m || x > f.left + f.w + m || y < f.top - m || y > f.top + f.h + m) return -1;
  let best = 0,
    bestD = Infinity;
  l.cells.forEach((c, i) => {
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < bestD) ((best = i), (bestD = d));
  });
  return best;
}

/** Level 4's request card size: three fit side by side upright. */
export const CARD4 = { w: 236, h: 150 };

/**
 * Level 4's room (docs/definitions/common-ground-4.md): a 3 × 3 floor of 100–140 unit cells, three narrow request cards,
 * three tray pieces, Visit and Try another. Upright the cards sit in a row under the Home and help buttons, the floor
 * below them and the tray under the floor; sideways the cards stand in a column on the left and the tray on the right.
 */
export function roomLayout4(v: View) {
  const upright = v.h > v.w;
  const cardsY = 262;
  const top = upright ? 400 : 200;
  const cell = upright
    ? Math.max(100, Math.min(140, (v.h - top - 320) / 3, (v.w - 200) / 3))
    : Math.max(100, Math.min(120, (v.h - top - 160) / 3));
  const size = cell * 3;
  // Sideways the cards stand right of the Home and help buttons, then the floor, the waiting friends and the tray.
  const cardX = 140 + CARD4.w / 2;
  const cx = upright ? v.w / 2 - 40 : Math.max(v.w / 2, cardX + CARD4.w / 2 + 40 + size / 2);
  const floor = { cx, cy: top + size / 2, cell, w: size, h: size, top, left: cx - size / 2 };
  const cells: Point[] = Array.from({ length: 9 }, (_, i) => ({
    x: floor.left + (i % 3) * cell + cell / 2,
    y: top + Math.floor(i / 3) * cell + cell / 2,
  }));
  const cards = upright
    ? [-1, 0, 1].map((i) => ({ x: v.w / 2 + i * (CARD4.w + 12), y: cardsY, ...CARD4 }))
    : [0, 1, 2].map((i) => ({ x: cardX, y: 186 + i * (CARD4.h + 4), ...CARD4 }));
  const piece = Math.min(100, cell * 0.72);
  const tray = upright
    ? [0, 1, 2].map((i) => ({ x: 130 + i * 170, y: v.h - 206 }))
    : [0, 1, 2].map((i) => ({ x: v.w - 80, y: 220 + i * 140 }));
  const visit = upright ? { x: v.w - 110, y: v.h - 90 } : { x: v.w - 210, y: v.h - 100 };
  const undo = { x: visit.x - 150, y: visit.y };
  const fixture = { x: cx, y: top - 26, bottomY: top + size + 28, w: Math.min(260, size * 0.6) };
  /** Where the three friends wait: beside the floor's right edge. */
  const wait = [0.18, 0.52, 0.86].map((f) => ({ x: floor.left + size + 56, y: top + size * f }));
  return { upright, floor, cells, cards, piece, tray, visit, undo, fixture, wait };
}

/** The level-4 cell whose centre is nearest `(x, y)`, or -1 when the point is more than half a cell outside the floor. */
export function cellAt4(l: ReturnType<typeof roomLayout4>, x: number, y: number): number {
  const f = l.floor,
    m = f.cell / 2;
  if (x < f.left - m || x > f.left + f.w + m || y < f.top - m || y > f.top + f.h + m) return -1;
  let best = 0,
    bestD = Infinity;
  l.cells.forEach((c, i) => {
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < bestD) ((best = i), (bestD = d));
  });
  return best;
}

/**
 * Level 6's porch: a drawing only, never a drop target, outside the floor's right wall under the last waiting spot, so the
 * friend standing there stands on its step (sideways there is no room for it below the friends).
 */
export function porch6(l: ReturnType<typeof roomLayout4>) {
  const w = 96;
  return { x: l.wait[2].x, y: l.wait[2].y + 76, w, h: w / 2 };
}
