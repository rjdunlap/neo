import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import {
  CASES,
  check,
  drops,
  finished,
  hintFor,
  LEVELS,
  matches,
  par,
  pickCase,
  pour,
  room,
  smallestAddition,
  totals,
  undo,
  vatMatches,
  type Case,
  type Pours,
} from './logic';
import { VOICE } from './voice';

const ALL = [...CASES[1], ...CASES[2]];
const letters = (s: string) => [...s].map((ch) => ch.charCodeAt(0) - 65);

/** Pour the jars named by letters in order, failing if any is refused. */
function pourAll(c: Case, word: string): Pours {
  let p: Pours = [];
  for (const j of letters(word)) {
    const r = pour(c, p, j);
    if (r.kind !== 'poured') throw new Error(`${word}: ${r.kind}`);
    p = r.pours;
  }
  return p;
}

/** Every legal pour history: every order of every set of jars that fits. */
function histories(c: Case): Pours[] {
  const out: Pours[] = [];
  const walk = (p: Pours) => {
    out.push(p);
    for (let j = 0; j < c.jars.length; j++) {
      const r = pour(c, p, j);
      if (r.kind === 'poured') walk(r.pours);
    }
  };
  walk([]);
  return out;
}

/** Follow the glow from a history until it says Check; returns the steps taken, or -1 if it never does. */
function followHints(c: Case, start: Pours): number {
  let p = start;
  for (let step = 0; step < 20; step++) {
    const h = hintFor(c, p);
    if (h.kind === 'check') return finished(c, p) ? step : -1;
    if (h.kind === 'undo') p = undo(p);
    else {
      const r = pour(c, p, h.jar);
      if (r.kind !== 'poured') return -1;
      p = r.pours;
    }
  }
  return -1;
}

describe('Mixing Room ladder', () => {
  it('is grown-up levels 1 to 3', () => {
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 1, max: 3 });
  });

  it('has the authored cases: four jars and two paints at level 1, six jars and three paints with a limit at levels 2 and 3', () => {
    for (const c of CASES[1]) {
      expect(c.jars).toHaveLength(4);
      expect(c.pots).toHaveLength(2);
      expect(c.limited).toBe(false);
      expect(c.order).toBeUndefined();
      expect(c.capacity).toBe(c.jars.flat().reduce((a, b) => a + b, 0));
    }
    for (const c of CASES[2]) {
      expect(c.jars).toHaveLength(6);
      expect(c.pots).toHaveLength(3);
      expect(c.limited).toBe(true);
      expect(c.order).toBeUndefined();
    }
    expect(CASES[2].map((c) => c.capacity)).toEqual([8, 10]);
    for (const c of CASES[3]) {
      expect(c.jars).toHaveLength(6);
      expect(c.pots).toHaveLength(3);
      expect(c.limited).toBe(true);
      expect(c.order).toBe(12);
      expect(c.capacity).toBe(12);
    }
    expect(CASES[3].map((c) => c.name)).toEqual(['peach', 'mint']);
  });

  it('chooses a seeded case, the same for the same seed, and both cases over seeds', () => {
    for (const level of [1, 2]) {
      expect(pickCase(level, new Rng(5))).toBe(pickCase(level, new Rng(5)));
      const seen = new Set(Array.from({ length: 30 }, (_, s) => pickCase(level, new Rng(s)).name));
      expect(seen.size).toBe(2);
    }
    expect(pickCase(3, new Rng(5))).toBe(pickCase(3, new Rng(5)));
    const seen3 = new Set(Array.from({ length: 500 }, (_, s) => pickCase(3, new Rng(s)).name));
    expect(seen3).toEqual(new Set(['peach', 'mint']));
  });
});

