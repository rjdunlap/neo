import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  JAR,
  PEBBLE_R,
  allowedBy,
  botGuess,
  describeLevel,
  fault,
  fillShare,
  follow,
  fresh,
  hint,
  holds,
  lastStanding,
  makeBoard,
  numbersOf,
  numbersTo,
  pile,
  pileTop,
  planFor,
  rowOf,
  sweepRun,
  tenLineAt,
  toggled,
  valid,
  type Board,
  type Marks,
} from './logic';

const L = 5;
const SEEDS = 400;
const boards = (n = SEEDS, from = 7000) =>
  Array.from({ length: n }, (_, s) => makeBoard(L, new Rng(from + s)));
const gaps = (ns: number[]) => ns.slice(1).map((n, i) => n - ns[i]);
const ids = (b: Board) => b.clues.map((c) => c.id);
const key = (b: Board) => `${b.count}|${ids(b).join(',')}`;

const clueTable = new Set<string>([
  ...[5, 10, 15, 20, 25].map((a) => `more-${a}`),
  ...[10, 15, 20, 25].map((a) => `fewer-${a}`),
  'odd',
  'even',
  'by-5',
  'by-10',
  ...Array.from({ length: 10 }, (_, d) => `ends-${d}`),
]);

describe('level 5 plan', () => {
  it('has the Thirty pebbles plan', () => {
    const p = planFor(L);
    expect(p).toMatchObject({
      top: 30,
      across: 5,
      clues: 2,
      cut: 4,
      gap: 10,
      tenLine: true,
      name: 'Thirty pebbles',
    });
    expect([...p.kinds].sort()).toEqual(['by', 'ends', 'parity', 'range']);
    expect(describeLevel(L)).toContain('Thirty pebbles');
    expect(numbersOf({ level: L })).toEqual(numbersTo(30));
  });
});

describe('level 5 generator', () => {
  it('makes a valid board within 200 draws for every sampled seed', () => {
    for (const b of boards()) {
      expect(b.draws).toBeGreaterThanOrEqual(1);
      expect(b.draws).toBeLessThanOrEqual(200);
      expect(valid(b)).toBe(true);
      expect(b.level).toBe(L);
      expect(b.clues).toHaveLength(2);
    }
  });

  it('is deterministic per seed', () => {
    for (let s = 0; s < 50; s++) {
      const a = makeBoard(L, new Rng(s));
      const b = makeBoard(L, new Rng(s));
      expect(key(a)).toBe(key(b));
      expect(a.draws).toBe(b.draws);
    }
  });

  it('keeps the count among the last two or three, gap >= 10, and each clue cuts >= 4', () => {
    for (const b of boards()) {
      const last = lastStanding(b);
      expect([2, 3]).toContain(last.length);
      expect(last).toContain(b.count);
      expect(b.count).toBeGreaterThanOrEqual(6);
      expect(b.count).toBeLessThanOrEqual(30);
      for (const g of gaps(last)) expect(g).toBeGreaterThanOrEqual(10);
      const first = allowedBy(b.clues.slice(0, 1), 30);
      expect(first.length).toBeGreaterThan(3);
      expect(30 - first.length).toBeGreaterThanOrEqual(4);
      expect(first.length - last.length).toBeGreaterThanOrEqual(4);
      for (const c of b.clues) expect(c.test(b.count)).toBe(true);
    }
  });

  it('uses only the four kinds, the table ids, and no repeated or doubled range clue', () => {
    for (const b of boards()) {
      for (const c of b.clues) {
        expect(['range', 'parity', 'by', 'ends']).toContain(c.kind);
        expect(clueTable.has(c.id)).toBe(true);
      }
      expect(new Set(ids(b)).size).toBe(2);
      expect(b.clues.filter((c) => c.side === 'more').length).toBeLessThanOrEqual(1);
      expect(b.clues.filter((c) => c.side === 'fewer').length).toBeLessThanOrEqual(1);
    }
  });

  it('reaches at least 120 distinct boards and all 25 counts over 5,000 seeds', () => {
    const seen = new Set<string>();
    const counts = new Set<number>();
    const used = new Set<string>();
    for (let s = 0; s < 5000; s++) {
      const b = makeBoard(L, new Rng(s));
      seen.add(key(b));
      counts.add(b.count);
      ids(b).forEach((i) => used.add(i));
    }
    expect(seen.size).toBeGreaterThanOrEqual(120);
    expect([...counts].sort((a, b) => a - b)).toEqual(numbersTo(30).slice(5));
    expect(counts.size).toBe(25);
    for (const i of used) expect(clueTable.has(i)).toBe(true);
  });
});

