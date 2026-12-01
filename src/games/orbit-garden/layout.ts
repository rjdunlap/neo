import type { View } from '../../engine/view';
import { EDGE_R, type Point } from './logic';

/** A toss button's side and spacing in logical units (school's 100-unit floor, with room to spare): three buttons at
 * levels 1–2, four smaller ones at level 3. Buttons never scale with the view. */
export const BUTTON = 150;
const PITCH = 180;
export const BUTTON_4 = 130;
const PITCH_4 = 150;
/** The guide's corner and the Home/help column (see `upright-check.ts`), kept clear of the buttons. */
const GUIDE_W = 150;

export interface OrbitLayout {
  /** The garden's centre on screen and model units to screen units. */
  cx: number;
  cy: number;
  scale: number;
  buttons: Point[];
  /** The toss buttons' side. */
  button: number;
  upright: boolean;
}

/**
 * Upright: the garden in the top part, the three buttons in a row below it, clear of the guide in the bottom-left corner.
 * Sideways: the garden to the left, the buttons in a column on the right. The garden scales; the buttons never shrink.
 */
export function orbitLayout(view: Pick<View, 'w' | 'h'>, count = 3): OrbitLayout {
  const upright = view.h > view.w;
  const fit = EDGE_R + 0.08;
  const button = count > 3 ? BUTTON_4 : BUTTON;
  const pitch = count > 3 ? PITCH_4 : PITCH;
  const spots = Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
  if (upright) {
    const rowY = view.h - 30 - button / 2;
    const midX = (GUIDE_W + 10 + view.w) / 2;
    const buttons = spots.map((i) => ({ x: midX + i * pitch, y: rowY }));
    const top = 40;
    const bottom = rowY - button / 2 - 20;
    const radius = Math.min((view.w - 40) / 2, (bottom - top) / 2);
    return { cx: view.w / 2, cy: (top + bottom) / 2, scale: radius / fit, buttons, button, upright };
  }
  const colX = view.w - 30 - button / 2;
  const buttons = spots.map((i) => ({ x: colX, y: view.h / 2 + i * pitch }));
  const left = 130;
  const right = colX - button / 2 - 20;
  const radius = Math.min((right - left) / 2, (view.h - 40) / 2);
  return { cx: (left + right) / 2, cy: view.h / 2, scale: radius / fit, buttons, button, upright };
}

/** A model point on screen: model y points up. */
export const toScreen = (L: OrbitLayout, p: Point): Point => ({
  x: L.cx + p.x * L.scale,
  y: L.cy - p.y * L.scale,
});
