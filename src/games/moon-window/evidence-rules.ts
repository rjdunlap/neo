import type { Rng } from '../../engine/random';
import { ALL_STOPS, amountOf, later, lit, MIN_DIFFERENCE, STOPS, type Amount } from './cycle';

// Levels 7–8, Notes and the model ------------------------------------------------------------------------

/** A note records only how much of the Moon was lit, never which side, so both mirror places fit it. */
export const fits = (k: number, note: Amount) => amountOf(k) === note;
/** The view some days before: one place back along the path. */
export const before = (k: number) => (k + STOPS - 1) % STOPS;
/** The places that fit a note. */
export const placesFitting = (note: Amount) => ALL_STOPS.filter((k) => fits(k, note));
/** A representative lit amount for a note, for `differsEnough`-style comparisons. */
const noteLit = (note: Amount) => lit(placesFitting(note)[0]);
const NOTES: Amount[] = ['none', 'slice', 'half', 'most', 'full'];

export const TAGS = ['red', 'blue', 'yellow'] as const;
export type Tag = (typeof TAGS)[number];

/** Level 7: three Moons at three places, each with its note; one, the odd Moon, disagrees. */
export interface MendBoard {
  places: [number, number, number];
  notes: [Amount, Amount, Amount];
  odd: 0 | 1 | 2;
}
export const MEND_BOARDS = 2;
export const AUTHORED_MEND: MendBoard[] = [
  { places: [1, 3, 4], notes: ['slice', 'most', 'half'], odd: 2 },
  { places: [2, 6, 5], notes: ['half', 'full', 'most'], odd: 1 },
];

/** Every Moon's place fits its note (places are always distinct: a Moon only moves to an empty place). */
export const agrees = (places: readonly number[], notes: readonly Amount[]) =>
  places.every((k, i) => fits(k, notes[i]));
/** The first Moon, in tag order, whose place does not fit its note; -1 if all agree. */
export const firstDisagreeing = (places: readonly number[], notes: readonly Amount[]) =>
  places.findIndex((k, i) => !fits(k, notes[i]));

export function mendBoards(rng: Rng, authored: boolean): MendBoard[] {
  if (authored)
    return AUTHORED_MEND.map((b) => ({ ...b, places: [...b.places], notes: [...b.notes] }) as MendBoard);
  const boards: MendBoard[] = [];
  while (boards.length < MEND_BOARDS) {
    const places = rng.shuffle([...ALL_STOPS]).slice(0, 3) as [number, number, number];
    const odd = rng.int(0, 2) as 0 | 1 | 2;
    const k = places[odd];
    const empty = ALL_STOPS.filter((s) => !places.includes(s));
    const choices = NOTES.filter(
      (n) =>
        n !== 'none' &&
        Math.abs(noteLit(n) - lit(k)) >= MIN_DIFFERENCE - 1e-9 &&
        empty.some((s) => fits(s, n)),
    );
    if (!choices.length) continue;
    const note = rng.pick(choices);
    const prev = boards[0];
    if (prev && (prev.notes[prev.odd] === note || prev.odd === odd)) continue;
    const notes = places.map((s, i) => (i === odd ? note : amountOf(s))) as [Amount, Amount, Amount];
    boards.push({ places, notes, odd });
  }
  return boards;
}

/**
 * The next move toward an agreeing arrangement from `places`: the fewest single moves to empty places (breadth-first
 * over every arrangement), so it still leads somewhere after she has moved Moons about. Null once they agree.
 */
