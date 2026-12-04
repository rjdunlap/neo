import type { Rng } from '../../engine/random';

/**
 * Puddle Lens: the four stops, what each sample shows at each, and level 3's drops and swimmers, which the later levels' paths are
 * built from.
 */

export type Stop = 1 | 2 | 3 | 4;
export const STOPS: readonly Stop[] = [1, 2, 3, 4];

export type SampleId = 'leaf' | 'drop' | 'sand' | 'drop-empty';
export type FeatureId =
  | 'leaf'
  | 'leaf-hairs'
  | 'boxes'
  | 'beads'
  | 'drop'
  | 'specks'
  | 'swimmers'
  | 'swimmer-hairs'
  | 'pinch'
  | 'grains'
  | 'grain-bumps'
  | 'speck-close';

export interface Feature {
  id: FeatureId;
  /** Drawn whole from the first stop to the last, inclusive. */
  window: readonly [Stop, Stop];
}

const DROP: Feature[] = [
  { id: 'drop', window: [1, 2] },
  { id: 'specks', window: [2, 3] },
  { id: 'swimmers', window: [3, 4] },
  { id: 'swimmer-hairs', window: [4, 4] },
];

/** The feature tables (the definition's model, row for row). */
export const FEATURES: Record<SampleId, readonly Feature[]> = {
  leaf: [
    { id: 'leaf', window: [1, 2] },
    { id: 'leaf-hairs', window: [2, 3] },
    { id: 'boxes', window: [3, 4] },
    { id: 'beads', window: [4, 4] },
  ],
  drop: DROP,
  sand: [
    { id: 'pinch', window: [1, 1] },
    { id: 'grains', window: [2, 3] },
    { id: 'grain-bumps', window: [3, 4] },
  ],
  // The same drop with its specks but no swimmers, and one speck up close so the closest stop still shows something.
  'drop-empty': [
    ...DROP.filter((f) => f.id !== 'swimmers' && f.id !== 'swimmer-hairs'),
    { id: 'speck-close', window: [4, 4] },
  ],
};

export const featureOf = (sample: SampleId, id: FeatureId): Feature => {
  const f = FEATURES[sample].find((x) => x.id === id);
  if (!f) throw new Error(`${sample} has no ${id}`);
  return f;
};

export type Fit = 'fits' | 'too-small' | 'too-close';

/** Whether a feature is drawn whole at a stop, too small to see yet, or too close to fit. */
export function fitAt(f: Feature, stop: Stop): Fit {
  return stop < f.window[0] ? 'too-small' : stop > f.window[1] ? 'too-close' : 'fits';
}

/** The features drawn whole at a stop. */
export const visibleAt = (sample: SampleId, stop: Stop): FeatureId[] =>
  FEATURES[sample].filter((f) => fitAt(f, stop) === 'fits').map((f) => f.id);

// ----- level 3: drops and swimmers -----

export type SwimmerShape = 'round' | 'long' | 'bean';

/** A swimmer's drift, in drop units (the stop-3 view's radius is 1): a slow, gentle loop around its own spot. */
export interface Swimmer {
  shape: SwimmerShape;
  cx: number;
  cy: number;
  ax: number;
  ay: number;
  wx: number;
  wy: number;
  px: number;
  py: number;
}

export interface Drop {
  swimmers: Swimmer[];
}

/** A swimmer's length in drop units: 130 art units at stop 3. */
export const SWIMMER_LENGTH = 0.65;
/** How much closer stop 4 looks than stop 3, inside the drop. */
export const STOP4_ZOOM = 1.7;
/** The lens view's radius in art units; the drawing is scaled to the real lens. */
export const ART_R = 200;
/** No swimmer drifts faster than this, in screen units a second, at the largest lens and the closest stop. */
export const MAX_SPEED = 30;
/** A tap within this many screen units of a swimmer's centre is a tap on it. */
export const SWIMMER_REACH = 90;
/** The farthest a swimmer's centre goes from the middle of the drop, so it stays in view at stop 4 too. */
export const SWIMMER_FIELD = 0.55;

/** How large a lens art unit is drawn, at most, so the drift speed stays gentle on the widest screens. */
export const MAX_ART_SCALE = 1.75;
export const MAX_DROP_SPEED = MAX_SPEED / (ART_R * STOP4_ZOOM * MAX_ART_SCALE);

