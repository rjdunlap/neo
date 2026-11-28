import { simulate, stepBall, type Ball, type BallWorld, type Peg } from '../../engine/ball';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Bumper Garden, after Pokémon Pinball and Space Cadet: a ladybug ball bounces around flower bumpers
 * that bloom and chime. It never drains: past the flippers, a springy flower pot catches it and pops
 * it back up. The ladder goes from launching for fun, to flipping until every flower blooms, to
 * blooming one color, then numbered flowers in order.
 */
export type BumperMode = 'spring' | 'bloom' | 'color' | 'order' | 'pattern' | 'make';

export interface BumperPlan {
  mode: BumperMode;
  bumpers: number;
  /** spring: launches. bloom: every flower. color: flowers of the asked color. order: sequence length. */
  goal: number;
  name: string;
  /** First numbered flower; defaults to one on the original order levels. */
  start?: number;
  descend?: boolean;
  /** Color levels: bloom every flower that is NOT the asked color; the asked ones fall asleep. `goal` is how many sleep. */
  not?: boolean;
  /** The lap opening: one big flower stands alone, and the others wake one at a launch (`GROW_SPOTS`). */
  grow?: boolean;
  /** Pattern levels: the run of color indexes to bloom in turn (a unit repeated at least twice); `goal` is its length. */
  pattern?: number[];
  /** Make levels: how many dots each flower carries (1–4), by flower index; `goal` is how many fives to make. */
  dots?: number[];
}

export const PLANS: Record<number, BumperPlan> = {
  1: {
    mode: 'spring',
    bumpers: 6,
    goal: 6,
    name: 'Tap to launch the ladybug; flowers bloom when it bumps them',
  },
  2: { mode: 'bloom', bumpers: 5, goal: 5, name: 'Flip the ladybug back up until every flower blooms' },
  3: { mode: 'color', bumpers: 7, goal: 3, name: 'Bloom the three flowers of one color' },
  4: { mode: 'order', bumpers: 6, goal: 3, name: 'Bump flowers 1, 2, 3 in order' },
  5: { mode: 'order', bumpers: 8, goal: 5, name: 'Bump flowers 1 to 5 in order, with others in the way' },
  7: {
    mode: 'pattern',
    bumpers: 8,
    goal: 6,
    name: 'Pattern bloom: bloom flowers in the color pattern on the strip (AB, ABB or ABC), next color each time',
  },
  8: {
    mode: 'color',
    not: true,
    bumpers: 8,
    goal: 2,
    name: 'Bloom every flower that is not the color asked for; those ones are asleep',
  },
  6: {
    mode: 'order',
    bumpers: 6,
    goal: 3,
    start: 3,
    name: 'Count on from a number between 2 and 6: three or four flowers in order',
  },
  10: {
    mode: 'spring',
    grow: true,
    bumpers: 6,
    goal: 6,
    name: 'One big flower: touch anywhere to launch the ladybug; another flower wakes at each launch',
  },
  11: {
    mode: 'make',
    bumpers: 8,
    goal: 2,
    name: 'Make five: each flower fills its dots on the strip; bloom flowers that fill five dots exactly, twice',
  },
  9: {
    mode: 'order',
    bumpers: 8,
    goal: 5,
    start: 5,
    descend: true,
    name: 'Count back to 1 from a starting number between 5 and 8',
  },
};

/**
 * The lap entry level: one big flower, any touch launches, and the other flowers wake as she launches. A stable ID above the
 * ladder that the lap band plays first (`order`), so no saved level is renumbered.
 */
export const GROW_LEVEL = 10;

export const LEVELS: BandLevels = {
  lap: { min: 1, max: GROW_LEVEL, order: [GROW_LEVEL, 1] },
  toddler: { min: 1, max: 2 },
  preschool: { min: 2, max: 4 },
  prek: { min: 3, max: 11, order: [3, 4, 6, 7, 8, 5, 9, 11] },
};