export function mendHint(
  places: readonly number[],
  notes: readonly Amount[],
): { moon: number; to: number } | null {
  if (agrees(places, notes)) return null;
  const key = (p: readonly number[]) => p.join(',');
  const firstStep = new Map<string, { moon: number; to: number } | null>([[key(places), null]]);
  let frontier: number[][] = [[...places]];
  while (frontier.length) {
    const next: number[][] = [];
    for (const p of frontier) {
      for (let i = 0; i < p.length; i++)
        for (const to of ALL_STOPS) {
          if (p.includes(to)) continue;
          const q = [...p];
          q[i] = to;
          if (firstStep.has(key(q))) continue;
          const step = firstStep.get(key(p)) ?? { moon: i, to };
          firstStep.set(key(q), step);
          if (agrees(q, notes)) return step;
          next.push(q);
        }
    }
    frontier = next;
  }
  return null;
}

export type ClaimResult = 'right' | 'wrong' | 'ignore';

/**
 * Level 7's round: Moons move freely; Check while some Moon disagrees is one miss per distinct arrangement. After two
 * misses on a board the next move glows and counts one hint (several places are open, so the glow is real help); Show
 * a hint before that does the same. At most one hint per board.
 */
export class MendRound {
  index = 0;
  misses = 0;
  hints = 0;
  places: number[];
  hinted = false;
  private boardMisses = 0;
  private readonly checked = new Set<string>();

