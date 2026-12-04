import { describe, expect, it } from 'vitest';
import { computeView } from '../../engine/view';
import { Rng } from '../../engine/random';
import { UPRIGHT_VIEWS } from '../upright-check';
import {
  DOT,
  FILL,
  PAIRS,
  BUCKETS,
  PEEK,
  SMALL_CARD,
  STOPS,
  SUN,
  ZoomRound,
  bucket,
  bucketsFor,
  drawnLength,
  fitLine,
  pairBucket,
  pairsFor,
  planRound,
  ratio,
  ratioRange,
  row,
  stopCount,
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
  it('has ten stops in strictly increasing length, each inside its source range', () => {
    expect(STOPS).toHaveLength(10);
    for (let i = 0; i < STOPS.length; i++) {
      const s = STOPS[i];
      // The mountain's single source figure (8,848.86 m) is shown rounded to 8.85 km: allow that rounding only.
      expect(s.length).toBeGreaterThanOrEqual(s.range[0] * (1 - 2e-4));
      expect(s.length).toBeLessThanOrEqual(s.range[1] * (1 + 2e-4));
      if (i > 0) expect(s.length).toBeGreaterThan(STOPS[i - 1].length);
    }
  });

  it('keeps each pair in its documented bucket at both ends of the range', () => {
    const want: Bucket[] = [
      'hundreds',
      'tens',
      'hundreds',
      'hundreds',
      'few',
      'hundreds',
      'thousands',
      'millions',
      'thousands',
    ];
    PAIRS.forEach((k, i) => {
      const [lo, hi] = ratioRange(k);
      expect(bucket(lo), `pair ${k} low`).toBe(want[i]);
      expect(bucket(hi), `pair ${k} high`).toBe(want[i]);
      expect(pairBucket(k)).toBe(want[i]);
    });
  });

  it('past the Sun: the documented ratios, and the closest edge is a Milky Way under about 93,000 light-years', () => {
    expect(ratio(7)).toBeGreaterThan(6400);
    expect(ratio(7)).toBeLessThan(6600);
    expect(ratio(8)).toBeGreaterThan(1e8);
    expect(ratio(9)).toBeCloseTo(930_000, -3);
    // A galaxy 8% smaller would tip all-we-can-see past a million of it.
    expect(bucket(STOPS[9].length / (STOPS[8].length * 0.92))).toBe('millions');
  });

  it('buckets: two new rungs, each three powers of ten wide', () => {
    expect([999, 1000, 999_999, 1e6, 999_999_999].map(bucket)).toEqual([
      'hundreds',
      'thousands',
      'thousands',
      'millions',
      'millions',
    ]);
    expect(bucketsFor(3)).toEqual(['few', 'tens', 'hundreds']);
    expect(bucketsFor(5)).toEqual(BUCKETS);
  });
});

describe('Zoom Walk levels 1–3 unchanged', () => {
  it('seven stops, pairs up to the Sun, no new buckets', () => {
    for (const level of [1, 2, 3]) expect(stopCount(level)).toBe(7);
    expect(pairsFor(3)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const seed of seeds)
      for (const level of [2, 3]) {
        const p = seededPlan(level, seed);
        expect(Math.max(...p.pairs)).toBeLessThanOrEqual(6);
        for (const k of p.pairs) expect(['few', 'tens', 'hundreds']).toContain(pairBucket(k));
      }
    const scene = { x: 0, y: 0, w: 700, h: 500 };
    for (let p = 1; p <= 7; p += 0.5) expect(row(scene, p).things).toHaveLength(7);
    expect(zoomLayout(computeView(1024, 768), 3)!.stops).toBe(7);
  });
});

