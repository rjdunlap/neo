import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export type DuckMode =
  | 'along'
  | 'make'
  | 'howmany'
  | 'add'
  | 'ten'
  | 'hide'
  | 'bye'
  | 'friends'
  | 'double'
  | 'teen'
  | 'every'
  | 'peek'
  | 'compare'
  | 'pairs'
  | 'first';

export interface DuckPlan {
  mode: DuckMode;
  /** Sets (along) or questions (everything else). */
  rounds: number;
  /** along: ducks per set. Otherwise the numbers asked about run from `min` to `max`. */
  max: number;
  min: number;
  /** make: show dots under the number on the sign. */
  dots?: boolean;
  /** make: she decides when there are enough (a check ends the round, a duck tapped on the pond hops back to the bank). */
  stop?: boolean;
  /** add: mix in "some swim away". */
  subtract?: boolean;
  /** howmany and add: the layouts a round's ducks are dealt in (none: the fixed `SLOTS` in order). */
  layouts?: Layout[];
  /** howmany: one round in the level may start with an empty pond (never the first), and the pads run from 0. add: one round may be "they all swim away". */
  zero?: boolean;
  /** howmany: how many of the level's rounds (never the first, never the empty pond) share the pond with frogs and ask about one kind. */
  mixed?: number;
  /** Answer pads carry their dots, grouped in fives, under the numeral. */
  padDots?: boolean;
  /** The highest pad value (default 10; at most `PAD_CAP`), for levels whose answers pass ten. */
  padMax?: number;
  /** The bridge stands across the middle, splitting the pond into a left and a right side (`splitSeats`). */
  split?: boolean;
  /** double: how many of the level's last rounds are near doubles (one side has one more). */
  near?: number;
  /** first: how many of the level's last rounds are take-away stories (some swam away). */
  away?: number;
}

/** How a round's ducks sit on the pond: a dice face (1–6), two rows of five (top row first), or a scatter. */
export type Layout = 'dice' | 'rows' | 'scatter';

export const PLANS: DuckPlan[] = [
  { mode: 'along', rounds: 2, min: 3, max: 3 },
  { mode: 'along', rounds: 2, min: 5, max: 5 },
  { mode: 'make', rounds: 4, min: 1, max: 3, dots: true },
  { mode: 'make', rounds: 4, min: 2, max: 5, dots: true, stop: true },
  { mode: 'make', rounds: 4, min: 3, max: 6, dots: false, stop: true },
  {
    mode: 'howmany',
    rounds: 5,
    min: 1,
    max: 5,
    layouts: ['dice', 'rows'],
    zero: true,
    padDots: true,
    mixed: 1,
  },
  {
    mode: 'howmany',
    rounds: 5,
    min: 2,
    max: 8,
    layouts: ['dice', 'rows', 'scatter'],
    zero: true,
    padDots: true,
    mixed: 2,
  },
  { mode: 'add', rounds: 5, min: 1, max: 5, layouts: ['dice', 'rows'] },
  // One round in the level may be "they all swim away" (zero), never first; the pads then run from 0.
  {
    mode: 'add',
    rounds: 5,
    min: 1,
    max: 10,
    subtract: true,
    layouts: ['dice', 'rows', 'scatter'],
    zero: true,
  },
  // Early school: some ducks swim in; how many more fill the pond to ten?
  { mode: 'ten', rounds: 5, min: 3, max: 9 },
  // School: the total is known, but some ducks are hidden beneath a bridge.
  { mode: 'hide', rounds: 5, min: 5, max: 10 },
  // Below level 1 (placed first for lap and toddler): five ducks wave bye-bye one at a time, then all swim back. One song is a round.
  { mode: 'bye', rounds: 1, min: 5, max: 5 },
  // Lap's opening (placed first for lap only): one big duck on the pond; a touch anywhere brings a friend swimming in, up to five.
  { mode: 'friends', rounds: 1, min: 5, max: 5 },
  // School (dive slice 6, planned as 12 and appended as 14): the bridge splits the pond; equal sides, then one more on a side.
  { mode: 'double', rounds: 5, min: 1, max: 5, near: 2, split: true },
  // School (dive slice 8, appended as 15): a full ten arrives at once, then 1–9 more; how many in all, or how many past ten.
  { mode: 'teen', rounds: 5, min: 1, max: 9, padMax: 19 },
  // School (dive slice 9, appended as 16): send ducks across the bridge and find every way to share 3, 4, 5, then 6; `rounds` counts totals.
  { mode: 'every', rounds: 4, min: 3, max: 6, split: true },
  // Preschool and pre-K (dive slice 10, appended as 17, played between 6 and 7): 4–10 ducks peek from reeds and lily leaves
  // all over a crowded pond; each tap rings a duck once and counts it, then a dotted pad says how many. "A few, or lots?" first, unscored.
  { mode: 'peek', rounds: 4, min: 4, max: 10, padDots: true },
  // Pre-K (dive slice 10, appended as 18, played between 7 and 8): the bridge splits the pond; 1–10 ducks a side. Which side
  // has more, or are they the same? The ducks pair up across the bridge, one to one, and the spare ones stand out.
  { mode: 'compare', rounds: 5, min: 1, max: 10, split: true },
  { mode: 'pairs', rounds: 5, min: 2, max: 10 },
  // School (dive slice 11, appended as 20, played after 11): some ducks were here first, under the bridge; the start is unknown.
  { mode: 'first', rounds: 5, min: 1, max: 9, away: 2 },
];

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 13, order: [13, 12, 1, 2] },
  toddler: { min: 1, max: 12, order: [12, 1, 2, 3, 4, 5] },
  // Count the peekers (17) plays between 6 and 7.
  preschool: { min: 3, max: 17, order: [3, 4, 5, 6, 17, 7] },
  // Which side has more? (18) plays between 7 and 8.
  prek: { min: 5, max: 18, order: [5, 6, 17, 7, 18, 8, 9] },
  // Doubles (14), Ten and some more (15) and Every way (16) go on top of school; 12 and 13 are lap's and toddler's openings, so the order skips them.
  // Who was here first? (20) plays after 11; Pairs (19) after 14.
  school: { min: 8, max: 20, order: [8, 9, 10, 11, 20, 14, 19, 15, 16] },
};

export interface HidingPuzzle {
  total: number;
  visible: number;
  hidden: number;
}

