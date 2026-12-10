import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Sand Table's rules: an invented, deterministic toy (not a measured angle of repose). A tray of 12 columns between two walls,
 * 48 grains that are always in the bucket, the tray or the spill pail. Nothing is wrong; every tap resolves at once.
 */
export const COLS = 12;
export const RIM = 6;
export const GRAINS = 48;
/** Grains in one pour or one scoop. */
export const BATCH = 3;

export type Invitation = 'tall' | 'hills' | 'flat';
export type LandscapeKind = 'flat' | 'hills' | 'tall' | 'bumpy';

export interface Plan {
  level: number;
  name: string;
  /** The columns each bay covers, `[from, to]` inclusive. */
  bays: readonly (readonly [number, number])[];
  /** The columns a pour into each bay drops its three grains on, in order. */
  pours: readonly (readonly number[])[];
  /** Starting trays, one chosen by the seed. */
  starts: readonly (readonly number[])[];
  /** Level 3 asks for a picture (never checked) and ends with Show. */
  show: boolean;
  /** Level 4: an authored hill, one breeze puff and a question; no pours or scoops. */
  breeze?: boolean;
  /**
   * Level 5 (also `breeze`): a plain run, then a run with one of two grass mats, and which blew fewer. One pair per hill, as a
   * breeze from the left meets it: the top mat over the top and the column below it on the breeze side, the lee mat behind.
   */
  mats?: readonly { top: Mat; lee: Mat }[];
  /**
   * Level 7 (with `mats`): `top` is the crest mat (the top column and the one past it, so one fewer hop than the plain run),
   * the cups differ by one or tie, and the hint matches the grains one to one instead of counting them aloud.
   */
  close?: boolean;
  /** Level 6 (also `breeze`): four piece spots, a path to keep clear and a flag to build a dune at. */
  dune?: DuneSetup;
}

/** A level 6 piece: a grass mat over two columns, or a sand fence at one column (as a breeze from the left meets it). */
export type Piece = { kind: 'mat'; cols: Mat } | { kind: 'fence'; col: number };

export interface DuneSetup {
  /** The four spots A–D, one in each quarter of the tray, upwind first. */
  spots: readonly Piece[];
  /** The path's columns against the downwind wall. Kept: none is higher after the test. */
  path: readonly number[];
  /** The dune flag's column, and the grains it must gain. */
  flag: number;
  gain: number;
  /** Puffs per test, played back to back. */
  puffs: number;
}

/** A grass mat's columns, `[from, to]` inclusive. */
export type Mat = readonly [number, number];

// The three authored hills as a breeze from the left meets them; a breeze from the right meets each one reversed.
const HILLS = [
  [1, 2, 3, 4, 3, 2, 1, 1, 1, 1, 1, 1],
  [1, 2, 3, 3, 2, 1, 0, 0, 1, 1, 1, 1],
  [1, 1, 1, 1, 2, 3, 4, 3, 2, 1, 1, 1],
] as const;

const flat = Array.from({ length: COLS }, () => 1);
/** Level 3's pour columns for bay `b`: `4b+1, 4b+2, 4b+1`. */
const bayPours = (bays: number) => Array.from({ length: bays }, (_, b) => [4 * b + 1, 4 * b + 2, 4 * b + 1]);

export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Make a mound', bays: [[0, 11]], pours: [[5, 6, 5]], starts: [flat], show: false },
  {
    level: 2,
    name: 'Two little hills',
    bays: [
      [0, 5],
      [6, 11],
    ],
    pours: [
      [2, 3, 2],
      [8, 9, 8],
    ],
    starts: [flat],
    show: false,
  },
  {
    level: 3,
    name: 'A landscape to show',
    bays: [
      [0, 3],
      [4, 7],
      [8, 11],
    ],
    pours: bayPours(3),
    starts: [
      flat,
      [3, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 3],
      [2, 2, 2, 1, 1, 0, 0, 1, 1, 2, 2, 2],
    ],
    show: true,
  },
  {
    level: 4,
    name: 'Where did it go?',
    bays: [
      [0, 3],
      [4, 7],
      [8, 11],
    ],
    pours: bayPours(3),
    starts: HILLS,
    show: false,
    breeze: true,
  },
  {
    level: 5,
    name: 'Same breeze, one change',
    bays: [
      [0, 3],
      [4, 7],
      [8, 11],
    ],
    pours: bayPours(3),
    starts: HILLS,
    show: false,
    breeze: true,
    mats: [
      { top: [2, 3], lee: [6, 7] },
      { top: [2, 3], lee: [8, 9] },
      { top: [5, 6], lee: [9, 10] },
    ],
  },
  {
    level: 6,
    name: 'Keep a path, build a dune',
    // four quarters, so a tray tap lights the spot pad of its quarter
    bays: [
      [0, 2],
      [3, 5],
      [6, 8],
      [9, 11],
    ],
    // never poured at level 6 (no paddles); kept so every plan answers a pour
    pours: Array.from({ length: 4 }, (_, b) => [3 * b + 1, 3 * b + 2, 3 * b + 1]),
    starts: [HILLS[0]],
    show: false,
    breeze: true,
    dune: {
      spots: [
        { kind: 'mat', cols: [1, 2] },
        { kind: 'mat', cols: [4, 5] },
        { kind: 'fence', col: 6 },
        { kind: 'fence', col: 9 },
      ],
      path: [10, 11],
      flag: 6,
      gain: 2,
      puffs: 2,
    },
  },
  {
    level: 7,
    name: 'Just one fewer',
    bays: [
      [0, 3],
      [4, 7],
      [8, 11],
    ],
    pours: bayPours(3),
    starts: HILLS,
    show: false,
    breeze: true,
    // the crest mat sits one column past level 5's top mat: the top and its sheltered neighbour, where nothing lifts
    mats: [
      { top: [3, 4], lee: [6, 7] },
      { top: [3, 4], lee: [8, 9] },
      { top: [6, 7], lee: [9, 10] },
    ],
    close: true,
  },
];