/** The repeating units of Pattern bloom, as color indexes: A B, A B B, A B C. */
export const PATTERN_UNITS: readonly (readonly number[])[] = [
  [0, 1],
  [0, 1, 1],
  [0, 1, 2],
];
/** The color index of the plain flowers, never in a pattern (the units use 0–2), drawn without a mark. */
export const PATTERN_PLAIN = 3;
/** How long a pattern run is: every unit fits whole at least twice (AB three times, ABB and ABC twice). */
export const PATTERN_RUN = 6;
/** A unit repeated to fill the run. */
export const repeatUnit = (unit: readonly number[], length = PATTERN_RUN): number[] =>
  Array.from({ length }, (_, i) => unit[i % unit.length]);

/** Make five: the dots on the strip, the fewest and most dots a flower carries. */
export const MAKE_TARGET = 5;
export const MAKE_DOTS = { min: 1, max: 4 } as const;

/** Make levels: a flower fits when its dots fit in the gap left on the strip, so a five can never be overfilled. */
export const fitsGap = (gap: number, dots: number): boolean => dots >= 1 && dots <= gap;

/** How many dots are still empty on the strip after `filled` dots in all (a new strip of five once one is full). */
export const gapAfter = (filled: number): number => MAKE_TARGET - (filled % MAKE_TARGET);

/**
 * Make levels, when nothing waiting fits the gap: a new bunch grows. The waiting flower with the fewest dots (the first such)
 * regrows with exactly the gap's dots, so she is never stuck and never overfills. Null when the round is done or a flower
 * still fits (or none waits; `makeDots` sets out a spare five's worth of dots, and each regrow ends a five by itself).
 */
export function regrowFor(
  dots: readonly number[],
  bloomed: readonly boolean[],
  filled: number,
  fives: number,
): number | null {
  if (filled >= fives * MAKE_TARGET) return null;
  const gap = gapAfter(filled);
  const waiting = dots.map((_, i) => i).filter((i) => !bloomed[i]);
  if (!waiting.length || waiting.some((i) => fitsGap(gap, dots[i]))) return null;
  return waiting.reduce((best, i) => (dots[i] < dots[best] ? i : best));
}

/** The distinct ways the dots make one five from an empty strip (as sorted parts), for variety checks. */
export function waysToFive(dots: readonly number[]): string[] {
  const ways = new Set<string>();
  const n = dots.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    const parts = dots.filter((_, i) => mask & (1 << i));
    if (parts.reduce((a, b) => a + b, 0) === MAKE_TARGET) ways.add([...parts].sort().join('+'));
  }
  return [...ways];
}

/**
 * A make round's dots: seeded values 1–4, drawn again until there are at least two ways to make five from an empty strip (she
 * chooses; a five is not just the one obvious pair) and dots for at least one more five than the round needs (spare flowers
 * to pass over). The regrow (`regrowFor`) covers any path that runs short. A fixed set backs it up.
 */
export const MAKE_FALLBACK = [1, 4, 2, 3, 3, 2, 1, 4];
export function makeDots(rng: Rng | undefined, n: number, fives: number): number[] {
  for (let tries = 0; rng && tries < 200; tries++) {
    const dots = Array.from({ length: n }, () => rng.int(MAKE_DOTS.min, MAKE_DOTS.max));
    const total = dots.reduce((a, b) => a + b, 0);
    if (waysToFive(dots).length >= 2 && total >= (fives + 1) * MAKE_TARGET) return dots;
  }
  return MAKE_FALLBACK.slice(0, n);
}

export function planFor(level: number, rng?: Rng): BumperPlan {
  const plan = PLANS[level] ?? PLANS[1];
  if (plan.mode === 'make') return { ...plan, dots: makeDots(rng, plan.bumpers, plan.goal) };
  if (plan.mode === 'pattern')
    return { ...plan, pattern: repeatUnit(rng ? rng.pick(PATTERN_UNITS) : PATTERN_UNITS[0], plan.goal) };
  if (level === 6 && rng) return { ...plan, start: rng.int(2, 6), goal: rng.int(3, 4) };
  if (level === 9 && rng) {
    const start = rng.int(5, 8);
    return { ...plan, start, goal: start };
  }
  return plan;
}