/** A fair part-whole question: always some ducks to see and at least one hiding. */
export function hidingPuzzle(rng: Rng, plan: DuckPlan): HidingPuzzle {
  const total = rng.int(plan.min, plan.max);
  const hidden = rng.int(1, Math.min(5, total - 1));
  return { total, visible: total - hidden, hidden };
}

/**
 * Level 20, *Who was here first?*: `start` ducks were under the bridge before the story began; then `change` more came
 * (with ribbons) or swam away, and `now` are left. The answer is always `start`.
 */
export interface FirstStory {
  start: number;
  change: number;
  away: boolean;
  now: number;
}

/** Came: start 1–6, change 1–4, now 3–10. Swam away: start 3–9, change 1–3, now at least 1. */
export function firstStory(rng: Rng, away: boolean): FirstStory {
  if (away) {
    const start = rng.int(3, 9);
    const change = rng.int(1, Math.min(3, start - 1));
    return { start, change, away, now: start - change };
  }
  const start = rng.int(1, 6);
  const change = rng.int(Math.max(1, 3 - start), Math.min(4, 10 - start));
  return { start, change, away, now: start + change };
}

/** A level's stories: the last `plan.away` swam away, the others came; never the same start twice running. */
export function firstStories(rng: Rng, plan: DuckPlan): FirstStory[] {
  const out: FirstStory[] = [];
  const awayFrom = plan.rounds - (plan.away ?? 0);
  while (out.length < plan.rounds) {
    const s = firstStory(rng, out.length >= awayFrom);
    if (out.length && out[out.length - 1].start === s.start) continue;
    out.push(s);
  }
  return out;
}

/** The guess played forwards: how many there would be now if `guess` were here first (0 or below: none left). */
export const forwardCheck = (s: FirstStory, guess: number) => (s.away ? guess - s.change : guess + s.change);

/** The sign for a guess played forwards: "4 + 3 = 7", or for a take-away guess that leaves none, no result to read. */
export function forwardSentence(s: FirstStory, guess: number): string {
  const m = forwardCheck(s, guess);
  return m < 0 ? `${guess} − ${s.change}` : numberSentence(guess, s.change, s.away);
}

/** The sign before the answer: "? + 3" while the change happens, then "? + 3 = 8". */
export const firstSign = (s: FirstStory, withNow: boolean) =>
  `? ${s.away ? '−' : '+'} ${s.change}${withNow ? ` = ${s.now}` : ''}`;

/**
 * Where level 20's ducks sit (seats in `HIDING_SLOTS`). Came: the ribbon ducks take the first `change` seats and the ducks
 * who were here first are revealed in the seats after them. Swam away: the `now` left ducks are revealed in the first seats
 * and the leavers swim back for a moment into the seats after them.
 */
export function firstSeats(s: FirstStory): { shown: [number, number][]; revealed: [number, number][] } {
  if (s.away) return { shown: HIDING_SLOTS.slice(s.now, s.start), revealed: HIDING_SLOTS.slice(0, s.now) };
  return {
    shown: HIDING_SLOTS.slice(0, s.change),
    revealed: hidingRevealSlots({ visible: s.change, hidden: s.start, total: s.now }),
  };
}

/** A doubles round: ducks on the left and on the right of the split bridge. */
export interface DoublesRound {
  left: number;
  right: number;
}

/**
 * Level 14's rounds: equal sides (`min` + `min` up to `max` + `max`) first, then `near` near doubles where one side, either
 * one, has one more (still at most `max` a side, so every duck seats at full size). Never the same total twice running.
 */
export function doublesRounds(rng: Rng, plan: DuckPlan): DoublesRound[] {
  const near = plan.near ?? 0;
  const out: DoublesRound[] = [];
  while (out.length < plan.rounds) {
    const isNear = out.length >= plan.rounds - near;
    const n = rng.int(plan.min, isNear ? plan.max - 1 : plan.max);
    const round = !isNear
      ? { left: n, right: n }
      : rng.chance(0.5)
        ? { left: n, right: n + 1 }
        : { left: n + 1, right: n };
    const prev = out.at(-1);
    if (prev && prev.left + prev.right === round.left + round.right) continue;
    out.push(round);
  }
  return out;
}

/**
 * Level 15: a full ten and `ones` more. `total` rounds ask how many in all (11–19); `ones` rounds show the total on the sign
 * and ask how many are past the ten (1–9).
 */
export interface TeenRound {
  ones: number;
  ask: 'total' | 'ones';
}

/** Level 15's rounds: in all, then past ten, turn about (the first asks in all); never the same ones twice running. */
export function teenRounds(rng: Rng, plan: DuckPlan): TeenRound[] {
  const out: TeenRound[] = [];
  while (out.length < plan.rounds) {
    const ones = rng.int(plan.min, plan.max);
    if (ones === out.at(-1)?.ones) continue;
    out.push({ ones, ask: out.length % 2 ? 'ones' : 'total' });
  }
  return out;
}

/** A teen round's answer, and the range its pads are dealt from: 11–19 for in all, 1–9 for past ten. */
export const teenAnswer = (t: TeenRound) => (t.ask === 'total' ? 10 + t.ones : t.ones);
export const teenPadRange = (t: TeenRound): [number, number] => (t.ask === 'total' ? [11, 19] : [1, 9]);

/** Level 16: one way to share the ducks across the bridge. */
export interface Way {
  left: number;
  right: number;
}

/** Every ordered way to share `total` ducks between two non-empty sides: `total − 1` of them, `(total − 1, 1)` down to `(1, total − 1)`. A way's key is its right count. */
export function everyWay(total: number): Way[] {
  return Array.from({ length: Math.max(0, total - 1) }, (_, i) => ({ left: total - 1 - i, right: i + 1 }));
}

/**
 * What keeping the split with `right` ducks across says: `none` (a side is empty, so it is not a split yet), `new`, `swap`
 * (new, but its mirror `total − right` is already found; only the line the pet says differs) or `again`.
 */
export function keepVerdict(
  total: number,
  right: number,
  found: ReadonlySet<number>,
): 'none' | 'new' | 'swap' | 'again' {
  if (right <= 0 || right >= total) return 'none';
  if (found.has(right)) return 'again';
  return found.has(total - right) ? 'swap' : 'new';
}

/** The round is over exactly when every way has a card. */
export const roundDone = (total: number, found: ReadonlySet<number>) => found.size === total - 1;

