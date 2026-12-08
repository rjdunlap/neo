import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import {
  AUTHORED,
  DIAL_POOL,
  DIAL_POOL_16,
  LEVELS,
  aboveKnot,
  canGrow,
  compare,
  covesFor,
  deepest,
  fade,
  fadeFrom,
  hintKnot,
  isFreeDialQuestion,
  plantResult,
  questionsFor,
  roundFor,
  shareOf,
  sixteenQuestions,
} from './logic';

describe('Down We Go rules', () => {
  it('has the authored dives and their answers', () => {
    const [a, b, c] = AUTHORED[1];
    expect([a.light, b.light, c.light]).toEqual([
      [8, 4, 0],
      [8, 1, 0],
      [8, 4, 2, 0],
    ]);
    expect([deepest(a), deepest(b), deepest(c)]).toEqual([1, 0, 2]);
    expect(AUTHORED[2][0].light).toEqual([8, 8, 4, 1, 0]);
    expect(deepest(AUTHORED[2][0])).toBe(2);
  });

  it('keeps the bands as defined', () => {
    expect(levelsInOrder(rangeFor(LEVELS, 'prek'))).toEqual([1, 2, 5]);
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([2, 5, 3, 7, 4, 6]);
  });

  it.each([1, 2])('level %i: every seeded dive is fair', (level) => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const d of roundFor(level, new Rng(seed))) {
        expect(d.light[0]).toBe(8);
        d.light.forEach((n, k) => k && expect(n).toBeLessThanOrEqual(d.light[k - 1]));
        const deep = deepest(d);
        expect(d.light.some((_, k) => !canGrow(d, k))).toBe(true);
        expect(deep).toBeLessThan(d.light.length - 1);
        d.light.forEach((_, k) => expect(canGrow(d, k)).toBe(k <= deep));
      }
    }
  });

  it('level 1 rounds start authored, vary the answer and repeat for a seed', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = roundFor(1, new Rng(seed));
      expect(r[0].light).toEqual([8, 4, 0]);
      expect(r).toHaveLength(3);
      expect(new Set(r.map(deepest)).size).toBeGreaterThanOrEqual(2);
      expect(r.every((d) => d.need === 2 && d.light.length >= 3 && d.light.length <= 4)).toBe(true);
    }
    expect(roundFor(1, new Rng(5))).toEqual(roundFor(1, new Rng(5)));
    expect(roundFor(1, new Rng(5), true).map(deepest)).toEqual([1, 0, 2]);
  });

  it('level 2 rounds have five knots, two needs and an answer below the top somewhere', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = roundFor(2, new Rng(seed));
      expect(r[0].light).toEqual([8, 8, 4, 1, 0]);
      expect(r.every((d) => d.light.length === 5)).toBe(true);
      expect(new Set(r.map((d) => d.need)).size).toBeGreaterThanOrEqual(2);
      expect(r.some((d) => deepest(d) > 0)).toBe(true);
      expect(r.every((d) => deepest(d) < 4)).toBe(true);
    }
  });

  it('counts only a measured too-dark ledge', () => {
    const d = AUTHORED[1][0];
    expect(plantResult(d, 2, false)).toBe('unmeasured-dark');
    expect(plantResult(d, 2, true)).toBe('dark');
    expect(plantResult(d, 0, true)).toBe('shallower');
    expect(plantResult(d, 1, true)).toBe('deepest');
    expect(plantResult(d, 1, false)).toBe('unmeasured-grows');
  });

  it('sends the hint to the deepest knot', () => {
    for (const d of [...AUTHORED[1], ...AUTHORED[2]]) expect(hintKnot(d)).toBe(deepest(d));
  });

  it('level 3: the authored coves, and the comparison is never "same"', () => {
    const [a, b] = covesFor(new Rng(1), true);
    expect([a.water, b.water, a.need]).toEqual(['clear', 'cloudy', 2]);
    expect([deepest(a), deepest(b)]).toEqual([2, 1]);
    expect(compare(a, b)).toBe('shallower');
    for (const need of [1, 2, 4])
      for (const [x, y] of [
        ['clear', 'cloudy'],
        ['cloudy', 'clear'],
      ] as const) {
        const d = (w: typeof x) => ({ light: fade(w), need, water: w });
        expect(compare(d(x), d(y))).not.toBe('same');
        expect(d(x).light.some((_, k) => !canGrow(d(x), k))).toBe(true);
      }
    for (let seed = 1; seed <= 100; seed++) {
      const [p, q] = covesFor(new Rng(seed));
      expect(p.water).not.toBe(q.water);
      expect(p.need).toBe(q.need);
      expect(deepest(p)).not.toBe(deepest(q));
    }
  });

  it('level 4: the pool matches the rule, with three distinct options and one right', () => {
    expect(DIAL_POOL.map((q) => [q.at, q.answer])).toEqual([
      [2, 2],
      [3, 1],
      [1, 4],
      [2, 2],
    ]);
    for (const q of DIAL_POOL) {
      expect(q.answer).toBe(fade('clear')[q.at]);
      expect(new Set(q.options).size).toBe(3);
      expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
      expect(q.answer).toBeGreaterThanOrEqual(1);
    }
    for (let seed = 1; seed <= 200; seed++) {
      const r = questionsFor(new Rng(seed));
      expect(r).toHaveLength(3);
      expect(r[0].next).toBe(true);
      expect(new Set(r.map((q) => q.shown.join())).size).toBe(3);
      for (const q of r) expect(q.options).toContain(q.answer);
    }
  });

  it('level 6: fadeFrom generalizes fade and produces the 16-petal clear and cloudy ropes', () => {
    expect(fadeFrom(16, 'clear')).toEqual([16, 8, 4, 2, 1]);
    expect(fadeFrom(16, 'cloudy')).toEqual([16, 4, 1, 0, 0]);
    expect(fadeFrom(8, 'clear')).toEqual(fade('clear'));
    expect(fadeFrom(8, 'cloudy')).toEqual(fade('cloudy'));
  });

  it('level 6: the ten-question pool is verbatim, fair and always offers the other cove rule', () => {
    expect(DIAL_POOL_16.map((q) => [q.water, q.shown, q.answer, q.options, q.next])).toEqual([
      ['clear', [16, 8, null], 4, [4, 2, 0], true],
      ['clear', [undefined, 8, 4, null], 2, [2, 1, 0], true],
      ['clear', [undefined, undefined, 4, 2, null], 1, [1, 0, 2], true],
      ['clear', [16, null, 4], 8, [8, 4, 10], false],
      ['clear', [undefined, 8, null, 2], 4, [4, 2, 5], false],
      ['clear', [undefined, undefined, 4, null, 1], 2, [2, 1, 3], false],
      ['cloudy', [16, null], 4, [4, 8, 12], true],
      ['cloudy', [16, 4, null], 1, [1, 2, 4], true],
      ['cloudy', [16, null, 1], 4, [4, 8, 1], false],
      ['cloudy', [undefined, 4, null, 0], 1, [1, 2, 0], false],
    ]);
    for (const q of DIAL_POOL_16) {
      const rope = fadeFrom(16, q.water);
      expect(q.answer).toBe(rope[q.at]);
      expect(q.answer).toBeGreaterThanOrEqual(1);
      expect(new Set(q.options).size).toBe(3);
      expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
      for (const o of q.options) {
        expect(o).toBeGreaterThanOrEqual(0);
        expect(o).toBeLessThanOrEqual(16);
      }
      // Every shown reading matches the rope.
      q.shown.forEach((v, k) => {
        if (typeof v === 'number') expect(v).toBe(rope[k]);
      });
      // The other cove's rule applied to the dial above is one of the two wrong options.
      const above = q.shown[aboveKnot(q)] as number;
      const otherWater = q.water === 'clear' ? 'cloudy' : 'clear';
      const otherShare = Math.floor(above / shareOf(otherWater));
      expect(q.options.filter((o) => o !== q.answer)).toContain(otherShare);
      // Hints lead directly to the answer from the knot above.
      expect(Math.floor(above / shareOf(q.water))).toBe(q.answer);
    }
  });

  it('level 6: rounds are two clear then two cloudy, next-reading first, repeatable and free on cove openings', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = sixteenQuestions(new Rng(seed));
      expect(r).toHaveLength(4);
      expect(r.map((q) => q.water)).toEqual(['clear', 'clear', 'cloudy', 'cloudy']);
      expect(r[0].next).toBe(true);
      expect(r[2].next).toBe(true);
      expect(new Set(r.map((q) => `${q.water}:${q.shown.join()}`)).size).toBe(4);
      for (const q of r) expect(q.options).toContain(q.answer);
    }
    expect(sixteenQuestions(new Rng(42))).toEqual(sixteenQuestions(new Rng(42)));
    expect([0, 1, 2, 3].map((qi) => isFreeDialQuestion(6, qi))).toEqual([true, false, true, false]);
  });
});