describe('Zoom Walk view', () => {
  it('viewLength is strictly increasing and equals stop lengths at integers', () => {
    let prev = 0;
    for (let p = 1; p <= 10.0001; p += 0.05) {
      const v = viewLength(p);
      expect(v).toBeGreaterThan(prev);
      prev = v;
    }
    for (let i = 1; i <= 10; i++) expect(viewLength(i) / STOPS[i - 1].length).toBeCloseTo(1, 9);
  });

  it('draws the current stop at the fill fraction and the next smaller one smaller by the ratio', () => {
    for (const h of [420, 600, 800]) {
      for (let k = 1; k <= 10; k++) {
        expect(drawnLength(k, k, h)).toBeCloseTo(FILL * h, 6);
        if (k > 1) expect(drawnLength(k, k, h) / drawnLength(k - 1, k, h) / ratio(k - 1)).toBeCloseTo(1, 9);
      }
    }
  });

  it('never draws a thing under the dot size', () => {
    const scene = { x: 0, y: 0, w: 700, h: 500 };
    for (let p = 1; p <= 7; p += 0.25)
      for (const t of row(scene, p).things) expect(t.size).toBeGreaterThanOrEqual(DOT);
    for (let p = 1; p <= 10; p += 0.25)
      for (const t of row(scene, p, 10).things) {
        expect(t.size).toBeGreaterThanOrEqual(DOT);
        // Past the Sun the next thing is millions of times bigger: drawn as a cropped peek, never a huge scale.
        expect(t.size).toBeLessThanOrEqual(PEEK * scene.h);
      }
  });

  it('lines the copies up as a strip past the Sun, never millions of copies', () => {
    for (const k of [7, 8, 9]) expect(fitLine(k, 500).strip).toBe(true);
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

  it("level 5: Sun and planets' paths first, a pair on each side of the Sun, all nine pairs reachable", () => {
    expect(seededPlan(4, 1)).toEqual({ level: 4, pairs: [] });
    const seen = new Set<number>();
    for (const seed of seeds) {
      const p = seededPlan(5, seed);
      expect(p.level).toBe(5);
      expect(p.pairs[0]).toBe(SUN);
      expect(new Set(p.pairs).size).toBe(3);
      expect(p.pairs.some((k) => k < SUN)).toBe(true);
      expect(p.pairs.some((k) => k >= SUN)).toBe(true);
      // Three buckets, unless the round asks pair 9, the only other thousands pair (so all nine can come up).
      if (!p.pairs.includes(9)) expect(new Set(p.pairs.map(pairBucket)).size).toBeGreaterThanOrEqual(3);
      p.pairs.forEach((k) => seen.add(k));
    }
    expect(seen.size).toBe(9);
  });

  it("level 5 judges exactly the pair's bucket from five, and the scripted pair counts two misses and one hint", () => {
    for (const seed of seeds.slice(0, 50)) {
      const r = new ZoomRound(seededPlan(5, seed));
      expect(r.startStop).toBe(SUN + 1);
      for (const b of BUCKETS) {
        const t = new ZoomRound(seededPlan(5, seed));
        const answer = t.answer;
        t.choose(b);
        expect(t.check().kind).toBe(b === answer ? 'right' : 'wrong');
      }
      expect(r.helpFor(8)).toEqual({ card: r.answer });
    }
    const r = new ZoomRound(seededPlan(5, 4));
    expect(r.answer).toBe('thousands');
    r.choose('millions');
    expect(r.check()).toMatchObject({ kind: 'wrong', glow: false });
    r.choose('hundreds');
    expect(r.check()).toMatchObject({ kind: 'wrong', glow: true });
    expect(r.glowing).toBe(true);
    expect(r.takeHint().counted).toBe(true);
    expect(r.takeHint().counted).toBe(false);
    r.choose('thousands');
    expect(r.check()).toMatchObject({ kind: 'right', last: false });
    expect([r.misses, r.hints, r.index]).toEqual([2, 1, 1]);
  });

  it('level 4 starts at the Sun, finishes only on a tap of the last stop and counts nothing', () => {
    const r = new ZoomRound(seededPlan(4, 1));
    expect(r.startStop).toBe(SUN);
    expect(r.reached).toBe(SUN);
    expect(r.tapThing(7, 7)).toBe(false);
    expect(r.tapThing(10, 9)).toBe(false);
    expect(r.tapThing(9, 10)).toBe(false);
    expect(r.helpFor(9)).toEqual({ stop: 10 });
    expect(r.helpFor(10)).toEqual({ stop: 10 });
    expect(r.tapThing(10, 10)).toBe(true);
    expect([r.misses, r.hints]).toEqual([0, 0]);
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
    expect(r.helpFor(7)).toEqual({ stop: 7 });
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
    for (const level of [1, 2, 3, 4, 5]) expect(zoomLayout(v, level)).not.toBeNull();
  });

  it('levels 4–5: ten ticks, five cards at least 120 × 96 and Check 120 at level 5', () => {
    for (const v of Object.values(views)) {
      const four = zoomLayout(v, 4)!;
      expect([four.stops, four.cards.length, four.check]).toEqual([10, 0, null]);
      const five = zoomLayout(v, 5)!;
      expect(five.stops).toBe(10);
      expect(five.cards).toHaveLength(5);
      for (const c of five.cards)
        expect(Math.min(c.w - SMALL_CARD.w, c.h - SMALL_CARD.h)).toBeGreaterThanOrEqual(0);
      expect(five.check!.w).toBe(120);
    }
  });

  it('keeps a 600-wide scene at level 5 on a 1024 × 768 screen (the tightest fit)', () => {
    const l = zoomLayout(computeView(1024, 768), 5)!;
    expect(l.scene.w).toBeGreaterThanOrEqual(600);
  });
});