/** The exact order used by flower art, spoken targets, the bot and completion. */
export const orderNumbers = (plan: BumperPlan): number[] =>
  plan.mode === 'order'
    ? Array.from({ length: plan.goal }, (_, i) => (plan.start ?? 1) + i * (plan.descend ? -1 : 1))
    : [];

/** The table in its own units; the ball falls out between the flippers into the pot. */
export const TABLE = { w: 600, h: 720, ball: 18, bumper: 36, gravity: 430, bounce: 0.72, kick: 380 };

/** Where flowers can grow, in the open upper part of the table. */
export const SPOTS: { x: number; y: number }[] = [
  { x: 140, y: 150 },
  { x: 300, y: 110 },
  { x: 460, y: 150 },
  { x: 215, y: 270 },
  { x: 385, y: 270 },
  { x: 120, y: 390 },
  { x: 300, y: 380 },
  { x: 480, y: 390 },
];

/** Each theme has eight well-spaced spots; the mission and collision sizes stay the same. */
export const TABLE_IDS = ['meadow', 'pond', 'hive'] as const;
export type TableId = (typeof TABLE_IDS)[number];
export const TABLE_SPOTS: Record<TableId, readonly { x: number; y: number }[]> = {
  meadow: SPOTS,
  pond: [
    { x: 165, y: 110 },
    { x: 435, y: 110 },
    { x: 165, y: 220 },
    { x: 435, y: 220 },
    { x: 165, y: 330 },
    { x: 435, y: 330 },
    { x: 165, y: 440 },
    { x: 435, y: 440 },
  ],
  hive: [
    { x: 300, y: 90 },
    { x: 445, y: 145 },
    { x: 505, y: 270 },
    { x: 445, y: 395 },
    { x: 300, y: 450 },
    { x: 155, y: 395 },
    { x: 95, y: 270 },
    { x: 155, y: 145 },
  ],
};
export const pickTable = (rng: Rng): TableId => rng.pick(TABLE_IDS);

/** Flippers: pivot, length, and the angles at rest and flipped (left flipper; the right one mirrors). */
export const FLIPPER = { x: 170, y: 600, length: 106, rest: 0.5, up: -0.4 };
/** Below this the ball has passed the flippers: the pot catches it. */
export const CATCH_Y = TABLE.h - 34;
export const LAUNCH = { x: TABLE.w / 2, y: TABLE.h - 60, speed: 1000, spread: 0.42 };

export type FlipperSide = 'left' | 'right';

/** Points along a flipper at an angle (radians; positive tips it down toward the middle). */
export function flipperPoints(side: FlipperSide, angle: number, n = 6): { x: number; y: number }[] {
  const s = side === 'left' ? 1 : -1;
  const px = side === 'left' ? FLIPPER.x : TABLE.w - FLIPPER.x;
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * FLIPPER.length;
    return { x: px + s * Math.cos(angle) * t, y: FLIPPER.y + Math.sin(angle) * t };
  });
}

/** Sloping hedges that steer the ball from the walls down onto the flippers. */
export function funnel(): Peg[] {
  const out: Peg[] = [];
  for (const side of ['left', 'right'] as FlipperSide[]) {
    const x0 = side === 'left' ? 0 : TABLE.w;
    const x1 = side === 'left' ? FLIPPER.x - 6 : TABLE.w - FLIPPER.x + 6;
    const y0 = FLIPPER.y - 150;
    for (let t = 0; t <= 1.0001; t += 1 / 12)
      out.push({ x: x0 + (x1 - x0) * t, y: y0 + (FLIPPER.y - y0) * t, r: 10 });
  }
  return out;
}