export type Wind = 'left' | 'right';
/** The hill with a hollow downwind (index 1 of level 4's starts): its right line is the hollow one. */
export const HOLLOW_HILL = 1;

/**
 * At lap (level 1 only, as `lap` in the state): a touch anywhere pours onto the one heap, and the round finishes after this
 * many pours rather than by the flag. Twelve pours empty level 1's bucket, so eight leave it a third full: it never runs dry.
 */
export const LAP_POURS = 8;

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 1 },
  toddler: { min: 1, max: 2 },
  preschool: { min: 2, max: 3 },
  prek: { min: 3, max: 3 },
  // level 7 is a closer level-5 comparison, so it comes before level 6's two-goal design
  school: { min: 3, max: 7, order: [3, 4, 5, 7, 6] },
};

export function planFor(level: number): Plan {
  return PLANS[Math.max(1, Math.min(PLANS.length, level)) - 1];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---- State ------------------------------------------------------------------------------------------------------------

export interface SandState {
  plan: Plan;
  h: number[];
  bucket: number;
  pail: number;
  /** The tray the round began with, for Start again. */
  start: readonly number[];
  /** Rises after the first action that moved a grain, and stays. */
  flag: boolean;
  invite: Invitation | null;
  /** Whether a grain has spilled this round (the first one is spoken). */
  spilled: boolean;
  /** Level 4: where the breeze blows from, which authored hill, and the puff once it has run (null before). */
  wind: Wind | null;
  hill: number;
  puff: BreezeResult | null;
  /** Level 4's round accounting, kept through Start again. */
  quiz: Quiz;
  /** Lap's level 1: a touch anywhere pours, no scoop, and the round finishes after `LAP_POURS` pours. */
  lap: boolean;
  /** Level 5's fair test; null at every other level. */
  fair: FairTest | null;
  /** Pours that moved sand this round, kept through Start again (tries keep counting). */
  pours: number;
  /** Level 6's design round; null at every other level. */
  dune: DuneRound | null;
}

/** `lap` (the band) applies at level 1 only, the one level lap plays; toddler's level 1 is unchanged. */
export function startState(level: number, rng: Rng, lap = false): SandState {
  const plan = planFor(level);
  let wind: Wind | null = null;
  let hill = 0;
  let start: readonly number[];
  if (plan.breeze) {
    // six setups: three hills, two directions
    const k = rng.int(0, plan.starts.length * 2 - 1);
    hill = k % plan.starts.length;
    wind = k < plan.starts.length ? 'left' : 'right';
    start = wind === 'left' ? plan.starts[hill] : [...plan.starts[hill]].reverse();
  } else start = plan.starts.length === 1 ? plan.starts[0] : rng.pick([...plan.starts]);
  let fair: FairTest | null = null;
  if (plan.mats && wind) {
    const pair = plan.mats[hill];
    const on = (m: Mat): Mat => (wind === 'left' ? m : mirrorMat(m));
    // which card is on the left is the seed's, so the top mat is not always in the same place
    const top = rng.int(0, 1) as 0 | 1;
    const cards: [Mat, Mat] = top === 0 ? [on(pair.top), on(pair.lee)] : [on(pair.lee), on(pair.top)];
    fair = { cards, top, laid: null, plain: null, matRun: null, ran: null, countCounted: false };
  }
  let invite: Invitation | null = null;
  if (plan.show) {
    const options = (['tall', 'hills', 'flat'] as const).filter((k) => k !== describeLandscape([...start]));
    invite = rng.pick([...options]);
  }
  return {
    plan,
    h: [...start],
    bucket: GRAINS - sum(start),
    pail: 0,
    start,
    flag: false,
    invite,
    spilled: false,
    wind,
    hill,
    puff: null,
    quiz: { misses: 0, hints: 0, glowCounted: false, pathCounted: false },
    lap: lap && plan.level === 1,
    pours: 0,
    fair,
    dune: plan.dune ? { placed: [], tests: new Map(), last: null, lastFailed: null, pathShown: false } : null,
  };
}

export const sum = (h: readonly number[]) => h.reduce((a, b) => a + b, 0);

/** Start again: the seeded tray and a full bucket, at once. The flag stays. */
export function restart(s: SandState) {
  s.h = [...s.start];
  s.bucket = GRAINS - sum(s.start);
  s.pail = 0;
  s.puff = null;
  if (s.fair) Object.assign(s.fair, { laid: null, plain: null, matRun: null, ran: null });
  // level 6: the pieces lift off; the plans already tested (and counted) stay known
  if (s.dune) Object.assign(s.dune, { placed: [], last: null });
}

export type SandEvent =
  /** A grain falls onto a column and lands at `height` (the height it makes, for the pluck's pitch). */
  | { kind: 'drop'; col: number; height: number }
  /** A grain slides from one column to the next. */
  | { kind: 'slide'; from: number; to: number }
  /** A grain goes over the rim into the pail. */
  | { kind: 'spill'; col: number; first: boolean }
  /** A grain is lifted off a column into the bucket. */
  | { kind: 'lift'; col: number }
  /** Pail sand returns to the bucket. */
  | { kind: 'refill'; n: number }
  /** Level 4: the breeze carries a top grain from one column, low along the surface, to another. */
  | { kind: 'hop'; from: number; to: number };

export interface SandResult {
  /** `empty` when nothing could move (no sand to pour, nothing to scoop, empty pail): a neutral answer, not a miss. */
  kind: 'ok' | 'empty';
  events: SandEvent[];
  /** Grains that moved. */
  moved: number;
}

/** Settle and spill until neither changes anything. */
function settle(s: SandState, events: SandEvent[]) {
  const h = s.h;
  for (;;) {
    let changed = false;
    let moved = true;
    while (moved) {
      moved = false;
      for (let i = 0; i < COLS - 1; i++) {
        if (h[i] - h[i + 1] >= 2) {
          h[i]--;
          h[i + 1]++;
          events.push({ kind: 'slide', from: i, to: i + 1 });
          moved = changed = true;
        } else if (h[i + 1] - h[i] >= 2) {
          h[i + 1]--;
          h[i]++;
          events.push({ kind: 'slide', from: i + 1, to: i });
          moved = changed = true;
        }
      }
    }
    for (let c = 0; c < COLS; c++) {
      while (h[c] > RIM) {
        h[c]--;
        s.pail++;
        events.push({ kind: 'spill', col: c, first: !s.spilled });
        s.spilled = true;
        changed = true;
      }
    }
    if (!changed) return;
  }
}

function done(s: SandState, events: SandEvent[], moved: number): SandResult {
  if (moved > 0) s.flag = true;
  return { kind: moved > 0 ? 'ok' : 'empty', events, moved };
}

/** A pour into a bay: three grains, one at a time, each settled before the next; it stops when the bucket runs out. */
export function pour(s: SandState, bay: number): SandResult {
  const events: SandEvent[] = [];
  const cols = s.plan.pours[Math.max(0, Math.min(s.plan.pours.length - 1, bay))];
  let moved = 0;
  for (const c of cols) {
    if (s.bucket <= 0) break;
    s.bucket--;
    s.h[c]++;
    events.push({ kind: 'drop', col: c, height: s.h[c] });
    moved++;
    settle(s, events);
  }
  if (moved > 0) s.pours++;
  return done(s, events, moved);
}

/** Lap's round is over: enough pours made. Never true off lap. */
export const lapDone = (s: SandState) => s.lap && s.pours >= LAP_POURS;

/** A scoop under a bay: up to three grains from its tallest column (leftmost on a tie), settling after each. */
export function scoop(s: SandState, bay: number): SandResult {
  const events: SandEvent[] = [];
  const [from, to] = s.plan.bays[Math.max(0, Math.min(s.plan.bays.length - 1, bay))];
  let moved = 0;
  for (let k = 0; k < BATCH; k++) {
    let best = from;
    for (let c = from; c <= to; c++) if (s.h[c] > s.h[best]) best = c;
    if (s.h[best] <= 0) break;
    s.h[best]--;
    s.bucket++;
    events.push({ kind: 'lift', col: best });
    moved++;
    settle(s, events);
  }
  return done(s, events, moved);
}

/** A tap on the pail: everything in it goes back into the bucket. */
export function emptyPail(s: SandState): SandResult {
  const n = s.pail;
  s.bucket += n;
  s.pail = 0;
  return done(s, n > 0 ? [{ kind: 'refill', n }] : [], n);
}

// ---- The breeze (level 4) ----------------------------------------------------------------------------------------------

/**
 * One puff of an invented toy breeze, after the Geological Society's "By wind" and HiRISE's dune notes: grains come off the
 * slope facing the breeze and the top, hop downwind and drop where the surface first falls away (shelter), then slide as built.
 */
export interface BreezeResult {
  wind: Wind;
  /** The tray before and after. */
  before: number[];
  after: number[];
  /** The columns that each gave one grain (the shimmering ones), upwind first. */
  lifted: number[];
  /** Hops, then slides and any spill, in the order they happened. */
  events: SandEvent[];
}

/** Which columns a breeze from the left lifts: `h[i] ≥ 2` and `h[i] ≥ h[i−1]`, never one under a grass mat. */
function liftLeft(h: readonly number[], grass: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < COLS - 1; i++)
    if (h[i] >= 2 && h[i] >= (i === 0 ? 0 : h[i - 1]) && !grass.includes(i)) out.push(i);
  return out;
}

