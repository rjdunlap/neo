import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CLUES,
  EITHERS,
  HUNDRED_CLUES,
  JAR,
  LEVELS,
  PEBBLE_R,
  clueById,
  clueLines,
  describeLevel,
  digitSum,
  drawBoard,
  fault,
  faultLine,
  fillShare,
  follow,
  fresh,
  hint,
  hintLine,
  holds,
  lastStanding,
  makeBoard,
  pile,
  pileTop,
  planFor,
  toggled,
  valid,
  allowedBy,
  type Board,
  type Marks,
} from './logic';
import { VOICE } from './voice';

const SEEDS = 5000;
const boards: (Board & { draws: number })[] = [];
for (let s = 1; s <= SEEDS; s++) boards.push(makeBoard(7, new Rng(s * 7919)));
const hundredIds = new Set(HUNDRED_CLUES.map((c) => c.id));

describe('Jar Clues level 7, Board to 100', () => {
  it('keeps the clue lists as they were and adds the 22 hundred clues apart', () => {
    expect(CLUES.length).toBe(59);
    expect(EITHERS.length).toBe(248);
    expect(HUNDRED_CLUES.length).toBe(22);
    expect(planFor(7).top).toBe(100);
    expect(planFor(7).close).toBe(8);
    for (const l of [1, 2, 3, 4, 5, 6]) expect(planFor(l).close).toBe(5);
  });

  it('draws a valid board within 200 draws, with five clues, a count of 6 to 99 and last numbers 2-3 and 15 apart', () => {
    for (const b of boards) {
      expect(b.draws).toBeLessThanOrEqual(200);
      expect(valid(b)).toBe(true);
      expect(b.level).toBe(7);
      expect(b.clues.length).toBe(5);
      expect(b.count).toBeGreaterThanOrEqual(6);
      expect(b.count).toBeLessThanOrEqual(99);
      const last = lastStanding(b);
      expect(last.length).toBeGreaterThanOrEqual(2);
      expect(last.length).toBeLessThanOrEqual(3);
      expect(last).toContain(b.count);
      for (let i = 1; i < last.length; i++) expect(last[i] - last[i - 1]).toBeGreaterThanOrEqual(15);
      expect(b.clues.every((c) => c.test(b.count))).toBe(true);
      expect(b.clues.some((c) => c.kind === 'either' || c.kind === 'picture')).toBe(false);
    }
  });

  it('is the same board for the same seed, and covers at least 80 counts', () => {
    for (const s of [1, 2, 3, 50, 999]) {
      const a = makeBoard(7, new Rng(s));
      const b = makeBoard(7, new Rng(s));
      expect(b.count).toBe(a.count);
      expect(b.clues.map((c) => c.id)).toEqual(a.clues.map((c) => c.id));
      expect(drawBoard(7, new Rng(s))?.count).toBe(drawBoard(7, new Rng(s))?.count);
    }
    expect(new Set(boards.map((b) => b.count)).size).toBeGreaterThanOrEqual(80);
  });

  it('uses the hundred clues on many boards, and never on levels 1 to 6', () => {
    const using = boards.filter((b) => b.clues.some((c) => hundredIds.has(c.id)));
    expect(using.length).toBeGreaterThan(SEEDS / 2);
    for (const level of [1, 2, 3, 4, 5, 6])
      for (let s = 0; s < 150; s++)
        expect(makeBoard(level, new Rng(s + 40)).clues.some((c) => hundredIds.has(c.id))).toBe(false);
  });

  it('counts 100 as digits 1, 0 and 0: sum 1, ruled out by both digit-order clues, and says so in a fault', () => {
    expect(digitSum(100)).toBe(1);
    expect(clueById('ones-bigger').test(100)).toBe(false);
    expect(clueById('tens-bigger').test(100)).toBe(false);
    expect(clueById('sum-13').test(100)).toBe(false);
    for (const c of HUNDRED_CLUES.filter((h) => h.kind === 'sum')) {
      const b: Board = { level: 7, count: 49, clues: [c] };
      const m = fresh(100)
        .map((_, i) => !c.test(i + 1))
        .map((x, i) => (i === 99 ? false : x));
      const f = fault(b, 1, m);
      expect(f?.n).toBe(100);
      expect(f?.kind).toBe('standing');
      expect(f?.words).toContain("100's digits are 1, 0 and 0, which add to 1");
    }
  });

  it('accepts any board that matches the clues so far, and a hint walk reaches it in at most ten hints', () => {
    const rng = new Rng(77);
    for (let i = 0; i < 200; i++) {
      const b = boards[i * 11];
      for (let shown = 1; shown <= b.clues.length; shown++) {
        const right = new Set(allowedBy(b.clues.slice(0, shown), 100));
        const exact: Marks = fresh(100).map((_, k) => !right.has(k + 1));
        expect(holds(b, shown, exact)).toBe(true);
        expect(fault(b, shown, exact)).toBeNull();
        expect(hint(b, shown, exact)).toBeNull();
        let m: Marks = fresh(100);
        for (let j = 0; j < 12; j++) m = toggled(m, rng.int(1, 100));
        let steps = 0;
        while (!holds(b, shown, m)) {
          const h = hint(b, shown, m)!;
          expect(h).not.toBeNull();
          expect(h.lit.length).toBeGreaterThan(0);
          const next = follow(b, shown, m, h);
          expect(next).not.toEqual(m);
          m = next;
          steps++;
          expect(steps).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it('stands the pile at count/100 of the jar and keeps the last numbers 30 units apart', () => {
    for (let i = 0; i < 300; i++) {
      const b = boards[i * 13];
      const top = pileTop(pile(b.count, new Rng(i + 1), 100));
      expect(Math.abs(top - (b.count / 100) * JAR.h)).toBeLessThanOrEqual(2 * PEBBLE_R);
      const last = lastStanding(b);
      for (const x of last)
        for (const y of last)
          if (x < y) expect((fillShare(y, 100) - fillShare(x, 100)) * JAR.h).toBeGreaterThanOrEqual(30);
    }
  });

  it('has a voice line for every clue, fault and hint a level 7 board can produce', () => {
    const used = new Set<string>([hintLine(null), 'jarclues7.page']);
    const rng = new Rng(9);
    for (const c of HUNDRED_CLUES) for (const l of clueLines(c)) used.add(l);
    for (let i = 0; i < 400; i++) {
      const b = boards[i * 7];
      for (const c of b.clues) for (const l of clueLines(c)) used.add(l);
      for (let k = 1; k <= b.clues.length; k++) {
        let m: Marks = fresh(100);
        for (let j = 0; j < 8; j++) m = toggled(m, rng.int(1, 100));
        const f = fault(b, k, m);
        if (f) used.add(faultLine(f));
        used.add(hintLine(hint(b, k, m)));
      }
    }
    expect([...used].filter((k) => !(k in VOICE))).toEqual([]);
    expect([...used].some((k) => k.startsWith('jarclues7.clue.'))).toBe(true);
  });

  it('describes level 7 and lists it last in the grown-up order', () => {
    expect(describeLevel(7)).toMatch(/^Board to 100/);
    expect(LEVELS.grownup!.max).toBe(7);
    expect(LEVELS.grownup!.order).toEqual([1, 2, 3, 4, 6, 7]);
  });

  it('leaves levels 1 to 6 as they were on main for fixed seeds', () => {
    const expected: [number, number, number, string][] = [
      [1, 11, 52, 'more-30,even,ends-2'],
      [1, 222, 26, 'more-5,fewer-30,ends-6'],
      [1, 3333, 42, 'fewer-55,more-40,ends-2'],
      [2, 11, 39, 'more-35,fewer-50,ones-bigger,ends-9'],
      [2, 222, 29, 'fewer-50,more-5,ones-bigger,sum-11'],
      [2, 3333, 7, 'ones-bigger,fewer-30,odd,sum-7'],
      [3, 11, 38, 'notmult-3,fewer-45,more-5,sum-11'],
      [3, 222, 17, 'odd,notmult-5,more-15,sum-8'],
      [3, 3333, 56, 'more-25,even,notmult-3,mult-7'],
      [4, 11, 15, 'either-more-15-by-5,fewer-40,odd,mult-3,sum-6'],
      [4, 222, 26, 'more-10,fewer-40,either-more-5-mult-6,notmult-3,sum-8'],
      [4, 3333, 26, 'either-fewer-55-mult-9,even,notmult-3,ones-bigger,sum-8'],
      [5, 11, 18, 'fewer-20,ends-8'],
      [5, 222, 11, 'fewer-20,ends-1'],
      [5, 3333, 12, 'more-10,ends-2'],
      [6, 11, 55, 'notmult-3,odd,jar-more,sum-10'],
      [6, 222, 14, 'notmult-3,jar-less,even,mult-7'],
      [6, 3333, 16, 'ones-bigger,notmult-3,jar-less,sum-7'],
    ];
    for (const [level, seed, count, ids] of expected) {
      const b = makeBoard(level, new Rng(seed));
      expect([b.count, b.clues.map((c) => c.id).join(',')], `level ${level} seed ${seed}`).toEqual([
        count,
        ids,
      ]);
    }
  });
});
