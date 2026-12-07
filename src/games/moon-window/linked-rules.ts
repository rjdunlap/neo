import type { Rng } from '../../engine/random';
import { ALL_STOPS, differsEnough, lit, mirrorOf, STOPS } from './cycle';

// Levels 5–6, Linked views ------------------------------------------------------------------------------

/** Two stops that differ enough and are not mirror twins, so the lit amount alone tells them apart. */
const apart = (a: number, b: number) => a !== b && b !== mirrorOf(a) && differsEnough(a, b);

/** Level 5: a strip of five views in model order, one frame empty, and three cards for it. */
export interface Strip {
  /** The five stops, left to right, `s, s+1, … s+4` (mod 8). */
  stops: number[];
  /** Which frame is empty: 1, 2 or 3 (never the first or last). */
  gap: number;
  /** Three cards; exactly one is the gap's stop. */
  cards: [number, number, number];
  answer: 0 | 1 | 2;
}
export const STRIP_LEN = 5;
export const STRIPS = 2;
export const stripOf = (s: number) => Array.from({ length: STRIP_LEN }, (_, i) => (s + i) % STOPS);
export const gapStop = (st: Strip) => st.stops[st.gap];

/** Two wrong cards for a gap at `g`: different lit amounts from it and from each other, never its mirror twin. */
function distractors(rng: Rng, g: number): [number, number] {
  const first = rng.pick(ALL_STOPS.filter((k) => apart(g, k)));
  const second = rng.pick(ALL_STOPS.filter((k) => apart(g, k) && Math.abs(lit(k) - lit(first)) > 1e-9));
  return [first, second];
}

/** The authored first round: slice, half, ?, full, most (the gap is most), then half, slice, ?, slice, half (sky only). */
export const AUTHORED_STRIPS: Strip[] = [
  { stops: stripOf(1), gap: 2, cards: [3, 1, 0], answer: 0 },
  { stops: stripOf(6), gap: 2, cards: [4, 0, 5], answer: 1 },
];
export function recordStrips(rng: Rng, authored: boolean): Strip[] {
  if (authored) return AUTHORED_STRIPS.map((s) => ({ ...s, stops: [...s.stops], cards: [...s.cards] }));
  const strips: Strip[] = [];
  let lastSlot = -1;
  for (let i = 0; i < STRIPS; i++) {
    const stops = stripOf(rng.int(0, STOPS - 1));
    const gap = rng.int(1, STRIP_LEN - 2);
    const g = stops[gap];
    const [a, b] = distractors(rng, g);
    const answer = rng.pick([0, 1, 2].filter((x) => x !== lastSlot)) as 0 | 1 | 2;
    lastSlot = answer;
    const rest = [a, b];
    const cards = [0, 1, 2].map((x) => (x === answer ? g : rest.shift()!)) as [number, number, number];
    strips.push({ stops, gap, cards, answer });
  }
  return strips;
}

/** Level 6: three open stops on the path, the look to make, and where the Moon starts. */
export interface OrbitBoard {
  open: [number, number, number];
  target: number;
  start: number;
  /** Board 3: the window stays shut while she moves; Check opens it. */
  predict: boolean;
}
export const ORBIT_BOARDS = 3;
export const AUTHORED_ORBIT: OrbitBoard[] = [
  { open: [0, 2, 4], target: 4, start: 0, predict: false },
  { open: [1, 2, 4], target: 2, start: 4, predict: false },
  { open: [0, 3, 6], target: 3, start: 6, predict: true },
];
export function orbitBoards(rng: Rng, authored: boolean): OrbitBoard[] {
  if (authored) return AUTHORED_ORBIT.map((b) => ({ ...b, open: [...b.open] }));
  const targets = rng.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, ORBIT_BOARDS);
  return targets.map((t, i) => {
    const [a, b] = rng.shuffle(ALL_STOPS.filter((k) => apart(t, k))).slice(0, 2);
    const open = [t, a, b].sort((x, y) => x - y) as [number, number, number];
    return { open, target: t, start: rng.pick([a, b]), predict: i === ORBIT_BOARDS - 1 };
  });
}

export type CheckResult = 'right' | 'wrong' | 'ignore';

/**
 * The accounting both linked levels share: one miss per wrong choice per board (the same wrong choice again is
 * ignored); after two misses only the answer is left, so it glows and that counts no hint; Show a hint before that glows
 * the answer and counts one hint per board.
 */
class ChoiceRound<B> {
  index = 0;
  misses = 0;
  hints = 0;
  readonly tried = new Set<number>();
  hinted = false;

  constructor(
    readonly boards: B[],
    private readonly answerOf: (b: B) => number,
  ) {}

  get board(): B {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && (this.hinted || this.tried.size >= 2);
  }
  /** The answer: the card slot (level 5) or the stop (level 6). */
  hintFor(): number {
    return this.answerOf(this.board);
  }
  protected choose(pick: number): CheckResult {
    if (this.finished) return 'ignore';
    if (pick === this.hintFor()) {
      this.index++;
      this.tried.clear();
      this.hinted = false;
      return 'right';
    }
    if (this.tried.has(pick)) return 'ignore';
    this.tried.add(pick);
    this.misses++;
    return 'wrong';
  }
  ask() {
    if (this.finished || this.glowing) return;
    this.hinted = true;
    this.hints++;
  }
  restart() {
    this.index = 0;
    this.tried.clear();
    this.hinted = false;
  }
}

/** Level 5's round: a card slot placed into the gap. */
export class RecordRound extends ChoiceRound<Strip> {
  constructor(strips: Strip[]) {
    super(strips, (s) => s.answer);
  }
  place(slot: number): CheckResult {
    return this.choose(slot);
  }
}

/** Level 6's round: the Moon moves freely among the open stops; only Check can miss. */
export class OrbitRound extends ChoiceRound<OrbitBoard> {
  at: number;
  constructor(boards: OrbitBoard[]) {
    super(boards, (b) => b.target);
    this.at = boards[0].start;
  }
  /** Move the Moon to an open stop; never counted. */
  move(k: number): boolean {
    if (this.finished || !this.board.open.includes(k) || k === this.at) return false;
    this.at = k;
    return true;
  }
  check(): CheckResult {
    const out = this.choose(this.at);
    if (out === 'right' && !this.finished) this.at = this.board.start;
    return out;
  }
  restart() {
    super.restart();
    this.at = this.board.start;
  }
}
