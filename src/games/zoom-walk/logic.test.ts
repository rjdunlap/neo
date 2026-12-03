import { describe, expect, it } from 'vitest';
import { computeView } from '../../engine/view';
import { Rng } from '../../engine/random';
import { UPRIGHT_VIEWS } from '../upright-check';
import {
  DOT,
  FILL,
  PAIRS,
  STOPS,
  STOP_COUNT,
  ZoomRound,
  bucket,
  drawnLength,
  pairBucket,
  planRound,
  ratio,
  ratioRange,
  row,
  viewLength,
  zoomLayout,
  type Bucket,
} from './logic';

const seeds = Array.from({ length: 500 }, (_, i) => i + 1);
const plan = (level: number, seed: number) => planRound(level, () => new Rng(seed).next());
const seededPlan = (level: number, seed: number) => {
  const r = new Rng(seed);
  return planRound(level, () => r.next());
};

describe('Zoom Walk facts', () => {
  it('has seven stops in strictly increasing length, each inside its source range', () => {
    expect(STOPS).toHaveLength(7);
    for (let i = 0; i < STOPS.length; i++) {
      const s = STOPS[i];
      // The mountain's single source figure (8,848.86 m) is shown rounded to 8.85 km: allow that rounding only.
      expect(s.length).toBeGreaterThanOrEqual(s.range[0] * (1 - 2e-4));
      expect(s.length).toBeLessThanOrEqual(s.range[1] * (1 + 2e-4));
      if (i > 0) expect(s.length).toBeGreaterThan(STOPS[i - 1].length);
    }
  });

  it('keeps each pair in its documented bucket at both ends of the range', () => {
    const want: Bucket[] = ['hundreds', 'tens', 'hundreds', 'hundreds', 'few', 'hundreds'];
    PAIRS.forEach((k, i) => {
      const [lo, hi] = ratioRange(k);
      expect(bucket(lo), `pair ${k} low`).toBe(want[i]);
      expect(bucket(hi), `pair ${k} high`).toBe(want[i]);
      expect(pairBucket(k)).toBe(want[i]);
    });
  });
});

describe('Zoom Walk view', () => {
  it('viewLength is strictly increasing and equals stop lengths at integers', () => {
    let prev = 0;
    for (let p = 1; p <= 7.0001; p += 0.05) {
      const v = viewLength(p);
      expect(v).toBeGreaterThan(prev);
      prev = v;
    }
    for (let i = 1; i <= 7; i++) expect(viewLength(i)).toBeCloseTo(STOPS[i - 1].length, 6);
    for (let i = 1; i <= 7; i++) expect(viewLength(i) / STOPS[i - 1].length).toBeCloseTo(1, 9);
  });

  it('draws the current stop at the fill fraction and the next smaller one smaller by the ratio', () => {
    for (const h of [420, 600, 800]) {
      for (let k = 1; k <= 7; k++) {
        expect(drawnLength(k, k, h)).toBeCloseTo(FILL * h, 6);
        if (k > 1) expect(drawnLength(k, k, h) / drawnLength(k - 1, k, h)).toBeCloseTo(ratio(k - 1), 6);
      }
    }
  });

  it('never draws a thing under the dot size', () => {
    const scene = { x: 0, y: 0, w: 700, h: 500 };
    for (let p = 1; p <= 7; p += 0.25)
      for (const t of row(scene, p).things) expect(t.size).toBeGreaterThanOrEqual(DOT);
  });
});

