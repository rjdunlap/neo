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
