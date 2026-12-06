import { describe, expect, it } from 'vitest';
import { computeView } from '../../engine/view';
import { Rng } from '../../engine/random';
import { stepLevel, nextLevel, rangeFor } from '../../progress/difficulty';
import { UPRIGHT_VIEWS } from '../upright-check';
import { HOW_TO } from './howto';
import { VOICE } from './voice';
import {
  BUCKETS,
  DOT,
  FIRST_STOP,
  LAST_STOP,
  LEVELS,
  PLANS,
  SMALL_STOPS,
  ZoomRound,
  bucket,
  bucketsFor,
  describeLevel,
  factAt,
  fitLine,
  modeOf,
  pairBucket,
  pairsFor,
  planOf,
  planRound,
  ratio,
  ratioRange,
  row,
  stopCount,
  viewLength,
  zoomLayout,
  type Bucket,
} from './logic';

// Levels 6–7, Small stops (docs/definitions/zoom-walk-small-stops.md).

const seeds = Array.from({ length: 500 }, (_, i) => i + 1);
const seededPlan = (level: number, seed: number) => {
  const r = new Rng(seed);
  return planRound(level, () => r.next());
};

describe('Zoom Walk small stops: facts', () => {
  it('thirteen stops from −2 to 10, strictly increasing, each new length inside its recorded range', () => {
    expect([FIRST_STOP, LAST_STOP]).toEqual([-2, 10]);
    expect(SMALL_STOPS.map((s) => s.thing)).toEqual(['tiny', 'cell', 'swimmer']);
    for (let s = FIRST_STOP + 1; s <= LAST_STOP; s++)
      expect(factAt(s).length).toBeGreaterThan(factAt(s - 1).length);
    for (const s of SMALL_STOPS) {
      expect(s.length).toBeGreaterThanOrEqual(s.range[0]);
      expect(s.length).toBeLessThanOrEqual(s.range[1]);
    }
    expect(factAt(1).thing).toBe('ant');
  });

  it('every one of the twelve neighbour buckets holds at both ends of its range', () => {
    for (let k = FIRST_STOP; k < LAST_STOP; k++) {
      // Pair 8 (planets' paths to our galaxy) is millions at both ends, so the check is the same everywhere.
      const [lo, hi] = ratioRange(k);
      expect(bucket(lo), `pair ${k}`).toBe(pairBucket(k));
      expect(bucket(hi), `pair ${k}`).toBe(pairBucket(k));
    }
  });

  it('the small pairs are a few (tiny → cell) and tens (cell → swimmer, swimmer → ant), with the hand-worked edges', () => {
    expect(pairBucket(-2)).toBe('few');
    expect(pairBucket(-1)).toBe('tens');
    expect(pairBucket(0)).toBe('tens');
    expect(ratio(-2)).toBeCloseTo(3.75, 9);
    expect(ratio(0)).toBeCloseTo(20, 9);
    expect(ratioRange(0)[0]).toBeCloseTo(3.5 / 0.33, 6);
    expect(ratioRange(-1)[0]).toBeCloseTo(170 / 8.2, 6);
    expect(ratioRange(-1)[1]).toBeCloseTo(330 / 6.2, 6);
    expect(ratioRange(-2)[1]).toBeCloseTo(8.2 / 2, 6);
  });

  it('no small-stop line names a unit, a germ word or a power of ten', () => {
    const banned =
      /micro(?!scope)|metre|meter|germ|bacteri|microbe|dirty|clean|ill|times ten|power|E\. coli|paramecium/i;
    const small = Object.entries(VOICE).filter(([id]) =>
      /swimmer|cell|tiny|\.in$|small|instruct\.in/.test(id),
    );
    expect(small.length).toBeGreaterThanOrEqual(11);
    for (const [id, lines] of small) for (const l of lines) expect(l, id).not.toMatch(banned);
    const notes = HOW_TO.note;
    if (typeof notes === 'string' || !notes) throw new Error('Zoom Walk notes are per level');
    for (const n of notes.filter((x) => (x.from ?? 0) >= 6)) expect(n.text).not.toMatch(banned);
  });
});

