import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';
import type { View } from '../../engine/view';

/**
 * Draw a Ramp's rules (docs/definitions/draw-a-ramp.md). Everything is in board units on a fixed 720 × 540 board that is
 * never scaled, y grows downward, time is in seconds. One collision primitive, a circle against a capsule, serves both the
 * ramps she draws and the fixed wooden pieces, stepped at a fixed 1/240 s so a run is bit-identical every time.
 */

export const BOARD_W = 720;
export const BOARD_H = 540;
export const BALL_R = 20;
export const GOAL_R = 44;
export const SEG_R = 8;
export const GRAVITY = 980;
export const SUBSTEP = 1 / 240;
export const MAX_SECONDS = 8;
export const WALL_BOUNCE = 0.45;
export const RAMP_BOUNCE = 0.25;
export const RESTING_VN = 40;
export const TANGENT_DRAG = 0.04;
export const STALL_SPEED = 12;
export const STALL_TIME = 0.6;
export const MIN_STROKE_LEN = 24;
export const SAMPLE_STEP = 20;
export const MAX_SEGS_PER_STROKE = 40;
export const R_KEEP_START = 44;
export const R_KEEP_GOAL = 58;
export const WALL_L = 20;
export const WALL_R = 700;
export const WALL_T = 20;
export const FLOOR = 520;
/** How far a drawn stroke's ends may be from a reference stroke's before a hint counts it as already drawn. */
export const HINT_MATCH = 48;
/** The path is recorded this often, in seconds, for playback and the dotted trail. */
export const PATH_STEP = 1 / 30;

export interface Point {
  x: number;
  y: number;
}
export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  r: number;
}
export type Stroke = Point[];
export interface Start extends Point {
  vx: number;
  vy: number;
}

/** One marble and the balloon it must pop. */
export interface Marble {
  start: Start;
  goal: Point;
}

export interface Puzzle {
  level: number;
  start: Start;
  goal: Point;
  /** Level 4's second marble and its own balloon, rolled after the first over the same ramps. */
  second?: Marble;
  /** The starter shelf under the marble and any hurdles or shelves, all wooden capsules. */
  fixed: Segment[];
  /** A verified solution: the strokes `referenceStrokes` hands out (level 6: the plank at its reference angle). */
  ref: Stroke[];
  /** Level 6's pinned plank: she tips it by its handle instead of drawing. */
  tip?: Tip;
}

/**
 * Level 6's plank, pinned at `pivot` and reaching `length` units toward `dir` (1 right, -1 left). Its angle is in degrees,
 * positive tipped down (the far end lower), so a mirrored plank keeps the same angles.
 */
export interface Tip {
  pivot: Point;
  length: number;
  dir: 1 | -1;
  /** The reference angle: the middle of the down angles, every one of which pops the balloon. */
  ref: number;
}

export type RampMode = 'bridge' | 'over' | 'turn' | 'two' | 'climb' | 'tip';
export interface RampPlan {
  id: number;
  maxStrokes: number;
  puzzlesPerRound: number;
  mode: RampMode;
}

/** Level 6 is the toddler entry, appended and played first at preschool by `order` (`entryLevels` in `index.ts`). */
export const TIP_LEVEL = 6;

export const LEVELS: BandLevels = {
  toddler: { min: TIP_LEVEL, max: TIP_LEVEL },
  preschool: { min: 1, max: TIP_LEVEL, order: [TIP_LEVEL, 1, 2] },
  prek: { min: 1, max: 3 },
  school: { min: 2, max: 5 },
};

const PLANS: Record<number, RampPlan> = {
  1: { id: 1, maxStrokes: 1, puzzlesPerRound: 2, mode: 'bridge' },
  2: { id: 2, maxStrokes: 2, puzzlesPerRound: 2, mode: 'over' },
  3: { id: 3, maxStrokes: 3, puzzlesPerRound: 2, mode: 'turn' },
  4: { id: 4, maxStrokes: 3, puzzlesPerRound: 2, mode: 'two' },
  5: { id: 5, maxStrokes: 2, puzzlesPerRound: 2, mode: 'climb' },
  6: { id: 6, maxStrokes: 1, puzzlesPerRound: 2, mode: 'tip' },
};

