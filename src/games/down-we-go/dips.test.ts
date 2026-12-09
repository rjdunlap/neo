import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import {
  KNOTS,
  LOGBOOK,
  bounds,
  dip,
  dipsRound,
  fewestSure,
  freshCopy,
  halvingKnot,
  isLit,
  newDive,
  parOf,
  proven,
  type DipDive,
} from './dips';
import { LEVELS, LEVEL_NAMES } from './logic';

const starts = (): [string, DipDive][] => [
  ['dive 1', newDive(2, null, new Rng(1))],
  ...(Object.entries(LOGBOOK).map(([n, s]) => [`logbook ${n}`, newDive(4, s, new Rng(2))]) as [
    string,
    DipDive,
  ][]),
];

const clone = (d: DipDive): DipDive => ({ ...d, readings: [...d.readings] });

/** The most dips any plan of first dips starting `first` needs against the careful cove, playing optimally after. */
function worst(d: DipDive, rng: Rng): number {
  if (proven(d)) return 0;
  const { lo, hi } = bounds(d);
  let best = Infinity;
  for (let k = lo + 1; k <= hi; k++) best = Math.min(best, afterDip(d, k, rng));
  return best;
}
/** Dips to prove after dipping `k` first, with the cove's tie broken both ways (the worse counts). */
function afterDip(d: DipDive, k: number, rng: Rng): number {
  let most = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const c = clone(d);
    dip(c, k, new Rng(seed));
    most = Math.max(most, 1 + worst(c, rng));
  }
  return most;
}
/** Dips the halving plan takes. */
function halving(d: DipDive, rng: Rng): number {
  const c = clone(d);
  while (!proven(c)) {
    const { lo, hi } = bounds(c);
    dip(c, halvingKnot(lo, hi), rng);
  }
  return c.dips;
}

describe('Down We Go level 8, Fewest dips', () => {
  it('1. pins par: 3 on the open rope, 2 from every logbook start', () => {
    expect(fewestSure(0, 7)).toBe(3);
    const pars = starts().map(([n, d]) => [n, parOf(d), bounds(d)]);
    expect(pars).toEqual([
      ['dive 1', 3, { lo: 0, hi: 7 }],
      ['logbook A', 2, { lo: 4, hi: 7 }],
      ['logbook B', 2, { lo: 0, hi: 3 }],
      ['logbook C', 2, { lo: 5, hi: 7 }],
      ['logbook D', 2, { lo: 0, hi: 2 }],
    ]);
  });

  it('2. the cove is honest: answers agree with the open dials and light never rises with depth', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = new Rng(seed);
      for (const [, s] of starts()) {
        const d = freshCopy(s);
        while (!proven(d)) dip(d, rng.int(1, KNOTS - 2), rng);
        const open = d.readings.map((r, k) => [k, r] as const).filter(([, r]) => r !== null) as [
          number,
          number,
        ][];
        for (let i = 1; i < open.length; i++) expect(open[i][1]).toBeLessThanOrEqual(open[i - 1][1]);
        const { lo } = bounds(d);
        for (const [k, r] of open) {
          expect([8, 4, 2, 1, 0]).toContain(r);
          expect(r >= d.need).toBe(k <= lo);
        }
      }
    }
  });

  it('3. par is exact: no plan beats it against the cove, and halving meets it', () => {
    for (const [, d] of starts()) {
      expect(worst(clone(d), new Rng(9))).toBe(parOf(d));
      for (let seed = 1; seed <= 20; seed++) expect(halving(d, new Rng(seed))).toBe(parOf(d));
    }
  });

  it('4. the middle trap: only the table’s first dips keep par', () => {
    const keep = (d: DipDive) => {
      const { lo, hi } = bounds(d);
      const out: number[] = [];
      for (let k = lo + 1; k <= hi; k++) if (afterDip(d, k, new Rng(3)) <= parOf(d)) out.push(k);
      return out;
    };
    expect(starts().map(([n, d]) => [n, keep(d)])).toEqual([
      ['dive 1', [4]],
      ['logbook A', [6]],
      ['logbook B', [2]],
      ['logbook C', [6, 7]],
      ['logbook D', [1, 2]],
    ]);
  });

  it('5. a round is three dives: a plain one, then one of A/C and one of B/D; needs 2 and 4; seeded', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = dipsRound(new Rng(seed));
      expect(r).toHaveLength(3);
      expect(r[0].logbook).toBeNull();
      const lits = r.slice(1).map((d) => isLit(d, d.logbook!));
      expect(lits.sort()).toEqual([false, true]);
      for (const d of r.slice(1)) {
        const s = Object.values(LOGBOOK).find((x) => x.knot === d.logbook && x.lit === isLit(d, d.logbook!));
        expect(s).toBeDefined();
      }
      expect(new Set(r.map((d) => d.need))).toEqual(new Set([2, 4]));
      expect(r.map(parOf)).toEqual([3, 2, 2]);
      expect(dipsRound(new Rng(seed))).toEqual(r);
    }
  });

  it('6. dips: re-opening is free, a shut dial outside the unknown knots still costs one with a forced answer', () => {
    const d = newDive(2, LOGBOOK.A, new Rng(4));
    expect(dip(d, 4, new Rng(1))).toBe(false);
    expect(d.dips).toBe(0);
    expect(dip(d, 2, new Rng(1))).toBe(true);
    expect(d.dips).toBe(1);
    expect(isLit(d, 2)).toBe(true);
    expect(dip(d, 6, new Rng(1))).toBe(true);
    const { lo, hi } = bounds(d);
    // Halving from A: 6 splits 5..7 so lit leaves {6, 7} and dark leaves {4, 5}; the cove keeps two.
    expect(hi - lo + 1).toBe(2);
    expect(proven(d)).toBe(false);
    dip(d, halvingKnot(lo, hi), new Rng(1));
    expect(proven(d)).toBe(true);
    expect(d.dips).toBe(3);
  });

  it('7–8. the hint knot is the middle of the unknown knots and dipping it keeps par', () => {
    expect(halvingKnot(0, 7)).toBe(4);
    expect(halvingKnot(4, 7)).toBe(6);
    expect(halvingKnot(0, 3)).toBe(2);
    expect(halvingKnot(5, 7)).toBe(7);
    expect(halvingKnot(0, 2)).toBe(2);
    for (const [, d] of starts()) {
      const { lo, hi } = bounds(d);
      expect(afterDip(d, halvingKnot(lo, hi), new Rng(5))).toBe(parOf(d));
    }
  });

  it('9. leaves the child ladders alone and gives grown-ups 2 then 8', () => {
    expect(rangeFor(LEVELS, 'prek')).toEqual({ min: 1, max: 5, order: [1, 2, 5] });
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 2, max: 7, order: [2, 5, 3, 7, 4, 6] });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 2, max: 8, order: [2, 8] });
    expect(LEVEL_NAMES[8]).toMatch(/^Fewest dips/);
  });
});
