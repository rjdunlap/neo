import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Orbit Garden's rules (docs/definitions/orbit-garden.md): one fixed round world pulling toward its centre (inverse
 * square), a seed pod tossed sideways from straight above it at one of three authored speeds, and a fixed-step path
 * precomputed here and only played back by the scene. Model units: the world's radius 0.25, GM 1, the start (0, 1),
 * the garden's edge 1.4. Nothing in a flight is random.
 */

export const LEVELS: BandLevels = {
  school: { min: 1, max: 6, order: [1, 2, 3, 5, 6] },
  grownup: { min: 1, max: 6 },
};

export const describeLevel = (level: number) =>
  level >= 6
    ? 'A second starting height: compare a higher and a lower toss.'
    : level === 5
      ? 'Two worlds, one toss: compare what goes round.'
      : level === 4
        ? 'Speed slider: dial in a toss speed that sweeps through the hoop'
        : level === 3
          ? 'Two hoops, one trail: find the toss that goes through both'
          : level === 2
            ? 'Three hoops: dip closer or stay wider'
            : 'Soft, middle or hard: which toss goes all the way round?';

/** The world's radius, the garden's edge, a hoop's half-width (level 3 wider, level 4 tighter) and the solver's step/limit. */
export const WORLD_R = 0.25;
export const EDGE_R = 1.4;
export const HOOP_HALF = 0.08;
export const HOOP_HALF_3 = 0.14;
export const HOOP_HALF_4 = 0.06;
export const STEPS_PER_CIRCLE = 2000;
/** Model time per second of playback: one unit-speed circle takes five seconds. */
export const PLAYBACK_RATE = (2 * Math.PI) / 5;
export const STEP_LIMIT = 3000;

/** Continuous toss-speed slider range and starting value for level 4. */
export const V_MIN = 0.5;
export const V_MAX = 1.5;
export const V_STEP = 0.01;
export const V_START = 0.6;
export const snapSpeed = (v: number) => Math.round(Math.max(V_MIN, Math.min(V_MAX, v)) * 100) / 100;

export type Toss = 'soft' | 'middle' | 'hard' | 'dip' | 'lowDip' | 'middleDip' | 'highDip' | 'round';

/** Sideways speed of each toss; with GM 1 and r 1, the speed for a circle is 1. */
export const SPEED: Record<Toss, number> = {
  soft: 0.45,
  middle: 1,
  hard: 1.6,
  dip: 0.75,
  lowDip: 0.8,
  middleDip: 0.87,
  highDip: 0.94,
  round: 1,
};

export type Level = 1 | 2 | 3 | 4;

/** Each level's buttons, left to right (or top to bottom), always in speed order: three at 1–2, four at 3, slider at 4. */
export const TOSSES: Record<Level, readonly Toss[]> = {
  1: ['soft', 'middle', 'hard'],
  2: ['dip', 'middleDip', 'round'],
  3: ['lowDip', 'middleDip', 'highDip', 'round'],
  4: [],
};

/** +1 tosses toward +x from the top (clockwise on screen); -1 is the mirrored garden. */
export type Dir = 1 | -1;

export type Ending = 'landed' | 'away' | 'round' | 'limit';

export interface Point {
  x: number;
  y: number;
}

export interface Flight {
  speed: number;
  dir: Dir;
  /** One point per step from the start, the last one the interpolated ending (exactly the start for a round trail). */
  points: Point[];
  /** Swept angle at each point, in radians, always positive. */
  swept: number[];
  /** Time between full solver steps. */
  dt: number;
  /** Model time of the last point (the step is 2π / steps per circle). */
  duration: number;
  ending: Ending;
  /** For a round trail: how far the interpolated crossing of a full turn lay from the start before it was put in the basket. */
  gap: number;
}

/** The exact path's radius after sweeping θ from `(0, r₀)`: `r₀q / (1 + (q − 1) cos θ)` where `q = r₀v²` (Infinity past an unbound asymptote). */
export function formulaR(v: number, theta: number, startR = 1): number {
  const q = startR * v * v;
  const d = 1 + (q - 1) * Math.cos(theta);
  return d <= 0 ? Infinity : (startR * q) / d;
}

