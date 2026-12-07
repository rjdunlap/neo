import type { Rng } from '../../engine/random';
import { hinted, newRequestTally, nextRequest, tally } from '../../progress/coach';
import { type Dir, normalizedFlight } from './logic';

export const PULLS = { weaker: 0.64, stronger: 1.44 } as const;
export type Pull = keyof typeof PULLS;
export const COMPARE_SPEEDS = [
  [0.45, 0.64, 1.2],
  [0.48, 0.82, 1.26],
] as const;

export const HEIGHTS = { higher: 1, lower: 0.6 } as const;
export type Height = keyof typeof HEIGHTS;
export const HEIGHT_SPEEDS = [[0.45, 0.7, 1.45]] as const;

function pickPair<T>(rng: Rng, a: T, b: T): { dir: Dir; pair: readonly [T, T] } {
  return {
    dir: rng.chance(0.5) ? 1 : -1,
    pair: rng.chance(0.5) ? [a, b] : [b, a],
  };
}

export function makeComparison(rng: Rng): { dir: Dir; pulls: readonly [Pull, Pull] } {
  const { dir, pair: pulls } = pickPair<Pull>(rng, 'weaker', 'stronger');
  return { dir, pulls };
}

export function makeHeightComparison(rng: Rng): { dir: Dir; heights: readonly [Height, Height] } {
  const { dir, pair: heights } = pickPair<Height>(rng, 'higher', 'lower');
  return { dir, heights };
}

/** Reuse the unit-pull path at the exact normalized speed. Each solver runs at its own rate on the same model clock. */
export function compareFlight(speed: number, pull: Pull, dir: Dir, stepsPerCircle?: number) {
  const clockScale = Math.sqrt(PULLS[pull]);
  const path = normalizedFlight(speed / clockScale, dir, stepsPerCircle);
  return { path, clockScale, duration: path.duration / clockScale };
}

/** Identical worlds (GM = 1, clockScale = 1) with different starting radii. */
export function heightFlight(speed: number, height: Height, dir: Dir, stepsPerCircle?: number) {
  const path = normalizedFlight(speed, dir, stepsPerCircle, HEIGHTS[height]);
  return { path, clockScale: 1, duration: path.duration };
}

export class ComparisonProgress {
  board = 0;
  active: number | null = null;
  readonly tried = new Set<number>();
  done = false;
  private readonly score = newRequestTally();

  constructor(private readonly boards: readonly (readonly number[])[] = COMPARE_SPEEDS) {}

  get hints() {
    return this.score.hints;
  }

  get result() {
    return tally(this.score);
  }

  get canAdvance() {
    return !this.done && this.active === null && this.tried.size === this.boards[this.board].length;
  }

  launch(toss: number) {
    if (this.done || this.active !== null || this.boards[this.board][toss] === undefined) return false;
    this.active = toss;
    return true;
  }

  settle() {
    if (this.active === null) return;
    this.tried.add(this.active);
    this.active = null;
  }

  suggest() {
    return [1, 2, 0].find((toss) => !this.tried.has(toss)) ?? null;
  }

  hint() {
    if (this.done || this.active !== null) return false;
    if (!this.score.helped) {
      this.score.helped = true;
      hinted(this.score);
    }
    return true;
  }

  advance(): 'next' | 'finish' | null {
    if (!this.canAdvance) return null;
    if (this.board === this.boards.length - 1) {
      this.done = true;
      return 'finish';
    }
    this.board++;
    this.tried.clear();
    nextRequest(this.score);
    return 'next';
  }
}