/**
 * The left-hand rule on `h` in place: which columns lift, the hops and the settle, as a breeze from the left meets them.
 * Level 5's grass mat (`grass`, its columns) only removes columns from the lifted set; landing and settling are unchanged.
 */
function puffLeft(
  s: SandState,
  events: SandEvent[],
  grass: readonly number[] = [],
  fences: readonly number[] = [],
): number[] {
  const h = s.h;
  const lifted = liftLeft(h, grass);
  for (const i of lifted) h[i]--;
  for (const i of [...lifted].reverse()) {
    let j = i + 1;
    while (j < COLS - 1 && !(h[j] < h[j - 1])) j++;
    // level 6: the first fence strictly between the source and the landing catches the hop
    for (const f of [...fences].sort((a, b) => a - b))
      if (f > i && f < j) {
        j = f;
        break;
      }
    h[j]++;
    events.push({ kind: 'hop', from: i, to: j });
  }
  settle(s, events);
  return lifted;
}

const mirrorCol = (c: number) => COLS - 1 - c;
/** A mat on columns `a…b` meets a breeze from the other side on `11−b…11−a`. */
export const mirrorMat = (m: Mat): Mat => [mirrorCol(m[1]), mirrorCol(m[0])];
/** Every column a mat covers. */
export const matCols = (m: Mat) => Array.from({ length: m[1] - m[0] + 1 }, (_, k) => m[0] + k);
function mirrorEvent(e: SandEvent): SandEvent {
  if (e.kind === 'hop' || e.kind === 'slide') return { ...e, from: mirrorCol(e.from), to: mirrorCol(e.to) };
  if (e.kind === 'drop' || e.kind === 'spill' || e.kind === 'lift') return { ...e, col: mirrorCol(e.col) };
  return e;
}