export function makeSwimmer(rng: Rng, shape: SwimmerShape, i: number, n: number, r = 0.28): Swimmer {
  const a = (Math.PI * 2 * i) / n + rng.range(-0.4, 0.4);
  const amp = SWIMMER_FIELD - r;
  const rx = rng.range(0.1, amp);
  const ry = rng.range(0.1, amp);
  // The drift's reach from its spot is hypot(ax, ay): keep it within amp so the centre never leaves SWIMMER_FIELD.
  const shrink = Math.min(1, amp / Math.hypot(rx, ry));
  const ax = rx * shrink;
  const ay = ry * shrink;
  // Speed is at most hypot(ax·wx, ay·wy): keep it under the limit.
  const w = MAX_DROP_SPEED / Math.hypot(ax, ay);
  return {
    shape,
    cx: Math.cos(a) * r,
    cy: Math.sin(a) * r,
    ax,
    ay,
    wx: w * rng.range(0.6, 1),
    wy: w * rng.range(0.6, 1),
    px: rng.range(0, Math.PI * 2),
    py: rng.range(0, Math.PI * 2),
  };
}

/** Where a swimmer is at time `t` (drop units) and which way it heads. */
export function swimmerAt(s: Swimmer, t: number): { x: number; y: number; angle: number } {
  const x = s.cx + s.ax * Math.sin(s.wx * t + s.px);
  const y = s.cy + s.ay * Math.sin(s.wy * t + s.py);
  const vx = s.ax * s.wx * Math.cos(s.wx * t + s.px);
  const vy = s.ay * s.wy * Math.cos(s.wy * t + s.py);
  return { x, y, angle: Math.atan2(vy, vx) };
}

/** The fastest a swimmer can drift, in drop units a second. */
export const swimmerSpeed = (s: Swimmer) => Math.hypot(s.ax * s.wx, s.ay * s.wy);

/** Drop units to art units at a stop (stops 3 and 4 look inside the drop). */
export const dropScale = (stop: Stop) => ART_R * (stop === 4 ? STOP4_ZOOM : 1);

/** Three drops: at least two with swimmers, at most one empty. The authored first drop has two round swimmers. */
export function dropsFor(rng: Rng, authored: boolean): Drop[] {
  const empty = authored ? (rng.next() < 0.5 ? 2 : -1) : rng.next() < 0.6 ? rng.int(0, 2) : -1;
  return [0, 1, 2].map((i) => {
    if (i === empty) return { swimmers: [] };
    const n = authored && i === 0 ? 2 : rng.int(2, 3);
    const shape = authored && i === 0 ? 'round' : rng.pick(['round', 'long', 'bean'] as const);
    return { swimmers: Array.from({ length: n }, (_, k) => makeSwimmer(rng, shape, k, n)) };
  });
}

export type SwimmerAnswer = { kind: 'none' } | { kind: 'tap'; swimmer: number | null };
export type SwimmerVerdict =
  /** A swimmer tapped, or No swimmers on an empty drop: the drop is done. */
  | { result: 'right'; line: 'lens.found' | 'lens.none' }
  /** Nothing to judge yet, or a tap off every swimmer: a prompt, never a miss. */
  | { result: 'free'; line: 'lens.not-yet' | 'lens.cant-tell' | 'lens.find-one' | 'lens.only-specks' }
  /** No swimmers when there are swimmers, at a stop that shows them. */
  | { result: 'miss'; line: 'lens.look-again' };

/** The stop that decides whether a drop has swimmers (where they first show). */
export const DECIDING: Stop = featureOf('drop', 'swimmers').window[0];

export function judgeSwimmers(drop: Drop, stop: Stop, answer: SwimmerAnswer): SwimmerVerdict {
  const populated = drop.swimmers.length > 0;
  if (stop < DECIDING)
    return { result: 'free', line: answer.kind === 'none' ? 'lens.cant-tell' : 'lens.not-yet' };
  if (answer.kind === 'none')
    return populated ? { result: 'miss', line: 'lens.look-again' } : { result: 'right', line: 'lens.none' };
  if (!populated) return { result: 'free', line: 'lens.only-specks' };
  return answer.swimmer === null
    ? { result: 'free', line: 'lens.find-one' }
    : { result: 'right', line: 'lens.found' };
}

/** The swimmer a tap at (x, y) means: the nearest within reach whose centre is in view, or null. Positions in screen units from the lens centre. */
export function nearestSwimmer(
  at: { x: number; y: number },
  swimmers: readonly { x: number; y: number }[],
  viewR: number,
): number | null {
  let best: number | null = null;
  let bestD = SWIMMER_REACH;
  swimmers.forEach((s, i) => {
    if (Math.hypot(s.x, s.y) > viewR) return;
    const d = Math.hypot(s.x - at.x, s.y - at.y);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}