export const planFor = (level: number): RampPlan => PLANS[level] ?? PLANS[1];

export const describeLevel = (level: number) =>
  level === TIP_LEVEL
    ? 'Tip the slide: tip a pinned plank down by its big handle, then tap Go to roll the marble to the balloon (no drawing)'
    : level === 5
      ? 'Up and over: dive into the pit and climb back up to the balloon on its post'
      : level === 4
        ? 'Two marbles: one set of ramps that rolls an orange marble and a blue marble, one after the other, each to its own balloon'
        : level === 2
          ? 'Over the block: draw one or two ramps that carry the marble over a wooden block to the balloon'
          : level === 3
            ? 'Turn it around: send the marble past a shelf, then bank it back under the shelf to the balloon'
            : 'Bridge the gap: draw one sloped ramp that rolls the marble to the star balloon';

// ---- Puzzles ----

const seg = (ax: number, ay: number, bx: number, by: number): Segment => ({ ax, ay, bx, by, r: SEG_R });

/** The short wooden shelf under the marble, tilted so it rolls off the right end at a steady pace. */
function shelf(sx: number, sy: number): Segment {
  return seg(sx - 30, sy + 28, sx + 60, sy + 40);
}

/** The same shelf for a marble on the right, tilted so it rolls off the left end. */
function shelfLeft(sx: number, sy: number): Segment {
  return seg(sx + 30, sy + 28, sx - 60, sy + 40);
}

const pt = (x: number, y: number): Point => ({ x, y });

const quadArc = (a: Point, c: Point, b: Point, steps = 10): Stroke =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return pt(
      Math.round(u * u * a.x + 2 * u * t * c.x + t * t * b.x),
      Math.round(u * u * a.y + 2 * u * t * c.y + t * t * b.y),
    );
  });

const start = (x: number, y: number): Start => ({ x, y, vx: 0, vy: 0 });

/** A layout: the marble's spot (its shelf follows), the balloon, any hurdles and the reference ramps. */
function layout(
  level: number,
  sx: number,
  sy: number,
  goal: Point,
  hurdles: Segment[],
  ref: Stroke[],
): Puzzle {
  return { level, start: start(sx, sy), goal, fixed: [shelf(sx, sy), ...hurdles], ref };
}

// ---- Level 6's plank ----

/**
 * How far the plank tips each way, in degrees (positive is down): up past flat, so tipping it up is a real choice (as far
 * as the handle stays on the board), and down only as far as every layout still pops the balloon, so any tip down works.
 */
export const TIP_MIN = -15;
export const TIP_MAX = 45;
/** The plank's big round handle on its free end: 120 units across. */
export const HANDLE_R = 60;

export const clampTip = (deg: number) => Math.min(TIP_MAX, Math.max(TIP_MIN, deg));

/** The plank's free end, where the handle sits, at an angle. */
export function tipEnd(tip: Tip, deg: number): Point {
  const a = (clampTip(deg) * Math.PI) / 180;
  return pt(tip.pivot.x + tip.dir * tip.length * Math.cos(a), tip.pivot.y + tip.length * Math.sin(a));
}

/** The plank as the one ramp the solver rolls over. */
export const tipStroke = (tip: Tip, deg: number): Stroke => [{ ...tip.pivot }, tipEnd(tip, deg)];

/** The angle a finger at `p` tips the plank to, held inside the plank's range. */
export function tipAngleAt(tip: Tip, p: Point): number {
  const dx = (p.x - tip.pivot.x) * tip.dir;
  const dy = p.y - tip.pivot.y;
  // A finger dragged back over the pin reads as straight up or down: the plank never flips to the other side.
  const deg = (Math.atan2(dy, Math.max(1, dx)) * 180) / Math.PI;
  return clampTip(Math.round(deg));
}

