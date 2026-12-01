import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Roll Table's rules (docs/definitions/roll-table.md): a small, fixed-step, fully deterministic top-down solver for balls
 * rolling on a table with friction, bumping each other and the cushions. No Pixi, no randomness inside the solver (only
 * `makeRound` uses the seeded RNG), and no physics library. Lengths are table units; the table is never scaled, so table
 * units are logical screen units. `y` grows toward the near end (where she pulls); time is in seconds.
 */

export const LEVELS: BandLevels = { prek: { min: 1, max: 1 }, school: { min: 1, max: 3 } };

// ---- The table ----

export const TABLE_W = 400;
export const TABLE_H = 600;
export const LAUNCH = { x: 200, y: 540 } as const;
export const STEP = 1 / 120;
export const MAX_PULL = 220;
export const MIN_PULL = 24;
export const SPEED_PER_PULL = 4;
export const STOP_SPEED = 6;
export const ROLL_CAP = 8;
/** The steepest aim either side of straight up. */
export const MAX_ANGLE = (70 * Math.PI) / 180;
export const CUSHION_E = 0.6;
/** A pin that moved more than this from its spot during a roll is down. */
export const PIN_DOWN = 6;
/** Level 1's soft pit: anything whose centre gets this close to the far end drops in. */
export const PIT_Y = 30;
export const RING_R = 90;
export const POCKET_R = 50;
export const POCKETS = [
  { x: 0, y: 0 },
  { x: TABLE_W, y: 0 },
  { x: 0, y: TABLE_H },
  { x: TABLE_W, y: TABLE_H },
] as const;

export type Kind = 'ball' | 'pin' | 'stone' | 'cue' | 'target';
export const RADIUS: Record<Kind, number> = { ball: 24, pin: 14, stone: 26, cue: 20, target: 20 };
/** Restitution for a pair, by the kinds that meet. */
function pairE(a: Kind, b: Kind): number {
  if (a === 'stone' || b === 'stone') return 0.8;
  if (a === 'cue' || a === 'target') return 0.95;
  return 0.9;
}

export interface Body {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** In a pocket or the pit: out of play until the roll ends. */
  gone?: true;
}

export type TableEvent =
  | { kind: 'hit'; a: number; b: number; x: number; y: number; speed: number }
  | { kind: 'cushion'; id: number; speed: number }
  | { kind: 'pot'; id: number; pocket: number }
  | { kind: 'pit'; id: number };

// ---- Levels ----

export interface Plan {
  level: number;
  name: string;
  friction: number;
  /** How many things the strip asks for: pins down, stones home, balls potted. */
  goal: number;
}

const PLANS: Record<number, Plan> = {
  1: { level: 1, name: 'Knock the pins down', friction: 150, goal: 6 },
  2: { level: 2, name: 'Stop in the ring', friction: 560, goal: 3 },
  3: { level: 3, name: 'Bump it in', friction: 240, goal: 3 },
};

export function planFor(level: number): Plan {
  return PLANS[Math.min(3, Math.max(1, Math.round(level)))];
}
export const describeLevel = (level: number): string => planFor(level).name;

/** The four authored racks, as offsets from the front pin (x across, y back toward the far end). */
const PIN_GAP = 40;
const ROW_GAP = 36;
function rackRows(rows: number[]): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  rows.forEach((n, row) => {
    for (let k = 0; k < n; k++) out.push({ x: (k - (n - 1) / 2) * PIN_GAP, y: -row * ROW_GAP });
  });
  return out;
}
export const RACKS = [
  rackRows([1, 2, 3]),
  rackRows([3, 3]),
  rackRows([3, 2, 1]),
  // A diamond 1-2-2-1 trimmed to six.
  rackRows([1, 2, 2, 1]),
] as const;
export const RACK_SHIFTS = [-40, 0, 40] as const;
/** The front pin's distance up the lane from the launch spot. */
export const RACK_FRONTS = [300, 330, 360] as const;

/** Level 2's six authored ring centres, 330 to 450 up the ice and up to 60 across. */
export const RINGS = [
  { x: 200, y: LAUNCH.y - 330 },
  { x: 260, y: LAUNCH.y - 360 },
  { x: 140, y: LAUNCH.y - 390 },
  { x: 230, y: LAUNCH.y - 420 },
  { x: 170, y: LAUNCH.y - 450 },
  { x: 200, y: LAUNCH.y - 380 },
] as const;