/** The right counts not found yet. */
const unfound = (total: number, found: ReadonlySet<number>) =>
  Array.from({ length: Math.max(0, total - 1) }, (_, i) => i + 1).filter((r) => !found.has(r));

/**
 * The move that most reduces how far the pond is from the nearest split not found yet: `left` (tap a duck on the left to send it
 * across) or `right` (tap one on the right to bring it back); ties go toward more ducks across. Always a move that is
 * possible. Null when the round is done, or when the pond already holds an unfound split (the check is the next touch).
 */
export function nextHintMove(
  total: number,
  right: number,
  found: ReadonlySet<number>,
): 'left' | 'right' | null {
  const todo = unfound(total, found);
  if (!todo.length || todo.includes(right)) return null;
  const dist = (t: number) => Math.abs(t - right);
  const best = Math.min(...todo.map(dist));
  return todo.some((t) => dist(t) === best && t > right) ? 'left' : 'right';
}

/** What a capable child touches next at level 16: the check once the pond holds an unfound split, else the hint's duck. */
export function everyMove(
  total: number,
  right: number,
  found: ReadonlySet<number>,
): 'check' | 'left' | 'right' | null {
  if (roundDone(total, found)) return null;
  return unfound(total, found).includes(right) ? 'check' : nextHintMove(total, right, found);
}

/** Level 16's totals in order: no randomness, `min` up to `max`. */
export const everyTotals = (plan: DuckPlan) =>
  Array.from({ length: plan.max - plan.min + 1 }, (_, i) => plan.min + i);

/** The seats of a level 16 pond: up to six a side, three to a row, each side filled outward from the bridge. */
export interface EverySeats {
  left: [number, number][];
  right: [number, number][];
  scale: number;
  /** A duck's tap radius in its own units (it is `POND_HIT_R`, or half the seat gap, on screen). */
  hitR: number;
}

/**
 * Fixed for a round's total so a duck never changes size as it crosses: full size up to five, a little smaller (0.9) for six
 * so six fit a side. Seat `i` of either side is the same row and column mirrored across the bridge.
 */
export function everySeats(total: number): EverySeats {
  const big = total > 5;
  const gap = big ? 100 : DUCK_GAP;
  const rows = big ? ([-36, 66] as const) : ([-36, 72] as const);
  const scale = big ? 0.9 : 1;
  const side = (sign: -1 | 1) =>
    Array.from({ length: total }, (_, i): [number, number] => [
      sign * (SPLIT_BRIDGE_HALF + SPLIT_CLEAR + (i % 3) * gap),
      rows[Math.floor(i / 3)],
    ]);
  return { left: side(-1), right: side(1), scale, hitR: Math.min(POND_HIT_R, gap / 2) / scale };
}

/** The first seat index no duck holds (`taken`), so a duck that crosses lands on the nearest free seat to the bridge and never on another. */
export const firstFreeSeat = (taken: readonly number[]) => {
  let i = 0;
  while (taken.includes(i)) i++;
  return i;
};

/**
 * Level 17's hiding places, relative to the pond's middle (a duck's feet): three rows, the middle one of five, every two at least
 * 123 apart (130 across a row, 65 across and 105 down between rows), so a jitter of `PEEK_JITTER` keeps ducks over `DUCK_GAP`
 * apart. Each holds a reed clump or a standing lily leaf; a duck may peek out from behind it.
 */
export const PEEK_SPOTS: [number, number][] = [
  [-195, -90],
  [-65, -90],
  [65, -90],
  [195, -90],
  [-260, 15],
  [-130, 15],
  [0, 15],
  [130, 15],
  [260, 15],
  [-195, 120],
  [-65, 120],
  [65, 120],
  [195, 120],
];
export const PEEK_JITTER = 5;
/** Level 17's pond is drawn taller, so its three rows of hiding places sit inside it. */
export const PEEK_POND_RY = 186;
/** A peeking duck's tap area: half the closest two ducks can be, so each stays its own (and over 100 across). */
export const PEEK_HIT_R = 54;

export type PeekCover = 'reeds' | 'leaf';

/** A round of level 17: every hiding place, the ones a duck peeks from (in counting order), and what hides each. */
export interface PeekPond {
  /** All hiding places, jittered, with what stands there. */
  spots: { at: [number, number]; cover: PeekCover }[];
  /** Where the ducks peek from, in counting order (back row first, left to right). */
  ducks: [number, number][];
}

/** Level 17's counts: `min` to `max`, never the same twice running; the first is at most six, a gentle start. */
export function peekCounts(rng: Rng, plan: DuckPlan): number[] {
  const out: number[] = [];
  while (out.length < plan.rounds) {
    const n = rng.int(plan.min, out.length ? plan.max : Math.min(plan.max, 6));
    if (n !== out.at(-1)) out.push(n);
  }
  return out;
}

/** Deal a level 17 pond of `n` peekers (at most one per hiding place). */
export function peekPond(rng: Rng, n: number): PeekPond {
  const count = Math.max(0, Math.min(PEEK_SPOTS.length, Math.floor(n)));
  const spots = PEEK_SPOTS.map(([x, y]) => ({
    at: [x + rng.int(-PEEK_JITTER, PEEK_JITTER), y + rng.int(-PEEK_JITTER, PEEK_JITTER)] as [number, number],
    cover: (rng.chance(0.5) ? 'reeds' : 'leaf') as PeekCover,
  }));
  const taken = rng.shuffle(spots.map((_, i) => i)).slice(0, count);
  return { spots, ducks: countingOrder(taken.map((i) => spots[i].at)) };
}

/** "A few, or lots?": only a prompt to look before counting; either choice is welcome, and the bot picks the nearer. */
export type PeekGuess = 'few' | 'lots';
export const peekGuessFor = (n: number): PeekGuess => (n <= 5 ? 'few' : 'lots');

/**
 * Level 17: she taps duck `i`. A duck not yet ringed is ringed and the voice says the new ring count; a ringed one is never
 * counted twice (`say` null). The ring count is always the number said last.
 */
export function ringDuck(rung: readonly number[], i: number): { rung: number[]; say: number | null } {
  if (rung.includes(i)) return { rung: [...rung], say: null };
  const next = [...rung, i];
  return { rung: next, say: next.length };
}