export interface Bumper {
  x: number;
  y: number;
  /** Its size for bumping; the default is `TABLE.bumper`. */
  r?: number;
  /** A color index, or a number to hit in order. */
  color: number;
  number: number | null;
  /** Make levels: how many dots it fills on the strip. */
  dots?: number;
}

/** The lap opening's garden, the same on every table: the big flower first, in the middle, then the others in the order they wake. */
export const GROW_BIG = 72;
export const GROW_SPOTS: readonly { x: number; y: number }[] = [
  { x: 300, y: 250 },
  { x: 110, y: 130 },
  { x: 490, y: 130 },
  { x: 100, y: 380 },
  { x: 500, y: 380 },
  { x: 300, y: 70 },
];
/** How far a lap launch leans: every launch in this spread bumps the big flower. */
export const GROW_SPREAD = 0.2;
/** Where a flower that has not woken yet keeps its bumper: off the table, so the ladybug never meets it. */
export const ASLEEP = { x: -9999, y: -9999 };
/** How many flowers are awake after `launches` launches: the big one, then one more at each launch after the first. */
export const awakeAfter = (plan: BumperPlan, launches: number): number =>
  plan.grow ? Math.min(plan.bumpers, Math.max(1, launches)) : plan.bumpers;

/** Whether a flower of this color (0 is the asked one) is wanted on a color level: the asked color, or on a "not" level every other. */
export const wantsColor = (plan: BumperPlan, color: number): boolean =>
  plan.not ? color !== 0 : color === 0;

/** The pattern level's run (planFor fills it; a bare plan falls back to A B). */
export const patternOf = (plan: BumperPlan): number[] =>
  plan.pattern ?? repeatUnit(PATTERN_UNITS[0], plan.goal);

/** The shortest unit the run repeats (the run is that unit over and over). */
export function patternUnit(run: readonly number[]): number[] {
  for (let k = 1; k < run.length; k++) if (run.every((c, i) => c === run[i % k])) return run.slice(0, k);
  return [...run];
}

/** Whether a flower of this color is the next one in the pattern, after `step` flowers of the run have bloomed. */
export const wantsPattern = (plan: BumperPlan, step: number, color: number): boolean =>
  patternOf(plan)[step] === color;

/**
 * A pattern round's colors: exactly as many flowers of each pattern color as the run needs, so every color is there for the
 * whole run, then plain flowers of a color the pattern does not use.
 */
export function patternColors(plan: BumperPlan): number[] {
  const run = patternOf(plan);
  const decoy = PATTERN_PLAIN;
  const needed = [...run].sort((a, b) => a - b);
  return Array.from({ length: plan.bumpers }, (_, i) => needed[i] ?? decoy);
}

/** Flowers for a round. Color levels have exactly `goal` flowers of the asked color (color 0); on a "not" level those are the sleepy ones, fewer than each other color. */
export function makeBumpers(plan: BumperPlan, rng: Rng, table: TableId = 'meadow'): Bumper[] {
  if (plan.grow)
    return GROW_SPOTS.slice(0, plan.bumpers).map((s, i) => ({
      ...s,
      ...(i === 0 ? { r: GROW_BIG } : {}),
      color: i % 3,
      number: null,
    }));
  const spots = rng.shuffle([...TABLE_SPOTS[table]]).slice(0, plan.bumpers);
  const numbers = orderNumbers(plan);
  const pattern = plan.mode === 'pattern' ? patternColors(plan) : [];
  return spots.map((s, i) => {
    if (plan.mode === 'pattern') return { ...s, color: pattern[i], number: null };
    if (plan.mode === 'make') return { ...s, color: i % 3, number: null, dots: plan.dots?.[i] ?? 1 };
    if (plan.mode === 'color') return { ...s, color: i < plan.goal ? 0 : 1 + (i % 2), number: null };
    if (plan.mode === 'order') return { ...s, color: i % 3, number: numbers[i] ?? null };
    return { ...s, color: i % 3, number: null };
  });
}