/**
 * Level 3's eight authored target spots in the upper two thirds. The first three sit on a near-straight line from the
 * white to a far corner pocket; the rest need a cut of 15° to 23° (a wider cut was not forgiving enough to keep). The first target of a round is always a straight one.
 */
export const STRAIGHT_SPOTS = [
  { x: 140, y: 380 },
  { x: 120, y: 320 },
  { x: 280, y: 320 },
] as const;
export const CUT_SPOTS = [
  { x: 180, y: 340 },
  { x: 220, y: 340 },
  { x: 80, y: 320 },
  { x: 320, y: 100 },
  { x: 80, y: 100 },
] as const;

export interface Round {
  level: number;
  goal: number;
  /** Level 1: the pins' spots. */
  pins: { x: number; y: number }[];
  /** Level 2: one ring centre per stone. */
  rings: { x: number; y: number }[];
  /** Level 3: one target spot per ball. */
  targets: { x: number; y: number }[];
}

export function makeRound(plan: Plan, rng: Rng): Round {
  const round: Round = { level: plan.level, goal: plan.goal, pins: [], rings: [], targets: [] };
  if (plan.level === 1) {
    const rack = RACKS[rng.int(0, RACKS.length - 1)];
    const shift = RACK_SHIFTS[rng.int(0, RACK_SHIFTS.length - 1)];
    const front = RACK_FRONTS[rng.int(0, RACK_FRONTS.length - 1)];
    round.pins = rackPins(rack, shift, front);
  } else if (plan.level === 2) {
    let last = -1;
    for (let k = 0; k < plan.goal; k++) {
      let i = rng.int(0, RINGS.length - 1);
      // A different ring from the last one, so every stone needs its own weight.
      if (i === last) i = (i + 1) % RINGS.length;
      last = i;
      round.rings.push({ ...RINGS[i] });
    }
  } else {
    round.targets.push({ ...STRAIGHT_SPOTS[rng.int(0, STRAIGHT_SPOTS.length - 1)] });
    const first = rng.int(0, CUT_SPOTS.length - 1);
    const second = (first + rng.int(1, CUT_SPOTS.length - 1)) % CUT_SPOTS.length;
    round.targets.push({ ...CUT_SPOTS[first] }, { ...CUT_SPOTS[second] });
  }
  return round;
}

export function rackPins(rack: readonly { x: number; y: number }[], shift: number, front: number) {
  return rack.map((p) => ({ x: LAUNCH.x + shift + p.x, y: LAUNCH.y - front + p.y }));
}

// ---- The table's state ----

export interface Table {
  level: number;
  friction: number;
  goal: number;
  round: Round;
  bodies: Body[];
  /** The launch body's id. */
  launch: number;
  /** Pins: id → spot. */
  spots: Record<number, { x: number; y: number }>;
  /** Pins knocked down so far, stones home, balls potted. */
  done: number;
  /** Which stone or target the round is on (levels 2 and 3). */
  stage: number;
  rolling: boolean;
  t: number;
  /** Pairs already touched this roll ("a-b"), so a `hit` event is sent once per pair. */
  touched: string[];
  /** This roll's record, for the spoken feedback. */
  roll: RollRecord;
  nextId: number;
}

export interface RollRecord {
  angle: number;
  pull: number;
  /** Level 1: the y the ball must cross to reach the front standing pin, and where it crossed it (null if it never did). */
  crossY: number;
  crossX: number | null;
  /** Level 2: how far up the stone got (its least y). */
  minY: number;
  /** Level 3: whether the white touched the target, and whether it went into a pocket. */
  touchedTarget: boolean;
  whitePotted: boolean;
}

const freshRoll = (): RollRecord => ({
  angle: 0,
  pull: 0,
  crossY: 0,
  crossX: null,
  minY: TABLE_H,
  touchedTarget: false,
  whitePotted: false,
});

function addBody(t: Table, kind: Kind, x: number, y: number): Body {
  const b: Body = { id: t.nextId++, kind, x, y, vx: 0, vy: 0, r: RADIUS[kind] };
  t.bodies.push(b);
  return b;
}

