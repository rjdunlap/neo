import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ALBUM_BOX,
  GARDEN_ASK,
  GARDEN_LEVEL,
  GARDEN_MISS,
  GARDEN_PLAN,
  LEVELS,
  PET_CORNER,
  PLANS,
  SKY_MIN_CENTRES,
  SKY_R,
  SLEEPERS,
  gardenAsk,
  gardenMiss,
  gardenRounds,
  planFor,
  skyBand,
  skyPositions,
} from './logic';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);
const VIEWS: [string, number, number][] = [
  // Layout runs in logical units: an upright 390x844 phone lays out on 768x1024, a sideways 844x390 phone on 1024x768.
  ['upright phone (logical)', 768, 1024],
  ['sideways phone (logical)', 1024, 768],
  ['upright phone, large', 768, 1662],
  ['sideways phone, large', 1662, 768],
  ['ipad landscape wide', 1180, 820],
  ['ipad portrait tall', 820, 1180],
];

describe('Night Garden rounds', () => {
  it('has four rounds; rounds 1-3 ask owl, bat, fireflies once each', () => {
    for (const s of SEEDS) {
      const { rounds } = gardenRounds(new Rng(s));
      expect(rounds).toHaveLength(4);
      expect(
        rounds
          .slice(0, 3)
          .map((r) => r.things[r.target])
          .sort(),
      ).toEqual(['bat', 'fireflies', 'owl']);
      expect(rounds.slice(0, 3).every((r) => !r.asleep)).toBe(true);
      expect(rounds[3].asleep).toBe(true);
    }
  });

  it('rounds 1-3 show all three friends and no sleeper, one fitting the ask', () => {
    for (const s of SEEDS) {
      for (const r of gardenRounds(new Rng(s)).rounds.slice(0, 3)) {
        expect(r.things).toHaveLength(3);
        expect([...r.things].sort()).toEqual(['bat', 'fireflies', 'owl']);
        expect(r.things).not.toContain('sleeper');
        expect(r.things.filter((t) => GARDEN_ASK[t] === gardenAsk(r))).toHaveLength(1);
        expect(r.target).toBeGreaterThanOrEqual(0);
        expect(r.target).toBeLessThan(3);
      }
    }
  });

  it('round 4 has the owl, the bat and exactly one sleeper, the target', () => {
    for (const s of SEEDS) {
      const r = gardenRounds(new Rng(s)).rounds[3];
      expect(r.things).toHaveLength(3);
      expect([...r.things].sort()).toEqual(['bat', 'owl', 'sleeper']);
      expect(r.things.filter((t) => t === 'sleeper')).toHaveLength(1);
      expect(r.things[r.target]).toBe('sleeper');
      expect(gardenAsk(r)).toBe('the friend who is asleep');
    }
  });

  it('the sleeper is cat, bunny or bear and varies with the seed', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const { sleeper } = gardenRounds(new Rng(s));
      expect(SLEEPERS).toContain(sleeper);
      seen.add(sleeper);
    }
    expect([...seen].sort()).toEqual(['bear', 'bunny', 'cat']);
    expect([...SLEEPERS].sort()).toEqual(['bear', 'bunny', 'cat']);
  });

  it('has the ask and miss words, and round 4 calls the owl and bat wide awake', () => {
    const rs = gardenRounds(new Rng(1)).rounds;
    expect(GARDEN_ASK).toMatchObject({ owl: 'the owl', bat: 'the bat', fireflies: 'the fireflies' });
    expect(GARDEN_MISS.fireflies).toBe('a glow of fireflies');
    expect(gardenMiss(rs[0], 'owl')).toBe('the owl');
    expect(gardenMiss(rs[0], 'bat')).toBe('the bat');
    expect(gardenMiss(rs[0], 'fireflies')).toBe('a glow of fireflies');
    expect(gardenMiss(rs[3], 'owl')).toBe('the owl, wide awake');
    expect(gardenMiss(rs[3], 'bat')).toBe('the bat, wide awake');
    expect(gardenMiss(rs[3], 'sleeper')).toBe('the friend who is asleep');
  });

  it('is deterministic per seed, varies across seeds, with positive integer round seeds', () => {
    for (const s of SEEDS.slice(0, 50)) {
      expect(gardenRounds(new Rng(s))).toEqual(gardenRounds(new Rng(s)));
      for (const r of gardenRounds(new Rng(s)).rounds) {
        expect(Number.isInteger(r.seed)).toBe(true);
        expect(r.seed).toBeGreaterThan(0);
      }
    }
    const orders = new Set(
      SEEDS.map((s) =>
        gardenRounds(new Rng(s))
          .rounds.map((r) => r.things.join())
          .join('|'),
      ),
    );
    expect(orders.size).toBeGreaterThan(10);
  });
});

describe('Night Garden positions', () => {
  for (const [name, w, h] of VIEWS) {
    it(`fit the sky on a ${name} (${w}x${h})`, () => {
      const b = skyBand(w, h);
      for (const s of SEEDS) {
        for (const r of gardenRounds(new Rng(s)).rounds) {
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
});

describe('Night Garden levels', () => {
  it('orders the bands with level 21 last in toddler, preschool and prek', () => {
    expect(GARDEN_LEVEL).toBe(21);
    for (const b of ['toddler', 'preschool', 'prek'] as const) {
      const order = LEVELS[b]!.order!;
      expect(order[order.length - 1]).toBe(21);
    }
    expect(LEVELS.lap!.order).not.toContain(21);
    expect(LEVELS.school!.order ?? []).not.toContain(21);
  });

  it('plans level 21 as the garden plan', () => {
    expect(planFor(21)).toBe(GARDEN_PLAN);
    expect(GARDEN_PLAN).toMatchObject({ mode: 'garden', photos: 4, animals: 3 });
  });

  it('leaves levels 1-20 planned as before', () => {
    for (let l = 1; l <= 20; l++) {
      expect(planFor(l), `level ${l}`).not.toBe(GARDEN_PLAN);
      expect(planFor(l).mode, `level ${l}`).not.toBe('garden');
      if (l <= PLANS.length) expect(planFor(l).mode).toBeTruthy();
    }
    expect(planFor(18).mode).toBe('night');
  });
});
