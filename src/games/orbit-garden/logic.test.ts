import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  type Dir,
  EDGE_R,
  flight,
  formulaR,
  HOOP_HALF,
  hintFor,
  judge,
  makeRound,
  pointAt,
  radiusAt,
  SPEED,
  startEnergy,
  type Toss,
  WORLD_R,
} from './logic';

const DIRS: Dir[] = [1, -1];
const LOOPS: Toss[] = ['middle', 'dip', 'middleDip', 'round'];
const ALL: Toss[] = ['soft', 'middle', 'hard', 'dip', 'middleDip', 'round'];
const deg = (d: number) => (d * Math.PI) / 180;
const rad = (r: number) => (r * 180) / Math.PI;
const last = <T>(a: T[]) => a[a.length - 1];

describe('Orbit Garden flights', () => {
  it.each([2000, 4000])(
    'endings at %i steps per circle: soft lands, hard leaves, the rest go round',
    (steps) => {
      for (const dir of DIRS) {
        expect(flight('soft', dir, steps).ending).toBe('landed');
        expect(flight('hard', dir, steps).ending).toBe('away');
        for (const t of LOOPS) expect(flight(t, dir, steps).ending).toBe('round');
      }
    },
  );

  it.each([2000, 4000])(
    'accuracy at %i steps: far sides, landing and exit angles match the formula',
    (steps) => {
      for (const t of LOOPS) {
        const v = SPEED[t];
        expect(Math.abs(radiusAt(flight(t, 1, steps), Math.PI)! - (v * v) / (2 - v * v))).toBeLessThan(1e-3);
      }
      // Formula: the soft toss reaches r = 0.25 at 76.2°, the hard toss r = 1.4 at 57.9°.
      expect(Math.abs(rad(last(flight('soft', 1, steps).swept)) - 76.2)).toBeLessThan(2);
      expect(Math.abs(rad(last(flight('hard', 1, steps).swept)) - 57.9)).toBeLessThan(2);
      expect(
        Math.hypot(last(flight('soft', 1, steps).points).x, last(flight('soft', 1, steps).points).y),
      ).toBeCloseTo(WORLD_R, 4);
      const away = last(flight('hard', 1, steps).points);
      expect(Math.hypot(away.x, away.y)).toBeCloseTo(EDGE_R, 4);
    },
  );

  it('energy drifts less than 1e-3 on every trail, and the hard toss is unbound', () => {
    for (const t of ALL) expect(flight(t, 1).drift).toBeLessThan(1e-3);
    expect(startEnergy(SPEED.hard)).toBeGreaterThan(0);
  });

  it('is repeatable and mirrored: the same toss gives the same trail, the other direction its mirror image', () => {
    for (const t of ALL) {
      const a = flight(t, 1);
      const b = flight(t, 1, 2000);
      expect(b).toBe(a);
      const m = flight(t, -1);
      expect(m.points.length).toBe(a.points.length);
      a.points.forEach((p, i) => {
        expect(m.points[i].x).toBeCloseTo(-p.x, 12);
        expect(m.points[i].y).toBeCloseTo(p.y, 12);
      });
    }
  });

  it('margins: soft dips well inside the world, hard is well unbound, middle holds the circle', () => {
    const v = SPEED.soft;
    expect(WORLD_R - (v * v) / (2 - v * v)).toBeGreaterThanOrEqual(0.1);
    expect(startEnergy(SPEED.hard)).toBeGreaterThanOrEqual(0.25);
    for (const p of flight('middle', 1).points) expect(Math.abs(Math.hypot(p.x, p.y) - 1)).toBeLessThan(1e-3);
  });

  it('a round trail returns to the basket: the crossing was within 0.007 and the end is the start', () => {
    for (const t of LOOPS)
      for (const dir of DIRS) {
        const f = flight(t, dir);
        expect(f.gap).toBeLessThan(0.007);
        expect(Math.hypot(last(f.points).x, last(f.points).y - 1)).toBeLessThan(1e-6);
        expect(last(f.swept)).toBeCloseTo(2 * Math.PI, 9);
      }
  });

  it('plays back along the trail: the start at time 0, the ending at its duration', () => {
    for (const t of ALL) {
      const f = flight(t, 1);
      expect(pointAt(f, 0)).toEqual({ x: 0, y: 1 });
      const end = pointAt(f, f.duration);
      expect(end.x).toBeCloseTo(last(f.points).x, 9);
      expect(end.y).toBeCloseTo(last(f.points).y, 9);
    }
  });
});

describe('Orbit Garden gardens', () => {
  it('level 1: only the middle toss finishes, whatever the hoop angle and direction', () => {
    for (let seed = 0; seed < 60; seed++) {
      const round = makeRound(1, new Rng(seed));
      expect(round.gardens).toHaveLength(1);
      const g = round.gardens[0];
      expect([90, 180, 270].map(deg).some((a) => Math.abs(a - g.hoop.theta) < 1e-9)).toBe(true);
      expect(judge(g, 'soft', round.dir)).toBe('landed');
      expect(judge(g, 'hard', round.dir)).toBe('away');
      expect(judge(g, 'middle', round.dir)).toBe('through');
      expect(judge(g, hintFor(g), round.dir)).toBe('through');
    }
  });

  it('level 2: three gardens, each toss the target once, exactly one toss passes each hoop, others 0.16 clear', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 80; seed++) {
      const round = makeRound(2, new Rng(seed));
      expect(round.gardens.map((g) => g.target).sort()).toEqual(['dip', 'middleDip', 'round'].sort());
      for (const g of round.gardens) {
        seen.add(`${round.dir}:${g.target}:${Math.round(rad(g.hoop.theta))}`);
        expect(g.hoop.r).toBeCloseTo(formulaR(SPEED[g.target], g.hoop.theta), 12);
        const through = round.tosses.filter((t) => judge(g, t, round.dir) === 'through');
        expect(through).toEqual([g.target]);
        expect(judge(g, hintFor(g), round.dir)).toBe('through');
        for (const t of round.tosses) {
          if (t === g.target) continue;
          const r = radiusAt(flight(t, round.dir), g.hoop.theta)!;
          expect(Math.abs(r - g.hoop.r)).toBeGreaterThan(2 * HOOP_HALF);
          // A softer toss dips inside the hoop; a harder one passes wide of it.
          expect(judge(g, t, round.dir)).toBe(SPEED[t] < SPEED[g.target] ? 'inside' : 'wide');
        }
      }
    }
    // Every target, angle and direction turns up.
    expect(seen.size).toBe(2 * 3 * 3);
  });

  it('the hoops sit where the solver passes: the target trail within a hundredth of each hoop', () => {
    for (const t of ['dip', 'middleDip', 'round'] as Toss[])
      for (const a of [120, 180, 240])
        expect(Math.abs(radiusAt(flight(t, 1), deg(a))! - formulaR(SPEED[t], deg(a)))).toBeLessThan(1e-2);
  });
});