const launchKind = (level: number): Kind => (level === 1 ? 'ball' : level === 2 ? 'stone' : 'cue');

export function startTable(round: Round): Table {
  const plan = planFor(round.level);
  const t: Table = {
    level: plan.level,
    friction: plan.friction,
    goal: round.goal,
    round,
    bodies: [],
    launch: 0,
    spots: {},
    done: 0,
    stage: 0,
    rolling: false,
    t: 0,
    touched: [],
    roll: freshRoll(),
    nextId: 0,
  };
  t.launch = addBody(t, launchKind(plan.level), LAUNCH.x, LAUNCH.y).id;
  if (plan.level === 1)
    for (const p of round.pins) {
      const pin = addBody(t, 'pin', p.x, p.y);
      t.spots[pin.id] = { ...p };
    }
  if (plan.level === 3) placeTarget(t);
  return t;
}

function placeTarget(t: Table) {
  t.bodies = t.bodies.filter((b) => b.kind !== 'target');
  const spot = t.round.targets[t.stage];
  if (spot) addBody(t, 'target', spot.x, spot.y);
}

export const cloneTable = (t: Table): Table => ({
  ...t,
  bodies: t.bodies.map((b) => ({ ...b })),
  spots: Object.fromEntries(Object.entries(t.spots).map(([k, v]) => [k, { ...v }])),
  touched: [...t.touched],
  roll: { ...t.roll },
});

export const launchBody = (t: Table): Body => t.bodies.find((b) => b.id === t.launch)!;
export const standingPins = (t: Table): Body[] => t.bodies.filter((b) => b.kind === 'pin' && !b.gone);
export const target = (t: Table): Body | undefined => t.bodies.find((b) => b.kind === 'target');
export const ring = (t: Table): { x: number; y: number } | undefined => t.round.rings[t.stage];
export const finished = (t: Table): boolean => t.done >= t.goal;

/** Clamp a pull: its angle to ±70° of straight up, its length to the pull range. */
export function clampShot(angle: number, pull: number): { angle: number; pull: number } {
  return {
    angle: Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, angle)),
    pull: Math.max(MIN_PULL, Math.min(MAX_PULL, pull)),
  };
}

/** The roll's direction for an angle (radians from straight up, positive to the right). */
export const direction = (angle: number) => ({ x: Math.sin(angle), y: -Math.cos(angle) });

/** Roll the launch body. Nothing happens while a roll is still going or once the round is finished. */
export function shoot(t: Table, angle: number, pull: number): boolean {
  if (t.rolling || finished(t)) return false;
  const s = clampShot(angle, pull);
  const b = launchBody(t);
  const d = direction(s.angle);
  const v = SPEED_PER_PULL * s.pull;
  b.vx = d.x * v;
  b.vy = d.y * v;
  t.rolling = true;
  t.t = 0;
  t.touched = [];
  const front = standingPins(t).reduce((m, p) => Math.max(m, p.y), -Infinity);
  t.roll = { ...freshRoll(), angle: s.angle, pull: s.pull, crossY: Number.isFinite(front) ? front : 0 };
  return true;
}

const moving = (b: Body) => !b.gone && (b.vx !== 0 || b.vy !== 0);
export const stillRolling = (t: Table): boolean => t.bodies.some(moving);

