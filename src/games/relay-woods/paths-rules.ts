import type { Rng } from '../../engine/random';
import { bridges, hasPair, isJoined, reach, samePair, type JoinPhase, type Pair } from './join-rules';

/*
 * Level 12 *Fewest new paths* (docs/definitions/relay-cases.md): level 10's board, but new paths go only on the case's
 * dotted lines, she may build several (tapping a built path's two ends again takes it away, free), and nothing is tested
 * until she taps Rain. A Rain test that leaves a bridge is one miss and keeps her paths; one that leaves none finishes.
 * The fewest new paths and the accepted sets are found by exhaustive search over the dotted lines, never stored.
 */
export type PathsCaseId = '12a' | '12b';
export interface PathsCase {
  id: PathsCaseId;
  /** Six stumps on level 10's ellipse; the pet at 0. */
  n: number;
  paths: Pair[];
  /** The pairs a new path may join. */
  dotted: Pair[];
}
export const PATHS_CASES: Record<PathsCaseId, PathsCase> = {
  '12a': {
    id: '12a',
    n: 6,
    paths: [
      [0, 1],
      [0, 5],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
    dotted: [
      [2, 3],
      [3, 5],
      [4, 5],
    ],
  },
  '12b': {
    id: '12b',
    n: 6,
    paths: [
      [0, 1],
      [0, 2],
      [2, 3],
      [2, 4],
      [2, 5],
    ],
    dotted: [
      [0, 4],
      [1, 2],
      [3, 4],
      [4, 5],
    ],
  },
};
export const PATHS_CASE_IDS = Object.keys(PATHS_CASES) as PathsCaseId[];
/** Every subset of the dotted lines (in dotted order) after which no bridge is left, smallest first. */
export function acceptedSets(c: PathsCase): Pair[][] {
  const out: Pair[][] = [];
  for (let mask = 1; mask < 1 << c.dotted.length; mask++) {
    const set = c.dotted.filter((_, i) => mask & (1 << i));
    if (bridges(c.n, [...c.paths, ...set]).length === 0) out.push(set);
  }
  return out.sort((a, b) => a.length - b.length);
}
/** The fewest new paths that leave no bridge, and every set of that size. */
export function pathsPar(c: PathsCase): { par: number; sets: Pair[][] } {
  const all = acceptedSets(c);
  if (!all.length) throw new Error(`No dotted set saves ${c.id}`);
  const par = all[0].length;
  return { par, sets: all.filter((s) => s.length === par) };
}
export interface PathsRound {
  case: PathsCase;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
  /** For joinLayout: the board's stump count. */
  board: { n: number };
}
export function pathsFixture(id: PathsCaseId = '12a', mirror = false): PathsRound {
  const c = PATHS_CASES[id];
  return { case: c, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'], board: { n: c.n } };
}
export function pathsRoundFor(rng: Rng): PathsRound {
  const c = PATHS_CASES[rng.pick(PATHS_CASE_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { case: c, mirror: rng.chance(0.5), names: ['Your pet', ...names], board: { n: c.n } };
}
export type BuildResult = 'select' | 'unselect' | 'built' | 'removed' | 'joined' | 'no-path' | 'ignored';
/** What the help glow and the ghost finger point at next: a stump to tap, or the Rain button. */
export type BuildMove = { stump: number } | 'rain';
/**
 * Level 12's rules. `choosing`: she taps stumps to build or take away dotted paths, or taps Rain; `raining` (no bridge
 * left): the cloud rains on each of the board's first bridges in turn, then `rained()` finishes; `cut` (a bridge left,
 * one miss): the cloud rains on the first bridge left in board order (the board's paths, then hers in building order)
 * and `rained()` brings it back with her paths kept; `done`: the round finishes once through `complete()`.
 */
export class Builder {
  phase: JoinPhase = 'choosing';
  selected: number | null = null;
  /** Her new paths, in the order she built them. */
  built: Pair[] = [];
  misses = 0;
  hints = 0;
  errors = 0;
  claimed = false;
  readonly par: number;
  /** The one par set the glow leads to (the first, in dotted order, if a case ever had two). */
  readonly target: Pair[];
  /** The bridges the round opens with, in board order. */
  readonly before: Pair[];
  constructor(readonly round: PathsRound) {
    const c = round.case;
    if (!isJoined(c.n, c.paths)) throw new Error('Board not joined');
    this.before = bridges(c.n, c.paths);
    const { par, sets } = pathsPar(c);
    this.par = par;
    this.target = sets[0];
  }
  get case() {
    return this.round.case;
  }
  /** Every path on the board now: the case's, then hers. */
  get paths(): Pair[] {
    return [...this.case.paths, ...this.built];
  }
  tap(i: number): BuildResult {
    if (this.phase !== 'choosing' || !Number.isInteger(i) || i < 0 || i >= this.case.n) return 'ignored';
    if (this.selected === null) {
      this.selected = i;
      return 'select';
    }
    const a = this.selected;
    this.selected = null;
    if (a === i) return 'unselect';
    const pair: Pair = [a, i];
    if (hasPair(this.case.paths, pair)) return 'joined';
    const k = this.built.findIndex((e) => samePair(e, pair));
    if (k >= 0) {
      this.built.splice(k, 1);
      return 'removed';
    }
    if (!hasPair(this.case.dotted, pair)) return 'no-path';
    this.built.push(this.case.dotted.find((e) => samePair(e, pair))!);
    return 'built';
  }
  /** The Rain test: 'safe' when no bridge is left, else 'cut' and one miss. Drops a selection. */
  rain(): 'safe' | 'cut' | 'ignored' {
    if (this.phase !== 'choosing') return 'ignored';
    this.selected = null;
    if (bridges(this.case.n, this.paths).length === 0) {
      this.phase = 'raining';
      return 'safe';
    }
    this.misses++;
    this.errors++;
    if (this.errors >= 2) this.help();
    this.phase = 'cut';
    return 'cut';
  }
  /** While `cut`: the bridge the cloud moves to (the first left, in board order) and the friends cut off from the pet. */
  cutOff(): { bridge: Pair; group: number[] } | null {
    if (this.phase !== 'cut') return null;
    const paths = this.paths,
      left = bridges(this.case.n, paths);
    if (!left.length) return null;
    const bridge = left[0],
      near = reach(
        this.case.n,
        paths.filter((e) => e !== bridge),
      );
    return { bridge, group: [...Array(this.case.n).keys()].filter((s) => !near.has(s)) };
  }
  /** The rain is over: a safe test finishes the round; a cut one brings the washed path back, her paths kept. */
  rained() {
    if (this.phase === 'raining') this.phase = 'done';
    else if (this.phase === 'cut') this.phase = 'choosing';
  }
  /** At most one hint a round (the shell's "this round was helped" flag). */
  help() {
    this.hints = 1;
  }
  /** The path the glow leads to: a built one not in the par set (to take away), else the first missing par path, else null. */
  get aim(): Pair | null {
    return (
      this.built.find((e) => !hasPair(this.target, e)) ??
      this.target.find((e) => !hasPair(this.built, e)) ??
      null
    );
  }
  /** The help glow's and the ghost finger's next move: an end of the aimed path, its other end, or Rain. */
  get next(): BuildMove {
    const aim = this.aim,
      s = this.selected;
    if (s !== null) {
      // A selection off the aimed path is tapped again to drop it.
      if (!aim || !aim.includes(s)) return { stump: s };
      return { stump: aim[0] === s ? aim[1] : aim[0] };
    }
    return aim ? { stump: aim[0] } : 'rain';
  }
  /** Whether the round used the fewest new paths possible (the closing line says so once). */
  get fewest() {
    return this.built.length === this.par;
  }
  complete(): { misses: number; hints: number } | null {
    if (this.phase !== 'done' || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints };
  }
}
