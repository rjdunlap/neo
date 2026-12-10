import {
  activeWord,
  backspace,
  check,
  cursorFor,
  grownHelp,
  moveSquare,
  readyToCheck,
  typeLetter,
  wordIn,
  type Cursor,
  type GrownPuzzle,
  type SquareMove,
} from './grown';
import { lettersOf, squaresOf } from './logic';
import { wheelRoute, wheelStart, wheelStep } from './wheel';

/**
 * Crossword levels 5–6 on the couch (docs/definitions/crossword-couch.md#controls) as one pure reducer, so the couch scene
 * and its bot share the rules and the bot is tested without Pixi.
 *
 * Grid focus: a move goes to the next letter square (`moveSquare`), the bottom button opens the letter wheel, the top button
 * switches Across and Down, the left button erases. Wheel focus: moves turn the wheel, the bottom button writes its letter,
 * the left button erases, the top button closes it. A letter key writes from either focus and closes the wheel. A full grid
 * is judged as on the island (`readyToCheck`), so fixing a wrong grid costs at most one more miss.
 */

export interface CouchState {
  cursor: Cursor;
  fills: ReadonlyMap<string, string>;
  /** Squares Help revealed: locked. */
  revealed: ReadonlySet<string>;
  /** The squares the last wrong check circled, with the letters they held. */
  circled: ReadonlyMap<string, string>;
  /** The wheel's letter while it is open, else null (grid focus). */
  wheel: string | null;
  /** The last letter written this round, where an empty square's wheel opens. */
  last?: string;
  misses: number;
  hints: number;
  solved: boolean;
}

export type CouchAction =
  | { type: 'move'; move: SquareMove }
  | { type: 'bottom' }
  | { type: 'top' }
  | { type: 'erase' }
  | { type: 'letter'; letter: string }
  | { type: 'help' };

/** What the scene plays or says after an action. */
export type CouchEvent =
  'tick' | 'move' | 'turn' | 'open' | 'close' | 'write' | 'erase' | 'help' | 'circled' | 'solved';

/** 1-Across, or the first Down clue in a grid with no Across word. */
const firstClue = (p: GrownPuzzle) =>
  p.words
    .map((w, i) => ({ w, i }))
    .sort(
      (a, b) => +(a.w.dir !== 'across') - +(b.w.dir !== 'across') || a.w.row - b.w.row || a.w.col - b.w.col,
    )[0].i;

export function couchStart(p: GrownPuzzle): CouchState {
  return {
    cursor: cursorFor(p, new Map(), firstClue(p)),
    fills: new Map(),
    revealed: new Set(),
    circled: new Map(),
    wheel: null,
    misses: 0,
    hints: 0,
    solved: false,
  };
}

/** The squares of the cursor's word that are empty and not locked, in reading order. */
const emptyIn = (p: GrownPuzzle, s: Pick<CouchState, 'fills' | 'revealed'>, c: Cursor) =>
  squaresOf(p.words[activeWord(p, c)]).filter((q) => !s.fills.has(q.key) && !s.revealed.has(q.key));

/** Judge a full grid once, as the island does. */
function judged(p: GrownPuzzle, s: CouchState, event: CouchEvent): { state: CouchState; event: CouchEvent } {
  if (!readyToCheck(p, s.fills, s.circled)) return { state: s, event };
  const r = check(p, s.fills);
  if (r.right) return { state: { ...s, wheel: null, solved: true }, event: 'solved' };
  return { state: { ...s, wheel: null, circled: r.circled, misses: s.misses + 1 }, event: 'circled' };
}