/** The columns a breeze would lift from this tray, without moving anything (they shimmer before the puff). */
export function liftedColumns(h: readonly number[], wind: Wind, grass: readonly number[] = []): number[] {
  if (wind === 'left') return liftLeft(h, grass);
  return liftLeft([...h].reverse(), grass.map(mirrorCol)).map(mirrorCol);
}

/**
 * Blow once, with an optional grass mat's columns and sand fences' columns. A breeze from the right is the left-hand rule on the
 * reversed tray with the mat and fences mirrored, reversed back, events mirrored.
 */
export function blow(
  s: SandState,
  wind: Wind,
  grass: readonly number[] = [],
  fences: readonly number[] = [],
): BreezeResult {
  const before = [...s.h];
  const events: SandEvent[] = [];
  let lifted: number[];
  if (wind === 'left') lifted = puffLeft(s, events, grass, fences);
  else {
    s.h.reverse();
    lifted = puffLeft(s, events, grass.map(mirrorCol), fences.map(mirrorCol)).map(mirrorCol);
    s.h.reverse();
    for (let k = 0; k < events.length; k++) events[k] = mirrorEvent(events[k]);
  }
  if (events.length > 0) s.flag = true;
  return { wind, before, after: [...s.h], lifted, events };
}

/** Level 4's Breeze button: the round's one puff. A second call returns the same puff and moves nothing. */
export function puff(s: SandState): BreezeResult {
  if (!s.puff) s.puff = blow(s, s.wind ?? 'left');
  return s.puff;
}

const baySum = (plan: Plan, h: readonly number[], b: number) =>
  sum(h.slice(plan.bays[b][0], plan.bays[b][1] + 1));

export type BayChange = 'gained' | 'lost' | 'same';

/** How one bay's sand changed across the puff. */
export function bayChange(
  plan: Plan,
  before: readonly number[],
  after: readonly number[],
  bay: number,
): BayChange {
  const d = baySum(plan, after, bay) - baySum(plan, before, bay);
  return d > 0 ? 'gained' : d < 0 ? 'lost' : 'same';
}

/** The accepted answers: every bay whose sand grew. */
export function gainedBays(plan: Plan, before: readonly number[], after: readonly number[]): number[] {
  return plan.bays.map((_, b) => b).filter((b) => bayChange(plan, before, after, b) === 'gained');
}

// ---- Level 4's accounting -----------------------------------------------------------------------------------------------

export interface Quiz {
  misses: number;
  hints: number;
  glowCounted: boolean;
  pathCounted: boolean;
}

export interface AnswerResult {
  change: BayChange;
  /** The second miss lights the gaining pad (one hint, once per round). */
  glow: boolean;
}

/** A pad tap after the puff. A pad that did not gain is one miss and keeps the pads. */
export function answer(s: SandState, bay: number): AnswerResult {
  const p = puff(s);
  const change = bayChange(s.plan, p.before, p.after, bay);
  if (change === 'gained') return { change, glow: false };
  s.quiz.misses++;
  let glow = false;
  if (s.quiz.misses >= 2 && !s.quiz.glowCounted) {
    s.quiz.glowCounted = true;
    s.quiz.hints++;
    glow = true;
  }
  return { change, glow };
}

export type BreezeHint = 'breeze' | 'path' | 'glow';

/** Show a hint at level 4: before the puff, the breeze (free); then the dotted path (one hint); then the glow (one, once). */
export function breezeHint(s: SandState): BreezeHint {
  if (!s.puff) return 'breeze';
  if (!s.quiz.pathCounted) {
    s.quiz.pathCounted = true;
    s.quiz.hints++;
    return 'path';
  }
  if (!s.quiz.glowCounted) {
    s.quiz.glowCounted = true;
    s.quiz.hints++;
  }
  return 'glow';
}

// ---- Level 5: same breeze, one change -----------------------------------------------------------------------------------

/**
 * Level 5's experiment. The plain run blows the authored hill bare; the tray then smooths back to the same hill, she lays one of
 * two mat cards and blows again. Each run's hops (never its settle slides) drop into its own cup.
 */
