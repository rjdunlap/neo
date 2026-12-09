import type { Rng } from '../../engine/random';

/**
 * Down We Go level 8, Fewest dips (docs/definitions/down-we-go-fewest-dips.md): a grown-up dive on a nine-knot rope where every
 * dial she opens is one dip. The careful cove answers each dip as unhelpfully as the open dials allow, so halving the knots
 * still unknown is the only plan sure to reach the fewest. Readings are drawn when a dial opens, never up front.
 */
export const KNOTS = 9;
const LIT = [8, 4, 2];
const DARK = [2, 1, 0];

/** One dive: the sprout's need and each knot's open reading (null while its dial is shut). */
export interface DipDive {
  need: number;
  readings: (number | null)[];
  /** The knot opened from the logbook before she starts, or null on the round's first dive. */
  logbook: number | null;
  dips: number;
}

export const isLit = (d: DipDive, k: number): boolean => (d.readings[k] ?? -1) >= d.need;

/** Where the deepest ledge can still be: `lo` is the deepest open lit dial, `hi` the knot above the shallowest open dark one. */
export function bounds(d: DipDive): { lo: number; hi: number } {
  let lo = 0;
  let hi = KNOTS - 2;
  d.readings.forEach((r, k) => {
    if (r === null) return;
    if (r >= d.need) lo = Math.max(lo, k);
    else hi = Math.min(hi, k - 1);
  });
  return { lo, hi };
}

export const proven = (d: DipDive): boolean => {
  const { lo, hi } = bounds(d);
  return lo === hi;
};

/** The fewest dips always sure to prove the ledge among `hi - lo + 1` possible ledges. */
export const fewestSure = (lo: number, hi: number): number => Math.ceil(Math.log2(hi - lo + 1));

/** The careful cove's answer at an unknown knot `lo < k ≤ hi`: whichever side leaves more possible ledges, `rng` on a tie. */
export function answerDip(lo: number, hi: number, k: number, rng: Rng): boolean {
  const ifLit = hi - k + 1;
  const ifDark = k - lo;
  return ifLit === ifDark ? rng.chance(0.5) : ifLit > ifDark;
}

/** A shown reading: lit at least `need`, dark below it, never brighter than the open dial above or dimmer than the one below. */
export function readingFor(lit: boolean, need: number, above: number, below: number, rng: Rng): number {
  const ok = (lit ? LIT : DARK).filter((v) => (lit ? v >= need : v < need) && v <= above && v >= below);
  return ok.length ? rng.pick(ok) : above;
}

function neighbours(d: DipDive, k: number): { above: number; below: number } {
  let above = 8;
  let below = 0;
  for (let j = k - 1; j >= 0; j--)
    if (d.readings[j] !== null) {
      above = d.readings[j]!;
      break;
    }
  for (let j = k + 1; j < KNOTS; j++)
    if (d.readings[j] !== null) {
      below = d.readings[j]!;
      break;
    }
  return { above, below };
}

/**
 * Opens knot `k`'s dial: one dip if it was shut (true), free if already open (false). Inside the unknown range the cove chooses;
 * a shut dial outside it is still a dip, its answer forced by the open dials.
 */
export function dip(d: DipDive, k: number, rng: Rng): boolean {
  if (d.readings[k] !== null) return false;
  const { lo, hi } = bounds(d);
  const lit = k <= lo ? true : k > hi ? false : answerDip(lo, hi, k, rng);
  const { above, below } = neighbours(d, k);
  d.readings[k] = readingFor(lit, d.need, above, below, rng);
  d.dips++;
  return true;
}

/** The middle of the knots still unknown (`lo + 1 … hi`), the higher on a tie: the dip that keeps par. */
export const halvingKnot = (lo: number, hi: number): number => lo + 1 + Math.floor((hi - lo) / 2);

/** The four logbook starts: one dial measured yesterday, each leaving a fewest sure of 2. A and C are lit, B and D dark. */
export const LOGBOOK: Record<'A' | 'B' | 'C' | 'D', { knot: number; lit: boolean }> = {
  A: { knot: 4, lit: true },
  B: { knot: 4, lit: false },
  C: { knot: 5, lit: true },
  D: { knot: 3, lit: false },
};

/** A fresh dive: top 8 and floor 0 open, and the logbook dial if any (its reading drawn once, so Start again keeps it). */
export function newDive(need: number, logbook: { knot: number; lit: boolean } | null, rng: Rng): DipDive {
  const readings: (number | null)[] = Array.from({ length: KNOTS }, () => null);
  readings[0] = 8;
  readings[KNOTS - 1] = 0;
  const d: DipDive = { need, readings, logbook: logbook?.knot ?? null, dips: 0 };
  if (logbook) d.readings[logbook.knot] = readingFor(logbook.lit, need, 8, 0, rng);
  return d;
}

/** A copy of a dive's start, for Start again. */
export const freshCopy = (d: DipDive): DipDive => ({
  need: d.need,
  readings: d.readings.map((r, k) => (k === 0 || k === KNOTS - 1 || k === d.logbook ? r : null)),
  logbook: d.logbook,
  dips: 0,
});

/** A round: three dives, the first plain, then one start from A or C and one from B or D in a seeded order; needs 2 and 4 both. */
export function dipsRound(rng: Rng): DipDive[] {
  const needs = rng.shuffle([2, 4, rng.pick([2, 4])]);
  const starts = rng.shuffle([
    LOGBOOK[rng.pick(['A', 'C'] as const)],
    LOGBOOK[rng.pick(['B', 'D'] as const)],
  ]);
  return [newDive(needs[0], null, rng), newDive(needs[1], starts[0], rng), newDive(needs[2], starts[1], rng)];
}

/** What the dive's start allows: the fewest sure before any dip. */
export const parOf = (d: DipDive): number => {
  const s = freshCopy(d);
  const { lo, hi } = bounds(s);
  return fewestSure(lo, hi);
};