/** One fixed step. */
export function step(t: Table): TableEvent[] {
  const events: TableEvent[] = [];
  if (!t.rolling) return events;
  t.t += STEP;
  const live = t.bodies.filter((b) => !b.gone);
  // 1. Move with a constant slowing; the average velocity over the step makes the stopping distance exact.
  for (const b of live) {
    const s = Math.hypot(b.vx, b.vy);
    if (s === 0) continue;
    const s2 = s - t.friction * STEP;
    if (s2 < STOP_SPEED) {
      const k = Math.max(0, s2) / s;
      b.x += ((b.vx + b.vx * k) / 2) * STEP;
      b.y += ((b.vy + b.vy * k) / 2) * STEP;
      b.vx = 0;
      b.vy = 0;
      continue;
    }
    const k = s2 / s;
    b.x += ((b.vx + b.vx * k) / 2) * STEP;
    b.y += ((b.vy + b.vy * k) / 2) * STEP;
    b.vx *= k;
    b.vy *= k;
  }
  // 2. Contacts, twice, in id order; then the cushions.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) collide(t, live[i], live[j], events);
    for (const b of live) cushion(t, b, events);
  }
  // 3. Pockets and the pit.
  for (const b of live) {
    if (t.level === 1 && b.y < PIT_Y) {
      b.gone = true;
      b.vx = b.vy = 0;
      events.push({ kind: 'pit', id: b.id });
      continue;
    }
    if (t.level === 3)
      for (let k = 0; k < POCKETS.length; k++)
        if (Math.hypot(b.x - POCKETS[k].x, b.y - POCKETS[k].y) < POCKET_R) {
          b.gone = true;
          b.vx = b.vy = 0;
          events.push({ kind: 'pot', id: b.id, pocket: k });
          break;
        }
  }
  // 4. What the feedback needs.
  const l = launchBody(t);
  if (t.level === 1 && t.roll.crossX === null && !l.gone && l.y <= t.roll.crossY) t.roll.crossX = l.x;
  if (!l.gone) t.roll.minY = Math.min(t.roll.minY, l.y);
  for (const e of events) {
    if (e.kind === 'hit' && t.level === 3) t.roll.touchedTarget = true;
    if (e.kind === 'pot' && e.id === t.launch) t.roll.whitePotted = true;
  }
  return events;
}

function collide(t: Table, a: Body, b: Body, events: TableEvent[]) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rr = a.r + b.r;
  if (dx * dx + dy * dy >= rr * rr) return;
  const d = Math.hypot(dx, dy) || 1e-6;
  const nx = d > 1e-6 ? dx / d : 0;
  const ny = d > 1e-6 ? dy / d : -1;
  const ma = a.r * a.r;
  const mb = b.r * b.r;
  const overlap = rr - d;
  a.x -= (nx * overlap * mb) / (ma + mb);
  a.y -= (ny * overlap * mb) / (ma + mb);
  b.x += (nx * overlap * ma) / (ma + mb);
  b.y += (ny * overlap * ma) / (ma + mb);
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return;
  const e = pairE(a.kind, b.kind);
  const j = (-(1 + e) * vn) / (1 / ma + 1 / mb);
  a.vx -= (j / ma) * nx;
  a.vy -= (j / ma) * ny;
  b.vx += (j / mb) * nx;
  b.vy += (j / mb) * ny;
  const key = `${a.id}-${b.id}`;
  if (!t.touched.includes(key)) {
    t.touched.push(key);
    events.push({ kind: 'hit', a: a.id, b: b.id, x: a.x + nx * a.r, y: a.y + ny * a.r, speed: -vn });
  }
}

function cushion(t: Table, b: Body, events: TableEvent[]) {
  let hit = 0;
  if (b.x < b.r) {
    b.x = b.r;
    if (b.vx < 0) ((hit = -b.vx), (b.vx = -b.vx * CUSHION_E));
  } else if (b.x > TABLE_W - b.r) {
    b.x = TABLE_W - b.r;
    if (b.vx > 0) ((hit = b.vx), (b.vx = -b.vx * CUSHION_E));
  }
  // Level 1 has no far cushion: the pit is there.
  if (t.level !== 1 && b.y < b.r) {
    b.y = b.r;
    if (b.vy < 0) ((hit = Math.max(hit, -b.vy)), (b.vy = -b.vy * CUSHION_E));
  } else if (b.y > TABLE_H - b.r) {
    b.y = TABLE_H - b.r;
    if (b.vy > 0) ((hit = Math.max(hit, b.vy)), (b.vy = -b.vy * CUSHION_E));
  }
  if (hit > 30) events.push({ kind: 'cushion', id: b.id, speed: hit });
}

// ---- The end of a roll ----

export type Feedback = 'left' | 'right' | 'softer' | 'harder' | 'other-side' | 'pull-more' | null;

export interface RollResult {
  /** Pins down, stones home or balls potted by this roll. */
  gained: number;
  /** The spoken "which way to change" after a roll that gained nothing (null when it gained something). */
  feedback: Feedback;
}