export interface FairTest {
  /** The two mat cards, left card first: the columns each covers on this tray (mirrored already for a breeze from the right). */
  cards: readonly [Mat, Mat];
  /** Which card is the top mat (the other lies in the lee, where nothing lifts). */
  top: 0 | 1;
  /** The card whose mat lies on the tray now. */
  laid: 0 | 1 | null;
  plain: BreezeResult | null;
  /** The latest mat run; trying the other mat clears it. */
  matRun: BreezeResult | null;
  /** The card the latest mat run used. */
  ran: 0 | 1 | null;
  /** The counting (or, at level 7, matching) hint has been counted (once a round). */
  countCounted: boolean;
}

export type FairPhase = 'plain' | 'lay' | 'blow' | 'ask';
/** The three answer pads: the plain cup, the mat cup, two equal cups. */
export type FairPad = 'plain' | 'mat' | 'same';

export function fairPhase(f: FairTest): FairPhase {
  if (!f.plain) return 'plain';
  if (f.matRun) return 'ask';
  return f.laid === null ? 'lay' : 'blow';
}

/** Grains a run blew away: its hops. Settle slides are the sand shifting where it fell, never counted. */
export const hops = (r: BreezeResult) => r.events.filter((e) => e.kind === 'hop').length;

/** The accepted answer: the mat cup when the mat run hopped fewer, the same pad when they tie (a mat never blows more). */
export function fewerRun(plainHops: number, matHops: number): FairPad {
  return matHops < plainHops ? 'mat' : matHops === plainHops ? 'same' : 'plain';
}

/** The mat on the tray now, as columns (none when no card is laid). */
export function laidCols(f: FairTest): number[] {
  return f.laid === null ? [] : matCols(f.cards[f.laid]);
}

/**
 * The Breeze button at level 5. The plain run blows the bare hill, records it and smooths the tray back to the authored hill
 * (`h` returns to the start; the scene shows the run from its trace). With a mat laid it blows the mat run, which stays on the
 * tray. Anything else (no mat yet, a mat run already made) moves nothing and returns null.
 */
export function fairBreeze(s: SandState): BreezeResult | null {
  const f = s.fair;
  if (!f) return null;
  const phase = fairPhase(f);
  if (phase === 'plain') {
    f.plain = blow(s, s.wind ?? 'left');
    s.h = [...s.start];
    return f.plain;
  }
  if (phase !== 'blow') return null;
  f.matRun = blow(s, s.wind ?? 'left', laidCols(f));
  f.ran = f.laid;
  return f.matRun;
}

export type LayResult = 'laid' | 'moved' | 'lifted' | 'retry' | 'wait';

/**
 * A mat card tap. Before the plain run it waits. Then a card lays its mat, moves the mat there from the other card, or lifts it
 * off again. After a mat run it is the free retry: the tray smooths back to the authored hill, the mat cup empties and that
 * card's mat lies ready for another run. Nothing here is ever a miss.
 */
export function layMat(s: SandState, card: 0 | 1): LayResult {
  const f = s.fair;
  if (!f) return 'wait';
  const phase = fairPhase(f);
  if (phase === 'plain') return 'wait';
  if (phase === 'ask') {
    s.h = [...s.start];
    f.matRun = null;
    f.ran = null;
    f.laid = card;
    return 'retry';
  }
  if (f.laid === card) {
    f.laid = null;
    return 'lifted';
  }
  const was = f.laid;
  f.laid = card;
  return was === null ? 'laid' : 'moved';
}

/** The pad the latest comparison accepts; null before a mat run. */
export function fairAccepted(f: FairTest): FairPad | null {
  if (!f.plain || !f.matRun) return null;
  return fewerRun(hops(f.plain), hops(f.matRun));
}

export interface FairAnswerResult {
  right: boolean;
  /** Which line explains a wrong pad: the plain cup, same when the mat blew fewer, the mat cup on a tie. */
  wrong: 'plain' | 'same' | 'tie' | null;
  /** The second miss lights the accepted pad (one hint, once per round). */
  glow: boolean;
}

/** An answer pad tap after the mat run. A wrong pad is one miss and keeps the pads. */
export function fairAnswer(s: SandState, pad: FairPad): FairAnswerResult {
  const accepted = s.fair ? fairAccepted(s.fair) : null;
  if (!accepted) return { right: false, wrong: null, glow: false };
  if (pad === accepted) return { right: true, wrong: null, glow: false };
  s.quiz.misses++;
  let glow = false;
  if (s.quiz.misses >= 2 && !s.quiz.glowCounted) {
    s.quiz.glowCounted = true;
    s.quiz.hints++;
    glow = true;
  }
  return { right: false, wrong: pad === 'plain' ? 'plain' : pad === 'same' ? 'same' : 'tie', glow };
}

export type FairHint = 'breeze' | 'lay' | 'count' | 'match' | 'glow';

/** Level 7's matching hint: grains paired one to one across the cups, and the plain cup's grains left over. */
export function matchCups(plain: number, mat: number): { pairs: number; left: number } {
  const pairs = Math.min(plain, mat);
  return { pairs, left: plain - pairs };
}