/** Level 17: the ducks still to count (indexes in counting order), which glow after two misses. */
export const unringed = (total: number, rung: readonly number[]) =>
  Array.from({ length: total }, (_, i) => i).filter((i) => !rung.includes(i));

/**
 * What a capable child touches next at level 17: the guess first (the nearer one), then each duck not yet ringed in counting
 * order, then the pad with the answer.
 */
export function peekMove(
  total: number,
  guessed: boolean,
  rung: readonly number[],
  pads: readonly number[],
  answer: number,
): { guess: PeekGuess } | { duck: number } | { pad: number } | null {
  if (!guessed) return { guess: peekGuessFor(total) };
  const next = unringed(total, rung)[0];
  if (next !== undefined) return { duck: next };
  const pad = pads.indexOf(answer);
  return pad >= 0 ? { pad } : null;
}

/** Level 18: which side has more ducks, or the same. */
export type CompareAnswer = 'left' | 'right' | 'same';

/** A round of level 18: the ducks on each side of the bridge, and whether they start scattered over their side's seats. */
export interface CompareRound {
  left: number;
  right: number;
  /** Scattered: each duck takes a random seat on its side, so the shapes do not line up until the ducks pair up. */
  scatter: boolean;
}

export const compareAnswer = (r: Pick<CompareRound, 'left' | 'right'>): CompareAnswer =>
  r.left === r.right ? 'same' : r.left > r.right ? 'left' : 'right';

/** The first round of level 18: four against six, already paired up, a gentle start. */
export const COMPARE_FIRST: [number, number] = [4, 6];
/** Level 18: the rounds from this one on start scattered. */
export const COMPARE_SCATTER_FROM = 2;

/**
 * Level 18's rounds: each side `min`–`max` ducks; unequal sides differ by one to four; "the same" in at most one round, never
 * the first (it has a pair of 2 or more); never three of the same answer running (so the bigger side is not always one side).
 */
export function compareRounds(rng: Rng, plan: DuckPlan): CompareRound[] {
  const sameAt = plan.rounds > 1 && rng.chance(0.6) ? rng.int(1, plan.rounds - 1) : -1;
  const answers: CompareAnswer[] = [];
  for (let i = 0; i < plan.rounds; i++) {
    if (i === sameAt) {
      answers.push('same');
      continue;
    }
    let a: CompareAnswer = rng.chance(0.5) ? 'left' : 'right';
    if (answers.length >= 2 && answers.at(-1) === a && answers.at(-2) === a)
      a = a === 'left' ? 'right' : 'left';
    answers.push(a);
  }
  // A forced "same" could still finish a run of three: swap the side of the round before it.
  for (let i = 2; i < answers.length; i++)
    if (answers[i] === answers[i - 1] && answers[i] === answers[i - 2])
      answers[i - 1] = answers[i] === 'left' ? 'right' : 'left';
  return answers.map((answer, i) => {
    const scatter = i >= COMPARE_SCATTER_FROM;
    if (answer === 'same') {
      const n = rng.int(Math.max(2, plan.min), plan.max);
      return { left: n, right: n, scatter };
    }
    let [small, big] = COMPARE_FIRST;
    if (i > 0) {
      const d = rng.int(1, Math.min(4, plan.max - plan.min));
      small = rng.int(plan.min, plan.max - d);
      big = small + d;
    }
    return answer === 'left' ? { left: big, right: small, scatter } : { left: small, right: big, scatter };
  });
}

/** Level 18's seats: three across a side, four rows, smaller ducks on a taller pond, so ten fit a side on an upright phone. */
export const COMPARE_PER_ROW = 3;
export const COMPARE_ROWS = [-74, -8, 58, 124] as const;
/** The size of a twenty-seat duck (`FRAME_SCALE`) and its column gap (`FRAME_GAP`), which are declared further down. */
export const COMPARE_SCALE = 0.68;
export const COMPARE_GAP = 80;
export const COMPARE_POND_RY = 190;
/** The farthest a scattered duck strays from its seat, across and down. */
export const COMPARE_JITTER = 8;

/**
 * Level 18: `n` seats on one side of the bridge (`sign` −1 left, 1 right), filled outward from the bridge, the top row first.
 * The two sides are mirror images, so the duck in left seat `i` and the one in right seat `i` are a pair.
 */
export function compareSide(n: number, sign: -1 | 1): [number, number][] {
  const count = Math.max(0, Math.min(COMPARE_PER_ROW * COMPARE_ROWS.length, Math.floor(n)));
  return Array.from({ length: count }, (_, i): [number, number] => [
    sign * (SPLIT_BRIDGE_HALF + DUCK_GAP / 2 + (i % COMPARE_PER_ROW) * COMPARE_GAP),
    COMPARE_ROWS[Math.floor(i / COMPARE_PER_ROW)],
  ]);
}

/** Level 18: where a side's ducks start. Lined up, the filled seats; scattered, a random choice of the side's twelve, jittered. */
export function compareStart(rng: Rng, n: number, sign: -1 | 1, scatter: boolean): [number, number][] {
  if (!scatter) return compareSide(n, sign);
  const all = compareSide(COMPARE_PER_ROW * COMPARE_ROWS.length, sign);
  return rng
    .shuffle(all.map((_, i) => i))
    .slice(0, Math.max(0, Math.min(all.length, Math.floor(n))))
    .map((i) => [
      all[i][0] + rng.int(-COMPARE_JITTER, COMPARE_JITTER),
      all[i][1] + rng.int(-COMPARE_JITTER, COMPARE_JITTER),
    ]);
}

/** Level 18: the pairs across the bridge (seat indexes, one per side) and the spare ducks, on the side with more. */
export function comparePairs(
  left: number,
  right: number,
): { pairs: number; spare: { side: 'left' | 'right'; seats: number[] } | null } {
  const pairs = Math.min(left, right);
  if (left === right) return { pairs, spare: null };
  const side = left > right ? 'left' : 'right';
  const most = Math.max(left, right);
  return { pairs, spare: { side, seats: Array.from({ length: most - pairs }, (_, i) => pairs + i) } };
}

/** What a capable child taps at level 18: the side with more, or "the same". */
export const compareMove = (r: Pick<CompareRound, 'left' | 'right'>): CompareAnswer => compareAnswer(r);