  constructor(readonly boards: MendBoard[]) {
    this.places = [...boards[0].places];
  }
  get board(): MendBoard {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  get agreeing() {
    return !this.finished && agrees(this.places, this.board.notes);
  }
  /** Move a Moon to an empty place; never counted. */
  move(moon: number, to: number): boolean {
    if (this.finished || to < 0 || to >= STOPS || this.places.includes(to)) return false;
    this.places[moon] = to;
    return true;
  }
  check(): ClaimResult {
    if (this.finished) return 'ignore';
    if (agrees(this.places, this.board.notes)) {
      this.index++;
      this.resetBoard();
      return 'right';
    }
    const k = this.places.join(',');
    if (this.checked.has(k)) return 'ignore';
    this.checked.add(k);
    this.misses++;
    this.boardMisses++;
    if (this.boardMisses >= 2) this.glow();
    return 'wrong';
  }
  ask() {
    if (this.finished) return;
    this.glow();
  }
  hintFor() {
    return this.finished ? null : mendHint(this.places, this.board.notes);
  }
  restart() {
    this.index = 0;
    this.resetBoard();
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  private resetBoard() {
    this.hinted = false;
    this.boardMisses = 0;
    this.checked.clear();
    if (!this.finished) this.places = [...this.board.places];
  }
}

/** Level 8: a first note two places fit, the direction of the deciding note, and the true place. */
export interface MaybeCase {
  first: Amount;
  truth: number;
  dir: 'before' | 'after';
  /** Which envelope (0 or 1) holds the deciding note; the other holds a note from the same time. */
  decidingSlot: 0 | 1;
}
export const MAYBE_CASES = 2;
export const decidingNote = (c: MaybeCase) => amountOf(c.dir === 'before' ? before(c.truth) : later(c.truth));
/** The neighbour a deciding note shows for place `k`: one back (some days before) or one on (some days after). */
export const neighbour = (k: number, dir: MaybeCase['dir']) => (dir === 'before' ? before(k) : later(k));
/** The places that fit everything opened so far. */
export const candidates = (c: MaybeCase, decided: boolean) =>
  placesFitting(c.first).filter((k) => !decided || fits(neighbour(k, c.dir), decidingNote(c)));

/** All ten cases: a first note two places fit, either direction, never a deciding note of none. */
export const ALL_MAYBE: MaybeCase[] = (['slice', 'half', 'most'] as Amount[]).flatMap((first) =>
  placesFitting(first).flatMap((truth) =>
    (['before', 'after'] as const)
      .map((dir) => ({ first, truth, dir, decidingSlot: 1 as 0 | 1 }))
      .filter((c) => decidingNote(c) !== 'none'),
  ),
);
export const AUTHORED_MAYBE: MaybeCase[] = [
  { first: 'half', truth: 2, dir: 'before', decidingSlot: 1 },
  { first: 'most', truth: 5, dir: 'after', decidingSlot: 1 },
];
export function maybeCases(rng: Rng, authored: boolean): MaybeCase[] {
  if (authored) return AUTHORED_MAYBE.map((c) => ({ ...c }));
  const a = rng.pick(ALL_MAYBE);
  const b = rng.pick(ALL_MAYBE.filter((c) => c.first !== a.first));
  return [a, b].map((c) => ({ ...c, decidingSlot: rng.int(0, 1) as 0 | 1 }));
}

export type MaybeStep = 'first' | 'hunt' | 'decided';
export type MaybeAction =
  { kind: 'cant' } | { kind: 'open'; slot: 0 | 1 } | { kind: 'place'; k: number } | { kind: 'tick' };
export type TickResult = 'right' | 'might' | 'wrong' | 'ignore';
export type CantResult = 'right' | 'still' | 'wrong' | 'ignore';

/**
 * Level 8's round. Trying places and opening envelopes are free. While two places fit, Can't tell is right and the tick
 * on a fitting place is free; the tick on a place that does not fit, the wrong place once the deciding note is open, and
 * Can't tell after it each count one miss, once. Two misses in a case glow the next action and count one hint; Show a
 * hint before that does the same; at most one hint per case.
 */
export class MaybeRound {
  index = 0;
  misses = 0;
  hints = 0;
  step: MaybeStep = 'first';
  tried: number | null = null;
  readonly opened = new Set<0 | 1>();
  hinted = false;
  private caseMisses = 0;
  private readonly missed = new Set<string>();

  constructor(readonly cases: MaybeCase[]) {}
  get case(): MaybeCase {
    return this.cases[this.index];
  }
  get finished() {
    return this.index >= this.cases.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  /** Try a place: the window shows it. Free. Returns whether it fits the first note. */
  tryPlace(k: number): boolean {
    if (this.finished) return false;
    this.tried = k;
    return fits(k, this.case.first);
  }
  /** Open an envelope (only once Can't tell has been said). Free. Returns whether it decides. */
  open(slot: 0 | 1): 'same' | 'decide' | 'ignore' {
    if (this.finished || this.step === 'first') return 'ignore';
    this.opened.add(slot);
    if (slot !== this.case.decidingSlot) return 'same';
    this.step = 'decided';
    return 'decide';
  }
  cantTell(): CantResult {
    if (this.finished) return 'ignore';
    if (this.step === 'first') {
      this.step = 'hunt';
      return 'right';
    }
    if (this.step === 'hunt') return 'still';
    return this.miss('cant');
  }
  tick(): TickResult {
    if (this.finished || this.tried === null) return 'ignore';
    const k = this.tried;
    if (!fits(k, this.case.first)) return this.miss(`tick${k}`);
    if (this.step !== 'decided') return 'might';
    if (k !== this.case.truth) return this.miss(`tick${k}`);
    this.index++;
    this.resetCase();
    return 'right';
  }
  /** The next helpful action: Can't tell, then the deciding envelope, then the true place and the tick. */
  hintAction(): MaybeAction | null {
    if (this.finished) return null;
    if (this.step === 'first') return { kind: 'cant' };
    if (this.step === 'hunt') return { kind: 'open', slot: this.case.decidingSlot };
    return this.tried === this.case.truth ? { kind: 'tick' } : { kind: 'place', k: this.case.truth };
  }
  ask() {
    if (this.finished) return;
    this.glow();
  }
  restart() {
    this.index = 0;
    this.resetCase();
  }
  private miss(key: string): 'wrong' | 'ignore' {
    if (this.missed.has(key)) return 'ignore';
    this.missed.add(key);
    this.misses++;
    this.caseMisses++;
    if (this.caseMisses >= 2) this.glow();
    return 'wrong';
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  private resetCase() {
    this.step = 'first';
    this.tried = null;
    this.opened.clear();
    this.hinted = false;
    this.caseMisses = 0;
    this.missed.clear();
  }
}