/** Run a roll to its end (or the cap), then reset the table for the next one. */
export function play(t: Table, maxSeconds = ROLL_CAP): RollResult & { events: TableEvent[] } {
  const events: TableEvent[] = [];
  while (t.rolling && stillRolling(t) && t.t < maxSeconds) events.push(...step(t));
  return { ...endRoll(t), events };
}

/** The roll has stopped (or was cut off): stop everything, score it, say which way to change, and set up the next roll. */
export function endRoll(t: Table): RollResult {
  for (const b of t.bodies) b.vx = b.vy = 0;
  t.rolling = false;
  const l = launchBody(t);
  let gained = 0;
  let feedback: Feedback = null;
  if (t.level === 1) {
    const before = standingPins(t);
    for (const p of t.bodies.filter((b) => b.kind === 'pin')) {
      const s = t.spots[p.id];
      if (p.gone || Math.hypot(p.x - s.x, p.y - s.y) > PIN_DOWN) gained++;
    }
    // Knocked pins are swept away; standing ones slide back to their spots.
    t.bodies = t.bodies.filter((b) => {
      if (b.kind !== 'pin') return true;
      const s = t.spots[b.id];
      return !b.gone && Math.hypot(b.x - s.x, b.y - s.y) <= PIN_DOWN;
    });
    for (const p of standingPins(t)) Object.assign(p, t.spots[p.id]);
    if (gained === 0) feedback = sideFeedback(t.roll.crossX, before);
  } else if (t.level === 2) {
    const c = ring(t)!;
    if (Math.hypot(l.x - c.x, l.y - c.y) <= RING_R) {
      gained = 1;
      t.stage++;
    } else feedback = weightFeedback(t.roll.minY, l, c);
  } else {
    const tg = target(t);
    if (tg?.gone) {
      gained = 1;
      t.stage++;
      if (!finished(t)) placeTarget(t);
      else t.bodies = t.bodies.filter((b) => b.kind !== 'target');
    } else {
      if (t.roll.whitePotted) feedback = 'softer';
      else if (!t.roll.touchedTarget) feedback = missFeedback(t.roll.angle, tg);
      else feedback = 'other-side';
      // A target that missed rolls back to its spot.
      placeTarget(t);
    }
  }
  t.done += gained;
  delete l.gone;
  l.x = LAUNCH.x;
  l.y = LAUNCH.y;
  return { gained, feedback };
}

/** Level 1: which way the ball should go next time, from where it crossed the front pin's line and the nearest pin there. */
export function sideFeedback(crossX: number | null, standing: Body[]): Feedback {
  if (crossX === null || standing.length === 0) return 'pull-more';
  const near = standing.reduce((m, p) => (Math.abs(p.x - crossX) < Math.abs(m.x - crossX) ? p : m));
  return crossX > near.x ? 'left' : 'right';
}

/** Level 2: past the ring's centre at some point means softer; otherwise harder, or a side when the weight was right. */
export function weightFeedback(
  minY: number,
  stone: { x: number; y: number },
  c: { x: number; y: number },
): Feedback {
  if (minY < c.y)
    return Math.abs(stone.y - c.y) < RING_R / 2 && minY > c.y - RING_R / 2 ? side(stone.x, c.x) : 'softer';
  if (Math.abs(stone.y - c.y) < RING_R / 2) return side(stone.x, c.x);
  return 'harder';
}
const side = (x: number, want: number): Feedback => (x > want ? 'left' : 'right');

/** Level 3, when the white missed the target: aim the other way. */
function missFeedback(angle: number, tg: Body | undefined): Feedback {
  if (!tg) return 'other-side';
  const want = Math.atan2(tg.x - LAUNCH.x, LAUNCH.y - tg.y);
  return angle > want ? 'left' : 'right';
}

/** Pictures filled in the strip. */
export const progress = (t: Table): number => t.done;

// ---- The hint ----

/** The most rolls `hintShot` simulates. */
export const HINT_BUDGET = 100;

/** How many rolls the last `hintShot` call simulated (for the budget test). */
export let lastHintRolls = 0;

export interface Shot {
  angle: number;
  pull: number;
}

const DEG = Math.PI / 180;
const aimAt = (x: number, y: number) => Math.atan2(x - LAUNCH.x, LAUNCH.y - y);