/** Make-ten rounds: how many ducks start in the pond, never the same twice running. */
export function tenStarts(rng: Rng, plan: DuckPlan): number[] {
  const out: number[] = [];
  while (out.length < plan.rounds) {
    const a = rng.int(plan.min, plan.max);
    if (a !== out.at(-1)) out.push(a);
  }
  return out;
}

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** Places on the pond for swimming ducks, relative to its middle. */
export const SLOTS: [number, number][] = [
  [0, -52],
  [-120, -48],
  [120, -48],
  [-60, 40],
  [60, 40],
  [-240, -36],
  [240, -36],
  [-180, 44],
  [180, 44],
  [0, 96],
];

/** Level 13: where the big duck floats, relative to the pond's middle (its feet; it stands much taller than that). */
export const BIG_DUCK_SPOT: [number, number] = [0, -10];

/** Level 13: where her five friends swim to, in the order they come, around the big duck and clear of it. */
export const FRIEND_SLOTS: [number, number][] = [
  [-250, -34],
  [250, -34],
  [-190, 70],
  [190, 70],
  [0, 100],
];

/** Make mode: ducks waiting on the bank, always at least one more than asked for so stopping is a choice. */
export const bankSize = (plan: DuckPlan) => Math.min(7, plan.max + 1);

/** Levels 4–5: what the check says of the pond: just right, too few or too many. */
export const stopVerdict = (swimming: number, want: number): 'right' | 'few' | 'many' =>
  swimming === want ? 'right' : swimming < want ? 'few' : 'many';

/**
 * The first of `SLOTS` no swimming duck holds (`taken`: the slots' indexes in use), so a duck that hops back leaves a gap the
 * next one fills rather than landing on a duck already there.
 */
export const freeSlot = (taken: readonly number[]) => {
  const i = SLOTS.findIndex((_, k) => !taken.includes(k));
  return i < 0 ? taken.length % SLOTS.length : i;
};

/** The highest number a lily pad shows: ten until a level's `padMax` raises it, and never past twenty. */
export const PAD_CAP = 20;

/**
 * Three lily pads: the answer and two near neighbours, all between `lo` (1, or 0 where a level has zero rounds) and `hi`
 * (10, or a level's `padMax` up to `PAD_CAP`).
 */
export function padValues(rng: Rng, answer: number, lo = 1, hi = 10): number[] {
  const top = Math.min(PAD_CAP, hi);
  const near = [answer - 2, answer - 1, answer + 1, answer + 2].filter((v) => v >= lo && v <= top);
  return rng.shuffle([answer, ...rng.shuffle(near).slice(0, 2)]);
}

/** An adding or taking-away story: `a` ducks swim in, then `b` more arrive or swim away. */
export interface PondStory {
  a: number;
  b: number;
  away: boolean;
  answer: number;
}

export function story(rng: Rng, plan: DuckPlan, allSwimAway = false): PondStory {
  if (allSwimAway) {
    const a = rng.int(2, Math.min(plan.max, 7));
    return { a, b: a, away: true, answer: 0 };
  }
  const away = !!plan.subtract && rng.chance(0.5);
  if (away) {
    const a = rng.int(2, Math.min(plan.max, 7));
    const b = rng.int(1, a - 1);
    return { a, b, away, answer: a - b };
  }
  const a = rng.int(1, plan.max - 1);
  const b = rng.int(1, Math.min(plan.max - a, 4));
  return { a, b, away, answer: a + b };
}

/** The pet's lesson's adding stories (level 8): fixed, small, and within the level's five, so the lesson is the same every time. */
export const lessonStory = (a: number, b: number): PondStory => ({ a, b, away: false, answer: a + b });

/**
 * Where a story's ducks sit. A taking-away story deals its layout for the `a` ducks that start (dice included); an adding
 * story deals one for all `a + b` that will be swimming, without dice (a dice face half filled is not a face), so the `a`
 * come first and the `b` more take the seats that follow. In counting order.
 */
export function storySeats(rng: Rng, plan: DuckPlan, s: PondStory): PondLayout {
  if (s.away) return layoutFor(rng, plan, s.a);
  const kinds = (plan.layouts ?? []).filter((k) => k !== 'dice');
  return layoutFor(rng, { ...plan, layouts: kinds }, s.a + s.b);
}

/** Which round (never the first) of a level with `zero` is the empty pond or the all-swim-away story; -1 for none. */
export function zeroRoundAt(rng: Rng, plan: DuckPlan): number {
  return plan.zero && rng.chance(0.6) ? rng.int(1, plan.rounds - 1) : -1;
}

/**
 * What a capable child touches next: a duck on the bank, or lily pad number `pad` (counting from the left), or null while
 * she waits. Ducks: all of them (along, or each swimmer in turn to send it off in bye), or only until there are as many swimming as the sign says (make). Pads: the one
 * with the answer. The check (levels 4–5): once the pond holds the sign's number. Always a right one, and never a duck too many.
 */
export type DuckMove = 'duck' | 'check' | { pad: number };

export function duckMove(
  plan: DuckPlan,
  bank: number,
  swimming: number,
  want: number,
  pads: readonly number[],
  answer: number,
): DuckMove | null {
  if (plan.mode === 'along') return bank > 0 ? 'duck' : null;
  if (plan.mode === 'make' && plan.stop)
    return swimming < want ? (bank > 0 ? 'duck' : null) : swimming === want ? 'check' : null;
  if (plan.mode === 'make') return bank > 0 && swimming < want ? 'duck' : null;
  if (plan.mode === 'bye') return swimming > 0 ? 'duck' : null;
  // One big duck: any touch brings the next friend, until all five are in.
  if (plan.mode === 'friends') return swimming < plan.max ? 'duck' : null;
  const pad = pads.indexOf(answer);
  return pad >= 0 ? { pad } : null;
}

/** Two separated rows: visible and revealed parts never occupy the same seat. */
export const HIDING_SLOTS: [number, number][] = [
  [-260, -80],
  [-130, -80],
  [0, -80],
  [130, -80],
  [260, -80],
  [-240, 90],
  [-120, 90],
  [0, 90],
  [120, 90],
  [240, 90],
];
export const hidingRevealSlots = (puzzle: HidingPuzzle) => HIDING_SLOTS.slice(puzzle.visible, puzzle.total);

export const numberSentence = (a: number, b: number, away = false) =>
  `${a} ${away ? '−' : '+'} ${b} = ${away ? a - b : a + b}`;