/** Where the marble rests on the plank: this far along it from the pin, against the peg. */
export const TIP_REST = 40;

/** The puzzle as Go rolls it with the plank at an angle: the marble resting on the plank by the peg. */
export function tipped(p: Puzzle, deg: number): Puzzle {
  const tip = p.tip;
  if (!tip) return p;
  const a = (clampTip(deg) * Math.PI) / 180;
  const ux = tip.dir * Math.cos(a);
  const uy = Math.sin(a);
  // The plank's upward normal: the marble sits on top of it.
  const nx = uy * tip.dir;
  const ny = -Math.cos(a);
  const lift = BALL_R + SEG_R + 1;
  return {
    ...p,
    start: {
      x: tip.pivot.x + ux * TIP_REST + nx * lift,
      y: tip.pivot.y + uy * TIP_REST + ny * lift,
      vx: 0,
      vy: 0,
    },
  };
}

/** Go at level 6: the marble rolls from its rest spot down (or not) the plank at this angle. */
export const tipRun = (p: Puzzle, deg: number): RunResult =>
  p.tip ? simulate(tipped(p, deg), [tipStroke(p.tip, deg)]) : simulate(p, []);

/** A level 6 puzzle: the plank pinned at `pivot` with a peg behind the marble, the balloon and the reference angle. */
function tipLayout(pivot: Point, length: number, goal: Point, ref: number): Puzzle {
  const tip: Tip = { pivot, length, dir: 1, ref };
  const p: Puzzle = {
    level: TIP_LEVEL,
    start: start(0, 0),
    goal,
    fixed: [seg(pivot.x - 4, pivot.y - 70, pivot.x - 4, pivot.y)],
    ref: [tipStroke(tip, ref)],
    tip,
  };
  return tipped(p, 0);
}

/**
 * Three authored layouts per level 1–3, 5 and 6, and one crossed layout at level 4; a round plays one and its mirror.
 * Reference strokes were found by a grid search over ramps and verified to still pop the balloon when either end moves 15
 * units; level 6's planks by a search over pins, lengths and balloons where every down angle pops and flat or up never
 * does (`logic.test.ts` checks every layout and its mirror against the dive's filters).
 */
