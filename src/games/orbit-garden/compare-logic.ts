import type { Rng } from '../../engine/random';
import { hinted, newRequestTally, nextRequest, tally } from '../../progress/coach';
import { type Dir, normalizedFlight } from './logic';

export const PULLS = { weaker: 0.64, stronger: 1.44 } as const;
export type Pull = keyof typeof PULLS;
export const COMPARE_SPEEDS = [
  [0.45, 0.64, 1.2],
  [0.48, 0.82, 1.26],
] as const;

export function makeComparison(rng: Rng): { dir: Dir; pulls: readonly [Pull, Pull] } {
  return {
    dir: rng.chance(0.5) ? 1 : -1,
    pulls: rng.chance(0.5) ? ['weaker', 'stronger'] : ['stronger', 'weaker'],
  };
}

/** Reuse the unit-pull path at the exact normalized speed. Each solver runs at its own rate on the same model clock. */
export function compareFlight(speed: number, pull: Pull, dir: Dir, stepsPerCircle?: number) {
  const clockScale = Math.sqrt(PULLS[pull]);
  const path = normalizedFlight(speed / clockScale, dir, stepsPerCircle);
  return { path, clockScale, duration: path.duration / clockScale };
}

export class ComparisonProgress {
  board = 0;
  active: number | null = null;
  readonly tried = new Set<number>();
  done = false;
  private readonly score = newRequestTally();

  get hints() {
    return this.score.hints;
  }

  get result() {
    return tally(this.score);
  }

  get canAdvance() {
    return !this.done && this.active === null && this.tried.size === COMPARE_SPEEDS[this.board].length;
  }

  launch(toss: number) {
    if (this.done || this.active !== null || COMPARE_SPEEDS[this.board][toss] === undefined) return false;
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
    if (this.board === COMPARE_SPEEDS.length - 1) {
      this.done = true;
      return 'finish';
    }
    this.board++;
    this.tried.clear();
    nextRequest(this.score);
    return 'next';
  }
}
