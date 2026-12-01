import type { View } from '../../engine/view';
import { EDGE_R, type Point } from './logic';

/** A toss button's side in logical units (school's 100-unit floor, with room to spare). */
export const BUTTON = 150;
const PITCH = 180;
/** The guide's corner and the Home/help column (see `upright-check.ts`), kept clear of the buttons. */
const GUIDE_W = 150;

export interface OrbitLayout {
  /** The garden's centre on screen and model units to screen units. */
  cx: number;
  cy: number;
  scale: number;
  buttons: Point[];
  upright: boolean;
}

/**
 * Upright: the garden in the top part, the three buttons in a row below it, clear of the guide in the bottom-left corner.
 * Sideways: the garden to the left, the buttons in a column on the right. The garden scales; the buttons never shrink.
 */
export function orbitLayout(view: Pick<View, 'w' | 'h'>): OrbitLayout {
  const upright = view.h > view.w;
  const fit = EDGE_R + 0.08;
  if (upright) {
    const rowY = view.h - 30 - BUTTON / 2;
    const midX = (GUIDE_W + 10 + view.w) / 2;
    const buttons = [-1, 0, 1].map((i) => ({ x: midX + i * PITCH, y: rowY }));
    const top = 40;
    const bottom = rowY - BUTTON / 2 - 20;
    const radius = Math.min((view.w - 40) / 2, (bottom - top) / 2);
    return { cx: view.w / 2, cy: (top + bottom) / 2, scale: radius / fit, buttons, upright };
  }
  const colX = view.w - 30 - BUTTON / 2;
  const buttons = [-1, 0, 1].map((i) => ({ x: colX, y: view.h / 2 + i * PITCH }));
  const left = 130;
  const right = colX - BUTTON / 2 - 20;
  const radius = Math.min((right - left) / 2, (view.h - 40) / 2);
  return { cx: (left + right) / 2, cy: view.h / 2, scale: radius / fit, buttons, upright };
}

/** A model point on screen: model y points up. */
export const toScreen = (L: OrbitLayout, p: Point): Point => ({
  x: L.cx + p.x * L.scale,
  y: L.cy - p.y * L.scale,
});