export const LAYOUTS: Record<number, readonly Puzzle[]> = {
  1: [
    // The first layout: a gap to the balloon in the middle of the board.
    layout(1, 120, 140, pt(560, 340), [], [[pt(160, 200), pt(380, 260)]]),
    // The balloon high and near.
    layout(1, 110, 120, pt(420, 250), [], [[pt(170, 200), pt(310, 240)]]),
    // The balloon low and far.
    layout(1, 100, 100, pt(610, 420), [], [[pt(180, 200), pt(380, 260)]]),
  ],
  2: [
    // A tall block in the middle.
    layout(2, 120, 120, pt(580, 400), [seg(360, 250, 360, 500)], [[pt(160, 180), pt(380, 220)]]),
    // A taller block near the shelf.
    layout(2, 110, 90, pt(570, 430), [seg(300, 210, 300, 500)], [[pt(170, 170), pt(390, 210)]]),
    // A lower block near the balloon.
    layout(2, 110, 100, pt(610, 400), [seg(480, 270, 480, 500)], [[pt(170, 180), pt(430, 220)]]),
  ],
  3: [
    // The shelf on the left half, the balloon under its near end.
    layout(
      3,
      130,
      110,
      pt(180, 410),
      [seg(80, 290, 440, 290)],
      [
        [pt(180, 170), pt(400, 190)],
        [pt(560, 320), pt(240, 440)],
      ],
    ),
    // The shelf on the right half, the balloon under its middle.
    layout(
      3,
      130,
      110,
      pt(360, 420),
      [seg(260, 290, 560, 290)],
      [
        [pt(160, 180), pt(460, 240)],
        [pt(680, 380), pt(420, 400)],
      ],
    ),
    // A high shelf on the left, the balloon tucked under its far end by the wall.
    layout(
      3,
      110,
      100,
      pt(120, 400),
      [seg(60, 260, 400, 260)],
      [
        [pt(140, 170), pt(420, 210)],
        [pt(660, 280), pt(280, 380)],
      ],
    ),
  ],
  4: [
    // Crossed: the orange marble's balloon right of centre, the blue marble's left, a low post between them. The two
    // reference ramps slope toward each other, so each marble flies past the middle to the far balloon.
    {
      level: 4,
      start: start(120, 100),
      goal: pt(470, 380),
      second: { start: start(600, 110), goal: pt(250, 380) },
      fixed: [shelf(120, 100), shelfLeft(600, 110), seg(360, 420, 360, 500)],
      ref: [
        [pt(160, 210), pt(280, 270)],
        [pt(550, 210), pt(430, 270)],
      ],
    },
  ],
  5: [
    // A deep V pit across the middle of the floor and the balloon on a post on the right, below the start.
    layout(
      5,
      110,
      90,
      pt(600, 210),
      [seg(280, 330, 390, 500), seg(390, 500, 500, 330), seg(600, 275, 600, 500)],
      [quadArc(pt(175, 145), pt(350, 540), pt(525, 245))],
    ),
    // A narrower pit shifted left, with the balloon higher on its post.
    layout(
      5,
      100,
      100,
      pt(570, 195),
      [seg(265, 320, 360, 500), seg(360, 500, 455, 320), seg(570, 260, 570, 500)],
      [quadArc(pt(165, 155), pt(340, 500), pt(505, 240))],
    ),
    // A wider pit and a lower balloon further to the right.
    layout(
      5,
      120,
      80,
      pt(620, 230),
      [seg(300, 340, 415, 500), seg(415, 500, 530, 340), seg(620, 295, 620, 500)],
      [quadArc(pt(175, 135), pt(360, 540), pt(545, 255))],
    ),
  ],
  6: [
    // A high plank and the balloon low past its end.
    tipLayout(pt(140, 120), 220, pt(496, 444), 23),
    // A lower plank further in, the balloon on the floor.
    tipLayout(pt(170, 200), 220, pt(496, 460), 23),
    // A high plank by the wall, the balloon nearer.
    tipLayout(pt(110, 120), 220, pt(480, 476), 23),
  ],
};

const mirrorPoint = (p: Point): Point => ({ x: BOARD_W - p.x, y: p.y });
const mirrorSeg = (s: Segment): Segment => ({ ...s, ax: BOARD_W - s.ax, bx: BOARD_W - s.bx });

const mirrorStart = (s: Start): Start => ({ ...s, x: BOARD_W - s.x, vx: -s.vx });

/** The same puzzle flipped left to right (the marble then rolls the other way), reference strokes and all. */
export function mirrored(p: Puzzle): Puzzle {
  return {
    level: p.level,
    start: mirrorStart(p.start),
    goal: mirrorPoint(p.goal),
    ...(p.second ? { second: { start: mirrorStart(p.second.start), goal: mirrorPoint(p.second.goal) } } : {}),
    fixed: p.fixed.map(mirrorSeg),
    ref: p.ref.map((s) => s.map(mirrorPoint)),
    ...(p.tip ? { tip: { ...p.tip, pivot: mirrorPoint(p.tip.pivot), dir: p.tip.dir === 1 ? -1 : 1 } } : {}),
  };
}

/** The puzzle's marbles in the order Go rolls them: one, or level 4's two. */
export const marblesOf = (p: Puzzle): Marble[] => [
  { start: p.start, goal: p.goal },
  ...(p.second ? [p.second] : []),
];