describe('Mixing Room exact check', () => {
  it('compares whole-number proportions, not amounts or swatches', () => {
    expect(matches([1, 2], [3, 6])).toBe(true);
    expect(matches([1, 2], [2, 4])).toBe(true);
    expect(matches([1, 2], [2, 3])).toBe(false);
    expect(matches([1, 2], [0, 0])).toBe(false);
    expect(matches([1, 1, 2], [2, 2, 4])).toBe(true);
    expect(matches([1, 1, 2], [2, 2, 3])).toBe(false);
  });

  it('accepts both authored pairs at level 1 and every jar together too', () => {
    const [orange, pink] = CASES[1];
    expect(totals(orange, pourAll(orange, 'AB'))).toEqual([3, 6]);
    expect(totals(orange, pourAll(orange, 'CD'))).toEqual([2, 4]);
    expect(totals(pink, pourAll(pink, 'AB'))).toEqual([6, 3]);
    expect(totals(pink, pourAll(pink, 'CD'))).toEqual([4, 2]);
    for (const c of CASES[1]) {
      expect(vatMatches(c, pourAll(c, 'ABCD'))).toBe(true);
      expect(check(c, pourAll(c, 'ABCD'))).toEqual({ kind: 'match' });
    }
  });

  it('accepts both two-jar and three-jar finishes at level 2', () => {
    for (const c of CASES[2]) {
      expect(vatMatches(c, pourAll(c, 'AB'))).toBe(true);
      expect(vatMatches(c, pourAll(c, 'CDE'))).toBe(true);
      expect(vatMatches(c, pourAll(c, 'ECD'))).toBe(true);
    }
  });

  it('gives every case a par of two', () => {
    for (const c of ALL) expect(par(c)).toBe(2);
    expect(smallestAddition(CASES[1][0], [])).toEqual([0, 1]);
  });

  it('is order independent: any order of a matching set gives the same totals', () => {
    for (const c of ALL)
      for (const p of histories(c)) {
        const sorted = [...p].sort();
        expect(totals(c, p)).toEqual(totals(c, sorted));
      }
  });
});

describe('Mixing Room pours', () => {
  it('refuses the matching F + D at level 2 because it overflows, leaving the vat alone', () => {
    for (const c of CASES[2]) {
      const p = pourAll(c, 'F');
      const counts = totals(c, [...p, 3]);
      expect(matches(c.target, counts)).toBe(true);
      expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(c.capacity);
      const r = pour(c, p, 3);
      expect(r.kind).toBe('full');
      if (r.kind === 'full') expect(r.needs).toBeGreaterThan(r.left);
      expect(p).toEqual([5]);
    }
  });

  it('leaves the vat alone for a spent jar and an Undo on an empty vat', () => {
    const c = CASES[1][0];
    const p = pourAll(c, 'A');
    expect(pour(c, p, 0)).toEqual({ kind: 'spent' });
    expect(undo([])).toEqual([]);
  });

  it('Undo returns the last jar and its amounts; Empty returns everything', () => {
    const c = CASES[2][0];
    const p = pourAll(c, 'CDE');
    expect(undo(p)).toEqual(letters('CD'));
    expect(totals(c, undo(p))).toEqual([1, 2, 1]);
    expect(drops(c, [])).toBe(0);
  });

  it('never overflows at level 1', () => {
    for (const c of CASES[1]) expect(histories(c).some((p) => p.length === 4)).toBe(true);
  });
});

