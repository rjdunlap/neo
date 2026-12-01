import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  type Dir,
  EDGE_R,
  flight,
  formulaR,
  HOOP_HALF,
  hintFor,
  HOOP_HALF_3,
  judge,
  makeRound,
  passHoop,
  pointAt,
  radiusAt,
  SPEED,
  startEnergy,
  type Toss,
  TOSSES,
  WORLD_R,
} from './logic';

const DIRS: Dir[] = [1, -1];
const LOOPS: Toss[] = ['middle', 'dip', 'lowDip', 'middleDip', 'highDip', 'round'];
const ALL: Toss[] = ['soft', 'middle', 'hard', 'dip', 'lowDip', 'middleDip', 'highDip', 'round'];
const FOUR: Toss[] = ['lowDip', 'middleDip', 'highDip', 'round'];
const HOOP_ANGLES = [105, 120, 240, 255];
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
      expect([90, 180, 270].map(deg).some((a) => Math.abs(a - g.hoops[0].theta) < 1e-9)).toBe(true);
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
        seen.add(`${round.dir}:${g.target}:${Math.round(rad(g.hoops[0].theta))}`);
        expect(g.hoops[0].r).toBeCloseTo(formulaR(SPEED[g.target], g.hoops[0].theta), 12);
        const through = round.tosses.filter((t) => judge(g, t, round.dir) === 'through');
        expect(through).toEqual([g.target]);
        expect(judge(g, hintFor(g), round.dir)).toBe('through');
        for (const t of round.tosses) {
          if (t === g.target) continue;
          const r = radiusAt(flight(t, round.dir), g.hoops[0].theta)!;
          expect(Math.abs(r - g.hoops[0].r)).toBeGreaterThan(2 * HOOP_HALF);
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

describe('Orbit Garden level 3, two hoops on one trail', () => {
  it.each([2000, 4000])(
    'the four tosses go round at %i steps, drift under 1e-3, closest approach above 0.45',
    (steps) => {
      expect(TOSSES[3]).toEqual(FOUR);
      for (const t of FOUR)
        for (const dir of DIRS) {
          const f = flight(t, dir, steps);
          expect(f.ending).toBe('round');
          expect(f.drift).toBeLessThan(1e-3);
          expect(Math.min(...f.points.map((p) => Math.hypot(p.x, p.y)))).toBeGreaterThan(0.45);
        }
    },
  );

  it('trails never cross: at every hoop angle the four solver radii rise with speed', () => {
    for (const dir of DIRS)
      for (const a of HOOP_ANGLES) {
        const rs = FOUR.map((t) => radiusAt(flight(t, dir), deg(a))!);
        for (let i = 1; i < rs.length; i++) expect(rs[i]).toBeGreaterThan(rs[i - 1] + 0.12);
      }
  });

  const gardens = Array.from({ length: 120 }, (_, seed) => makeRound(3, new Rng(seed)));

  it('every garden: exactly one toss passes both hoops, the 2nd or 3rd, each hoop passes two, the hint names it', () => {
    const kinds = new Set<string>();
    for (const round of gardens) {
      expect(round.tosses).toEqual(FOUR);
      expect(round.gardens).toHaveLength(2);
      for (const g of round.gardens) {
        expect(g.hoops).toHaveLength(2);
        const [near, far] = g.hoops;
        expect([105, 120].map(deg).some((a) => Math.abs(a - near.theta) < 1e-9)).toBe(true);
        expect([240, 255].map(deg).some((a) => Math.abs(a - far.theta) < 1e-9)).toBe(true);
        for (const h of g.hoops) {
          expect(h.half).toBe(HOOP_HALF_3);
          expect(FOUR.filter((t) => passHoop(flight(t, round.dir), h) === 'through')).toHaveLength(2);
        }
        const through = FOUR.filter((t) => judge(g, t, round.dir) === 'through');
        expect(through).toEqual([g.target]);
        expect([FOUR[1], FOUR[2]]).toContain(g.target);
        expect(hintFor(g)).toBe(g.target);
        const nearPair = FOUR.filter((t) => passHoop(flight(t, round.dir), near) === 'through').join('+');
        kinds.add(
          `${round.dir}:${g.target}:${nearPair}:${Math.round(rad(near.theta))}:${Math.round(rad(far.theta))}`,
        );
      }
    }
    // Both directions, both finishers, both pair placements and both angles of each hoop turn up.
    expect(kinds.size).toBe(2 * 2 * 2 * 2 * 2);
  });

  it.each([2000, 4000])(
    'margins at %i steps: passing trails 0.05 inside each edge, the others 0.05 outside',
    (steps) => {
      for (const round of gardens)
        for (const g of round.gardens)
          for (const h of g.hoops)
            for (const t of FOUR) {
              const d = Math.abs(radiusAt(flight(t, round.dir, steps), h.theta)! - h.r);
              const passes = passHoop(flight(t, round.dir), h) === 'through';
              if (passes) expect(h.half - d).toBeGreaterThanOrEqual(0.05);
              else expect(d - h.half).toBeGreaterThanOrEqual(0.05);
            }
    },
  );

  it('each round has one garden per finisher, and two seeds differ', () => {
    for (const round of gardens)
      expect(round.gardens.map((g) => g.target).sort()).toEqual(['highDip', 'middleDip']);
    const sig = (seed: number) =>
      JSON.stringify(makeRound(3, new Rng(seed)).gardens.map((g) => [g.target, g.hoops.map((h) => h.theta)]));
    expect(new Set(Array.from({ length: 10 }, (_, s) => sig(s))).size).toBeGreaterThan(1);
  });

  it('a free try points one way: every miss is all inside or all wide, and the result says which', () => {
    for (const round of gardens)
      for (const g of round.gardens)
        for (const t of FOUR) {
          if (t === g.target) continue;
          const each = g.hoops.map((h) => passHoop(flight(t, round.dir), h)).filter((e) => e !== 'through');
          expect(new Set(each).size).toBe(1);
          const softer = SPEED[t] < SPEED[g.target];
          expect(each[0]).toBe(softer ? 'inside' : 'wide');
          const result = judge(g, t, round.dir);
          const one = each.length === 1;
          expect(result).toBe(softer ? (one ? 'oneInside' : 'inside') : one ? 'oneWide' : 'wide');
        }
  });
});
