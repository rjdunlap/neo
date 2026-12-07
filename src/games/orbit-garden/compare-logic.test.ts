import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import {
  compareFlight,
  COMPARE_SPEEDS,
  ComparisonProgress,
  HEIGHT_SPEEDS,
  heightFlight,
  HEIGHTS,
  makeComparison,
  makeHeightComparison,
  PULLS,
} from './compare-logic';
import {
  describeLevel,
  type Dir,
  EDGE_R,
  formulaR,
  LEVELS,
  normalizedFlight,
  PLAYBACK_RATE,
  pointAt,
  radiusAt,
  startEnergy,
  WORLD_R,
} from './logic';

const DIRECTIONS: Dir[] = [1, -1];
const WORLDS = ['weaker', 'stronger'] as const;
const ENDINGS = [
  [
    ['landed', 'landed'],
    ['round', 'landed'],
    ['away', 'round'],
  ],
  [
    ['landed', 'landed'],
    ['round', 'round'],
    ['away', 'round'],
  ],
] as const;
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const;

describe('Orbit Garden level 5, paired flights', () => {
  it('keeps the authored absolute speeds and separates the school and grown-up ladders', () => {
    expect(COMPARE_SPEEDS).toEqual([
      [0.45, 0.64, 1.2],
      [0.48, 0.82, 1.26],
    ]);
    expect(PULLS).toEqual({ weaker: 0.64, stronger: 1.44 });
    expect((2 * Math.PI) / PLAYBACK_RATE).toBeCloseTo(5, 12);
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([1, 2, 3, 5, 6]);
    expect(levelsInOrder(rangeFor(LEVELS, 'grownup'))).toEqual([1, 2, 3, 4, 5, 6]);
    expect(describeLevel(5)).toContain('Two worlds');
    expect(describeLevel(6)).toBe('A second starting height: compare a higher and a lower toss.');
  });

  it.each([2000, 4000])(
    'matches all twelve outcomes and timing at %i steps per circle in both directions',
    (steps) => {
      for (const dir of DIRECTIONS)
        for (const [board, speeds] of COMPARE_SPEEDS.entries())
          for (const [toss, speed] of speeds.entries())
            for (const [side, pull] of WORLDS.entries()) {
              const { path, clockScale, duration } = compareFlight(speed, pull, dir, steps);
              const normalization = Math.sqrt(PULLS[pull]);
              const normalizedSpeed = speed / normalization;
              const ending = ENDINGS[board][toss][side];
              expect(path.speed).toBeCloseTo(normalizedSpeed, 12);
              expect(path.dir).toBe(dir);
              expect(path.ending).toBe(ending);
              expect(path.points[0]).toEqual({ x: 0, y: 1 });
              expect(Math.sign(path.points[1].x)).toBe(dir);
              expect(clockScale).toBeCloseTo(normalization, 12);
              expect(duration).toBeCloseTo(path.duration / normalization, 12);
              expect(duration / PLAYBACK_RATE).toBeLessThan(7);
              expect(path.drift).toBeLessThan(1e-3);
              const end = path.points.at(-1)!;
              const pastEnd = pointAt(path, (duration + 1) * clockScale);
              expect(pastEnd.x).toBeCloseTo(end.x, 12);
              expect(pastEnd.y).toBeCloseTo(end.y, 12);
              expect(pointAt(path, path.dt / 2).x).toBeCloseTo(path.points[1].x / 2, 12);
              if (ending === 'round') {
                const farSide = normalizedSpeed ** 2 / (2 - normalizedSpeed ** 2);
                expect(Math.min(farSide - WORLD_R, EDGE_R - farSide)).toBeGreaterThan(0.05);
                expect(radiusAt(path, Math.PI)).toBeCloseTo(farSide, 3);
                expect(end).toEqual({ x: 0, y: 1 });
                expect(path.swept.at(-1)).toBeCloseTo(2 * Math.PI, 9);
                expect(path.gap).toBeLessThan(0.007);
              } else if (ending === 'away') {
                expect(startEnergy(normalizedSpeed)).toBeGreaterThan(0);
                expect(Math.hypot(end.x, end.y)).toBeCloseTo(EDGE_R, 4);
              } else {
                const farSide = normalizedSpeed ** 2 / (2 - normalizedSpeed ** 2);
                expect(farSide).toBeLessThan(WORLD_R);
                expect(Math.hypot(end.x, end.y)).toBeCloseTo(WORLD_R, 4);
              }
            }
    },
  );

  it('caches exact normalized paths while starting both pods on the same clock', () => {
    const speed = COMPARE_SPEEDS[0][1];
    const weak = compareFlight(speed, 'weaker', 1);
    const strong = compareFlight(speed, 'stronger', 1);
    expect(strong.duration).toBeLessThan(weak.duration);
    expect(compareFlight(speed, 'weaker', 1).path).toBe(weak.path);
    // These normalized speeds round to the same hundredth. Their actual paths still differ.
    const nearby = compareFlight(speed + 0.001, 'weaker', 1);
    expect(Math.round(nearby.path.speed * 100)).toBe(Math.round(weak.path.speed * 100));
    expect(nearby.path).not.toBe(weak.path);
    expect(nearby.path.points[1].x).not.toBe(weak.path.points[1].x);
    expect(compareFlight(speed, 'weaker', -1).path).not.toBe(weak.path);
    expect(compareFlight(speed, 'weaker', 1, 4000).path).not.toBe(weak.path);
  });

  it('seeds both directions and side orders, with outcomes following the world after a swap', () => {
    const patterns = new Set<string>();
    for (let seed = 0; seed < 80; seed++) {
      const comparison = makeComparison(new Rng(seed));
      const { dir, pulls } = comparison;
      expect(comparison).toEqual(makeComparison(new Rng(seed)));
      expect([...pulls].sort()).toEqual(['stronger', 'weaker']);
      patterns.add(`${dir}:${pulls[0]}`);
      const displayed = pulls.map((pull) => compareFlight(COMPARE_SPEEDS[0][1], pull, dir).path.ending);
      expect(displayed).toEqual(pulls[0] === 'weaker' ? ['round', 'landed'] : ['landed', 'round']);
    }
    expect(patterns.size).toBe(4);
  });
});