export function couchStep(
  p: GrownPuzzle,
  s: CouchState,
  a: CouchAction,
): { state: CouchState; event: CouchEvent } {
  if (s.solved) return { state: s, event: 'tick' };
  const wheelAt = (cursor: Cursor, fills: ReadonlyMap<string, string>, last = s.last) =>
    wheelStart(fills.get(cursor.key), last);

  if (a.type === 'letter') {
    const letter = a.letter.toLowerCase();
    const t = typeLetter(p, s.fills, s.revealed, s.cursor, letter);
    return judged(p, { ...s, ...t, last: letter, wheel: null }, 'write');
  }
  if (a.type === 'help') {
    const h = grownHelp(p, s.fills, activeWord(p, s.cursor));
    if (!h) return { state: s, event: 'tick' };
    const fills = new Map(s.fills).set(h.key, h.letter);
    const next = { ...s, fills, revealed: new Set(s.revealed).add(h.key), hints: s.hints + 1, wheel: null };
    return judged(p, next, 'help');
  }
  if (a.type === 'erase') {
    const t = backspace(p, s.fills, s.revealed, s.cursor);
    return {
      state: { ...s, ...t, wheel: s.wheel === null ? null : wheelAt(t.cursor, t.fills) },
      event: 'erase',
    };
  }

  if (s.wheel === null) {
    if (a.type === 'move') {
      const cursor = moveSquare(p, s.cursor, a.move);
      return cursor ? { state: { ...s, cursor }, event: 'move' } : { state: s, event: 'tick' };
    }
    if (a.type === 'top') {
      const other = s.cursor.dir === 'across' ? 'down' : 'across';
      if (wordIn(p, s.cursor.key, other) < 0) return { state: s, event: 'tick' };
      return { state: { ...s, cursor: { key: s.cursor.key, dir: other } }, event: 'move' };
    }
    // Bottom: open the wheel here, or on a locked square at the word's next square that is not locked.
    let cursor = s.cursor;
    if (s.revealed.has(cursor.key)) {
      const sq = squaresOf(p.words[activeWord(p, cursor)]);
      const from = sq.findIndex((q) => q.key === cursor.key);
      const open = [...sq.slice(from + 1), ...sq.slice(0, from)].find((q) => !s.revealed.has(q.key));
      if (!open) return { state: s, event: 'tick' };
      cursor = { key: open.key, dir: cursor.dir };
    }
    return { state: { ...s, cursor, wheel: wheelAt(cursor, s.fills) }, event: 'open' };
  }

  if (a.type === 'move') return { state: { ...s, wheel: wheelStep(s.wheel, a.move) }, event: 'turn' };
  if (a.type === 'top') return { state: { ...s, wheel: null }, event: 'close' };
  // Bottom in the wheel: write its letter, then go on to the word's next empty square (wrapping), or close when it has none.
  const letter = s.wheel;
  const t = typeLetter(p, s.fills, s.revealed, s.cursor, letter);
  const written = { ...s, fills: t.fills, last: letter };
  const empty = emptyIn(p, written, s.cursor);
  const here = squaresOf(p.words[activeWord(p, s.cursor)]).findIndex((q) => q.key === s.cursor.key);
  const order = squaresOf(p.words[activeWord(p, s.cursor)]).map((q) => q.key);
  const next = empty.find((q) => order.indexOf(q.key) > here) ?? empty[0];
  const cursor = next ? { key: next.key, dir: s.cursor.dir } : s.cursor;
  return judged(p, { ...written, cursor, wheel: next ? wheelAt(cursor, t.fills, letter) : null }, 'write');
}

/**
 * The couch bot's next press (`autoplay`): it fills the grid through the wheel with one planted wrong letter, which it leaves
 * until every other square is filled, takes the one miss, then fixes it. Null when the grid is solved.
 */
export function couchPlan(p: GrownPuzzle, s: CouchState, planted?: string): CouchAction | null {
  if (s.solved) return null;
  const answers = lettersOf(p.words);
  const wrongFor = (l: string) => (l === 'z' ? 'y' : 'z');
  const plantNow = planted !== undefined && s.misses === 0;
  const target = (k: string) => (plantNow && k === planted ? wrongFor(answers.get(k)!) : answers.get(k)!);
  const needs = (k: string) => s.fills.get(k) !== target(k) && !s.revealed.has(k);
  const others = [...answers.keys()].filter((k) => needs(k) && !(plantNow && k === planted));
  const todo = others.length ? others : [...answers.keys()].filter(needs);
  if (!todo.length) return null;

  if (s.wheel !== null) {
    if (!needs(s.cursor.key) || (plantNow && s.cursor.key === planted && others.length))
      return { type: 'top' };
    const route = wheelRoute(s.wheel, target(s.cursor.key));
    return route.length ? { type: 'move', move: route[0] } : { type: 'bottom' };
  }
  if (todo.includes(s.cursor.key)) return { type: 'bottom' };
  // Walk the grid to the nearest square still to do, by the same moves a player has.
  const back = new Map<string, SquareMove | null>([[s.cursor.key, null]]);
  const queue: [string, SquareMove | null][] = [[s.cursor.key, null]];
  for (let h = 0; h < queue.length; h++) {
    const [k, first] = queue[h];
    for (const m of ['left', 'right', 'up', 'down'] as const) {
      const to = moveSquare(p, { key: k, dir: s.cursor.dir }, m);
      if (!to || back.has(to.key)) continue;
      back.set(to.key, first ?? m);
      if (todo.includes(to.key)) return { type: 'move', move: first ?? m };
      queue.push([to.key, first ?? m]);
    }
  }
  return null;
}