/** Levels 6–7: how many ducks each round shows. Never the same twice running; at most one empty pond, never first. */
export function howManyAnswers(rng: Rng, plan: DuckPlan): number[] {
  const zeroAt = zeroRoundAt(rng, plan);
  const out: number[] = [];
  while (out.length < plan.rounds) {
    if (out.length === zeroAt) {
      out.push(0);
      continue;
    }
    const n = rng.int(plan.min, plan.max);
    if (n !== out.at(-1) || plan.min === plan.max) out.push(n);
  }
  return out;
}

export type Kind = 'duck' | 'frog';

/** A mixed round (levels 6–7): ducks and frogs share the pond and she counts one kind. */
export interface MixedRound {
  ducks: number;
  frogs: number;
  ask: Kind;
}

/** What a round of levels 6–7 shows: just ducks (`answer` of them) or a mixed pond. */
export interface HowManyRound {
  /** The number she is asked for: the ducks, or the asked kind in a mixed round. */
  answer: number;
  mixed?: MixedRound;
}

export const mixedTotal = (m: MixedRound) => m.ducks + m.frogs;
export const mixedAnswer = (m: MixedRound) => (m.ask === 'duck' ? m.ducks : m.frogs);

/** One mixed round from `total` creatures (at least 2): both kinds are there, so the asked count is never the total. */
export function mixedRound(rng: Rng, total: number): MixedRound {
  const t = Math.max(2, total);
  const frogs = rng.int(1, t - 1);
  return { ducks: t - frogs, frogs, ask: rng.chance(0.6) ? 'frog' : 'duck' };
}

/** Who sits in each seat of a mixed pond, in counting order. */
export function mixedKinds(rng: Rng, m: MixedRound): Kind[] {
  return rng.shuffle<Kind>([...Array<Kind>(m.ducks).fill('duck'), ...Array<Kind>(m.frogs).fill('frog')]);
}

/** Levels 6–7's rounds: the plain duck counts of `howManyAnswers`, with `plan.mixed` later non-empty rounds made mixed. */
export function howManyRounds(rng: Rng, plan: DuckPlan): HowManyRound[] {
  const rounds: HowManyRound[] = howManyAnswers(rng, plan).map((answer) => ({ answer }));
  const candidates = rounds.map((_, i) => i).filter((i) => i > 0 && rounds[i].answer > 0);
  for (const i of rng.shuffle(candidates).slice(0, plan.mixed ?? 0)) {
    const m = mixedRound(rng, rounds[i].answer);
    rounds[i] = { answer: mixedAnswer(m), mixed: m };
  }
  return rounds;
}

/** Ducks on the pond are at least this far apart (a duck's own width), so each is counted on its own. */
export const DUCK_GAP = 108;
/** The two rows the dice and five-and-five layouts use, relative to the pond's middle (ducks' feet). */
const ROW_Y = [-45, 67] as const;
const MID_Y = (ROW_Y[0] + ROW_Y[1]) / 2;
const DICE_X = 130;

/** A dice face lying on the pond: corners at ±130 across and the two rows, the middle between them. */
const DICE: [number, number][][] = [
  [[0, MID_Y]],
  [
    [-DICE_X, ROW_Y[0]],
    [DICE_X, ROW_Y[1]],
  ],
  [
    [-DICE_X, ROW_Y[0]],
    [0, MID_Y],
    [DICE_X, ROW_Y[1]],
  ],
  [
    [-DICE_X, ROW_Y[0]],
    [DICE_X, ROW_Y[0]],
    [-DICE_X, ROW_Y[1]],
    [DICE_X, ROW_Y[1]],
  ],
  [
    [-DICE_X, ROW_Y[0]],
    [DICE_X, ROW_Y[0]],
    [0, MID_Y],
    [-DICE_X, ROW_Y[1]],
    [DICE_X, ROW_Y[1]],
  ],
  [
    [-DICE_X, ROW_Y[0]],
    [0, ROW_Y[0]],
    [DICE_X, ROW_Y[0]],
    [-DICE_X, ROW_Y[1]],
    [0, ROW_Y[1]],
    [DICE_X, ROW_Y[1]],
  ],
];

/** Five and five: the top row fills left to right first, like a ten-frame. */
const rowsSlots = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => [((i % 5) - 2) * 120, ROW_Y[Math.floor(i / 5)]]);

export type PairsAnswer = 'even' | 'odd';

export const pairsAnswer = (n: number): PairsAnswer => (n % 2 === 0 ? 'even' : 'odd');

// After the first even example, these orders give two or three of each answer and never three alike in a row.
const PAIRS_ORDERS = [
  ['odd', 'even', 'odd', 'even'],
  ['odd', 'even', 'even', 'odd'],
  ['even', 'odd', 'even', 'odd'],
  ['even', 'odd', 'odd', 'even'],
  ['odd', 'odd', 'even', 'even'],
  ['odd', 'even', 'odd', 'odd'],
  ['odd', 'odd', 'even', 'odd'],
] as const;

export function pairsCounts(rng: Rng, plan: DuckPlan): number[] {
  const counts = [4];
  const choices = Array.from({ length: plan.max - plan.min + 1 }, (_, i) => i + plan.min);
  const order = rng.pick(PAIRS_ORDERS);
  for (const answer of order.slice(0, plan.rounds - 1)) {
    const previous = counts[counts.length - 1];
    counts.push(rng.pick(choices.filter((n) => n !== previous && pairsAnswer(n) === answer)));
  }
  return counts;
}

// Reuse the existing two-row pond, filling the top and bottom of each column before the next.
const PAIR_SEATS = rowsSlots(10);
export const pairSeat = (i: number): [number, number] => PAIR_SEATS[Math.floor(i / 2) + (i % 2) * 5];
export const loneDuck = (n: number) => (pairsAnswer(n) === 'odd' ? n - 1 : null);
export const pairsMove = (bank: number, answer: PairsAnswer) => (bank > 0 ? 'duck' : answer);

/** Where a scattered duck may sit: inside the pond, clear of its edge (a duck is about 130 wide). */
export const inScatterArea = ([x, y]: [number, number]) => (x / 320) ** 2 + ((y - 18) / 80) ** 2 <= 1;

function scatterSlots(rng: Rng, n: number): [number, number][] | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const out: [number, number][] = [];
    for (let tries = 0; tries < 400 && out.length < n; tries++) {
      const p: [number, number] = [rng.int(-320, 320), rng.int(-62, 98)];
      if (inScatterArea(p) && out.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) >= DUCK_GAP)) out.push(p);
    }
    if (out.length === n) return out;
  }
  return null;
}

