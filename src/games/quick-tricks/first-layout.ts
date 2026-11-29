import { DESIGN_H, UPRIGHT_W, type View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { GAP, GAPS, ISLAND } from './logic';

/** A board that fits both phone orientations at full size. Translation keeps a live act intact on rotation. */
export function firstShowOrigin(v: View) {
  const centered = (v.h - DESIGN_H) / 2;
  const caption = captionPlace(v, true);
  // Short upright screens may overlay words instead of giving them a separate strip.
  const y =
    v.upright && caption.mode === 'bubble' && caption.band
      ? Math.min(centered, Math.max(0, caption.band.y - DESIGN_H))
      : centered;
  return { x: (v.w - UPRIGHT_W) / 2, y };
}

export const FIRST_CENTER = 344;
export const RAIN_GROUND = 505;
export const SOCK_GROUND = 705;
export const BRIDGE_Y = 320;

export function riverBanks(two: boolean): [number, number] {
  const left = FIRST_CENTER - (two ? 220 : GAP / 2);
  return [left, left + (two ? GAPS[0] + ISLAND + GAPS[1] : GAP)];
}

export function leafHome(i: number) {
  return { x: UPRIGHT_W / 2, y: 562 + i * 126 };
}

export function sockHome(i: number, count: number) {
  const second = count === 5 && i >= 3;
  const columns = count === 5 ? (second ? 2 : 3) : count;
  const column = second ? i - 3 : i;
  return { x: UPRIGHT_W / 2 + 24 + 150 * (column - (columns - 1) / 2), y: second ? 415 : 245 };
}

export function plankHome(i: number) {
  return { x: UPRIGHT_W / 2, y: 486 + i * 112 };
}
