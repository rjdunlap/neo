import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Count the Ballots' rules (docs/definitions/count-the-ballots.md). Nine villagers each rank three rides, best first.
 * A deal says how many of the nine hold each of the six possible rankings. Nobody holds five first choices, so the
 * smallest pile is out and its ballots move to their next choice that is still in.
 */
export const LEVELS: BandLevels = { grownup: { min: 1, max: 3 }, school: { min: 1, max: 2 } };

export const VOTERS = 9;
export const MAJORITY = Math.floor(VOTERS / 2) + 1;
export const CANDIDATES = 3;

/** The six rides the seed draws three from. */
export const RIDES = [
  'wheel',
  'carousel',
  'boat swing',
  'bumper cars',
  'slide tower',
  'balloon ride',
] as const;

/** A ballot: the candidates, best first (three at levels 1–2, four at level 3). */
export type Ballot = readonly number[];

/** The six rankings, in a fixed order; a deal is a count for each. */
export const PERMS: readonly Ballot[] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
export type Deal = readonly number[];

/** A ballot's pick among the candidates still in: its highest-ranked one not out. */
export const choiceOf = (b: Ballot, out: readonly number[] = []): number =>
  b.find((c) => !out.includes(c)) as number;

/** The ballots a deal holds, in ranking order. */
export const ballotsOf = (deal: Deal): Ballot[] =>
  deal.flatMap((n, i) => Array.from({ length: n }, () => PERMS[i]));

/** First-choice counts of the candidates still in (a candidate that is out holds none). */
export function count(deal: Deal, out: readonly number[] = []): number[] {
  const piles = [0, 0, 0];
  deal.forEach((n, i) => (piles[choiceOf(PERMS[i], out)] += n));
  return piles;
}
const countBallots = (ballots: readonly Ballot[], out: readonly number[]): number[] => {
  const piles = [0, 0, 0];
  for (const b of ballots) piles[choiceOf(b, out)]++;
  return piles;
};

/** Every composition of 9 into six parts: 2,002 deals. */
export const ALL_DEALS: readonly Deal[] = (() => {
  const out: number[][] = [];
  const go = (at: number, left: number, so: number[]) => {
    if (at === 5) return void out.push([...so, left]);
    for (let n = 0; n <= left; n++) go(at + 1, left - n, [...so, n]);
  };
  go(0, VOTERS, []);
  return out;
})();

const argmax = (a: readonly number[]) => a.indexOf(Math.max(...a));
const unique = (a: readonly number[], v: number) => a.filter((x) => x === v).length === 1;

/** The first count, when no one has a majority and both the largest and the smallest pile are alone in their size. */
export function clean(deal: Deal): boolean {
  const c = count(deal);
  return Math.max(...c) < MAJORITY && unique(c, Math.max(...c)) && unique(c, Math.min(...c));
}

/** Most first choices: the first count's largest pile. */
export const plurality = (deal: Deal): number => argmax(count(deal));

export interface Runoff {
  first: number[];
  out: number;
  second: number[];
  winner: number;
}
/** Drop the smallest first-choice pile and count again; with three candidates one elimination reaches a majority. */
export function runoff(deal: Deal): Runoff {
  const first = count(deal);
  const out = first.indexOf(Math.min(...first));
  const second = count(deal, [out]);
  return { first, out, second, winner: argmax(second) };
}

/** Level 1: the run-off and the first count agree. Level 2: they do not. */
export const LEVEL_DEALS: Record<1 | 2, readonly Deal[]> = (() => {
  const clear = ALL_DEALS.filter(clean);
  return {
    1: clear.filter((d) => runoff(d).winner === plurality(d)),
    2: clear.filter((d) => runoff(d).winner !== plurality(d)),
  };
})();

export interface Round {
  level: 1 | 2 | 3;
  /** Which ride (index into RIDES) is candidate 0, 1, 2 (and 3 at level 3). */
  rides: number[];
  /** The ballots (nine, or twelve at level 3) in the order they lie in the hand. */
  hand: Ballot[];
  /** How many rides stand (three, or four at level 3). */
  candidates: number;
  /** The first ride out (`outs[0]`). */
  out: number;
  /** Every ride put out, in order: one at levels 1–2, two at level 3. */
  outs: number[];
  /** The count after each elimination, from the first count to the winning one. */
  counts: number[][];
  plurality: number;
  winner: number;
  first: number[];
  second: number[];
}

export const levelOf = (level: number): 1 | 2 | 3 => (level >= 3 ? 3 : level >= 2 ? 2 : 1);

/** A seeded round: a deal of the level's class, a ride trio, and the hand's order. */
export function makeRound(level: number, rng: Rng): Round {
  const lv = levelOf(level);
  if (lv === 3) return bigRound(rng);
  const deal = rng.pick(LEVEL_DEALS[lv]);
  const rides = rng.shuffle(RIDES.map((_, i) => i)).slice(0, CANDIDATES);
  const hand = rng.shuffle(ballotsOf(deal));
  const r = runoff(deal);
  return {
    level: lv,
    rides,
    hand,
    candidates: CANDIDATES,
    out: r.out,
    outs: [r.out],
    counts: [r.first, r.second],
    plurality: plurality(deal),
    winner: r.winner,
    first: r.first,
    second: r.second,
  };
}

/** Level 3: twelve villagers, four rides, a majority of seven. */
export const VOTERS_3 = 12;
export const MAJORITY_3 = Math.floor(VOTERS_3 / 2) + 1;
export const CANDIDATES_3 = 4;