describe('Zoom Walk rounds', () => {
  it('plans three distinct pairs over at least two buckets with the authored first pair', () => {
    for (const seed of seeds) {
      expect(seededPlan(1, seed).pairs).toEqual([]);
      for (const level of [2, 3]) {
        const p = seededPlan(level, seed);
        expect(p.level).toBe(level);
        expect(p.pairs).toHaveLength(3);
        expect(new Set(p.pairs).size).toBe(3);
        expect(new Set(p.pairs.map(pairBucket)).size).toBeGreaterThanOrEqual(2);
        expect(p.pairs[0]).toBe(level === 2 ? 1 : 5);
      }
    }
  });

  it('gives the same plan for the same seed', () => {
    for (const seed of [3, 77, 401]) expect(seededPlan(3, seed)).toEqual(seededPlan(3, seed));
    expect(plan(2, 5)).toEqual(plan(2, 5));
  });

  it('level 1 finishes only on tapThing(7, 7), with no misses', () => {
    const r = new ZoomRound(seededPlan(1, 1));
    expect(r.tapThing(1, 1)).toBe(false);
    expect(r.tapThing(7, 6)).toBe(false);
    expect(r.tapThing(6, 7)).toBe(false);
    expect(r.done).toBe(false);
    r.rest(4);
    expect(r.done).toBe(false);
    expect(r.tapThing(7, 7)).toBe(true);
    expect(r.done).toBe(true);
    expect(r.misses).toBe(0);
  });

  it('level 2 guesses never count misses and three guesses finish', () => {
    const buckets: Bucket[] = ['few', 'tens', 'hundreds'];
    for (const seed of seeds.slice(0, 50)) {
      const r = new ZoomRound(seededPlan(2, seed));
      for (let i = 0; i < 3; i++) {
        expect(r.done).toBe(false);
        const wrong = buckets.find((b) => b !== r.answer)!;
        const out = r.guess(wrong);
        expect(out.kind).toBe('shown');
      }
      expect(r.done).toBe(true);
      expect(r.misses).toBe(0);
    }
  });

  it('level 3 scripted pair counts two misses and one hint, glows after the second miss', () => {
    const r = new ZoomRound(seededPlan(3, 9));
    const wrong = (['few', 'tens', 'hundreds'] as Bucket[]).find((b) => b !== r.answer)!;
    r.choose(wrong);
    const a = r.check();
    expect(a).toMatchObject({ kind: 'wrong', glow: false });
    expect(r.glowing).toBe(false);
    r.choose(wrong);
    expect(r.check()).toMatchObject({ kind: 'wrong', glow: true });
    expect(r.glowing).toBe(true);
    expect(r.takeHint().counted).toBe(true);
    expect(r.takeHint().counted).toBe(false);
    r.choose(r.answer);
    expect(r.check()).toMatchObject({ kind: 'right', last: false });
    expect(r.misses).toBe(2);
    expect(r.hints).toBe(1);
    expect(r.index).toBe(1);
    expect(r.glowing).toBe(false);
  });

  it('check with no pick returns nopick and counts nothing', () => {
    const r = new ZoomRound(seededPlan(3, 2));
    expect(r.check()).toEqual({ kind: 'nopick' });
    expect(r.misses).toBe(0);
  });

  it('following helpFor finishes every seeded level-3 round with zero misses', () => {
    for (const seed of seeds) {
      const r = new ZoomRound(seededPlan(3, seed));
      let steps = 0;
      while (!r.done && steps++ < 20) {
        const h1 = r.helpFor(7);
        expect(h1).toEqual({ card: r.answer });
        r.choose((h1 as { card: Bucket }).card);
        expect(r.helpFor(7)).toEqual({ check: true });
        r.check();
      }
      expect(r.done).toBe(true);
      expect(r.misses).toBe(0);
      expect(r.helpFor(7)).toBeNull();
    }
  });

  it('level 1 helpFor points one stop further out', () => {
    const r = new ZoomRound(seededPlan(1, 1));
    expect(r.helpFor(1)).toEqual({ stop: 2 });
    expect(r.helpFor(STOP_COUNT)).toEqual({ stop: STOP_COUNT });
  });
});

describe('Zoom Walk layout', () => {
  const views = {
    ...UPRIGHT_VIEWS,
    landscape: computeView(1024, 768),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
    wide: computeView(1366, 768),
  };
  it.each(Object.entries(views))('never returns null on %s', (_, v) => {
    for (const level of [1, 2, 3]) expect(zoomLayout(v, level)).not.toBeNull();
  });
});