/** A round: one layout the seed picks and its mirror, in an order the seed picks. */
export function makeRound(plan: RampPlan, rng: Rng): Puzzle[] {
  const first = rng.pick(LAYOUTS[plan.id] ?? LAYOUTS[1]);
  const pair = [first, mirrored(first)];
  if (rng.chance(0.5)) pair.reverse();
  return pair.slice(0, plan.puzzlesPerRound);
}

// ---- Strokes ----

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const length = (pts: Point[]) => pts.reduce((sum, p, i) => (i ? sum + dist(pts[i - 1], p) : 0), 0);

/**
 * A finger's raw points become a ramp: points inside the chute's or the balloon's keep-out circle are skipped, the rest are
 * kept on the board and thinned to one every SAMPLE_STEP along the line (at most MAX_SEGS_PER_STROKE segments). Null when
 * what is left is shorter than MIN_STROKE_LEN, a tap or a scribble in the keep-out.
 */
export function sampleStroke(raw: readonly Point[], puzzle: Puzzle): Stroke | null {
  // Walk the finger's line in small steps, so a fast flick across a keep-out circle cannot jump over it.
  const dense: Point[] = [];
  raw.forEach((p, i) => {
    const q = pt(clamp(p.x, WALL_L + SEG_R, WALL_R - SEG_R), clamp(p.y, WALL_T + SEG_R, FLOOR - SEG_R));
    const prev = dense[dense.length - 1] ?? (i ? null : q);
    if (i === 0) dense.push(q);
    else if (prev) {
      const n = Math.max(1, Math.ceil(dist(prev, q) / 4));
      for (let k = 1; k <= n; k++)
        dense.push(pt(prev.x + ((q.x - prev.x) * k) / n, prev.y + ((q.y - prev.y) * k) / n));
    }
  });
  // Keep the longest run that stays outside the chute's and the balloon's circles (a ramp is one piece).
  let kept: Point[] = [];
  let run: Point[] = [];
  const close = () => {
    if (length(run) > length(kept)) kept = run;
    run = [];
  };
  const marbles = marblesOf(puzzle);
  const keptOut = (q: Point) =>
    marbles.some((m) => dist(q, m.start) < R_KEEP_START || dist(q, m.goal) < R_KEEP_GOAL);
  for (const q of dense) {
    if (keptOut(q)) close();
    else if (!run.length || dist(run[run.length - 1], q) > 0.5) run.push(q);
  }
  close();
  if (kept.length < 2 || length(kept) < MIN_STROKE_LEN) return null;
  const out: Point[] = [kept[0]];
  let carried = 0;
  for (let i = 1; i < kept.length; i++) {
    const a = kept[i - 1];
    const b = kept[i];
    const d = dist(a, b);
    let at = SAMPLE_STEP - carried;
    while (at <= d) {
      out.push(pt(a.x + ((b.x - a.x) * at) / d, a.y + ((b.y - a.y) * at) / d));
      at += SAMPLE_STEP;
    }
    carried = d - (at - SAMPLE_STEP);
  }
  const last = kept[kept.length - 1];
  if (dist(out[out.length - 1], last) > 4) out.push(last);
  if (out.length > MAX_SEGS_PER_STROKE + 1) out.length = MAX_SEGS_PER_STROKE + 1;
  return out.length >= 2 ? out : null;
}

export function strokeSegments(strokes: readonly Stroke[]): Segment[] {
  const out: Segment[] = [];
  for (const s of strokes)
    for (let i = 1; i < s.length; i++) out.push(seg(s[i - 1].x, s[i - 1].y, s[i].x, s[i].y));
  return out;
}

// ---- The run ----