/** Counting order: the back row first (top of the screen), left to right; a duck within 40 of its row's first duck is in that row. */
export function countingOrder(slots: [number, number][]): [number, number][] {
  const byY = [...slots].sort((a, b) => a[1] - b[1]);
  const rows: [number, number][][] = [];
  for (const s of byY) {
    const row = rows.at(-1);
    if (row && s[1] - row[0][1] < 40) row.push(s);
    else rows.push([s]);
  }
  return rows.flatMap((r) => r.sort((a, b) => a[0] - b[0]));
}

export interface PondLayout {
  kind: Layout | 'none';
  /** In counting order: the ducks arrive, and are counted, in this order. */
  slots: [number, number][];
}

/** Deal a layout the number fits: dice only for 1–6, rows up to ten, scatter where the level has it. Zero is an empty pond. */
export function layoutFor(rng: Rng, plan: DuckPlan, n: number): PondLayout {
  if (n === 0) return { kind: 'none', slots: [] };
  const kinds = (plan.layouts ?? []).filter((k) => k !== 'dice' || n <= 6);
  if (!kinds.length) return { kind: 'none', slots: SLOTS.slice(0, n) };
  const kind = rng.pick(kinds);
  if (kind === 'scatter') {
    const s = scatterSlots(rng, n);
    if (s) return { kind, slots: countingOrder(s) };
    return { kind: 'rows', slots: rowsSlots(n) };
  }
  if (kind === 'dice') return { kind, slots: countingOrder(DICE[n - 1]) };
  return { kind, slots: rowsSlots(n) };
}

/** The view a layout reads: its size, and `upright` for a phone held upright (768 wide, at least 1,024 tall). */
export interface PondView {
  w: number;
  h: number;
  upright?: true;
}

/**
 * Where the pond's middle and the row of answer pads sit in a view (the pond is an ellipse `POND_RX` by `POND_RY` around it).
 * Upright, the pond hangs from the bottom edge (the pads and the bank sit beneath it) rather than from the screen's middle.
 */
export const pondCenter = (v: PondView) => ({ x: v.w / 2, y: v.upright ? v.h - UPRIGHT_POND_UP : v.h * 0.5 });
/** Upright: how far the pond's middle stands above the bottom edge, leaving room beneath for two rows of waiting ducks or the pads. */
export const UPRIGHT_POND_UP = 450;
export const POND_RX = 390;
export const POND_RY = 128;
/** Upright, the pond is drawn no wider than the view less this on each side. */
export const UPRIGHT_SIDE = 14;
/** The pond's drawn half-width: `rx`, or upright no wider than the 768 view. */
export const pondDrawRx = (v: PondView, rx: number) =>
  v.upright ? Math.min(rx, v.w / 2 - UPRIGHT_SIDE) : rx;
export const PAD_ROW_GAP = 190;
export const padRowY = (v: { h: number }) => v.h - 90;
/** The pads' tap area is a circle of this radius (the pad itself is `PAD_R`). */
export const PAD_HIT_R = 74;
/** The guide's corner takes this much of the bottom-left, so an upright row is centered in what is left of the width. */
export const GUIDE_CORNER_W = 150;
/** A pad's middle, counting from the left of a row of `count`. */
export const padSpot = (v: PondView, i: number, count = 3) => ({
  x: (v.upright ? (v.w + GUIDE_CORNER_W) / 2 : v.w / 2) + (i - (count - 1) / 2) * PAD_ROW_GAP,
  y: padRowY(v),
});

/** A waiting duck's tap area is a circle of this radius, centered `BANK_HIT_UP` above its feet. */
export const BANK_HIT_R = 72;
/** A duck tapped on the pond (bye-bye at level 12, sent back at levels 4–5): seats there are about 106 apart, so 53 keeps each its own. */
export const POND_HIT_R = 53;
export const BANK_HIT_UP = 46;
/** Upright: waiting ducks stand four to a row, this far apart across and up (a tap area is 144 wide and tall). */
export const BANK_ROW_PITCH = 150;
const BANK_PER_ROW = 4;
/**
 * Where waiting duck `i` of `n` stands (its feet). Sideways they stand in one row, 104 apart; upright, four to a row in the
 * width the guide leaves, the second row above the first, so a tap area never meets its neighbour's.
 */
export function bankSpot(v: PondView, i: number, n: number): { x: number; y: number } {
  if (!v.upright) return { x: v.w / 2 + (i - (n - 1) / 2) * 104, y: v.h - 22 };
  const row = Math.floor(i / BANK_PER_ROW);
  const inRow = row === 0 ? Math.min(n, BANK_PER_ROW) : n - BANK_PER_ROW;
  const col = i - row * BANK_PER_ROW;
  return {
    x: (v.w + GUIDE_CORNER_W) / 2 + (col - (inRow - 1) / 2) * BANK_ROW_PITCH,
    y: v.h - 34 - row * BANK_ROW_PITCH,
  };
}

// Five targets fit side by side even with the upright guide in its corner.
export function pairsBankSpot(v: PondView, i: number, n: number) {
  const row = Math.floor(i / 5);
  const count = row === 0 ? Math.min(n, 5) : n - 5;
  const center = (v.w + (v.upright ? GUIDE_CORNER_W : 0)) / 2;
  return { x: center + ((i % 5) - (count - 1) / 2) * 116, y: v.h - 32 - row * 116 };
}

/** A waiting duck's tap area as a box: its middle and size. */
export const bankBox = (v: PondView, i: number, n: number) => {
  const at = bankSpot(v, i, n);
  return { x: at.x, y: at.y - BANK_HIT_UP, w: 2 * BANK_HIT_R, h: 2 * BANK_HIT_R };
};

/** The number sign's middle: beside the pond's far corner sideways; upright, above the pond's middle, clear of the ducks' heads. */
export const signSpot = (v: PondView) => {
  const c = pondCenter(v);
  return v.upright ? { x: c.x, y: c.y - 340 } : { x: v.w / 2 + 380, y: 150 };
};

/** Levels 4–5: the "That's enough!" check's radius (its tap circle is 14 wider, as `RoundButton` makes it). */
export const CHECK_R = 56;
export const CHECK_HIT_R = CHECK_R + 14;
/**
 * The check stands beside the sign: to its right upright (the Home column is on the left), to its left sideways (the sign is
 * near the right edge), at the board's height, above the heads of the ducks on the pond's far side.
 */