/** Every ranking of `n` candidates (24 for four). */
export function perms(n: number): number[][] {
  if (n === 1) return [[0]];
  return perms(n - 1).flatMap((p) =>
    Array.from({ length: n }, (_, at) => [...p.slice(0, at), n - 1, ...p.slice(at)]),
  );
}
const PERMS_4 = perms(CANDIDATES_3);

/** First-choice counts of a hand among `n` candidates, with `out` put out. */
export function tally(hand: readonly Ballot[], n: number, out: readonly number[] = []): number[] {
  const piles = new Array<number>(n).fill(0);
  for (const b of hand) piles[choiceOf(b, out)]++;
  return piles;
}

/**
 * Level 3's count: put out the smallest pile until one ride holds a majority. Null when a step is unclear (a tie for the
 * smallest pile, an empty pile at the first count, or a tie at the end), so a dealt hand never needs a tie rule.
 */
export function runoffs(hand: readonly Ballot[], n: number): { outs: number[]; counts: number[][] } | null {
  const majority = Math.floor(hand.length / 2) + 1;
  const outs: number[] = [];
  const counts: number[][] = [];
  for (;;) {
    const c = tally(hand, n, outs);
    counts.push(c);
    const top = Math.max(...c);
    if (top >= majority) return unique(c, top) ? { outs, counts } : null;
    const standing = c.filter((_, i) => !outs.includes(i));
    if (outs.length === 0 && standing.some((v) => v === 0)) return null;
    const low = Math.min(...standing);
    if (standing.filter((v) => v === low).length !== 1) return null;
    outs.push(c.findIndex((v, i) => v === low && !outs.includes(i)));
  }
}

/** Ballots of the first ride out whose next choice is the second ride out: they move twice. */
export const twiceMoved = (hand: readonly Ballot[], outs: readonly number[]): number =>
  hand.filter((b) => b[0] === outs[0] && choiceOf(b, [outs[0]]) === outs[1]).length;

/**
 * A level 3 hand: twelve random rankings of four rides, kept when the count needs exactly two eliminations with a single
 * smallest pile at each, the first count's biggest pile is alone, and at least one ballot moves twice.
 */
export function bigHand(rng: Rng): Ballot[] {
  for (;;) {
    const hand = Array.from({ length: VOTERS_3 }, () => rng.pick(PERMS_4));
    const r = runoffs(hand, CANDIDATES_3);
    if (!r || r.outs.length !== 2) continue;
    if (!unique(r.counts[0], Math.max(...r.counts[0]))) continue;
    if (twiceMoved(hand, r.outs) === 0) continue;
    return hand;
  }
}

function bigRound(rng: Rng): Round {
  const hand = bigHand(rng);
  const rides = rng.shuffle(RIDES.map((_, i) => i)).slice(0, CANDIDATES_3);
  const r = runoffs(hand, CANDIDATES_3)!;
  const last = r.counts[r.counts.length - 1];
  return {
    level: 3,
    rides,
    hand,
    candidates: CANDIDATES_3,
    out: r.outs[0],
    outs: r.outs,
    counts: r.counts,
    plurality: argmax(r.counts[0]),
    winner: argmax(last),
    first: r.counts[0],
    second: last,
  };
}

/** The pile a ballot belongs in: its first choice before the run-off, its next choice still in after it. */
export const pileFor = (b: Ballot, out: number | null | readonly number[]): number =>
  choiceOf(b, out === null ? [] : typeof out === 'number' ? [out] : out);

/** The ballots that move at the run-off: those of the eliminated pile, by hand index. */
export const movers = (round: Round): number[] =>
  round.hand.flatMap((b, i) => (choiceOf(b) === round.out ? [i] : []));

/** The first-count pile the plurality question glows after a wrong tap. */
export const questionHint = (round: Round): number => round.plurality;

export const rideName = (round: Round, candidate: number): string => RIDES[round.rides[candidate]];

export function describeLevel(level: number): string {
  if (level >= 3)
    return 'Twelve ballots, four rides and two run-offs: some ballots move twice before one ride has seven';
  return level >= 2
    ? 'Sort the ballots, then say whether the most first choices found the ride most villagers can live with'
    : 'Sort nine ballots by first choice, then move the smallest pile on to its next choice';
}

/**
 * The one-step Undo: remembers the ballot moved last, within one sort. A count (the first or the run-off) clears it, so
 * Undo never reaches back across a count; undoing is never a miss and never a hint.
 */
export class LastMove {
  private at: number | null = null;
  record(i: number) {
    this.at = i;
  }
  clear() {
    this.at = null;
  }
  /** Takes the last ballot back out of its pile (in `placed`) and returns it, or null when there is nothing to undo. */
  undo(placed: (number | null)[]): number | null {
    const i = this.at;
    this.at = null;
    if (i === null || placed[i] === null) return null;
    placed[i] = null;
    return i;
  }
}

/** Arrow keys over the hand: 0 right, 1 down, 2 left, 3 up. The first arrow lands on the first ballot still in the hand. */
export function gridStep(
  placed: readonly (number | null)[],
  from: number | null,
  dir: number,
): number | null {
  const free = (i: number) => placed[i] === null;
  if (from === null || !free(from)) {
    const first = placed.findIndex((p) => p === null);
    return first < 0 ? null : first;
  }
  const dx = [1, 0, -1, 0][dir],
    dy = [0, 1, 0, -1][dir];
  let x = from % 3,
    y = Math.floor(from / 3);
  for (;;) {
    x += dx;
    y += dy;
    if (x < 0 || x > 2 || y < 0 || y * 3 + x >= placed.length) return from;
    if (free(y * 3 + x)) return y * 3 + x;
  }
}

export { countBallots };