describe('Orbit Garden level 5, experimenting', () => {
  it('accepts any order on both gardens, counts a toss when it settles, and finishes once', () => {
    for (const first of ORDERS)
      for (const second of ORDERS) {
        const progress = new ComparisonProgress();
        for (const [board, order] of [first, second].entries()) {
          expect(progress.board).toBe(board);
          expect(progress.tried.size).toBe(0);
          expect(progress.advance()).toBeNull();
          for (const [completed, toss] of order.entries()) {
            expect(progress.launch(toss)).toBe(true);
            expect(progress.active).toBe(toss);
            expect(progress.launch(order[0])).toBe(false);
            expect(progress.advance()).toBeNull();
            expect(progress.tried.size).toBe(completed);
            progress.settle();
            expect(progress.active).toBeNull();
            expect(progress.tried.has(toss)).toBe(true);
            expect(progress.canAdvance).toBe(completed === 2);
          }
          expect(progress.advance()).toBe(board === 0 ? 'next' : 'finish');
        }
        expect(progress.done).toBe(true);
        expect(progress.result).toEqual({ misses: 0, hints: 0 });
        expect(progress.advance()).toBeNull();
        expect(progress.launch(0)).toBe(false);
      }
  });

  it('allows replay before or after all tosses with no extra progress', () => {
    const progress = new ComparisonProgress();
    expect(progress.launch(-1)).toBe(false);
    expect(progress.launch(3)).toBe(false);
    progress.settle();
    expect(progress.tried.size).toBe(0);
    for (let replay = 0; replay < 3; replay++) {
      expect(progress.launch(1)).toBe(true);
      progress.settle();
      expect(progress.tried.size).toBe(1);
      expect(progress.canAdvance).toBe(false);
    }
    for (const toss of [0, 2]) {
      expect(progress.launch(toss)).toBe(true);
      progress.settle();
    }
    expect(progress.canAdvance).toBe(true);
    expect(progress.launch(1)).toBe(true);
    expect(progress.canAdvance).toBe(false);
    progress.settle();
    expect(progress.tried.size).toBe(3);
    expect(progress.canAdvance).toBe(true);
  });

  it('hints middle, hard, soft, then advance and counts help at most once per board', () => {
    const progress = new ComparisonProgress();
    expect(progress.launch(1)).toBe(true);
    expect(progress.hint()).toBe(false);
    expect(progress.hints).toBe(0);
    progress.settle();
    expect(progress.advance()).toBeNull();
    // A fresh round follows the full hint order on both gardens.
    const guided = new ComparisonProgress();
    for (const [board, advance] of ['next', 'finish'].entries()) {
      for (const toss of [1, 2, 0]) {
        expect(guided.suggest()).toBe(toss);
        expect(guided.hint()).toBe(true);
        expect(guided.hints).toBe(board + 1);
        expect(guided.launch(toss)).toBe(true);
        guided.settle();
      }
      expect(guided.suggest()).toBeNull();
      expect(guided.canAdvance).toBe(true);
      expect(guided.hint()).toBe(true);
      expect(guided.hints).toBe(board + 1);
      expect(guided.advance()).toBe(advance);
    }
    expect(guided.hint()).toBe(false);
    expect(guided.result).toEqual({ misses: 0, hints: 2 });
  });
});

const HEIGHT_ROLES = ['higher', 'lower'] as const;
const HEIGHT_ENDINGS = [
  ['landed', 'landed'],
  ['round', 'landed'],
  ['away', 'round'],
] as const;