export const checkSpot = (v: PondView) => {
  const s = signSpot(v);
  return { x: s.x + (v.upright ? 214 : -214), y: s.y };
};

/** The height ducks swim in from beyond the screen's side. */
export const enterY = (v: PondView) => (v.upright ? pondCenter(v).y + 70 : v.h * 0.62);

/**
 * Seats for ducks that are counted, never tapped (the pads are the targets), so they may be drawn smaller than a tappable
 * duck: `scale` multiplies the duck's size. In counting order.
 */
export interface Seating {
  slots: [number, number][];
  scale: number;
  /** How wide the pond is drawn for these seats (half its width): `POND_RX`, or `WIDE_POND_RX` for twenty. */
  pondRx: number;
  /** Half the pond's height (default `POND_RY`): the stacked twenty of an upright view need a taller pond. */
  pondRy?: number;
}

/** Twenty seats widen the pond, so the outer ducks sit well inside its rim and the two tens have room apart. */
export const WIDE_POND_RX = 460;

/** Twenty seats: ducks this close are drawn at this size, so neighbours do not overlap. */
export const FRAME_GAP = 80;
export const FRAME_SCALE = 0.68;
/** The two rows of the twenty seats, nearer the pond's middle than the rows of five, where the pond is widest. */
const FRAME_ROWS = [-40, 42] as const;
/** Upright: the four rows of the stacked twenty (the first ten's two, then the second's), their column gap and the taller pond they need. */
export const UPRIGHT_FRAME_ROWS = [-96, -26, 52, 122] as const;
export const UPRIGHT_FRAME_GAP = 84;
export const UPRIGHT_FRAME_RY = 190;
/** The gap between the two ten-frames' inner columns, half as wide again as a column, so the tens read apart. */
export const FRAMES_APART = 128;

/**
 * Ten and twenty seats, two rows of five to a frame. Up to ten fill one frame of the size and spacing of the five-and-five
 * layout (top row first). Past ten, two frames sit side by side at `FRAME_GAP` with smaller ducks on a wider pond: the left frame is full
 * first (its top row, then its bottom row), then the right frame fills the same way, so the full ten is counted, and seen,
 * before the ones. Not `countingOrder`, which would read across both frames row by row.
 */
export function frameSeats(n: number, upright = false): Seating {
  const count = Math.max(0, Math.min(20, Math.floor(n)));
  if (count <= 10) return { slots: rowsSlots(count), scale: 1, pondRx: POND_RX };
  if (upright) {
    // Held upright the pond is as wide as the view, so the two tens stack, the full ten above, the ones in the frame beneath.
    const slots = Array.from({ length: count }, (_, i): [number, number] => [
      ((i % 5) - 2) * UPRIGHT_FRAME_GAP,
      UPRIGHT_FRAME_ROWS[Math.floor(i / 5)],
    ]);
    return { slots, scale: FRAME_SCALE, pondRx: POND_RX, pondRy: UPRIGHT_FRAME_RY };
  }
  const slots = Array.from({ length: count }, (_, i): [number, number] => {
    const frame = Math.floor(i / 10);
    const inFrame = i % 10;
    const col = inFrame % 5;
    const left = -FRAMES_APART / 2 - 4 * FRAME_GAP;
    const x = frame === 0 ? left + col * FRAME_GAP : FRAMES_APART / 2 + col * FRAME_GAP;
    return [x, FRAME_ROWS[Math.floor(inFrame / 5)]];
  });
  return { slots, scale: FRAME_SCALE, pondRx: WIDE_POND_RX };
}

/** The split bridge: half its width across the pond's middle. A duck's feet stay half a duck (`DUCK_GAP / 2`) from its edge. */
export const SPLIT_BRIDGE_HALF = 40;
const SPLIT_CLEAR = DUCK_GAP / 2;

/**
 * A pond split by the bridge: `left` and `right` ducks (1–8 a side), each side filled outward from the bridge, the top row
 * first, as mirror images so equal sides look equal. Up to five a side, full-size ducks a duck apart (three on top, two
 * below); six to eight, two rows of four at `FRAME_GAP` with smaller ducks. Counting order: the left side, then the right.
 */
export function splitSeats(left: number, right: number): Seating {
  const most = Math.max(left, right);
  const small = most > 5;
  const perRow = small ? 4 : 3;
  const gap = small ? FRAME_GAP : DUCK_GAP;
  // Rows sit a little low, where the pond is still wide but the far rim is clear of the top row's heads.
  const rows = small ? ([-30, 50] as const) : ([-36, 72] as const);
  const side = (n: number, sign: -1 | 1) =>
    Array.from({ length: Math.max(0, Math.min(8, Math.floor(n))) }, (_, i): [number, number] => {
      const col = i % perRow;
      return [sign * (SPLIT_BRIDGE_HALF + SPLIT_CLEAR + col * gap), rows[Math.floor(i / perRow)]];
    });
  return { slots: [...side(left, -1), ...side(right, 1)], scale: small ? FRAME_SCALE : 1, pondRx: POND_RX };
}

/** The answer pad: its radius, and the dots' size, spacing and first row's height (the numeral sits above them). */
export const PAD_R = 62;
export const PAIR_BUTTON_R = 70;
export const PAD_DOT_R = 6;
export const PAD_DOT_GAP = 17;
export const PAD_DOT_Y = 18;

/** Dot places for a number up to ten, in fives: one row of up to five, a second row below for six to ten. */
export const dotRows = (n: number, gap: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 5);
    const inRow = Math.min(5, n - row * 5);
    return [((i % 5) - (inRow - 1) / 2) * gap, row * gap];
  });

/** Historical sticker draw, kept apart from round content. */
export const stickerDucks = (rng: Rng) => rng.int(1, 3);

/**
 * The levels that open with the pet's lesson (docs/definitions/pet-lessons.md): Count along (1), where lap and toddler
 * first count ducks and the pet shows one swimming in, and level 8, where counting turns into adding.
 */
export const ALONG_LESSON_LEVEL = 1;
export const ADD_LESSON_LEVEL = 8;
export const LESSON_LEVELS = [ALONG_LESSON_LEVEL, ADD_LESSON_LEVEL] as const;