export type RunReason = 'goal' | 'floor' | 'stalled' | 'timeout';
export interface RunResult {
  hit: boolean;
  reason: RunReason;
  /** The marble's centre every PATH_STEP seconds, from the start to `end`. */
  path: Point[];
  end: Point;
  /** For each drawn segment index (fixed pieces first), the first path index at which the marble touched it, or -1. */
  firstTouch: number[];
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Push the ball out of one capsule and reflect or cancel its velocity into it. True when they touched. */
function collide(b: Ball, s: Segment, dt: number): boolean {
  const abx = s.bx - s.ax;
  const aby = s.by - s.ay;
  const len2 = abx * abx + aby * aby;
  const t = len2 === 0 ? 0 : clamp(((b.x - s.ax) * abx + (b.y - s.ay) * aby) / len2, 0, 1);
  const cx = s.ax + abx * t;
  const cy = s.ay + aby * t;
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  const reach = BALL_R + s.r;
  if (d >= reach) return false;
  const nx = d === 0 ? 0 : dx / d;
  const ny = d === 0 ? -1 : dy / d;
  b.x = cx + nx * reach;
  b.y = cy + ny * reach;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) {
    const k = Math.abs(vn) < RESTING_VN ? 1 : 1 + RAMP_BOUNCE;
    b.vx -= k * vn * nx;
    b.vy -= k * vn * ny;
  }
  const drag = Math.max(0, 1 - TANGENT_DRAG * dt);
  b.vx *= drag;
  b.vy *= drag;
  return true;
}

/**
 * Roll one marble (`which`, 0 unless level 4's second) from its shelf over the fixed pieces and her strokes until it pops
 * its own balloon, lands or settles. Marbles roll one after another and never meet, and the other balloon is not in the way.
 */
export function simulate(puzzle: Puzzle, strokes: readonly Stroke[], which = 0): RunResult {
  const { start: s0, goal } = marblesOf(puzzle)[which] ?? marblesOf(puzzle)[0];
  const segs = [...puzzle.fixed, ...strokeSegments(strokes)];
  const touched = segs.map(() => -1);
  const b: Ball = { x: s0.x, y: s0.y, vx: s0.vx, vy: s0.vy };
  const e0 = 0.5 * (s0.vx * s0.vx + s0.vy * s0.vy) - GRAVITY * s0.y;
  const path: Point[] = [pt(b.x, b.y)];
  const reach = BALL_R + GOAL_R;
  const steps = Math.round(MAX_SECONDS / SUBSTEP);
  const every = Math.round(PATH_STEP / SUBSTEP);
  let slow = 0;
  let reason: RunReason = 'timeout';
  for (let i = 1; i <= steps; i++) {
    b.vy += GRAVITY * SUBSTEP;
    b.x += b.vx * SUBSTEP;
    b.y += b.vy * SUBSTEP;
    let hitContact = false;
    for (let k = 0; k < segs.length; k++) {
      if (collide(b, segs[k], SUBSTEP)) {
        hitContact = true;
        if (touched[k] < 0) touched[k] = path.length;
      }
    }
    if (b.x - BALL_R < WALL_L) {
      b.x = WALL_L + BALL_R;
      if (b.vx < 0) b.vx = -b.vx * WALL_BOUNCE;
      hitContact = true;
    } else if (b.x + BALL_R > WALL_R) {
      b.x = WALL_R - BALL_R;
      if (b.vx > 0) b.vx = -b.vx * WALL_BOUNCE;
      hitContact = true;
    }
    if (b.y - BALL_R < WALL_T) {
      b.y = WALL_T + BALL_R;
      if (b.vy < 0) b.vy = -b.vy * WALL_BOUNCE;
      hitContact = true;
    }
    if (hitContact) {
      // Cap speed after a contact so collision push-out never adds energy above what the marble started with.
      const maxV2 = Math.max(0, 2 * (e0 + GRAVITY * b.y));
      const v2 = b.vx * b.vx + b.vy * b.vy;
      if (v2 > maxV2) {
        const scale = Math.sqrt(maxV2 / v2);
        b.vx *= scale;
        b.vy *= scale;
      }
    }
    if (i % every === 0) path.push(pt(b.x, b.y));
    if (Math.hypot(b.x - goal.x, b.y - goal.y) <= reach) {
      reason = 'goal';
      break;
    }
    if (b.y + BALL_R >= FLOOR) {
      reason = 'floor';
      break;
    }
    if (i * SUBSTEP > 0.5) {
      slow = Math.hypot(b.vx, b.vy) < STALL_SPEED ? slow + SUBSTEP : 0;
      if (slow >= STALL_TIME) {
        reason = 'stalled';
        break;
      }
    }
  }
  const end = pt(b.x, b.y);
  if (path.length === 0 || dist(path[path.length - 1], end) > 0.01) path.push(end);
  return { hit: reason === 'goal', reason, path, end, firstTouch: touched };
}