/**
 * The world for physics: flowers first (so hit indexes match bumpers), then hedges, then flippers at rest. Only the first
 * `awake` flowers are on the table; the rest wait at `ASLEEP` until `wakeFlower` puts them in place.
 */
export function makeWorld(
  bumpers: readonly Bumper[],
  flippers: Record<FlipperSide, number> = { left: FLIPPER.rest, right: FLIPPER.rest },
  awake = bumpers.length,
): BallWorld {
  const flipperPegs = (['left', 'right'] as FlipperSide[]).flatMap((side) =>
    flipperPoints(side, flippers[side]).map((p) => ({ ...p, r: 12 })),
  );
  return {
    pegs: [
      ...bumpers.map((b, i) => ({
        ...(i < awake ? { x: b.x, y: b.y } : ASLEEP),
        r: b.r ?? TABLE.bumper,
        kick: TABLE.kick,
      })),
      ...funnel(),
      ...flipperPegs,
    ],
    left: 0,
    right: TABLE.w,
    top: 0,
    gravity: TABLE.gravity,
    bounce: TABLE.bounce,
  };
}

/** Put a sleeping flower's bumper in its place on the table. */
export function wakeFlower(world: BallWorld, bumpers: readonly Bumper[], i: number) {
  Object.assign(world.pegs[i], { x: bumpers[i].x, y: bumpers[i].y });
}

/** A launch from the pot: angle 0 is straight up, positive leans right. */
export function launchVelocity(angle: number) {
  const a = Math.max(-LAUNCH.spread, Math.min(LAUNCH.spread, angle));
  return { vx: Math.sin(a) * LAUNCH.speed, vy: -Math.cos(a) * LAUNCH.speed };
}

/** Follow a launch (flippers resting) until the pot catches it. */
export function flight(world: BallWorld, angle: number, seconds = 20) {
  return simulate(
    { x: LAUNCH.x, y: LAUNCH.y, ...launchVelocity(angle), r: TABLE.ball },
    world,
    CATCH_Y,
    seconds,
    1 / 60,
  );
}

/** A launch angle whose flight bumps a flower that `wanted` accepts (by bumper index), or null. */
export function aimFor(world: BallWorld, count: number, wanted: (i: number) => boolean): number | null {
  for (let k = 0; k <= 84; k++) {
    // Search outward from straight up, alternating sides.
    const a = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.01;
    const hits = flight(world, a, 8).hits.filter((i) => i < count);
    if (hits.some(wanted)) return a;
  }
  return null;
}

/** A flipper's swing as the game keeps it: its angle, and how much longer it is held up. */
export interface FlipperState {
  angle: number;
  upFor: number;
}
export type Flippers = Record<FlipperSide, FlipperState>;
export const restingFlippers = (): Flippers => ({
  left: { angle: FLIPPER.rest, upFor: 0 },
  right: { angle: FLIPPER.rest, upFor: 0 },
});
/** The pegs that stand for the two flippers are the last twelve of a world. */
const FLIPPER_PEGS = 12;

/** Swing both flippers one frame (up fast while held, then settling back) and move their pegs to match. The game and the bot's look ahead both use this. */
export function swingFlippers(flippers: Flippers, world: BallWorld, dt: number) {
  let k = world.pegs.length - FLIPPER_PEGS;
  for (const side of ['left', 'right'] as FlipperSide[]) {
    const f = flippers[side];
    f.upFor = Math.max(0, f.upFor - dt);
    const target = f.upFor > 0 ? FLIPPER.up : FLIPPER.rest;
    f.angle +=
      Math.sign(target - f.angle) * Math.min(Math.abs(target - f.angle), dt * (f.upFor > 0 ? 22 : 9));
    for (const p of flipperPoints(side, f.angle)) Object.assign(world.pegs[k++], p);
  }
}