describe('Orbit Garden level 6, second starting height', () => {
  it('holds the authored speeds and heights on one board', () => {
    expect(HEIGHT_SPEEDS).toEqual([[0.45, 0.7, 1.45]]);
    expect(HEIGHTS).toEqual({ higher: 1, lower: 0.6 });
  });

  it.each([2000, 4000])(
    'matches all six height/speed outcomes, clearances and timing at %i steps per circle in both directions',
    (steps) => {
      for (const dir of DIRECTIONS)
        for (const [toss, speed] of HEIGHT_SPEEDS[0].entries())
          for (const [side, role] of HEIGHT_ROLES.entries()) {
            const r0 = HEIGHTS[role];
            const { path, clockScale, duration } = heightFlight(speed, role, dir, steps);
            const ending = HEIGHT_ENDINGS[toss][side];
            expect(path.speed).toBe(speed);
            expect(path.dir).toBe(dir);
            expect(path.ending).toBe(ending);
            expect(path.ending).not.toBe('limit');
            expect(clockScale).toBe(1);
            expect(duration).toBe(path.duration);
            expect(duration / PLAYBACK_RATE).toBeLessThan(3.7);
            expect(path.drift).toBeLessThan(1e-3);
            expect(path.points[0]).toEqual({ x: 0, y: r0 });
            expect(Math.sign(path.points[1].x)).toBe(dir);
            const end = path.points.at(-1)!;
            const farSide = formulaR(speed, Math.PI, r0);
            if (ending === 'round') {
              expect(end).toEqual({ x: 0, y: r0 });
              expect(path.swept.at(-1)).toBeCloseTo(2 * Math.PI, 9);
              expect(path.gap).toBeLessThan(0.007);
              expect(radiusAt(path, Math.PI)).toBeCloseTo(farSide, 3);
              if (role === 'higher') expect(farSide - WORLD_R).toBeGreaterThanOrEqual(0.074);
              else expect(EDGE_R - farSide).toBeGreaterThanOrEqual(0.37);
            } else if (ending === 'away') {
              expect(startEnergy(speed, r0)).toBeCloseTo(0.05125, 6);
              expect(startEnergy(speed, r0)).toBeGreaterThan(0);
              expect(Math.hypot(end.x, end.y)).toBeCloseTo(EDGE_R, 4);
            } else {
              expect(farSide).toBeLessThan(0.15);
              expect(Math.hypot(end.x, end.y)).toBeCloseTo(WORLD_R, 4);
            }
          }
    },
  );

  it('reproduces radius 1 flights and gives the lower launch its own cache entry', () => {
    const def = normalizedFlight(0.7, 1);
    const higher = heightFlight(0.7, 'higher', 1);
    const lower = heightFlight(0.7, 'lower', 1);
    expect(higher.path).toBe(def);
    expect(lower.path).not.toBe(higher.path);
    expect(lower.path.points[0]).toEqual({ x: 0, y: 0.6 });
  });

  it('seeds both directions and side orders, with outcomes following launch height after a swap', () => {
    const patterns = new Set<string>();
    for (let seed = 0; seed < 80; seed++) {
      const comparison = makeHeightComparison(new Rng(seed));
      const { dir, heights } = comparison;
      expect(comparison).toEqual(makeHeightComparison(new Rng(seed)));
      expect([...heights].sort()).toEqual(['higher', 'lower']);
      patterns.add(`${dir}:${heights[0]}`);
      const middle = heights.map((h) => heightFlight(HEIGHT_SPEEDS[0][1], h, dir).path.ending);
      expect(middle).toEqual(heights[0] === 'higher' ? ['round', 'landed'] : ['landed', 'round']);
      const hard = heights.map((h) => heightFlight(HEIGHT_SPEEDS[0][2], h, dir).path.ending);
      expect(hard).toEqual(heights[0] === 'higher' ? ['away', 'round'] : ['round', 'away']);
    }
    expect(patterns.size).toBe(4);
  });

  it('accepts any toss order on one board, preserves progress on replay, hints in order and finishes once', () => {
    for (const order of ORDERS) {
      const progress = new ComparisonProgress(HEIGHT_SPEEDS);
      expect(progress.canAdvance).toBe(false);
      for (const [done, toss] of order.entries()) {
        expect(progress.launch(toss)).toBe(true);
        expect(progress.canAdvance).toBe(false);
        progress.settle();
        expect(progress.tried.size).toBe(done + 1);
      }
      expect(progress.canAdvance).toBe(true);
      expect(progress.launch(order[0])).toBe(true);
      progress.settle();
      expect(progress.tried.size).toBe(3);
      expect(progress.advance()).toBe('finish');
      expect(progress.done).toBe(true);
      expect(progress.advance()).toBeNull();
      expect(progress.result).toEqual({ misses: 0, hints: 0 });
    }

    const guided = new ComparisonProgress(HEIGHT_SPEEDS);
    for (const toss of [1, 2, 0]) {
      expect(guided.suggest()).toBe(toss);
      expect(guided.hint()).toBe(true);
      expect(guided.hints).toBe(1);
      expect(guided.launch(toss)).toBe(true);
      guided.settle();
    }
    expect(guided.suggest()).toBeNull();
    expect(guided.hint()).toBe(true);
    expect(guided.hints).toBe(1);
    expect(guided.advance()).toBe('finish');
    expect(guided.result).toEqual({ misses: 0, hints: 1 });
  });
});
