import type { View } from '../../engine/view';
import type { Level } from './logic';

export const CELL = 108;
export const TRAY_W = 160;
export const TARGET = 100;

export function pondLayout(view: View, level: Level) {
  const upright = view.upright === true;
  const width = upright ? 768 : 1024;
  const left = (view.w - width) / 2;
  // Anchor to the top so the board stays above the short-view speech bubble.
  // Level 4 on a wide sideways view: stones and buttons top left, the pond on the right, all clear of a speech bubble.
  const wide = !upright && level === 4 && view.w >= 1180;
  const center = wide ? view.w - 60 - 216 : left + (upright ? 392 : level === 1 ? 390 : 350);
  const columns = [5, 2, 3, 4][level - 1];
  const rows = level === 1 ? 1 : level === 4 ? 3 : 2;
  const x = center - (columns * CELL) / 2;
  // Level 4 is a row and a tray row taller, so it drops less and the short view's bubble still clears it.
  const drop = upright ? Math.min(350, Math.max(0, (view.h - (level === 4 ? 1240 : 1024)) * 0.67)) : 0;
  const y = upright ? 133 + drop : 124;
  const cell = (id: number) => ({
    x: x + ((id % columns) + 0.5) * CELL,
    y: y + (Math.floor(id / columns) + 0.5) * CELL,
  });
  // Level 4's pond is a row taller and has six stones: upright, two rows of three under it; sideways, a column of six.
  const extra = (rows - 2) * CELL;
  const stones = level === 4 ? 6 : level === 3 ? 3 : 2;
  const perRow = Math.min(3, stones);
  const trayRows = Math.ceil(stones / perRow);
  const tray = Array.from({ length: stones }, (_, i) =>
    wide
      ? { x: 200 + (i % 3) * 170, y: 70 + Math.floor(i / 3) * 108 }
      : upright
        ? {
            x: center + ((i % perRow) - (perRow - 1) / 2) * 182,
            y: 408 + drop + extra + Math.floor(i / perRow) * 112,
          }
        : { x: view.w - 275, y: (level === 4 ? 100 : 145) + i * (level === 4 ? 108 : 114) },
  );
  const controls = Array.from({ length: 4 }, (_, i) =>
    wide
      ? { x: 200 + i * 124, y: 290 }
      : upright
        ? { x: center + (i - 1.5) * 124, y: 532 + drop + extra + (trayRows - 1) * 112 }
        : { x: view.w - 98, y: 145 + i * 114 },
  );
  return { cell, tray, controls, x, y, columns, rows, center, upright };
}