/** How near the ball must be to a flipper for a flip to bat it. Young players get a wider reach. */
export const kickReach = (ballRadius: number, wide: boolean) => ballRadius + 12 + (wide ? 46 : 30);

/**
 * What a flip does to the ball: it flies back up, leaning one way or the other by where along the flipper it was struck (0 at
 * the pivot, 1 at the tip), with a little chance in it (`noise` is asked for only when the flip connects). Null if the
 * ball is out of reach, or already rising fast.
 */
export function kickBall(
  ball: Ball,
  side: FlipperSide,
  wide: boolean,
  noise: () => number,
): { vx: number; vy: number } | null {
  const pts = flipperPoints(side, FLIPPER.rest, 12);
  let best = Infinity;
  let at = 0;
  pts.forEach((p, i) => {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < best) [best, at] = [d, i / (pts.length - 1)];
  });
  if (best > kickReach(ball.r, wide) || ball.vy < -250) return null;
  const s = side === 'left' ? 1 : -1;
  return { vx: s * (320 - 420 * at) + noise(), vy: -880 - 80 * at };
}

/** The game moves the ladybug and the flippers in steps of this length however fast the screen draws, so a look ahead and the game agree. */
export const STEP = 1 / 120;
/** How far ahead the free flight is followed, and how far after a flip (in steps). */
const FREE_FRAMES = 120 * 7;
const AFTER_FRAMES = 120 * 4;
/** A flip that works at the planned step and the next few is a flip that works when the hand lands a step late. */
const LATE = 2;
/** A flip that cannot reach a flower is only worth it if it keeps the ladybug up this many steps longer. */
const KEEP_GAIN = 60;

interface Moment {
  ball: Ball;
  /** How many flowers had been touched by now. */
  touched: number;
}

/**
 * Play the ball forward a frame at a time, the way the game does (flippers swing, then the ball moves), from `start` with
 * the flippers at rest, pressing `press` on the first frame if asked. Returns the flowers it touches (after those already
 * in `before`), where it was before each frame, and how many frames it stayed up.
 */
function playOut(
  world: BallWorld,
  flowers: number,
  start: Ball,
  before: readonly number[],
  wide: boolean,
  noise: number,
  press: FlipperSide | null,
  limit: number,
) {
  const w: BallWorld = { ...world, pegs: world.pegs.map((p) => ({ ...p })) };
  const flippers = restingFlippers();
  const b = { ...start };
  const hits = [...before];
  const moments: Moment[] = [];
  let frames = 0;
  for (; frames < limit; frames++) {
    moments.push({ ball: { ...b }, touched: hits.length });
    if (press && frames === 0) {
      flippers[press].upFor = 0.2;
      const v = kickBall(b, press, wide, () => noise);
      if (v) Object.assign(b, v);
    }
    swingFlippers(flippers, w, STEP);
    for (const i of stepBall(b, w, STEP)) if (i < flowers && !hits.includes(i)) hits.push(i);
    if (b.y + b.r >= CATCH_Y) break;
  }
  return { hits, moments, frames };
}

/** When and where to press a flipper: after `frame` more steps of play, when the ball is at (x, y). */
export interface FlipPlan {
  side: FlipperSide;
  frame: number;
  x: number;
  y: number;
}

/**
 * A look ahead for a bot. From the ball as it is now, with the flippers at rest and the chance in the next flip (`noise`, the
 * game's next random draw) known, find the moment to press that gets a wanted flower touched. If the ball will touch one
 * anyway there is nothing to do (null). Otherwise the earliest press whose flight touches one; failing that the press that
 * keeps the ball up longest, for another pass.
 */