/** Energy per unit mass at `(0, r₀)`: `v²/2 − 1/r₀`. Positive is unbound: it never comes back. */
export const startEnergy = (v: number, startR = 1) => (v * v) / 2 - 1 / startR;

const energy = (p: Point, vx: number, vy: number) => (vx * vx + vy * vy) / 2 - 1 / Math.hypot(p.x, p.y);

/** A point on the garden at swept angle θ and radius r, for a toss in direction `dir`. */
export function polar(theta: number, r: number, dir: Dir): Point {
  const phi = Math.PI / 2 - dir * theta;
  return { x: r * Math.cos(phi), y: r * Math.sin(phi) };
}

const memo = new Map<string, Flight & { drift: number }>();

/**
 * The whole flight at an exact normalized launch speed: velocity Verlet with a fixed step, ending at the first of landing
 * (r ≤ 0.25), leaving (r ≥ 1.4), a full turn (interpolated, then put back exactly in the basket) or the step limit.
 * Pure and memoised.
 */
export function normalizedFlight(
  speed: number,
  dir: Dir,
  stepsPerCircle = STEPS_PER_CIRCLE,
  startR = 1,
): Flight & { drift: number } {
  const key = `${speed}:${dir}:${stepsPerCircle}:${startR}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const dt = (2 * Math.PI) / stepsPerCircle;
  const limit = Math.round((STEP_LIMIT / STEPS_PER_CIRCLE) * stepsPerCircle);
  let x = 0;
  let y = startR;
  let vx = dir * speed;
  let vy = 0;
  const accel = (px: number, py: number) => {
    const r3 = Math.hypot(px, py) ** 3;
    return { ax: -px / r3, ay: -py / r3 };
  };
  let { ax, ay } = accel(x, y);
  const e0 = energy({ x, y }, vx, vy);
  let drift = 0;
  const points: Point[] = [{ x, y }];
  const swept: number[] = [0];
  let ending: Ending = 'limit';
  let gap = 0;
  let duration = 0;
  for (let k = 1; k <= limit; k++) {
    vx += (ax * dt) / 2;
    vy += (ay * dt) / 2;
    const px = x;
    const py = y;
    x += vx * dt;
    y += vy * dt;
    ({ ax, ay } = accel(x, y));
    vx += (ax * dt) / 2;
    vy += (ay * dt) / 2;
    drift = Math.max(drift, Math.abs(energy({ x, y }, vx, vy) - e0));
    // Swept angle grows by the small turn between the two positions, measured in the toss's own direction.
    const turn = Math.atan2(px * y - py * x, px * x + py * y) * -dir;
    const before = swept[swept.length - 1];
    const after = before + turn;
    const r0 = Math.hypot(px, py);
    const r1 = Math.hypot(x, y);
    const end = (f: number, e: Ending, at?: Point) => {
      points.push(at ?? { x: px + (x - px) * f, y: py + (y - py) * f });
      swept.push(before + turn * f);
      duration = (k - 1 + f) * dt;
      ending = e;
    };
    if (r1 <= WORLD_R) {
      end((r0 - WORLD_R) / (r0 - r1), 'landed');
      break;
    }
    if (r1 >= EDGE_R) {
      end((EDGE_R - r0) / (r1 - r0), 'away');
      break;
    }
    if (after >= 2 * Math.PI) {
      const f = (2 * Math.PI - before) / turn;
      gap = Math.hypot(px + (x - px) * f, py + (y - py) * f - startR);
      end(f, 'round', { x: 0, y: startR });
      break;
    }
    points.push({ x, y });
    swept.push(after);
    duration = k * dt;
  }
  const out = { speed, dir, points, swept, dt, duration, ending, gap, drift };
  memo.set(key, out);
  return out;
}

/** Keep the original hundredth-step speed for the slider and preset flights. */
export const flightSpeed = (v: number, dir: Dir, stepsPerCircle = STEPS_PER_CIRCLE) =>
  normalizedFlight(Math.round(v * 100) / 100, dir, stepsPerCircle);

/** The whole flight of one preset toss button, delegating to `flightSpeed`. */
export const flight = (toss: Toss, dir: Dir, stepsPerCircle = STEPS_PER_CIRCLE) =>
  flightSpeed(SPEED[toss], dir, stepsPerCircle);

/** The trail's radius where it first sweeps θ (interpolated), or null if it ended first. */
export function radiusAt(f: Flight, theta: number): number | null {
  for (let i = 1; i < f.swept.length; i++) {
    if (f.swept[i] >= theta) {
      const t = (theta - f.swept[i - 1]) / (f.swept[i] - f.swept[i - 1] || 1);
      const a = f.points[i - 1];
      const b = f.points[i];
      return Math.hypot(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    }
  }
  return null;
}

/** Where the pod is at model time t (clamped to the flight). */
export function pointAt(f: Flight, t: number): Point {
  const { dt } = f;
  const steps = f.points.length - 1;
  const at = Math.max(0, Math.min(t / dt, f.duration / dt));
  const i = Math.min(Math.floor(at), steps - 1);
  const a = f.points[i];
  const b = f.points[Math.min(i + 1, steps)];
  // The last step may be a fraction of a step long.
  const span = i + 1 === steps ? f.duration / dt - i : 1;
  const u = span > 0 ? Math.min(1, (at - i) / span) : 1;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

export interface Hoop {
  /** Swept angle from the start, radians. */
  theta: number;
  r: number;
  /** Half the gate's width: 0.08, 0.14 at level 3, or 0.06 at level 4. */
  half: number;
}

export interface Garden {
  /** One hoop (levels 1–2, 4) or two on one trail (level 3); the finisher passes them all. */
  hoops: Hoop[];
  /** The toss button that finishes it (levels 1–3). */
  target?: Toss;
  /** Target speed (all levels; level 4's hint speed). */
  targetSpeed: number;
}

export interface Round {
  level: Level;
  dir: Dir;
  tosses: readonly Toss[];
  gardens: Garden[];
}

const deg = (d: number) => (d * Math.PI) / 180;

/** Level 4's three regimes (deep dip, gentle dip, circle/wide) and five hoop angles. */
const REGIMES_4: readonly (readonly [number, number])[] = [
  [0.72, 0.78],
  [0.85, 0.92],
  [1, 1.04],
];
const ANGLES_4 = [120, 150, 180, 210, 240] as const;

/** A level 3 hoop straddling two neighbouring trails: centred on the mean of their formula radii at its angle. */
function straddle(a: Toss, b: Toss, theta: number): Hoop {
  return { theta, r: (formulaR(SPEED[a], theta) + formulaR(SPEED[b], theta)) / 2, half: HOOP_HALF_3 };
}

/**
 * A seeded round: level 1 is one garden with its hoop on the circle; level 2 is three, each toss's hoop once; level 3
 * is two gardens, one finished by the 2nd button and one by the 3rd, each with a near hoop (105° or 120°) and a far one
 * (240° or 255°) straddling the finisher and one neighbour each; level 4 is three gardens across the three speed
 * regimes at three distinct angles with HOOP_HALF_4.
 */
export function makeRound(level: number, rng: Rng): Round {
  const lv: Level = level >= 4 ? 4 : level === 3 ? 3 : level === 2 ? 2 : 1;
  const dir: Dir = rng.chance(0.5) ? 1 : -1;
  const tosses = TOSSES[lv];
  if (lv === 1) {
    const theta = deg(rng.pick([90, 180, 270]));
    return {
      level: 1,
      dir,
      tosses,
      gardens: [{ hoops: [{ theta, r: 1, half: HOOP_HALF }], target: 'middle', targetSpeed: SPEED.middle }],
    };
  }
  if (lv === 3) {
    const gardens = rng.shuffle([1, 2]).map((i) => {
      const pairs: [Toss, Toss][] = [
        [tosses[i - 1], tosses[i]],
        [tosses[i], tosses[i + 1]],
      ];
      const [near, far] = rng.chance(0.5) ? pairs : [pairs[1], pairs[0]];
      const hoops = [
        straddle(near[0], near[1], deg(rng.pick([105, 120]))),
        straddle(far[0], far[1], deg(rng.pick([240, 255]))),
      ];
      return { hoops, target: tosses[i], targetSpeed: SPEED[tosses[i]] };
    });
    return { level: 3, dir, tosses, gardens };
  }
  if (lv === 4) {
    const speeds = rng.shuffle(REGIMES_4.map((pair) => rng.pick([...pair])));
    const angles = rng.shuffle([...ANGLES_4]).slice(0, 3);
    const gardens = speeds.map((targetSpeed, i) => {
      const theta = deg(angles[i]);
      return { hoops: [{ theta, r: formulaR(targetSpeed, theta), half: HOOP_HALF_4 }], targetSpeed };
    });
    return { level: 4, dir, tosses, gardens };
  }
  const order = rng.shuffle([...tosses]);
  const gardens = order.map((target) => {
    const theta = deg(rng.pick([120, 180, 240]));
    return {
      hoops: [{ theta, r: formulaR(SPEED[target], theta), half: HOOP_HALF }],
      target,
      targetSpeed: SPEED[target],
    };
  });
  return { level: 2, dir, tosses, gardens };
}

/**
 * One toss in a garden. With one hoop: through, wide of it or inside it. With two (level 3): `inside` and `wide` mean
 * of both, `oneInside` and `oneWide` through one and inside or wide of the other.
 */
export type Result = 'landed' | 'away' | 'through' | 'wide' | 'inside' | 'oneWide' | 'oneInside' | 'limit';

/** Where a round trail crosses one hoop. */
export function passHoop(f: Flight, hoop: Hoop): 'through' | 'wide' | 'inside' | 'limit' {
  const r = radiusAt(f, hoop.theta);
  if (r === null) return 'limit';
  if (Math.abs(r - hoop.r) <= hoop.half) return 'through';
  return r > hoop.r ? 'wide' : 'inside';
}

function judgeFlight(garden: Garden, f: Flight): Result {
  if (f.ending !== 'round') return f.ending;
  const each = garden.hoops.map((h) => passHoop(f, h));
  if (each.includes('limit')) return 'limit';
  const missed = each.filter((e) => e !== 'through');
  if (missed.length === 0) return 'through';
  // Trails never cross, so every missed hoop is missed the same way (logic.test.ts checks it); the first one speaks.
  const way = missed[0] as 'wide' | 'inside';
  if (missed.length < each.length) return way === 'wide' ? 'oneWide' : 'oneInside';
  return way;
}

/** What one preset toss does in a garden: lands, leaves, or goes round through its hoops or wide of or inside them. */
export const judge = (garden: Garden, toss: Toss, dir: Dir): Result => judgeFlight(garden, flight(toss, dir));

/** What any continuous slider speed does in a garden. */
export const judgeSpeed = (garden: Garden, v: number, dir: Dir): Result =>
  judgeFlight(garden, flightSpeed(v, dir));

export interface SpeedBand {
  min: number;
  max: number;
  speeds: number[];
}

/** Contiguous passing speed interval `[min, max]` across all 101 discrete slider speeds `[V_MIN, V_MAX]`. */
export function speedBand(hoop: Hoop, dir: Dir = 1, stepsPerCircle = STEPS_PER_CIRCLE): SpeedBand {
  const speeds: number[] = [];
  for (let k = Math.round(V_MIN * 100); k <= Math.round(V_MAX * 100); k++) {
    const v = k / 100;
    const f = flightSpeed(v, dir, stepsPerCircle);
    if (f.ending === 'round' && passHoop(f, hoop) === 'through') speeds.push(v);
  }
  return { min: speeds[0], max: speeds[speeds.length - 1], speeds };
}

/** The toss a hint shows for levels 1–3: the one that finishes the garden. */
export const hintFor = (garden: Garden) => garden.target!;

/** The target speed a hint points to (always inside `speedBand(garden.hoops[0])`). */
export const hintSpeed = (garden: Garden) => garden.targetSpeed;
