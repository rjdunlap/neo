import type { View } from '../../engine/view';
import type { Box } from './layout';

export interface SunsetLayout {
  cards: Box[];
  shelves: Box[];
  action: Box;
  replay: Box;
  sun: { x: number; y: number };
}

/** Centered targets. The short upright caption bubble starts below the controls. On a tight wide
 * view it can cover the lower left, so the rack stays up and the action row stays on the right. */
export function sunsetLayout(view: View): SunsetLayout {
  const mid = view.w / 2;
  const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
  if (view.upright) {
    const top = Math.min(410, 295 + Math.max(0, view.h - 1230) * 0.28);
    return {
      cards: [0, 1, 2, 3].map((i) => box(mid + (i % 2 ? 136 : -136), top + 132 * (i >> 1), 248, 116)),
      shelves: [-140, 140].map((dx) => box(mid + dx, top + 266, 252, 134)),
      action: box(mid + 69, top + 434, 104, 104),
      replay: box(mid - 69, top + 434, 104, 104),
      sun: { x: mid, y: top - 105 },
    };
  }
  const left = mid - 182;
  const right = mid + 282;
  return {
    cards: [0, 1, 2, 3].map((i) => box(left + (i % 2 ? 106 : -106), 160 + 122 * (i >> 1), 200, 108)),
    shelves: [174, 326].map((y) => box(right, y, 296, 134)),
    action: box(right + 68, 485, 104, 104),
    replay: box(right - 68, 485, 104, 104),
    sun: { x: mid + 72, y: 222 },
  };
}
