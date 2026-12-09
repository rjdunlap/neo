import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  HALF,
  JAR,
  PICTURES,
  clueById,
  clueLine,
  allowedBy,
  drawBoard,
  fault,
  faultLine,
  follow,
  fresh,
  hint,
  holds,
  lastStanding,
  makeBoard,
  pile,
  planFor,
  readingOf,
  valid,
  type Board,
} from './logic';

const plan = planFor(6);
const boards = (n = 200, from = 3000) => Array.from({ length: n }, (_, s) => makeBoard(6, new Rng(from + s)));
/** The numbers the first `k` clues allow, as a marked board. */
const rightMarks = (b: Board, k: number) => {
  const ok = new Set(allowedBy(b.clues.slice(0, k)));
  return Array.from({ length: 60 }, (_, i) => !ok.has(i + 1));
};
const pictureAt = (b: Board) => b.clues.findIndex((c) => c.kind === 'picture');

describe('Jar Clues level 6, Half full?', () => {
  it('draws a valid board within 200 draws, with one picture clue and no range clue', () => {
    for (const b of boards()) {
      expect(valid(b)).toBe(true);
      expect(b.draws).toBeLessThanOrEqual(200);
      expect(b.clues.filter((c) => c.kind === 'picture')).toHaveLength(1);
      expect(b.clues.some((c) => c.kind === 'range')).toBe(false);
      expect(b.clues.every((c) => c.test(b.count))).toBe(true);
    }
  });

  it('keeps the count in 6–22 or 38–60 and the last numbers in its half, 9 or more apart', () => {
    for (const b of boards()) {
      expect((b.count >= 6 && b.count <= 22) || (b.count >= 38 && b.count <= 60)).toBe(true);
      const left = lastStanding(b);
      expect(left).toContain(b.count);
      for (const n of left) expect(n > HALF).toBe(b.count > HALF);
      for (let i = 1; i < left.length; i++) expect(left[i] - left[i - 1]).toBeGreaterThanOrEqual(9);
    }
  });

  it('reaches at least 30 of the 40 allowed counts over 5,000 seeds, and is deterministic', () => {
    const seen = new Set<number>();
    for (let s = 0; s < 5000; s++) {
      const b = drawBoard(6, new Rng(s));
      if (b) seen.add(b.count);
    }
    expect(plan.counts).toHaveLength(40);
    expect(seen.size).toBeGreaterThanOrEqual(30);
    for (const c of seen) expect(plan.counts).toContain(c);
    const a = makeBoard(6, new Rng(77));
    const b = makeBoard(6, new Rng(77));
    expect(b.clues.map((c) => c.id)).toEqual(a.clues.map((c) => c.id));
    expect(b.count).toBe(a.count);
  });

  it('has a picture clue that is 31–60 or 1–29 and false for 30 in both forms', () => {
    const [more, less] = PICTURES;
    for (let n = 1; n <= 60; n++) {
      expect(more.test(n)).toBe(n > 30);
      expect(less.test(n)).toBe(n < 30);
    }
    expect(more.test(30) || less.test(30)).toBe(false);
    expect(clueById('jar-more')).toBe(more);
    expect(readingOf(more)).toBe('The jar is more than half full.');
    expect(readingOf(less)).toBe('The jar is less than half full.');
    expect(clueLine(more)).toBe(clueLine(less));
  });

  it('explains a wrong-half number standing, a right-half number crossed, and 30', () => {
    let standing = 0;
    let crossed = 0;
    let thirty = 0;
    for (const b of boards()) {
      const p = pictureAt(b);
      const pic = b.clues[p];
      const reading = pic.id === 'jar-more' ? 'jarclues.reading.more' : 'jarclues.reading.less';
      const before = allowedBy(b.clues.slice(0, p));
      const k = p + 1;
      // A number the earlier clues allow but the jar's reading rules out, left standing.
      const wrong = before.find((n) => n !== HALF && !pic.test(n));
      if (wrong) {
        const f = fault(
          b,
          k,
          rightMarks(b, k).map((x, i) => (i + 1 === wrong ? false : x)),
        );
        expect(f).toMatchObject({ n: wrong, kind: 'standing', clue: pic });
        expect(f!.words).toContain(`${wrong} is still standing`);
        expect(faultLine(f!)).toBe(reading);
        standing++;
      }
      // A number every shown clue allows, crossed off just after the picture clue.
      const right = lastStanding(b)[0];
      const g = fault(
        b,
        k,
        rightMarks(b, k).map((x, i) => (i + 1 === right ? true : x)),
      );
      expect(g).toMatchObject({ n: right, kind: 'crossed', picture: pic });
      expect(g!.words).toContain('half mark');
      expect(faultLine(g!)).toBe(reading);
      crossed++;
      // 30, when the earlier clues allow it.
      if (before.includes(HALF)) {
        const h = fault(
          b,
          k,
          rightMarks(b, k).map((x, i) => (i + 1 === HALF ? false : x)),
        );
        expect(h).toMatchObject({ n: HALF, kind: 'standing', clue: pic });
        expect(h!.words).toContain('half mark');
        expect(faultLine(h!)).toBe('jarclues.fault.on-mark');
        thirty++;
      }
    }
    expect([standing, crossed, thirty].every((n) => n > 0)).toBe(true);
  });

  it('walks a hint at every clue to a holding board in at most 6 hints', () => {
    for (const b of boards(60)) {
      for (let shown = 1; shown <= b.clues.length; shown++) {
        let m = fresh(60);
        let hints = 0;
        for (let h = hint(b, shown, m); h; h = hint(b, shown, m)) {
          expect(h.lit.length).toBeGreaterThan(0);
          const next = follow(b, shown, m, h);
          expect(next).not.toEqual(m);
          m = next;
          hints++;
          expect(hints).toBeLessThanOrEqual(6);
        }
        expect(holds(b, shown, m)).toBe(true);
      }
    }
  });

  it('keeps every column of the pile at least 20 units clear of the half mark on the count side', () => {
    for (const count of plan.counts!)
      for (let s = 0; s < 6; s++) {
        const columns = new Map<number, number>();
        for (const p of pile(count, new Rng(900 + s)))
          columns.set(p.x, Math.max(columns.get(p.x) ?? 0, p.y + p.r));
        for (const top of columns.values()) {
          const clear = count > HALF ? top - JAR.h / 2 : JAR.h / 2 - top;
          expect(clear, `count ${count}`).toBeGreaterThanOrEqual(20);
        }
      }
  });

  it('leaves levels 1–5 as they were', () => {
    // Captured from origin/main's generator.
    const was: [number, number, number, string, number][] = [
      [1, 1, 31, 'fewer-35,more-10,ends-1', 5],
      [1, 2, 46, 'more-25,fewer-55,ends-6', 1],
      [2, 1, 45, 'more-35,ones-bigger,fewer-55,sum-9', 3],
      [3, 3, 16, 'more-10,mult-4,fewer-45,square', 4],
      [4, 1, 40, 'more-5,either-more-35-mult-7,notmult-3,mult-4,tens-bigger', 1],
      [4, 3, 47, 'either-more-25-mult-8,fewer-55,more-30,ones-bigger,prime', 2],
      [5, 1, 21, 'more-5,ends-1', 1],
      [5, 3, 24, 'more-5,ends-4', 1],
    ];
    for (const [level, seed, count, ids, draws] of was) {
      const b = makeBoard(level, new Rng(seed));
      expect([b.count, b.clues.map((c) => c.id).join(','), b.draws]).toEqual([count, ids, draws]);
    }
  });
});