describe('Zoom Walk small stops: plans', () => {
  it('levels 1–5 read the built stop counts, cards, modes and pairs from the table', () => {
    expect([1, 2, 3, 4, 5].map(stopCount)).toEqual([7, 7, 7, 10, 10]);
    expect([1, 2, 3, 4, 5].map(modeOf)).toEqual(['walk', 'guess', 'check', 'walk', 'check']);
    expect([1, 2, 3, 4, 5].map((l) => bucketsFor(l).length)).toEqual([0, 3, 3, 0, 5]);
    expect(pairsFor(2)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pairsFor(3)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pairsFor(5)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const l of [1, 2, 3, 4, 5]) {
      expect(planOf(l).first).toBe(1);
      expect(Math.min(...pairsFor(l), 1)).toBeGreaterThanOrEqual(1);
    }
    expect(describeLevel(5)).toMatch(/millions/);
  });

  it('levels 6–7 are the rows in the definition', () => {
    expect(PLANS[6]).toMatchObject({ mode: 'walk', first: -2, last: 7, start: 1, goal: -2, cards: 0 });
    expect(PLANS[7]).toMatchObject({ mode: 'check', first: -2, last: 7, cards: 3 });
    expect(stopCount(6)).toBe(10);
    expect(stopCount(7)).toBe(10);
    expect(bucketsFor(7)).toEqual(['few', 'tens', 'hundreds']);
    expect(describeLevel(6)).toMatch(/pond swimmer/);
    expect(describeLevel(7)).toMatch(/smaller than an ant/);
  });

  it('school runs 1, 2, 3, 6, 7, 4; grown-up stays 4–5', () => {
    const school = rangeFor(LEVELS, 'school');
    expect(school.order).toEqual([1, 2, 3, 6, 7, 4]);
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 4, max: 5 });
    expect(stepLevel(3, 1, school)).toBe(6);
    expect(stepLevel(7, 1, school)).toBe(4);
    const smooth = (level: number) =>
      ({ level, misses: 0, hints: 0 }) as Parameters<typeof nextLevel>[1][number];
    expect(nextLevel(3, [smooth(3), smooth(3)], school)).toBe(6);
    expect(nextLevel(7, [smooth(7), smooth(7)], school)).toBe(4);
    // A saved or pinned school level 5 lands on 4 (equal distance to 4 and 6 picks the lower).
    expect(stepLevel(5, 0, school)).toBe(4);
  });
});

describe('Zoom Walk small stops: view', () => {
  it('viewLength is strictly increasing over −2 to 7 and equals each stop at the integers', () => {
    let prev = 0;
    for (let p = -2; p <= 7.0001; p += 0.05) {
      const v = viewLength(p);
      expect(v).toBeGreaterThan(prev);
      prev = v;
    }
    for (let s = -2; s <= 7; s++) expect(viewLength(s) / factAt(s).length).toBeCloseTo(1, 9);
  });

  it('lays the ten stops out smallest first, never under the dot, and levels 1–5 never reach below the ant', () => {
    const scene = { x: 0, y: 0, w: 700, h: 500 };
    for (let p = -2; p <= 7; p += 0.25) {
      const r = row(scene, p, 7, -2);
      expect(r.things.map((t) => t.stop)).toEqual([-2, -1, 0, 1, 2, 3, 4, 5, 6, 7]);
      for (let i = 1; i < r.things.length; i++)
        expect(r.things[i].left).toBeGreaterThan(r.things[i - 1].left);
      for (const t of r.things) expect(t.size).toBeGreaterThanOrEqual(DOT);
      for (const t of r.touch) expect(t.stop).toBeGreaterThanOrEqual(-2);
    }
    // The built call (first defaults to the ant) clamps a position below the ant to the ant.
    expect(row(scene, -2).things[0].stop).toBe(1);
    expect(row(scene, -2).touch.map((t) => t.stop)).toEqual([1]);
  });

  it('the few pair lays four tiny things across the cell, the last hanging past', () => {
    expect(fitLine(-2, 500)).toMatchObject({ copies: 4, strip: false });
    expect(fitLine(-1, 500).copies).toBe(27);
    expect(fitLine(0, 500).copies).toBe(20);
  });
});