/**
 * Show a hint at level 5. Running the experiment is free: before the plain run, the breeze; before the mat run, the top mat (or,
 * with it laid, the breeze). After the mat run, counting the cups aloud (level 7: matching their grains) is one hint, then the
 * glow, counted once. At most two.
 */
export function fairHint(s: SandState): FairHint {
  const f = s.fair!;
  const phase = fairPhase(f);
  if (phase === 'plain') return 'breeze';
  if (phase !== 'ask') return f.laid === f.top ? 'breeze' : 'lay';
  if (!f.countCounted) {
    f.countCounted = true;
    s.quiz.hints++;
    return s.plan.close ? 'match' : 'count';
  }
  if (!s.quiz.glowCounted) {
    s.quiz.glowCounted = true;
    s.quiz.hints++;
  }
  return 'glow';
}

// ---- Level 6: keep a path, build a dune ---------------------------------------------------------------------------------

/** Level 6's round: the placed spots (at most two, ascending), every plan tested so far by key, and the latest test. */
export interface DuneRound {
  placed: number[];
  /** Each plan tested this round, by `planKey`: a second test of one is a free replay. */
  tests: Map<string, DuneResult>;
  last: DuneResult | null;
  /** The latest two-piece plan that failed, for the glow and the swap hint. */
  lastFailed: number[] | null;
  /** The dotted-path hint has been counted (once a round). */
  pathShown: boolean;
}

export type DuneOutcome = 'met' | 'path' | 'dune' | 'both';

export interface DuneResult {
  /** The spots tested, ascending. */
  plan: number[];
  before: number[];
  after: number[];
  /** Both puffs' hops, slides and any spill, in order. */
  events: SandEvent[];
  /** Each puff on its own, for playback: `events` is their events joined in order. */
  puffs: BreezeResult[];
  /** Index in `events` of the first hop or slide that landed on a path column; -1 when none did. */
  broke: number;
  pathKept: boolean;
  /** Grains the flag's column gained. */
  gained: number;
  outcome: DuneOutcome;
}

/** The spots' letters, for keys and names. */
export const SPOT_NAMES = ['A', 'B', 'C', 'D'] as const;
export const planKey = (plan: readonly number[]) =>
  [...plan]
    .sort((a, b) => a - b)
    .map((k) => SPOT_NAMES[k])
    .join('+') || 'none';

/** The two plans that keep the path and build the dune, in the glow's tie order (C + D first). */
export const DUNE_SUCCESSES: readonly (readonly [number, number])[] = [
  [2, 3],
  [1, 3],
];

/** Which quarter of the tray (left to right) holds spot `k`: a breeze from the right mirrors the spots. */
export const spotQuarter = (wind: Wind, k: number) => (wind === 'left' ? k : 3 - k);

/** A piece's columns on this tray (mirrored already for a breeze from the right). */
export function pieceCols(p: Piece, wind: Wind): number[] {
  const cols = p.kind === 'mat' ? matCols(p.cols) : [p.col];
  return wind === 'left' ? cols : cols.map(mirrorCol).sort((a, b) => a - b);
}

/** The path's columns and the flag's column on this tray. */
export function duneMarks(d: DuneSetup, wind: Wind): { path: number[]; flag: number } {
  return wind === 'left'
    ? { path: [...d.path], flag: d.flag }
    : { path: d.path.map(mirrorCol).sort((a, b) => a - b), flag: mirrorCol(d.flag) };
}

/**
 * Run a plan's test from the authored hill: the puffs back to back with the pieces in place. The tray is left as the test left it.
 * Pure of the round's accounting (`duneCheck` does that).
 */
export function runDune(s: SandState, plan: readonly number[]): DuneResult {
  const d = s.plan.dune!;
  const wind = s.wind ?? 'left';
  const grass: number[] = [];
  const fences: number[] = [];
  for (const k of plan) {
    const p = d.spots[k];
    // the pieces are given in the tray's own columns; blow mirrors them back for a breeze from the right
    if (p.kind === 'mat') grass.push(...pieceCols(p, wind));
    else fences.push(...pieceCols(p, wind));
  }
  s.h = [...s.start];
  const before = [...s.h];
  const puffs = Array.from({ length: d.puffs }, () => blow(s, wind, grass, fences));
  const events = puffs.flatMap((p) => p.events);
  const after = [...s.h];
  const { path, flag } = duneMarks(d, wind);
  const broke = events.findIndex((e) => (e.kind === 'hop' || e.kind === 'slide') && path.includes(e.to));
  const pathKept = path.every((c) => after[c] <= before[c]);
  const gained = after[flag] - before[flag];
  const duneMet = gained >= d.gain;
  const outcome: DuneOutcome = pathKept ? (duneMet ? 'met' : 'dune') : duneMet ? 'path' : 'both';
  return {
    plan: [...plan].sort((a, b) => a - b),
    before,
    after,
    events,
    puffs,
    broke,
    pathKept,
    gained,
    outcome,
  };
}

export type SpotResult = 'placed' | 'removed' | 'full';

/** A spot pad tap: place its piece, or take it off again. A third piece is refused (`full`), never a miss. */
export function toggleSpot(s: SandState, spot: number): SpotResult {
  const r = s.dune!;
  const at = r.placed.indexOf(spot);
  if (at >= 0) {
    r.placed.splice(at, 1);
    return 'removed';
  }
  if (r.placed.length >= 2) return 'full';
  r.placed.push(spot);
  r.placed.sort((a, b) => a - b);
  return 'placed';
}

