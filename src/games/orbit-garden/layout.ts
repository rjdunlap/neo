import type { View } from '../../engine/view';
import { EDGE_R, snapSpeed, type Point, V_MAX, V_MIN } from './logic';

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
export const toScreen = (L: Pick<OrbitLayout, 'cx' | 'cy' | 'scale'>, p: Point): Point => ({
  x: L.cx + p.x * L.scale,
  y: L.cy - p.y * L.scale,
});

/** Level 4 slider control sizes in logical units (every target >= 88, above grown-up's 64-unit floor and 44 px comfort line). */
export const SLIDER_HANDLE = 88;
export const NUDGE_BUTTON = 88;
export const TOSS_SIZE = { w: 180, h: 104 };

export interface SliderLayout {
  cx: number;
  cy: number;
  scale: number;
  upright: boolean;
  /** Track endpoints: `a` is V_MIN (0.50), `b` is V_MAX (1.50). */
  track: { a: Point; b: Point };
  readout: Point;
  minus: Point;
  plus: Point;
  toss: Point;
}

/**
 * Level 4 layout: upright puts a horizontal slider above the `−` / `Toss` / `+` action row (clear of the guide);
 * sideways puts a vertical slider and controls in a column on the right beside the garden.
 */
export function sliderLayout(view: Pick<View, 'w' | 'h'>): SliderLayout {
  const upright = view.h > view.w;
  const fit = EDGE_R + 0.08;
  if (upright) {
    const sliderY = view.h - 230;
    const rowY = view.h - 76;
    const top = 40;
    const bottom = sliderY - 94;
    const radius = Math.min((view.w - 40) / 2, (bottom - top) / 2);
    return {
      cx: view.w / 2,
      cy: (top + bottom) / 2,
      scale: radius / fit,
      upright,
      track: { a: { x: 84, y: sliderY }, b: { x: view.w - 84, y: sliderY } },
      readout: { x: view.w / 2, y: sliderY - 70 },
      minus: { x: 212, y: rowY },
      toss: { x: (170 + view.w - 24) / 2, y: rowY },
      plus: { x: view.w - 66, y: rowY },
    };
  }
  const sliderX = view.w - 152;
  const left = 130;
  const right = view.w - 300;
  const radius = Math.min((right - left) / 2, (view.h - 40) / 2);
  return {
    cx: (left + right) / 2,
    cy: view.h / 2,
    scale: radius / fit,
    upright,
    track: { a: { x: sliderX, y: 420 }, b: { x: sliderX, y: 100 } },
    readout: { x: sliderX, y: 42 },
    minus: { x: sliderX - 60, y: 524 },
    plus: { x: sliderX + 60, y: 524 },
    toss: { x: sliderX, y: 656 },
  };
}

/** Screen point on the slider track for launch speed `v`. */
export function sliderPos(L: SliderLayout, v: number): Point {
  const t = (v - V_MIN) / (V_MAX - V_MIN);
  return {
    x: L.track.a.x + (L.track.b.x - L.track.a.x) * t,
    y: L.track.a.y + (L.track.b.y - L.track.a.y) * t,
  };
}

/** Snap a screen pointer point along the slider track to the nearest 0.01 step in `[V_MIN, V_MAX]`. */
export function speedAtPos(L: SliderLayout, p: Point): number {
  const dx = L.track.b.x - L.track.a.x;
  const dy = L.track.b.y - L.track.a.y;
  const t = ((p.x - L.track.a.x) * dx + (p.y - L.track.a.y) * dy) / (dx * dx + dy * dy);
  return snapSpeed(V_MIN + Math.max(0, Math.min(1, t)) * (V_MAX - V_MIN));
}

export const COMPARE_BUTTON = 116;
export const COMPARE_ADVANCE = 180;

/** A common scale for both worlds, with reserved space for every control and for spoken captions on short views. */
export function comparisonLayout({ w, h }: Pick<View, 'w' | 'h'>) {
  const left = 136;
  const right = w - 24;
  const gap = 24;
  const width = (right - left - gap) / 2;
  const top = 108;
  const bottom = h - 464;
  const radius = Math.min(width / 2 - 8, (bottom - top) / 2);
  const cy = (top + bottom) / 2;
  const scale = radius / EDGE_R;
  const worlds = [
    { cx: left + width / 2, cy, scale },
    { cx: right - width / 2, cy, scale },
  ];

  const buttonGap = 16;
  const rowWidth = 3 * COMPARE_BUTTON + COMPARE_ADVANCE + 3 * buttonGap;
  const rowLeft = (168 + right - rowWidth) / 2;
  const y = h - 88;
  return {
    worlds,
    radius,
    tosses: [0, 1, 2].map((i) => ({ x: rowLeft + COMPARE_BUTTON / 2 + i * (COMPARE_BUTTON + buttonGap), y })),
    advance: { x: rowLeft + rowWidth - COMPARE_ADVANCE / 2, y },
  };
}
