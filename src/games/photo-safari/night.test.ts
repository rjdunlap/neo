import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ALBUM_BOX,
  LEVELS,
  NIGHT_LEVEL,
  NIGHT_PLAN,
  PET_CORNER,
  PLANS,
  SKY_MIN_CENTRES,
  SKY_R,
  SKY_TOUCH_R,
  SKY_WORDS,
  nightAsk,
  nightMoon,
  nightRounds,
  planFor,
  skyBand,
  skyPositions,
  skyThingAt,
} from './logic';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);
const VIEWS: [string, number, number][] = [
  ['upright phone', 768, 1662],
  ['sideways phone', 1662, 768],
  ['laptop', 1024, 768],
  ['ipad landscape', 1024, 768],
  ['ipad portrait', 768, 1024],
  ['ipad landscape wide', 1180, 820],
  ['ipad portrait tall', 820, 1180],
];

describe('Night Safari rounds', () => {
  it('has four rounds: moon, cloud and star once each, then the brightest light', () => {
    for (const s of SEEDS) {
      const rs = nightRounds(new Rng(s));
      expect(rs).toHaveLength(4);
      expect(rs[0].things[rs[0].target]).toBe('moon');
      expect(nightAsk(rs[0])).toBe(SKY_WORDS.moon);
      expect([rs[1], rs[2]].map((r) => r.things[r.target]).sort()).toEqual(['cloud', 'star']);
      expect(rs.slice(0, 3).every((r) => !r.brightest)).toBe(true);
      expect(rs[3].brightest).toBe(true);
    }
  });

  it('shows three different kinds in rounds 1-3, exactly one fitting the ask', () => {
    for (const s of SEEDS) {
      for (const r of nightRounds(new Rng(s)).slice(0, 3)) {
        expect(r.things).toHaveLength(3);
        expect(new Set(r.things).size).toBe(3);
        expect([...r.things].sort()).toEqual(['cloud', 'moon', 'star']);
        const ask = nightAsk(r);
        expect(r.things.filter((t) => SKY_WORDS[t] === ask)).toHaveLength(1);
        expect(r.target).toBeGreaterThanOrEqual(0);
        expect(r.target).toBeLessThan(3);
      }
    }
  });

  it('round 4 has no moon, one star and one dim star, and the star is the target', () => {
    for (const s of SEEDS) {
      const r = nightRounds(new Rng(s))[3];
      expect(r.things).toHaveLength(3);
      expect(r.things).not.toContain('moon');
      expect(r.things.filter((t) => t === 'star')).toHaveLength(1);
      expect(r.things.filter((t) => t === 'dim-star')).toHaveLength(1);
      expect(r.things[r.target]).toBe('star');
      expect(nightAsk(r)).toBe('the brightest light');
    }
  });

  it('is deterministic per seed and varies across seeds', () => {
    for (const s of SEEDS.slice(0, 50)) {
      expect(nightRounds(new Rng(s))).toEqual(nightRounds(new Rng(s)));
      expect(nightMoon(new Rng(s))).toBe(nightMoon(new Rng(s)));
    }
    const orders = new Set(
      SEEDS.map((s) =>
        nightRounds(new Rng(s))
          .map((r) => r.things.join())
          .join('|'),
      ),
    );
    expect(orders.size).toBeGreaterThan(10);
    const looks = new Set(SEEDS.map((s) => nightMoon(new Rng(s))));
    expect([...looks].sort()).toEqual(['crescent', 'full', 'half']);
  });

  it('round seeds are positive integers', () => {
    for (const s of SEEDS.slice(0, 50)) {
      for (const r of nightRounds(new Rng(s))) {
        expect(Number.isInteger(r.seed)).toBe(true);
        expect(r.seed).toBeGreaterThan(0);
      }
    }
  });
});