/**
 * The success nearest a two-piece plan: the first success (C + D, then B + D) that keeps one of its pieces. Every failing pair
 * has one. `out` is the piece to take off and `in` the one to place; null for a success, a smaller plan or no repair.
 */
export function nearestSuccess(
  plan: readonly number[],
): { success: readonly number[]; out: number; in: number } | null {
  if (plan.length !== 2) return null;
  const key = planKey(plan);
  if (DUNE_SUCCESSES.some((p) => planKey(p) === key)) return null;
  for (const success of DUNE_SUCCESSES) {
    const kept = plan.filter((k) => success.includes(k));
    if (kept.length !== 1) continue;
    return {
      success,
      out: plan.find((k) => !success.includes(k))!,
      in: success.find((k) => !plan.includes(k))!,
    };
  }
  return null;
}

export interface DuneCheck {
  result: DuneResult;
  /** This test counted one miss: the first failed test of a distinct two-piece plan. */
  miss: boolean;
  /** A plan already tested: a free replay. */
  replay: boolean;
  /** The second miss lights the nearest success's swap (one hint, once per round). */
  glow: boolean;
}

/**
 * Test breeze. A test with two pieces is the Check: its first failure is one miss. A test with fewer pieces is a free experiment,
 * and a plan already tested is a free replay.
 */
export function duneCheck(s: SandState): DuneCheck {
  const r = s.dune!;
  const key = planKey(r.placed);
  const replay = r.tests.has(key);
  const result = runDune(s, r.placed);
  r.last = result;
  if (result.plan.length === 2 && result.outcome !== 'met') r.lastFailed = result.plan;
  let miss = false;
  let glow = false;
  if (!replay) {
    r.tests.set(key, result);
    if (r.placed.length === 2 && result.outcome !== 'met') {
      miss = true;
      s.quiz.misses++;
      if (s.quiz.misses >= 2 && !s.quiz.glowCounted) {
        s.quiz.glowCounted = true;
        s.quiz.hints++;
        glow = true;
      }
    }
  }
  return { result, miss, replay, glow };
}

export type DuneHint = 'test' | 'path' | 'swap';

/**
 * Show a hint at level 6. Before any failed test: the ghost finger taps Test breeze (free). After one: the replay with the dotted
 * path of the grain that broke a goal (one hint, once); then the swap toward the nearest success (the glow's help, counted once).
 */
export function duneHint(s: SandState): DuneHint {
  const r = s.dune!;
  if (!r.last || r.last.outcome === 'met') return 'test';
  if (!r.pathShown) {
    r.pathShown = true;
    s.quiz.hints++;
    return 'path';
  }
  if (!s.quiz.glowCounted) {
    s.quiz.glowCounted = true;
    s.quiz.hints++;
  }
  return 'swap';
}

// ---- Show -------------------------------------------------------------------------------------------------------------

/** What the pet says at Show: the first of these that holds. Every landscape gets a kind line. */
export function describeLandscape(h: readonly number[]): LandscapeKind {
  const hi = Math.max(...h);
  const lo = Math.min(...h);
  if (hi - lo <= 1) return 'flat';
  for (let i = 0; i < h.length; i++)
    for (let k = i + 2; k < h.length; k++) {
      for (let j = i + 1; j < k; j++) if (h[j] < h[i] && h[j] < h[k]) return 'hills';
    }
  if (hi >= 5) return 'tall';
  return 'bumpy';
}

// ---- Help and the ghost finger ----------------------------------------------------------------------------------------

export type SandAction = { pour: number } | { scoop: number } | { pail: true };

const bayMin = (s: SandState, b: number) => Math.min(...s.h.slice(s.plan.bays[b][0], s.plan.bays[b][1] + 1));
const bayMax = (s: SandState, b: number) => Math.max(...s.h.slice(s.plan.bays[b][0], s.plan.bays[b][1] + 1));

/** A useful action: pour into the bay with the lowest column, or, with the bucket empty, give the pail's sand back or scoop the tallest bay. */
export function hintAction(s: SandState): SandAction {
  if (s.bucket > 0) {
    let best = 0;
    for (let b = 1; b < s.plan.bays.length; b++) if (bayMin(s, b) < bayMin(s, best)) best = b;
    return { pour: best };
  }
  if (s.pail > 0) return { pail: true };
  let best = 0;
  for (let b = 1; b < s.plan.bays.length; b++) if (bayMax(s, b) > bayMax(s, best)) best = b;
  return { scoop: best };
}

export function apply(s: SandState, a: SandAction): SandResult {
  return 'pour' in a ? pour(s, a.pour) : 'scoop' in a ? scoop(s, a.scoop) : emptyPail(s);
}

export type BotStep =
  | SandAction
  | { flag: true }
  | { breeze: true }
  | { answer: number }
  | { mat: 0 | 1 }
  | { fair: FairPad }
  | { spot: number };

/**
 * The ghost finger's short round, step by step from `taken` actions so far. Level 1: four pours, one scoop. Level 2: three on the
 * left, one on the right, one scoop on the left. Level 3 follows the invitation. Then the flag (or Show). Lap only pours; its
 * round then finishes by itself (`flag` here means only that it is over).
 */
