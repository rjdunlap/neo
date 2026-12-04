import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { Point } from './logic';

/*
 * Level 10 *Keep everyone joined* (docs/definitions/relay-woods-8-10.md): no message travels. Friends stand on a small
 * board with the pet at stump 0; a rain cloud hangs over a path whose loss would cut friends off (a bridge). She taps
 * two stumps to lay one new path; it is accepted when, afterwards, no single path's loss disconnects anyone.
 */
export type Pair = [number, number];
export type BoardId = 'tail' | 'two-tails' | 'line';
export interface Board {
  id: BoardId;
  /** Stumps 0…n−1 clockwise round an ellipse; the pet is at 0. */
  n: number;
  paths: Pair[];
  /** The path the cloud hangs over when the round opens (a bridge). */
  cloud: Pair;
  /**
   * The help glow's first stump: the endpoint, not the pet, of the smallest end group, so it is an endpoint of
   * every accepted new path (a rule test checks this rather than trusting it).
   */
  end: number;
}
export const BOARDS: Record<BoardId, Board> = {
  tail: {
    id: 'tail',
    n: 6,
    paths: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
    cloud: [3, 4],
    end: 5,
  },
  'two-tails': {
    id: 'two-tails',
    n: 6,
    paths: [
      [0, 1],
      [0, 5],
      [1, 5],
      [1, 2],
      [2, 3],
      [5, 4],
    ],
    cloud: [1, 2],
    end: 3,
  },
  line: {
    id: 'line',
    n: 5,
    paths: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    cloud: [2, 3],
    end: 4,
  },
};
export const BOARD_IDS = Object.keys(BOARDS) as BoardId[];
export const samePair = (a: Pair, b: Pair) =>
  (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
export const hasPair = (paths: readonly Pair[], q: Pair) => paths.some((e) => samePair(e, q));
/** The stumps reachable from `from` along `paths`. */
export function reach(n: number, paths: readonly Pair[], from = 0): Set<number> {
  const seen = new Set([from]),
    todo = [from];
  while (todo.length) {
    const at = todo.pop()!;
    for (const [a, b] of paths) {
      const o = a === at ? b : b === at ? a : -1;
      if (o >= 0 && o < n && !seen.has(o)) {
        seen.add(o);
        todo.push(o);
      }
    }
  }
  return seen;
}
export const isJoined = (n: number, paths: readonly Pair[]) => reach(n, paths).size === n;
/** The paths whose loss alone disconnects someone, in board order (brute force: remove each in turn). */
export function bridges(n: number, paths: readonly Pair[]): Pair[] {
  return paths.filter(
    (_, i) =>
      !isJoined(
        n,
        paths.filter((__, j) => j !== i),
      ),
  );
}
/** Every new pair (not already joined by a path) after which no bridge is left. */
export function accepted(b: Board): Pair[] {
  const out: Pair[] = [];
  for (let a = 0; a < b.n; a++)
    for (let c = a + 1; c < b.n; c++)
      if (!hasPair(b.paths, [a, c]) && bridges(b.n, [...b.paths, [a, c]]).length === 0) out.push([a, c]);
  return out;
}
export interface JoinRound {
  board: Board;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
}
export function joinFixture(id: BoardId = 'tail', mirror = false): JoinRound {
  const board = BOARDS[id];
  return { board, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'].slice(0, board.n) };
}
export function joinRoundFor(rng: Rng): JoinRound {
  const board = BOARDS[rng.pick(BOARD_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { board, mirror: rng.chance(0.5), names: ['Your pet', ...names.slice(0, board.n - 1)] };
}
export type JoinPhase = 'choosing' | 'raining' | 'cut' | 'done';
export type JoinResult = 'select' | 'unselect' | 'joined' | 'safe' | 'bridge' | 'ignored';
/**
 * Level 10's rules. `choosing`: she taps stumps; `raining` (an accepted path): the cloud rains on each former bridge and
 * input counts nothing; `cut` (any other new path, one miss): the cloud rains on a bridge that is left and the far friends
 * droop, then `rained()` takes both paths back; `done`: the round finishes once through `complete()`.
 */
export class Joiner {
  phase: JoinPhase = 'choosing';
  selected: number | null = null;
  /** The new path while it is tested (raining or cut), else null. */
  added: Pair | null = null;
  misses = 0;
  hints = 0;
  errors = 0;
  claimed = false;
  readonly answers: Pair[];
  /** The bridges the round opens with, in board order (the cloud rains on each once an accepted path is laid). */
  readonly before: Pair[];
  constructor(readonly round: JoinRound) {
    const b = round.board;
    if (!isJoined(b.n, b.paths)) throw new Error('Board not joined');
    this.before = bridges(b.n, b.paths);
    this.answers = accepted(b);
  }
  get board() {
    return this.round.board;
  }
  /** The paths on the board now, the new one included while it is tested. */
  get paths(): Pair[] {
    return this.added ? [...this.board.paths, this.added] : [...this.board.paths];
  }
  tap(i: number): JoinResult {
    if (this.phase !== 'choosing' || !Number.isInteger(i) || i < 0 || i >= this.board.n) return 'ignored';
    if (this.selected === null) {
      this.selected = i;
      return 'select';
    }
    const a = this.selected;
    this.selected = null;
    if (a === i) return 'unselect';
    const pair: Pair = [a, i];
    if (hasPair(this.board.paths, pair)) return 'joined';
    this.added = pair;
    if (hasPair(this.answers, pair)) {
      this.phase = 'raining';
      return 'safe';
    }
    this.misses++;
    this.errors++;
    if (this.errors >= 2) this.help();
    this.phase = 'cut';
    return 'bridge';
  }
  /** While `cut`: the bridge the cloud moves to (the first left, in board order) and the friends cut off from the pet. */
  cutOff(): { bridge: Pair; group: number[] } | null {
    if (this.phase !== 'cut') return null;
    const paths = this.paths,
      left = bridges(this.board.n, paths);
    if (!left.length) return null;
    const bridge = left[0],
      near = reach(
        this.board.n,
        paths.filter((e) => !samePair(e, bridge)),
      );
    return { bridge, group: [...Array(this.board.n).keys()].filter((s) => !near.has(s)) };
  }
  /** The rain is over: an accepted path finishes the round; a wrong one goes back (with the washed path) to try again. */
  rained() {
    if (this.phase === 'raining') this.phase = 'done';
    else if (this.phase === 'cut') {
      this.added = null;
      this.phase = 'choosing';
    }
  }
  /** Start over: drops a selection. Counts nothing. */
  reset(): boolean {
    if (this.phase !== 'choosing') return false;
    this.selected = null;
    return true;
  }
  /** At most one hint a round (the shell's "this round was helped" flag). A selection with no accepted partner is dropped. */
  help() {
    this.hints = 1;
    if (this.selected !== null && this.partner(this.selected) === null) this.selected = null;
  }
  /** An accepted partner of stump `s`, the smallest, or null. */
  partner(s: number): number | null {
    const ps = this.answers.filter((p) => p.includes(s)).map((p) => (p[0] === s ? p[1] : p[0]));
    return ps.length ? Math.min(...ps) : null;
  }
  /** The stump the help glow and the ghost finger point at: the selection's accepted partner, else the board's end stump. */
  get glow(): number {
    if (this.selected !== null) {
      const p = this.partner(this.selected);
      // A selection with no accepted partner: tap it again to drop it (help() drops it too).
      return p ?? this.selected;
    }
    return this.board.end;
  }
  complete(): { misses: number; hints: number } | null {
    if (this.phase !== 'done' || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints };
  }
}
export interface JoinBoxes {
  stumps: Point[];
  reset: Point;
  help: Point;
}
/**
 * Level 10's layout: stumps on an ellipse from the top, clockwise, turned half a step when the count is even so no stump
 * sits bottom-middle above the buttons. Upright the ellipse fills the height between the request and the buttons;
 * sideways it is wide and short. Mirroring reflects x about the centre.
 */
export function joinLayout(v: View, r: { board: { n: number }; mirror: boolean }): JoinBoxes {
  const portrait = v.h > v.w,
    n = r.board.n;
  let cx: number, cy: number, rx: number, ry: number;
  if (portrait) {
    const top = 250,
      bottom = v.h - 140;
    cx = v.w / 2 + 24;
    cy = (top + bottom) / 2;
    rx = 270;
    ry = Math.min(420, (bottom - top - 120) / 2);
  } else {
    cx = (v.w + 96) / 2;
    cy = 430;
    rx = Math.min(440, (v.w - 300) / 2);
    ry = 150;
  }
  const turn = n % 2 === 0 ? 0.5 : 0;
  const stumps = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + ((i + turn) * 2 * Math.PI) / n,
      x = cx + rx * Math.cos(a);
    return { x: r.mirror ? 2 * cx - x : x, y: cy + ry * Math.sin(a) };
  });
  return {
    stumps,
    reset: { x: cx - 100, y: v.h - 68 },
    help: { x: cx + 100, y: v.h - 68 },
  };
}