/** A roll's score for the hint: higher is better. */
function score(t: Table, shot: Shot): number {
  const c = cloneTable(t);
  shoot(c, shot.angle, shot.pull);
  const before = c.level === 2 ? ring(c)! : null;
  // Look before the reset: level 2 wants the stop nearest the ring's centre, level 3 a potted target and a white still on.
  while (c.rolling && stillRolling(c) && c.t < ROLL_CAP) step(c);
  if (c.level === 1)
    return c.bodies.filter(
      (b) =>
        b.kind === 'pin' && (b.gone || Math.hypot(b.x - c.spots[b.id].x, b.y - c.spots[b.id].y) > PIN_DOWN),
    ).length;
  if (c.level === 2) {
    const l = launchBody(c);
    const d = Math.hypot(l.x - before!.x, l.y - before!.y);
    return (d <= RING_R ? 1000 : 0) - d;
  }
  return (target(c)?.gone ? 2 : 0) + (c.roll.whitePotted ? 0 : 1);
}

/**
 * The shot the ghost finger shows: a computed first guess refined locally, within `HINT_BUDGET` simulated rolls. Among
 * equal scores it prefers a forgiving shot (its neighbours a degree and four pull units away score the same), then the
 * one nearest straight, then the smaller pull, so the hint is deterministic. Null on a finished table or mid-roll.
 */
export function hintShot(t: Table): Shot | null {
  lastHintRolls = 0;
  if (finished(t) || t.rolling) return null;
  const memo = new Map<string, number>();
  let rolls = 0;
  const eval_ = (s: Shot): number => {
    const c = clampShot(s.angle, s.pull);
    const key = `${Math.round((c.angle / DEG) * 1000)}:${Math.round(c.pull * 1000)}`;
    let v = memo.get(key);
    if (v === undefined) {
      rolls++;
      lastHintRolls = rolls;
      v = rolls > HINT_BUDGET ? -Infinity : score(t, c);
      memo.set(key, v);
    }
    return v;
  };
  const better = (a: { s: Shot; v: number }, b: { s: Shot; v: number }) =>
    a.v > b.v ||
    (a.v === b.v &&
      (Math.abs(a.s.angle) < Math.abs(b.s.angle) - 1e-9 ||
        (Math.abs(Math.abs(a.s.angle) - Math.abs(b.s.angle)) <= 1e-9 && a.s.pull < b.s.pull)));
  const pick = (cands: Shot[]) => {
    let best: { s: Shot; v: number } | null = null;
    for (const s of cands) {
      const c = { s: clampShot(s.angle, s.pull), v: eval_(s) };
      if (!best || better(c, best)) best = c;
    }
    return best!;
  };

  if (t.level === 2) {
    const c = ring(t)!;
    const d = Math.hypot(c.x - LAUNCH.x, c.y - LAUNCH.y);
    const first = { angle: aimAt(c.x, c.y), pull: Math.sqrt(2 * t.friction * d) / SPEED_PER_PULL };
    if (eval_(first) >= 1000 - RING_R) return clampShot(first.angle, first.pull);
    // Not home (a body in the way would do this; slice 1 has none): try weights around it.
    const cands = [first];
    for (let k = 1; k <= 10; k++)
      cands.push({ ...first, pull: first.pull + 4 * k }, { ...first, pull: first.pull - 4 * k });
    return pick(cands).s;
  }

  // First guesses: aim points and pulls; a straight roll at 160 is always among them.
  const firsts: Shot[] = [{ angle: 0, pull: 160 }];
  let spread: number;
  let pullStep: number;
  if (t.level === 1) {
    for (const p of standingPins(t))
      for (const dx of [0, -p.r / 2, p.r / 2])
        for (const pull of [140, 200]) firsts.push({ angle: aimAt(p.x + dx, p.y), pull });
    spread = 2;
    pullStep = 4;
  } else {
    const tg = target(t)!;
    for (const pk of POCKETS) {
      const ux = tg.x - pk.x;
      const uy = tg.y - pk.y;
      const u = Math.hypot(ux, uy);
      const gx = tg.x + (ux / u) * (tg.r + RADIUS.cue);
      const gy = tg.y + (uy / u) * (tg.r + RADIUS.cue);
      const a = aimAt(gx, gy);
      if (Math.abs(a) > MAX_ANGLE) continue;
      for (const pull of [120, 160, 200, 220]) firsts.push({ angle: a, pull });
    }
    spread = 3;
    pullStep = 4;
  }
  const seed = pick(firsts);
  // Refine around the best first guess, keeping the whole grid so neighbours can be read without extra rolls.
  const grid: { s: Shot; v: number; i: number; j: number }[] = [];
  for (let i = -spread; i <= spread; i++)
    for (let j = -2; j <= 2; j++) {
      const s = clampShot(seed.s.angle + i * DEG, seed.s.pull + j * pullStep);
      grid.push({ s, v: eval_(s), i, j });
    }
  const at = (i: number, j: number) => grid.find((g) => g.i === i && g.j === j);
  const forgiving = (g: { v: number; i: number; j: number }) =>
    [at(g.i - 1, g.j), at(g.i + 1, g.j), at(g.i, g.j - 1), at(g.i, g.j + 1)].every((n) => !n || n.v === g.v);
  let best: (typeof grid)[number] | null = null;
  for (const g of grid) {
    if (!best || g.v > best.v) {
      best = g;
      continue;
    }
    if (g.v < best.v) continue;
    const fg = forgiving(g);
    const fb = forgiving(best);
    if (fg && !fb) best = g;
    else if (fg === fb && better(g, best)) best = g;
  }
  return best!.s;
}