describe('Mixing Room Check and help', () => {
  it('an empty Check is no attempt', () => {
    for (const c of ALL) expect(check(c, [])).toEqual({ kind: 'empty' });
  });

  it('names a paint with too big a share, or one short', () => {
    const orange = CASES[1][0];
    expect(check(orange, pourAll(orange, 'A'))).toEqual({ kind: 'miss', paint: 0, more: true, stuck: false });
    const pink = CASES[1][1];
    expect(check(pink, pourAll(pink, 'A'))).toMatchObject({ kind: 'miss', paint: 1, more: true });
  });

  it('says Undo from a stranded vat: F with nothing that fits and matches', () => {
    for (const c of CASES[2]) {
      const p = pourAll(c, 'F');
      expect(smallestAddition(c, p)).toBeNull();
      expect(hintFor(c, p)).toEqual({ kind: 'undo' });
      expect(check(c, p)).toMatchObject({ kind: 'miss', stuck: true });
    }
  });

  it('cues Check on a matching vat and the first letter of the smallest addition otherwise', () => {
    const c = CASES[1][0];
    expect(hintFor(c, [])).toEqual({ kind: 'pour', jar: 0 });
    expect(hintFor(c, pourAll(c, 'AB'))).toEqual({ kind: 'check' });
    expect(hintFor(c, pourAll(c, 'C'))).toEqual({ kind: 'pour', jar: 3 });
  });

  it('following the glow reaches a match from every legal pour history', () => {
    for (const c of ALL) {
      const all = histories(c);
      expect(all.length).toBeGreaterThan(10);
      for (const p of all) expect(followHints(c, p), `${c.name} ${p.join('')}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('a hint never asks to pour a jar that would be refused', () => {
    for (const c of ALL)
      for (const p of histories(c)) {
        const h = hintFor(c, p);
        if (h.kind === 'pour') expect(pour(c, p, h.jar).kind).toBe('poured');
        if (h.kind === 'undo') expect(p.length).toBeGreaterThan(0);
      }
  });
});

describe('Mixing Room level 3: Fill the order', () => {
  const specs = [
    {
      c: CASES[3][0],
      finishing: ['AEF', 'CDEF'],
      short: ['F', 'AE', 'CDE'],
      fullWrong: ['ACD', 'ACE', 'ADF'],
      neverNeeded: 1,
    },
    {
      c: CASES[3][1],
      finishing: ['ACD', 'BCDF'],
      short: ['C', 'AD', 'BDF'],
      fullWrong: ['ADE', 'ABF', 'BDEF'],
      neverNeeded: 4,
    },
  ];

  const word = (mask: number) =>
    [0, 1, 2, 3, 4, 5]
      .filter((j) => mask & (1 << j))
      .map((j) => String.fromCharCode(65 + j))
      .join('');

  it('has par 3 and exactly the documented finishing, short-match and full-wrong subsets', () => {
    for (const { c, finishing, short, fullWrong, neverNeeded } of specs) {
      expect(par(c)).toBe(3);
      const foundFinish: string[] = [];
      const foundShort: string[] = [];
      for (let mask = 1; mask < 64; mask++) {
        const w = word(mask);
        const set = letters(w);
        const total = drops(c, set);
        const match = vatMatches(c, set);
        if (match && total === c.order) {
          foundFinish.push(w);
          expect(finished(c, set), w).toBe(true);
          expect(check(c, set), w).toEqual({ kind: 'match' });
          expect(hintFor(c, set), w).toEqual({ kind: 'check' });
          expect(set.includes(neverNeeded), `${w} should not use never-needed`).toBe(false);
        } else if (match && total < c.order!) {
          foundShort.push(w);
          expect(finished(c, set), w).toBe(false);
          const v = check(c, set);
          expect(v, w).toEqual({ kind: 'short', drops: total, order: 12, stuck: false });
          expect(hintFor(c, set).kind, w).toBe('pour');
        } else if (total === c.order && !match) {
          expect(finished(c, set), w).toBe(false);
          expect(check(c, set), w).toMatchObject({ kind: 'miss', stuck: true });
        }
      }
      expect(foundFinish.sort()).toEqual([...finishing].sort());
      expect(foundShort.sort()).toEqual([...short].sort());
      for (const w of fullWrong) {
        const set = letters(w);
        expect(drops(c, set), w).toBe(12);
        expect(vatMatches(c, set), w).toBe(false);
        expect(check(c, set), w).toMatchObject({ kind: 'miss', stuck: true });
      }
    }
  });

  it('strands the vat on a first pour of the never-needed jar so hintFor says Undo', () => {
    for (const { c, neverNeeded } of specs) {
      const p = [neverNeeded];
      expect(smallestAddition(c, p)).toBeNull();
      expect(hintFor(c, p)).toEqual({ kind: 'undo' });
      expect(check(c, p)).toMatchObject({ kind: 'miss', stuck: true });
    }
  });

  it('refuses overflow without changing the vat and accepts finishing sets in any order', () => {
    for (const { c, finishing, neverNeeded } of specs) {
      const base = pourAll(c, 'AF');
      const left = room(c, base);
      const tooBig = c.jars.findIndex((j, idx) => !base.includes(idx) && j.reduce((a, b) => a + b, 0) > left);
      expect(tooBig).toBeGreaterThanOrEqual(0);
      const r = pour(c, base, tooBig);
      expect(r.kind).toBe('full');
      if (r.kind === 'full') expect(r.needs).toBeGreaterThan(r.left);
      expect(base).toEqual(letters('AF'));
      expect(neverNeeded).toBeGreaterThanOrEqual(0);

      for (const w of finishing) {
        const rev = [...w].reverse().join('');
        expect(finished(c, pourAll(c, rev))).toBe(true);
        expect(check(c, pourAll(c, rev))).toEqual({ kind: 'match' });
      }
    }
  });

  it('following the glow reaches a finished vat from every legal pour history and never cues Check on a short match', () => {
    for (const c of CASES[3]) {
      const all = histories(c);
      expect(all.length).toBeGreaterThan(50);
      for (const p of all) {
        if (vatMatches(c, p) && drops(c, p) < c.order!) {
          expect(hintFor(c, p).kind, `${c.name} ${p.join('')}`).not.toBe('check');
        }
        expect(followHints(c, p), `${c.name} ${p.join('')}`).toBeGreaterThanOrEqual(0);
        const h = hintFor(c, p);
        if (h.kind === 'pour') expect(pour(c, p, h.jar).kind).toBe('poured');
        if (h.kind === 'undo') expect(p.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('Mixing Room voice', () => {
  it('names every line under its own prefix', () => {
    for (const key of Object.keys(VOICE)) expect(key.startsWith('mixing-room.')).toBe(true);
  });
});