export function botStep(s: SandState, taken: number): BotStep {
  const lvl = s.plan.level;
  if (s.dune) {
    // level 6: spot C, spot D, Test breeze (taking off anything else first)
    const r = s.dune;
    const extra = r.placed.find((k) => k !== 2 && k !== 3);
    if (extra !== undefined) return { spot: extra };
    if (!r.placed.includes(2)) return { spot: 2 };
    if (!r.placed.includes(3)) return { spot: 3 };
    return { breeze: true };
  }
  if (s.fair) {
    // levels 5 and 7: Breeze, the top (level 7: crest) mat, Breeze, the accepted pad
    const f = s.fair;
    const phase = fairPhase(f);
    if (phase === 'plain') return { breeze: true };
    if (phase !== 'ask') return f.laid === f.top ? { breeze: true } : { mat: f.top };
    return { fair: fairAccepted(f)! };
  }
  if (s.plan.breeze) {
    if (!s.puff) return { breeze: true };
    return { answer: gainedBays(s.plan, s.puff.before, s.puff.after)[0] };
  }
  if (s.lap) return lapDone(s) ? { flag: true } : { pour: 0 };
  if (lvl === 1) return taken < 4 ? { pour: 0 } : taken < 5 ? { scoop: 0 } : { flag: true };
  if (lvl === 2)
    return taken < 3 ? { pour: 0 } : taken < 4 ? { pour: 1 } : taken < 5 ? { scoop: 0 } : { flag: true };
  const kind = describeLandscape(s.h);
  if (kind === s.invite || taken >= 12) return { flag: true };
  if (s.invite === 'tall') return { pour: 1 };
  if (s.invite === 'hills') return taken % 2 === 0 ? { pour: 0 } : { pour: 2 };
  // flat: lift the tallest bay's sand, then fill the lowest bay
  return s.bucket > 0 && taken % 2 === 1 ? hintAction(s) : { scoop: tallestBay(s) };
}

function tallestBay(s: SandState): number {
  let best = 0;
  for (let b = 1; b < s.plan.bays.length; b++) if (bayMax(s, b) > bayMax(s, best)) best = b;
  return best;
}

// ---- Layout -----------------------------------------------------------------------------------------------------------

export interface SandLayout {
  tray: Rect;
  rowH: number;
  colW: number;
  /** Each bay's tap area, covering its columns. */
  bays: Rect[];
  paddles: Rect[];
  pail: Rect;
  flag: Rect;
  /** The bucket's centre, above the tray (decoration). */
  bucket: { x: number; y: number };
}

export const PADDLE_H = 100;
const SIDE = 130;
/** Upright, the tray starts under the Home and help column (it reaches y 210), so a bay's tap area never covers them. */
const UPRIGHT_TRAY_Y = 226;

/** Every rectangle for `bays` bays. Nothing shrinks below 100; the pet's corner (bottom-left) and the home button stay clear. */
export function sandLayout(view: View, bays: number): SandLayout {
  const landscape = view.w >= view.h;
  const trayW = Math.min(860, view.w - 80);
  const rowH = landscape ? 48 : 60;
  const tray: Rect = {
    x: (view.w - trayW) / 2,
    y: landscape ? 170 : view.upright ? UPRIGHT_TRAY_Y : 190,
    w: trayW,
    h: rowH * RIM,
  };
  const colW = trayW / COLS;
  const bayW = trayW / bays;
  const bayRects = Array.from({ length: bays }, (_, b) => ({
    x: tray.x + b * bayW,
    y: tray.y,
    w: bayW,
    h: tray.h,
  }));
  const pw = Math.min(180, bayW - 24);
  const py = tray.y + tray.h + 26;
  const paddles = bayRects.map((r) => ({ x: r.x + r.w / 2 - pw / 2, y: py, w: pw, h: PADDLE_H }));
  let flagRect: Rect;
  let pailRect: Rect;
  if (landscape) {
    flagRect = { x: view.w - 20 - SIDE, y: view.h - 20 - SIDE, w: SIDE, h: SIDE };
    pailRect = { x: flagRect.x - 24 - SIDE, y: flagRect.y, w: SIDE, h: SIDE };
  } else {
    const y = py + PADDLE_H + 40;
    flagRect = { x: view.w - 20 - SIDE, y, w: SIDE, h: SIDE };
    pailRect = { x: flagRect.x - 24 - SIDE, y, w: SIDE, h: SIDE };
  }
  return {
    tray,
    rowH,
    colW,
    bays: bayRects,
    paddles,
    pail: pailRect,
    flag: flagRect,
    bucket: { x: view.w / 2, y: 95 },
  };
}

/** The bay a column belongs to. */
export function bayOf(plan: Plan, col: number): number {
  return plan.bays.findIndex(([a, b]) => col >= a && col <= b);
}

// ---- Words for grown-ups ----------------------------------------------------------------------------------------------

export function describeSand(level: number): string {
  return level <= 1
    ? 'Pour and scoop one sand heap'
    : level === 2
      ? 'Build or lower two hills'
      : level === 3
        ? 'Shape a landscape and show it'
        : level === 4
          ? 'Watch the breeze and find where the sand landed'
          : level === 5
            ? 'Blow the hill bare, then with a grass mat, and compare'
            : level === 6
              ? 'Place two pieces to keep the path clear and build a dune'
              : 'Blow the hill bare, then with a grass mat, and spot one fewer';
}