export function planFlip(
  world: BallWorld,
  flowers: number,
  ball: Ball,
  wide: boolean,
  noise: number,
  wanted: (flower: number) => boolean,
): FlipPlan | null {
  const free = playOut(world, flowers, ball, [], wide, noise, null, FREE_FRAMES);
  if (free.hits.some(wanted)) return null;
  const sides = ['left', 'right'] as FlipperSide[];
  // What a flip at a step is worth, worked out when it is first asked for.
  const cache = new Map<string, { value: number; frames: number } | null>();
  const worth = (side: FlipperSide, frame: number) => {
    const key = `${side}${frame}`;
    if (!cache.has(key)) {
      const at = free.moments[frame];
      if (!at || !kickBall(at.ball, side, wide, () => noise)) cache.set(key, null);
      else {
        const out = playOut(
          world,
          flowers,
          at.ball,
          free.hits.slice(0, at.touched),
          wide,
          noise,
          side,
          AFTER_FRAMES,
        );
        cache.set(key, { value: out.hits.filter(wanted).length, frames: out.frames });
      }
    }
    return cache.get(key)!;
  };
  // The longest-lasting flip, for a ball that cannot be sent to a flower this time: another pass may.
  let keep: { plan: FlipPlan; frames: number } | null = null;
  // Every few steps, earliest first: the ball moves only a few units in between.
  for (let frame = 0; frame < free.moments.length; frame += LATE + 1) {
    for (const side of sides) {
      const w = worth(side, frame);
      if (!w) continue;
      const at = free.moments[frame].ball;
      const plan = { side, frame, x: at.x, y: at.y };
      // The hand may press a step late: a flip that works here and the next steps on is a flip that works.
      if (
        w.value > 0 &&
        Array.from({ length: LATE }, (_, k) => worth(side, frame + 1 + k)).every((o) => o && o.value > 0)
      )
        return plan;
      // Only a flip that keeps the ladybug up clearly longer than it would stay on its own is worth pressing.
      if (
        w.value === 0 &&
        frame + w.frames > free.moments.length + KEEP_GAIN &&
        (!keep || frame + w.frames > keep.frames)
      )
        keep = { plan, frames: frame + w.frames };
    }
  }
  // A ladybug still bouncing about at the end of the look ahead will be looked at again soon enough: no need to save it yet.
  return free.moments.length < FREE_FRAMES ? (keep?.plan ?? null) : null;
}

/** The flipper buttons' drawn radius (a touch anywhere on its side flips; the buttons show where). */
export const SIDE_R = 70;

/**
 * Where the table stands and how big, and where the two flipper buttons go (chunk 31, docs/definitions/phone-portrait.md).
 * Sideways, as always: the table in the middle, a button either side. On an upright phone the table takes the width,
 * below Home's column, and the buttons stand under it, apart, right of the guide's corner.
 */
export function tableLayout(vw: number, vh: number, grow: boolean, upright = false) {
  if (upright) {
    const top = 220;
    // Below the table: the buttons, or (lap opening) the guide's corner kept clear.
    const below = grow ? 180 : 2 * SIDE_R + 90;
    const s = Math.min((vw - 40) / TABLE.w, (vh - top - below) / TABLE.h, grow ? 1.6 : 1.15);
    const y = top + Math.max(0, (vh - top - below - TABLE.h * s) / 2);
    const buttonY = Math.min(vh - SIDE_R - 30, y + TABLE.h * s + SIDE_R + 30);
    return {
      s,
      x: (vw - TABLE.w * s) / 2,
      y,
      left: { x: vw / 2 - 160, y: buttonY },
      right: { x: vw / 2 + 160, y: buttonY },
    };
  }
  // The lap opening shows no flipper buttons (a touch anywhere still flips), so its table can use the width a phone has.
  const [margin, most] = grow ? [40, 1.6] : [340, 1.15];
  const s = Math.min((vh - 40) / TABLE.h, (vw - margin) / TABLE.w, most);
  // The lap opening's table sits in the middle of a tall view, clear of the home button above it.
  const y = grow ? Math.max(20, (vh - TABLE.h * s) / 2) : 20;
  return {
    s,
    x: (vw - TABLE.w * s) / 2,
    y,
    left: { x: 110, y: vh * 0.48 },
    right: { x: vw - 110, y: vh * 0.48 },
  };
}