/** Every marble's run over the same ramps, in rolling order. */
export const simulateAll = (puzzle: Puzzle, strokes: readonly Stroke[]): RunResult[] =>
  marblesOf(puzzle).map((_, i) => simulate(puzzle, strokes, i));

/** True when the ramps pop every balloon: the one balloon, or both of level 4's. */
export const solves = (puzzle: Puzzle, strokes: readonly Stroke[]): boolean =>
  simulateAll(puzzle, strokes).every((r) => r.hit);

// ---- Help ----

export const referenceStrokes = (puzzle: Puzzle): Stroke[] => puzzle.ref.map((s) => s.map((p) => ({ ...p })));

const matches = (a: Stroke, b: Stroke) =>
  dist(a[0], b[0]) <= HINT_MATCH && dist(a[a.length - 1], b[b.length - 1]) <= HINT_MATCH;

/**
 * The next reference ramp she has not drawn yet; null when what she has drawn already pops every balloon. With two marbles,
 * reference ramp i belongs to marble i, and the ramps of marbles that still miss come first, so a working ramp of her own
 * for one marble never earns a hint for that marble.
 */
export function nextHintStroke(puzzle: Puzzle, strokes: readonly Stroke[]): Stroke | null {
  const runs = simulateAll(puzzle, strokes);
  if (runs.every((r) => r.hit)) return null;
  const ref = referenceStrokes(puzzle);
  const order = puzzle.second
    ? [...ref.filter((_, i) => !runs[i]?.hit), ...ref.filter((_, i) => runs[i]?.hit)]
    : ref;
  return order.find((r) => !strokes.some((s) => matches(s, r))) ?? null;
}

// ---- Layout ----

export interface RampLayout {
  /** The top-left corner of the unscaled board. */
  board: Point;
  go: Point;
  undo: Point;
  clear: Point;
  hint: Point;
}
/** Tap sizes, width × height, in units. */
export const BUTTON_SIZE = {
  go: { w: 120, h: 100 },
  undo: { w: 110, h: 100 },
  clear: { w: 110, h: 100 },
  hint: { w: 100, h: 100 },
} as const;

/** The board and its four buttons, clear of the top shell buttons and the pet's bottom-left corner. */
export function rampLayout(view: Pick<View, 'w' | 'h' | 'upright'>): RampLayout {
  const cx = view.w / 2;
  if (view.upright) {
    const top = 160 + Math.max(0, Math.min(60, (view.h - 1024) / 4));
    const y = top + BOARD_H + 80;
    return {
      board: { x: cx - BOARD_W / 2, y: top },
      go: { x: cx - 210, y },
      undo: { x: cx - 70, y },
      clear: { x: cx + 70, y },
      hint: { x: cx + 210, y },
    };
  }
  const top = 104 + Math.max(0, (view.h - 768) / 4);
  const y = top + BOARD_H + 60;
  return {
    board: { x: cx - BOARD_W / 2, y: top },
    go: { x: cx - 210, y },
    undo: { x: cx - 70, y },
    clear: { x: cx + 70, y },
    hint: { x: cx + 210, y },
  };
}