describe('Night Safari positions', () => {
  for (const [name, w, h] of VIEWS) {
    it(`fit the sky on a ${name} (${w}x${h})`, () => {
      const b = skyBand(w, h);
      for (const s of SEEDS) {
        for (const r of nightRounds(new Rng(s))) {
          const pts = skyPositions(r.seed, w, h);
          expect(pts).toHaveLength(3);
          pts.forEach((p, i) => {
            const ctx = `seed ${s} round seed ${r.seed} thing ${i} at ${p.x},${p.y}`;
            expect(p.x - SKY_R, ctx).toBeGreaterThanOrEqual(b.x0 - 1e-9);
            expect(p.x + SKY_R, ctx).toBeLessThanOrEqual(b.x1 + 1e-9);
            expect(p.y - SKY_R, ctx).toBeGreaterThanOrEqual(b.y0 - 1e-9);
            expect(p.y + SKY_R, ctx).toBeLessThanOrEqual(b.y1 + 1e-9);
            const clearAlbum =
              p.x + SKY_R < ALBUM_BOX.x0 ||
              p.x - SKY_R > ALBUM_BOX.x1 ||
              p.y + SKY_R < ALBUM_BOX.y0 ||
              p.y - SKY_R > ALBUM_BOX.y1;
            expect(clearAlbum, `album ${ctx}`).toBe(true);
            const inPet = p.x - SKY_R < PET_CORNER.w && p.y + SKY_R > h - PET_CORNER.h;
            expect(inPet, `pet ${ctx}`).toBe(false);
            pts.slice(i + 1).forEach((q) => {
              const d = Math.hypot(p.x - q.x, p.y - q.y);
              expect(d, `gap ${ctx}`).toBeGreaterThanOrEqual(SKY_MIN_CENTRES);
              expect(d, `overlap ${ctx}`).toBeGreaterThan(2 * SKY_R);
            });
          });
        }
      }
    });
  }

  it('is deterministic for a seed', () => {
    for (const [, w, h] of VIEWS) {
      for (const s of SEEDS.slice(0, 60)) expect(skyPositions(s, w, h)).toEqual(skyPositions(s, w, h));
    }
  });

  it('keeps things left to right in order', () => {
    for (const [, w, h] of VIEWS) {
      for (const s of SEEDS.slice(0, 60)) {
        const pts = skyPositions(s, w, h);
        expect(pts[0].x).toBeLessThan(pts[1].x);
        expect(pts[1].x).toBeLessThan(pts[2].x);
      }
    }
  });

  it('skyThingAt finds each centre and returns -1 between things', () => {
    for (const [, w, h] of VIEWS) {
      for (const s of SEEDS.slice(0, 60)) {
        const pts = skyPositions(s, w, h);
        pts.forEach((p, i) => {
          expect(skyThingAt(pts, p)).toBe(i);
          expect(skyThingAt(pts, { x: p.x + SKY_TOUCH_R - 1, y: p.y })).toBe(i);
          expect(skyThingAt(pts, { x: p.x, y: p.y - SKY_TOUCH_R - 1 })).toBe(-1);
        });
        for (let i = 0; i < 2; i++) {
          const mid = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
          expect(skyThingAt(pts, mid)).toBe(-1);
        }
        expect(skyThingAt(pts, { x: -50, y: -50 })).toBe(-1);
      }
    }
  });
});

describe('Night Safari levels', () => {
  it('orders the bands', () => {
    expect(LEVELS.lap!.order).toEqual([13, 1, 2, 18]);
    expect(LEVELS.toddler!.order).toEqual([1, 2, 12, 18]);
    expect(LEVELS.preschool!.order).toEqual([2, 3, 4, 18]);
    expect(LEVELS.prek!.order).toEqual([3, 4, 5, 18]);
    expect(LEVELS.school!.order).not.toContain(18);
    expect(LEVELS.school!.max).toBeLessThan(18);
    expect(NIGHT_LEVEL).toBe(18);
  });

  it('plans level 18 as the night plan', () => {
    expect(planFor(18)).toBe(NIGHT_PLAN);
    expect(NIGHT_PLAN).toMatchObject({ mode: 'night', photos: 4, animals: 3 });
  });

  it('leaves levels 1-17 planned as before', () => {
    PLANS.forEach((p, i) => expect(planFor(i + 1)).toBe(p));
    const modes: Record<number, string> = {
      8: 'changed',
      9: 'true',
      10: 'tell',
      11: 'tell',
      12: 'act',
      13: 'snap',
      14: 'mystery',
      15: 'mystery',
      16: 'field',
      17: 'field',
    };
    for (let l = 1; l <= 17; l++) {
      const expected = modes[l] ?? PLANS[l - 1].mode;
      expect(planFor(l).mode, `level ${l}`).toBe(expected);
      expect(planFor(l)).not.toBe(NIGHT_PLAN);
    }
  });
});