describe('Zoom Walk small stops: rounds', () => {
  it('level 7: three different pairs, −2 first, then −1 or 0, then one from 1–6, at least two buckets', () => {
    const seconds = new Set<number>();
    const thirds = new Set<number>();
    for (const seed of seeds) {
      const p = seededPlan(7, seed);
      expect(p.level).toBe(7);
      expect(p.pairs).toHaveLength(3);
      expect(new Set(p.pairs).size).toBe(3);
      expect(p.pairs[0]).toBe(-2);
      expect([-1, 0]).toContain(p.pairs[1]);
      expect(p.pairs[2]).toBeGreaterThanOrEqual(1);
      expect(p.pairs[2]).toBeLessThanOrEqual(6);
      expect(new Set(p.pairs.map(pairBucket)).size).toBeGreaterThanOrEqual(2);
      for (const k of p.pairs) expect(['few', 'tens', 'hundreds']).toContain(pairBucket(k));
      seconds.add(p.pairs[1]);
      thirds.add(p.pairs[2]);
    }
    expect(seconds.size).toBe(2);
    expect(thirds.size).toBe(6);
  });

  it("level 7 judges exactly the pair's bucket from three cards and helpFor names it", () => {
    for (const seed of seeds.slice(0, 50)) {
      const r = new ZoomRound(seededPlan(7, seed));
      expect(r.startStop).toBe(-1);
      expect(r.endStop).toBe(-2);
      expect(r.helpFor(-1)).toEqual({ card: r.answer });
      for (const b of BUCKETS.slice(0, 3)) {
        const t = new ZoomRound(seededPlan(7, seed));
        t.choose(b);
        // The first pair is always the tiny thing across the red blood cell: a few.
        expect(t.check().kind).toBe(b === 'few' ? 'right' : 'wrong');
      }
      // Cards past the three are not on offer.
      const t = new ZoomRound(seededPlan(7, seed));
      t.choose('thousands');
      expect(t.pick).toBeNull();
    }
  });

  it('level 7 scripted pair (wrong, wrong, hint, hint again, right) counts two misses and one hint', () => {
    const r = new ZoomRound(seededPlan(7, 3));
    expect(r.answer).toBe('few');
    r.choose('tens');
    expect(r.check()).toMatchObject({ kind: 'wrong', glow: false });
    r.choose('hundreds');
    expect(r.check()).toMatchObject({ kind: 'wrong', glow: true });
    expect(r.glowing).toBe(true);
    expect(r.takeHint().counted).toBe(true);
    expect(r.takeHint().counted).toBe(false);
    r.choose('few');
    expect(r.check()).toMatchObject({ kind: 'right', last: false });
    expect([r.misses, r.hints, r.index]).toEqual([2, 1, 1]);
    expect(r.answer).toBe('tens');
  });

  it('following helpFor finishes every level-7 round with no misses', () => {
    for (const seed of seeds) {
      const r = new ZoomRound(seededPlan(7, seed));
      let steps = 0;
      while (!r.done && steps++ < 20) {
        const h = r.helpFor(0) as { card: Bucket };
        r.choose(h.card);
        expect(r.helpFor(0)).toEqual({ check: true });
        r.check();
      }
      expect([r.done, r.misses]).toEqual([true, 0]);
    }
  });

  it('level 6 starts at the ant, finishes only on a tap of stop −2 there, and counts nothing', () => {
    const r = new ZoomRound(seededPlan(6, 1));
    expect(r.plan.pairs).toEqual([]);
    expect([r.startStop, r.goal, r.way, r.reached]).toEqual([1, -2, -1, 1]);
    expect(r.tapThing(1, 1)).toBe(false);
    expect(r.tapThing(7, 7)).toBe(false);
    expect(r.tapThing(-2, -1)).toBe(false);
    expect(r.tapThing(-1, -2)).toBe(false);
    r.rest(0);
    r.rest(5);
    expect(r.reached).toBe(0);
    expect(r.helpFor(1)).toEqual({ stop: 0 });
    expect(r.helpFor(7)).toEqual({ stop: 6 });
    expect(r.helpFor(-2)).toEqual({ stop: -2 });
    expect(r.tapThing(-2, -2)).toBe(true);
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it('level 1 and 4 walks still go out', () => {
    expect(new ZoomRound(seededPlan(1, 1)).helpFor(1)).toEqual({ stop: 2 });
    expect(new ZoomRound(seededPlan(4, 1)).helpFor(7)).toEqual({ stop: 8 });
  });
});

describe('Zoom Walk small stops: layout', () => {
  const views = {
    ...UPRIGHT_VIEWS,
    landscape: computeView(1024, 768),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
    wide: computeView(1366, 768),
  };
  it.each(Object.entries(views))(
    'levels 6–7 fit on %s with ten ticks from −2, three cards and Check at 7',
    (_, v) => {
      const six = zoomLayout(v, 6)!;
      expect([six.stops, six.first, six.cards.length, six.check]).toEqual([10, -2, 0, null]);
      const seven = zoomLayout(v, 7)!;
      expect([seven.stops, seven.first, seven.cards.length]).toEqual([10, -2, 3]);
      for (const c of seven.cards) expect(Math.min(c.w - 180, c.h - 120)).toBeGreaterThanOrEqual(0);
      expect(seven.check!.w).toBe(120);
    },
  );
});