describe('level 5 rows of five', () => {
  it('rowOf groups 1-5, 6-10 ... 26-30', () => {
    expect(rowOf(1, 5)).toBe(0);
    expect(rowOf(5, 5)).toBe(0);
    expect(rowOf(6, 5)).toBe(1);
    expect(rowOf(30, 5)).toBe(5);
    expect(
      numbersTo(30)
        .map((n) => rowOf(n, 5))
        .filter((r, i, a) => a.indexOf(r) === i),
    ).toHaveLength(6);
  });

  it('a sweep never crosses a row of five and only covers wrong numbers at its ends', () => {
    for (const b of boards(120)) {
      for (const shown of [1, 2]) {
        let m: Marks = fresh(30);
        // Start from fresh, and from a board with some random marks.
        const rng = new Rng(b.count * 31 + shown);
        const variants = [m, m.map(() => rng.chance(0.4))];
        for (m of variants) {
          const run = sweepRun(b, shown, m);
          if (holds(b, shown, m)) {
            expect(run).toBeNull();
            continue;
          }
          expect(run).not.toBeNull();
          const r = run!;
          expect(new Set(r.map((n) => rowOf(n, 5))).size).toBe(1);
          expect(r.length).toBeLessThanOrEqual(5);
          r.forEach((n, i) => i && expect(n).toBe(r[i - 1] + 1));
          expect(r[0]).toBe(
            numbersTo(30).find(
              (n) => !holds(b, shown, m) && allowedBy(b.clues.slice(0, shown), 30).includes(n) === m[n - 1],
            ),
          );
        }
      }
    }
  });
});

describe('level 5 hints', () => {
  it('light only numbers in one row of five, all of them wrong', () => {
    for (const b of boards(150)) {
      for (const shown of [1, 2]) {
        const m = fresh(30);
        const h = hint(b, shown, m)!;
        expect(h).not.toBeNull();
        expect(h.lit.length).toBeGreaterThan(0);
        expect(h.lit.length).toBeLessThanOrEqual(5);
        expect(new Set(h.lit.map((n) => rowOf(n, 5)))).toEqual(new Set([h.row]));
        const ok = allowedBy(b.clues.slice(0, shown), 30);
        for (const n of h.lit) expect(ok.includes(n)).toBe(m[n - 1]);
      }
    }
  });

  it('following hints reaches a holding board in at most six hints, from fresh and from a mess', () => {
    for (const b of boards(150)) {
      for (const shown of [1, 2]) {
        const rng = new Rng(b.count * 7 + shown);
        for (const start of [fresh(30), fresh(30).map(() => rng.chance(0.5))]) {
          let m: Marks = start;
          let steps = 0;
          while (!holds(b, shown, m)) {
            const h = hint(b, shown, m)!;
            const before = m;
            m = follow(b, shown, m, h);
            expect(m).not.toEqual(before);
            expect(++steps).toBeLessThanOrEqual(6);
          }
          expect(hint(b, shown, m)).toBeNull();
          expect(fault(b, shown, m)).toBeNull();
        }
      }
    }
  });

  it('keeps hard-digit and number-theory words out of every fault and hint', () => {
    const banned = /digits add|tens digit|multiple|prime|square|exactly one/i;
    for (const b of boards(150)) {
      for (const shown of [1, 2]) {
        const rng = new Rng(b.count * 13 + shown);
        const marks = [
          fresh(30),
          fresh(30).map(() => rng.chance(0.5)),
          numbersTo(30).reduce<Marks>((m, n) => toggled(m, n, n % 2 === 0), fresh(30)),
        ];
        for (const m of marks) {
          const f = fault(b, shown, m);
          const h = hint(b, shown, m);
          if (f) expect(f.words).not.toMatch(banned);
          if (h) expect(h.words).not.toMatch(banned);
        }
      }
      for (const c of b.clues) expect(c.words).not.toMatch(banned);
    }
  });
});

describe('level 5 jar and ghost finger', () => {
  it('pile with brim 30 stands at the count share of the jar, near the top', () => {
    for (let count = 6; count <= 30; count++) {
      for (let s = 0; s < 10; s++) {
        const top = pileTop(pile(count, new Rng(s * 100 + count), 30));
        expect(Math.abs(top - fillShare(count, 30) * JAR.h)).toBeLessThanOrEqual(2 * PEBBLE_R);
      }
    }
    expect(fillShare(30, 30)).toBe(1);
    expect(fillShare(15, 30)).toBe(0.5);
  });

  it('ten line sits a third of the way up the jar', () => {
    expect(tenLineAt(30)).toBeCloseTo(JAR.h / 3, 9);
    expect(tenLineAt()).toBeCloseTo(JAR.h / 6, 9);
  });

  it('the ghost finger guesses 15', () => {
    expect(botGuess(5)).toBe(15);
    expect(botGuess(1)).toBe(30);
  });
});
