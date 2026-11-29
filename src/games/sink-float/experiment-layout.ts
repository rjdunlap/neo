import { spread, type View } from '../../engine/view';
import { RAFT_SLOTS, sinkLayout } from './logic';

export function clayPlaces(v: View) {
  const shelf = v.upright
    ? { x: v.w / 2, y: (sinkLayout(v.w, v.h, 'shape', true).counter + v.h - 160) / 2 }
    : { x: v.w * 0.86, y: v.h * 0.42 };
  const tiles = spread(3, 150, v.w - 40, 200).map((x) => ({ x, y: v.h - 85 }));
  return { shelf, tiles };
}

export function raftPlaces(v: View) {
  const left = v.upright ? 36 : 190;
  const right = v.w - (v.upright ? 36 : 40);
  return {
    left,
    width: (right - left) / RAFT_SLOTS,
    surface: v.h * 0.46,
    tray: { x: v.w - 335, y: v.h - 85 },
    launch: { x: v.w - 125, y: v.h - 85 },
  };
}

export function saltPlaces(v: View) {
  const left = v.upright ? 44 : 190;
  const right = v.w - (v.upright ? 44 : 40);
  const span = right - left;
  const gap = 30;
  const width = (span - gap) / 2;
  const top = v.upright ? 250 : 150;
  const bottom = v.h * 0.74;
  const tanks = [left, left + width + gap].map((l) => ({
    l,
    r: l + width,
    top,
    surface: top + 80,
    bottom,
  }));
  return {
    tanks,
    tray: { x: v.upright ? v.w / 2 + 25 : left + span / 2, y: v.h - 85 },
    shaker: {
      left: { x: v.upright ? 235 : left + 90, y: v.h - 85 },
      right: { x: v.upright ? v.w - 155 : right - 90, y: v.h - 85 },
    },
  };
}

const BOAT_MIN = 200;
const BOAT_GAP = 16;
const CELL_MAX = 96;

export function boatPlaces(v: View, cells: readonly number[]) {
  const left = v.upright ? 24 : 170;
  const right = v.w - (v.upright ? 24 : 20);
  const widthAt = (cell: number) => cells.map((n) => Math.max(BOAT_MIN, n * cell));
  const total = (widths: number[]) =>
    widths.reduce((sum, w) => sum + w, 0) + BOAT_GAP * Math.max(0, widths.length - 1);
  let cell = CELL_MAX;
  while (cell > 40 && total(widthAt(cell)) > right - left) cell -= 2;
  const widths = widthAt(cell);
  let x = (left + right - total(widths)) / 2;
  const boats = widths.map((width) => {
    const home = { x: x + width / 2, width };
    x += width + BOAT_GAP;
    return home;
  });
  return { boats, cell, surface: v.h * 0.46, bowl: { x: v.w - 125, y: v.h - 85 } };
}

/**
 * Magnet fishing (level 13): the tank across the scene with the samples on its sand, the magnet hanging from a rod over it,
 * the "picked up" and "stayed" picture trays at either end of the counter (side by side on the shelf upright) and the two
 * guess buttons between them. The evidence question's two samples hop up into the middle of the tank, side by side.
 */
export const MAGNET_TRAY_W = 190;
export const MAGNET_TRAY_H = 150;
export function magnetPlaces(v: View, n: number) {
  const upright = v.upright;
  const top = upright ? Math.max(250, v.h * 0.16) : 150;
  const l = upright ? 24 : 190;
  const r = v.w - (upright ? 24 : 40);
  const bottom = upright ? v.h * 0.58 : v.h - 185;
  const tank = { l, r, top, surface: top + 120, bottom };
  const sandY = bottom - 62;
  const mid = (l + r) / 2;
  const row = v.h - 85;
  const shelf = (bottom + row - 75) / 2;
  const left = 200;
  const right = v.w - 40;
  const centre = (left + MAGNET_TRAY_W + right - MAGNET_TRAY_W) / 2;
  return {
    tank,
    sand: spread(n, l + 12, r - 12, 220).map((x) => ({ x, y: sandY })),
    rest: { x: mid, y: top + 52 },
    ask: [
      { x: mid - 145, y: (tank.surface + sandY) / 2 },
      { x: mid + 145, y: (tank.surface + sandY) / 2 },
    ],
    trays: upright
      ? { up: { x: v.w * 0.28, y: shelf }, stayed: { x: v.w * 0.72, y: shelf } }
      : {
          up: { x: left + MAGNET_TRAY_W / 2, y: row },
          stayed: { x: right - MAGNET_TRAY_W / 2, y: row },
        },
    buttons: upright
      ? { up: { x: v.w * 0.36, y: row }, stayed: { x: v.w * 0.66, y: row } }
      : { up: { x: centre - 100, y: row }, stayed: { x: centre + 100, y: row } },
  };
}