/** A greedy player that always takes the hint, for the tests: rolls until the round finishes or `max` rolls. */
export function playGreedy(round: Round, max: number): { rolls: number; table: Table } {
  const t = startTable(round);
  let rolls = 0;
  while (!finished(t) && rolls < max) {
    const s = hintShot(t)!;
    shoot(t, s.angle, s.pull);
    play(t);
    rolls++;
  }
  return { rolls, table: t };
}

// ---- Layout ----

export const HINT_SIZE = 110;
/** The launch body's hit circle. */
export const GRAB_R = 70;

export interface TableLayout {
  /** Where table (0, 0) sits on screen, and whether it is drawn turned a quarter (far end on the left). */
  origin: { x: number; y: number };
  turned: boolean;
  launch: { x: number; y: number };
  hint: { x: number; y: number };
  /** The progress strip: the first picture and the step to the next. */
  strip: { x: number; y: number; dx: number; dy: number };
}

/** Table units to screen units for a layout. */
export function toScreen(l: Pick<TableLayout, 'origin' | 'turned'>, x: number, y: number) {
  return l.turned ? { x: l.origin.x + y, y: l.origin.y - x } : { x: l.origin.x + x, y: l.origin.y + y };
}

export function tableLayout(view: Pick<View, 'w' | 'h' | 'upright'>): TableLayout {
  if (view.upright) {
    // A tall phone centres the table and its pull a little lower, rather than leave the bottom empty.
    const top = 170 + Math.max(0, Math.min(220, (view.h - 1024) / 3));
    const x0 = view.w / 2 - TABLE_W / 2;
    const l = { origin: { x: x0, y: top }, turned: false };
    return {
      ...l,
      launch: toScreen(l, LAUNCH.x, LAUNCH.y),
      hint: { x: x0 + TABLE_W + 116, y: top + 700 },
      strip: { x: view.w / 2 - 150, y: top - 62, dx: 60, dy: 0 },
    };
  }
  const x0 = 150 + Math.max(0, (view.w - 1024) / 2);
  const bottom = 584 + Math.max(0, (view.h - 768) / 2);
  const l = { origin: { x: x0, y: bottom }, turned: true };
  return {
    ...l,
    launch: toScreen(l, LAUNCH.x, LAUNCH.y),
    hint: { x: x0 - 75, y: bottom - 200 },
    strip: { x: x0 + 150, y: bottom - TABLE_W - 58, dx: 60, dy: 0 },
  };
}

/** The pull envelope: every finger position a full pull can reach, as points on its edge (for the layout test). */
export function envelopePoints(l: TableLayout): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let a = -MAX_ANGLE; a <= MAX_ANGLE + 1e-9; a += MAX_ANGLE / 7) {
    // A pull at `a` puts the finger behind the ball, opposite the roll.
    const d = direction(a);
    out.push(toScreen(l, LAUNCH.x - d.x * MAX_PULL, LAUNCH.y - d.y * MAX_PULL));
  }
  return out;
}
