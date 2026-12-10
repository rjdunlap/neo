import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Common Ground, levels 1–3 and 7 (level 7 follows level 2; level 3 after it): a friend states two requests and she arranges a 2 × 3 room to keep both
 * (docs/definitions/common-ground.md). Everything is integers on cells numbered row-major `0 1 2 / 3 4 5`.
 */
export const LEVELS: BandLevels = {
  school: { min: 1, max: 7, order: [1, 2, 7, 3, 5, 6] },
  grownup: { min: 3, max: 6 },
};

export const describeLevel = (level: number) =>
  level === 7
    ? 'Now by the door: the friend wants the cushion by the other wall, so move what must move and keep what still works'
    : level >= 6
      ? 'Will it all fit: arrange the room, or show it cannot hold every need and choose a porch or taking turns'
      : level >= 5
        ? 'Guess or ask: check which cards are guesses before arranging the room'
        : level >= 4
          ? 'Three residents: a drawing, drums and a reading chair on a bigger floor, a clear way from the door, and three wishes that cannot all be kept'
          : level >= 3
            ? 'Two residents: place a drawing and a drum so both friends’ needs are kept, then choose a plan'
            : level >= 2
              ? 'A request changed: the friend asks for the basket on a different side, so revise the room'
              : 'A place for you: arrange two things so a friend’s two requests are kept';

export const COLS = 3;
export const ROWS = 2;
export const CELLS = COLS * ROWS;

export type Piece = 'cushion' | 'basket' | 'plant';
export const PIECES: readonly Piece[] = ['cushion', 'basket', 'plant'];
export type Fixture = 'window' | 'door';
export const FIXTURES: readonly Fixture[] = ['window', 'door'];
export type Friend = 'bunny' | 'cat' | 'owl' | 'mouse';
export const FRIENDS: readonly Friend[] = ['bunny', 'cat', 'owl', 'mouse'];

/** The piece on each cell, or null. A piece not on any cell is in the tray. */
export type Room = readonly (Piece | null)[];
export const emptyRoom = (): Room => Array.from({ length: CELLS }, () => null);

export const cellOf = (room: Room, piece: Piece): number => room.indexOf(piece);
export const rowOf = (cell: number) => Math.floor(cell / COLS);
export const colOf = (cell: number) => cell % COLS;

/** "By the fixture": the row against its wall, the top for the window and the bottom for the door. */
export const fixtureRow = (fixture: Fixture) => (fixture === 'window' ? 0 : 1);

/** Orthogonal neighbours only: a diagonal is not beside. */
export function beside(a: number, b: number): boolean {
  return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1;
}
export const neighbours = (cell: number): number[] =>
  Array.from({ length: CELLS }, (_, i) => i).filter((i) => beside(cell, i));

/**
 * Put `piece` on `cell`. An occupied cell swaps: the piece that was there takes the dropped piece's old cell, or goes back
 * to the tray when the dropped piece came from the tray. A drop is never refused.
 */
export function place(room: Room, piece: Piece, cell: number): Room {
  const from = cellOf(room, piece);
  const next = [...room];
  const other = next[cell];
  if (from >= 0) next[from] = null;
  next[cell] = piece;
  if (other && other !== piece && from >= 0) next[from] = other;
  return next;
}

/** A piece back in the tray. */
export function lift(room: Room, piece: Piece): Room {
  return room.map((p) => (p === piece ? null : p));
}

/** `unplaced` and `ok` first; otherwise which request is unmet. The plant is never judged. */
export type Verdict = 'unplaced' | 'ok' | 'cushion' | 'basket' | 'both';

export function requestsKept(room: Room, fixture: Fixture): { cushion: boolean; basket: boolean } {
  const c = cellOf(room, 'cushion'),
    b = cellOf(room, 'basket');
  return {
    cushion: c >= 0 && rowOf(c) === fixtureRow(fixture),
    basket: c >= 0 && b >= 0 && beside(c, b),
  };
}

export function check(room: Room, fixture: Fixture): Verdict {
  if (cellOf(room, 'cushion') < 0 || cellOf(room, 'basket') < 0) return 'unplaced';
  const k = requestsKept(room, fixture);
  return k.cushion && k.basket ? 'ok' : k.cushion ? 'basket' : k.basket ? 'cushion' : 'both';
}

export interface Move {
  piece: Piece;
  cell: number;
}

/**
 * One legal move toward `ok`, never the only answer, and never one that undoes a kept request: the cushion goes on the middle
 * cell of the fixture's row (or straight along its column into the row); the basket goes on the first cell beside the
 * cushion, an empty one before one holding the plant. Null once both requests are kept.
 */
export function hintAction(room: Room, fixture: Fixture): Move | null {
  const row = fixtureRow(fixture);
  const c = cellOf(room, 'cushion');
  if (c < 0) return { piece: 'cushion', cell: row * COLS + 1 };
  if (rowOf(c) !== row) return { piece: 'cushion', cell: row * COLS + colOf(c) };
  const b = cellOf(room, 'basket');
  if (b >= 0 && beside(c, b)) return null;
  const around = neighbours(c);
  const cell = around.find((i) => room[i] === null) ?? around.find((i) => room[i] === 'plant') ?? around[0];
  return { piece: 'basket', cell };
}

/** The seeded look of one visit. The seed never changes the rules or the counts. */
export interface Visit {
  fixture: Fixture;
  friend: Friend;
  /** Index into the cushion colours in `art.ts`. */
  tint: number;
}
export const TINTS = 4;

/** Each fixture comes once before it repeats: the next one is the other, unless nothing came before. */
export function pickVisit(rng: Rng, previous?: Fixture): Visit {
  const fixture = previous
    ? previous === 'window'
      ? 'door'
      : 'window'
    : FIXTURES[rng.int(0, FIXTURES.length - 1)];
  return { fixture, friend: FRIENDS[rng.int(0, FRIENDS.length - 1)], tint: rng.int(0, TINTS - 1) };
}

// ---- Level 2, a request changed (docs/definitions/common-ground-2.md) ----

/** The direction of the basket from the cushion. */
export type Side = 'left' | 'right' | 'above' | 'below';

/** Which side of the cushion the basket is on; null when the two cells are not beside each other. */
export function sideOf(cushion: number, basket: number): Side | null {
  if (cushion < 0 || basket < 0 || !beside(cushion, basket)) return null;
  if (rowOf(cushion) === rowOf(basket)) return colOf(basket) > colOf(cushion) ? 'right' : 'left';
  return rowOf(basket) > rowOf(cushion) ? 'below' : 'above';
}

/** The previewed side of a room that keeps both level-1 requests, or null. */
export function previewSide(room: Room, fixture: Fixture): Side | null {
  if (check(room, fixture) !== 'ok') return null;
  return sideOf(cellOf(room, 'cushion'), cellOf(room, 'basket'));
}

/** `same` is the basket beside the cushion but still on the previewed side. Reasons come cushion, basket, then same. */
export type Verdict2 = 'unplaced' | 'ok' | 'cushion' | 'basket' | 'same';

export function check2(room: Room, fixture: Fixture, previewed: Side): Verdict2 {
  const c = cellOf(room, 'cushion'),
    b = cellOf(room, 'basket');
  if (c < 0 || b < 0) return 'unplaced';
  const k = requestsKept(room, fixture);
  if (!k.cushion) return 'cushion';
  if (!k.basket) return 'basket';
  return sideOf(c, b) === previewed ? 'same' : 'ok';
}

/**
 * One legal move toward `ok` after the change: the cushion goes along its column into the fixture's row; otherwise the basket
 * goes on the first cell beside the cushion, in reading order, whose side is not the previewed one (an empty cell before one
 * holding the plant). Null once the room is `ok`.
 */
export function hintAction2(room: Room, fixture: Fixture, previewed: Side): Move | null {
  if (check2(room, fixture, previewed) === 'ok') return null;
  const row = fixtureRow(fixture);
  const c = cellOf(room, 'cushion');
  if (c < 0) return { piece: 'cushion', cell: row * COLS + 1 };
  if (rowOf(c) !== row) return { piece: 'cushion', cell: row * COLS + colOf(c) };
  const around = neighbours(c).filter((i) => sideOf(c, i) !== previewed);
  const cell = around.find((i) => room[i] === null) ?? around.find((i) => room[i] === 'plant') ?? around[0];
  return { piece: 'basket', cell };
}

/** Rooms before each move since the change, newest last. A drawing aid; nothing is judged by it. */
export type UndoStack = readonly Room[];

/** Record `room` before a move. */
export const pushUndo = (stack: UndoStack, room: Room): UndoStack => [...stack, room];

/** Step back one move; at the bottom the room is the previewed arrangement and the stack stays empty. */
export function undo(room: Room, stack: UndoStack): { room: Room; stack: UndoStack } {
  if (!stack.length) return { room, stack };
  return { room: stack[stack.length - 1], stack: stack.slice(0, -1) };
}

// ---- Level 7, Now by the door (docs/definitions/common-ground-7.md) ----

/** The other wall's fixture: level 7's changed request. Its own inverse. */
export const otherFixture = (f: Fixture): Fixture => (f === 'window' ? 'door' : 'window');

/**
 * One legal move toward `ok` after the fixture changed to `moved`: while the cushion is off the new row and the basket is on
 * the floor, the cushion goes to the first cell in reading order that is in the new row and beside the basket (so the basket
 * can stay); otherwise level 1's `hintAction`. Null once `ok`.
 */
export function hintAction7(room: Room, moved: Fixture): Move | null {
  if (check(room, moved) === 'ok') return null;
  const row = fixtureRow(moved);
  const c = cellOf(room, 'cushion'),
    b = cellOf(room, 'basket');
  if ((c < 0 || rowOf(c) !== row) && b >= 0) {
    const cell = Array.from({ length: CELLS }, (_, i) => i).find((i) => rowOf(i) === row && beside(i, b));
    if (cell !== undefined) return { piece: 'cushion', cell };
  }
  return hintAction(room, moved);
}

// ---- Level 3, two residents (docs/definitions/common-ground-3.md) ----

export type Piece3 = 'drawing' | 'drums';
export const PIECES3: readonly Piece3[] = ['drawing', 'drums'];
export type Room3 = readonly (Piece3 | null)[];
export const emptyRoom3 = (): Room3 => Array.from({ length: CELLS }, () => null);
/** The fixed room: the window is the top wall, the shelf is cell 0 and the doorway is cell 3. */
export const SHELF = 0;
export const DOORWAY = 3;

const at3 = (room: Room3, piece: Piece3) => room.indexOf(piece);

/** Put a level-3 piece on a cell; an occupied cell swaps exactly as in `place`, and a drop is never refused. */
export function place3(room: Room3, piece: Piece3, cell: number): Room3 {
  const from = at3(room, piece);
  const next = [...room];
  const other = next[cell];
  if (from >= 0) next[from] = null;
  next[cell] = piece;
  if (other && other !== piece && from >= 0) next[from] = other;
  return next;
}
export const lift3 = (room: Room3, piece: Piece3): Room3 => room.map((p) => (p === piece ? null : p));

/**
 * `unplaced`, then `ok`; otherwise the first unmet need: `window` (the drawing is not in the top row), `beside` (the drums are
 * orthogonally beside the drawing) or `clash` (drawing on the shelf and drums in the doorway: beside, and exactly the two wishes
 * together, so it is shown, not scored). Wishes never change whether a plan is accepted.
 */
export type Verdict3 = 'unplaced' | 'ok' | 'window' | 'beside' | 'clash';

export function check3(room: Room3): Verdict3 {
  const a = at3(room, 'drawing'),
    d = at3(room, 'drums');
  if (a < 0 || d < 0) return 'unplaced';
  if (rowOf(a) !== 0) return 'window';
  if (!beside(a, d)) return 'ok';
  return a === SHELF && d === DOORWAY ? 'clash' : 'beside';
}

/** Which wishes an accepted plan serves (neutral information, never a score). */
export function served(room: Room3): { shelf: boolean; doorway: boolean } {
  return { shelf: at3(room, 'drawing') === SHELF, doorway: at3(room, 'drums') === DOORWAY };
}

/** The need each friend states, kept right now. The drums' need is kept once both are placed and not beside. */
export function needsKept3(room: Room3): { drawing: boolean; drums: boolean } {
  const a = at3(room, 'drawing'),
    d = at3(room, 'drums');
  return { drawing: a >= 0 && rowOf(a) === 0, drums: a >= 0 && d >= 0 && !beside(a, d) };
}

/** The eight accepted plans as [drawing, drums], reading order. */
export const ACCEPTED3: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [];
  for (let a = 0; a < CELLS; a++)
    for (let d = 0; d < CELLS; d++) {
      if (a === d) continue;
      if (check3(place3(place3(emptyRoom3(), 'drawing', a), 'drums', d)) === 'ok') out.push([a, d]);
    }
  return out;
})();

/** An accepted plan chosen with the seeded rng, for the ghost finger. */
export const pickDemoPlan = (rng: Rng): readonly [number, number] =>
  ACCEPTED3[rng.int(0, ACCEPTED3.length - 1)];

export interface Move3 {
  piece: Piece3;
  cell: number;
}

/**
 * One legal move toward `ok` that never reads the wishes. A drawing outside the top row goes to the first top-row cell (reading
 * order) that finishes the plan, else the first one; once the drawing is at the window only the drums move, to the first cell
 * in reading order that is not the drawing's and not beside it. At most two moves from any state. Null once `ok`.
 */
export function hintAction3(room: Room3): Move3 | null {
  const v = check3(room);
  if (v === 'ok') return null;
  const a = at3(room, 'drawing');
  if (a < 0 || rowOf(a) !== 0) {
    const top = [0, 1, 2];
    const cell = top.find((c) => check3(place3(room, 'drawing', c)) === 'ok') ?? top[0];
    return { piece: 'drawing', cell };
  }
  const cell = Array.from({ length: CELLS }, (_, i) => i).find((i) => i !== a && !beside(a, i))!;
  return { piece: 'drums', cell };
}

/** The seeded look of one visit: who draws, who drums, who speaks first and the colour. Never changes the rules or counts. */
export interface Visit3 {
  drawer: Friend;
  drummer: Friend;
  drawerFirst: boolean;
  tint: number;
}

/** The drawer differs from the previous visit's drawer, so neither animal is always the quiet one. */
export function pickVisit3(rng: Rng, previousDrawer?: Friend): Visit3 {
  const drawers = FRIENDS.filter((f) => f !== previousDrawer);
  const drawer = drawers[rng.int(0, drawers.length - 1)];
  const others = FRIENDS.filter((f) => f !== drawer);
  return {
    drawer,
    drummer: others[rng.int(0, others.length - 1)],
    drawerFirst: rng.chance(0.5),
    tint: rng.int(0, TINTS - 1),
  };
}

// ---- Level 4, three residents (docs/definitions/common-ground-4.md) ----

/** Level 4's floor is 3 × 3, cells `0 1 2 / 3 4 5 / 6 7 8`; the door is cell 6 and the window the top row. */
export const CELLS4 = 9;
export const DOOR4 = 6;
export type Piece4 = 'drawing' | 'drums' | 'reading';
export const PIECES4: readonly Piece4[] = ['drawing', 'drums', 'reading'];
export type Room4 = readonly (Piece4 | null)[];
export const emptyRoom4 = (): Room4 => Array.from({ length: CELLS4 }, () => null);
/** The wished places: the middle of the window, the poster on the left wall, the lamp on the right wall. */
export const WISH4: Record<Piece4, number> = { drawing: 1, drums: 3, reading: 5 };

const beside4 = (a: number, b: number) =>
  Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) + Math.abs((a % 3) - (b % 3)) === 1;
const at4 = (room: Room4, piece: Piece4) => room.indexOf(piece);

/** Put a level-4 piece on a cell; an occupied cell swaps exactly as in `place`, and a drop is never refused. */
export function place4(room: Room4, piece: Piece4, cell: number): Room4 {
  const from = at4(room, piece);
  const next = [...room];
  const other = next[cell];
  if (from >= 0) next[from] = null;
  next[cell] = piece;
  if (other && other !== piece && from >= 0) next[from] = other;
  return next;
}
export const lift4 = (room: Room4, piece: Piece4): Room4 => room.map((p) => (p === piece ? null : p));

/** The empty cells a friend walks through from the door to the window row (orthogonal steps), or null when blocked. */
export function walkway(room: Room4): number[] | null {
  if (room[DOOR4] !== null) return null;
  const from = new Map<number, number>([[DOOR4, -1]]);
  const queue = [DOOR4];
  while (queue.length) {
    const x = queue.shift()!;
    if (x < 3) {
      const path: number[] = [];
      for (let c = x; c !== -1; c = from.get(c)!) path.unshift(c);
      return path;
    }
    for (let y = 0; y < CELLS4; y++)
      if (!from.has(y) && room[y] === null && beside4(x, y)) {
        from.set(y, x);
        queue.push(y);
      }
  }
  return null;
}

/**
 * `unplaced`, then `ok`; otherwise the first unmet need: `window` (the drawing is not in the top row), `beside` (the drums
 * are orthogonally beside the drawing), `quiet` (the reading chair is orthogonally beside the drums) or `path` (no clear way
 * from the door to the window). `clash` is the one plan that keeps all three wishes: it blocks the way, and it is shown,
 * never scored. Wishes never change whether a plan is accepted.
 */
export type Verdict4 = 'unplaced' | 'ok' | 'window' | 'beside' | 'quiet' | 'path' | 'clash';

export function check4(room: Room4): Verdict4 {
  const a = at4(room, 'drawing'),
    d = at4(room, 'drums'),
    r = at4(room, 'reading');
  if (a < 0 || d < 0 || r < 0) return 'unplaced';
  if (a >= 3) return 'window';
  if (beside4(a, d)) return 'beside';
  if (beside4(r, d)) return 'quiet';
  if (walkway(room)) return 'ok';
  return a === WISH4.drawing && d === WISH4.drums && r === WISH4.reading ? 'clash' : 'path';
}

/** Which wishes an accepted plan serves (neutral information, never a score). */
export const served4 = (room: Room4): Record<Piece4, boolean> => ({
  drawing: at4(room, 'drawing') === WISH4.drawing,
  drums: at4(room, 'drums') === WISH4.drums,
  reading: at4(room, 'reading') === WISH4.reading,
});

/** Each friend's own need, kept right now (the way from the door is the room's, shown on the door). */
export function needsKept4(room: Room4): Record<Piece4, boolean> {
  const a = at4(room, 'drawing'),
    d = at4(room, 'drums'),
    r = at4(room, 'reading');
  return {
    drawing: a >= 0 && a < 3,
    drums: a >= 0 && d >= 0 && !beside4(a, d),
    reading: d >= 0 && r >= 0 && !beside4(r, d),
  };
}

/** Every accepted plan as [drawing, drums, reading], in reading order. */
export const ACCEPTED4: readonly (readonly [number, number, number])[] = (() => {
  const out: [number, number, number][] = [];
  for (let a = 0; a < CELLS4; a++)
    for (let d = 0; d < CELLS4; d++)
      for (let r = 0; r < CELLS4; r++) {
        if (a === d || a === r || d === r) continue;
        const room = place4(place4(place4(emptyRoom4(), 'drawing', a), 'drums', d), 'reading', r);
        if (check4(room) === 'ok') out.push([a, d, r]);
      }
  return out;
})();

export const pickDemoPlan4 = (rng: Rng): readonly [number, number, number] =>
  ACCEPTED4[rng.int(0, ACCEPTED4.length - 1)];

export interface Move4 {
  piece: Piece4;
  cell: number;
}

/**
 * One legal move toward `ok` that never reads the wishes: the accepted plan that keeps the most pieces where they are (the
 * first in reading order on a tie), and its first piece that differs. Each move adds a kept piece, so at most three moves.
 */
export function hintAction4(room: Room4): Move4 | null {
  if (check4(room) === 'ok') return null;
  const kept = (plan: readonly number[]) => PIECES4.filter((p, i) => at4(room, p) === plan[i]).length;
  const plan = ACCEPTED4.reduce((best, p) => (kept(p) > kept(best) ? p : best));
  const i = PIECES4.findIndex((p, k) => at4(room, p) !== plan[k]);
  return { piece: PIECES4[i], cell: plan[i] };
}

/** The seeded look of one level-4 visit: which friend has which piece, who speaks first, and the colour. */
export interface Visit4 {
  friends: Record<Piece4, Friend>;
  order: Piece4[];
  tint: number;
}

export function pickVisit4(rng: Rng): Visit4 {
  const cast = rng.shuffle([...FRIENDS]);
  return {
    friends: { drawing: cast[0], drums: cast[1], reading: cast[2] },
    order: rng.shuffle([...PIECES4]),
    tint: rng.int(0, TINTS - 1),
  };
}

// ---- Level 5, Guess or ask (docs/definitions/common-ground-5.md) ----

/** The six non-empty proper subsets of PIECES4 (three with 1 guess, three with 2 guesses). */
export const GUESS_SUBSETS5: readonly Record<Piece4, boolean>[] = [
  { drawing: true, drums: false, reading: false },
  { drawing: false, drums: true, reading: false },
  { drawing: false, drums: false, reading: true },
  { drawing: true, drums: true, reading: false },
  { drawing: true, drums: false, reading: true },
  { drawing: false, drums: true, reading: true },
];

export function pickGuesses5(rng: Rng): Record<Piece4, boolean> {
  return { ...GUESS_SUBSETS5[rng.int(0, GUESS_SUBSETS5.length - 1)] };
}

/** For each role, a seeded other friend (distinct from `visit.friends[piece]`) who voices a guess. */
export function pickGuessers5(rng: Rng, visit: Visit4): Record<Piece4, Friend> {
  const pick = (piece: Piece4) => {
    const others = FRIENDS.filter((f) => f !== visit.friends[piece]);
    return others[rng.int(0, others.length - 1)];
  };
  return { drawing: pick('drawing'), drums: pick('drums'), reading: pick('reading') };
}

export interface State5 {
  order: readonly Piece4[];
  guesses: Record<Piece4, boolean>;
  guesser: Record<Piece4, Friend>;
  resolved: Record<Piece4, boolean>;
  selected: Piece4;
}

export function createState5(rng: Rng, visit: Visit4): State5 {
  return {
    order: visit.order,
    guesses: pickGuesses5(rng),
    guesser: pickGuessers5(rng, visit),
    resolved: { drawing: false, drums: false, reading: false },
    selected: visit.order[0],
  };
}

export const allResolved = (s: State5): boolean => PIECES4.every((p) => s.resolved[p]);

const nextUnresolved = (s: State5, resolved: Record<Piece4, boolean>, fallback: Piece4): Piece4 =>
  s.order.find((p) => !resolved[p]) ?? fallback;

export type NeedOutcome5 = 'already-resolved' | 'confirmed' | 'was-guess';

export function chooseNeed(s: State5, piece: Piece4): { state: State5; ok: boolean; outcome: NeedOutcome5 } {
  if (s.resolved[piece]) return { state: s, ok: true, outcome: 'already-resolved' };
  if (!s.guesses[piece]) {
    const resolved = { ...s.resolved, [piece]: true };
    return {
      state: { ...s, resolved, selected: nextUnresolved(s, resolved, piece) },
      ok: true,
      outcome: 'confirmed',
    };
  }
  return { state: s.selected === piece ? s : { ...s, selected: piece }, ok: false, outcome: 'was-guess' };
}

export type AskOutcome5 = 'already-resolved' | 'revealed' | 'already-sure';

export function chooseAsk(s: State5, piece: Piece4): { state: State5; ok: boolean; outcome: AskOutcome5 } {
  if (s.resolved[piece]) return { state: s, ok: true, outcome: 'already-resolved' };
  if (s.guesses[piece]) {
    const resolved = { ...s.resolved, [piece]: true };
    return {
      state: { ...s, resolved, selected: nextUnresolved(s, resolved, piece) },
      ok: true,
      outcome: 'revealed',
    };
  }
  return { state: s.selected === piece ? s : { ...s, selected: piece }, ok: true, outcome: 'already-sure' };
}

/** Phase 2 verdicts: same needs and walkway as level 4, without `'clash'` (no wishes). */
export type Verdict5 = 'unplaced' | 'ok' | 'window' | 'beside' | 'quiet' | 'path';

export function check5(room: Room4): Verdict5 {
  const v = check4(room);
  return v === 'clash' ? 'path' : v;
}

export const needsKept5 = needsKept4;

export type Hint5 =
  { phase: 1; piece: Piece4; action: 'ask' | 'need' } | { phase: 2; piece: Piece4; cell: number };

/**
 * In Phase 1, targets `s.selected` (if unresolved, else the first unresolved role in `order`). In Phase 2, delegates to
 * `hintAction4(room)`. Returns null only when Phase 1 and Phase 2 are both complete.
 */
export function hintAction5(s: State5, room: Room4): Hint5 | null {
  if (!allResolved(s)) {
    const piece = !s.resolved[s.selected] ? s.selected : s.order.find((p) => !s.resolved[p])!;
    return { phase: 1, piece, action: s.guesses[piece] ? 'ask' : 'need' };
  }
  const move = hintAction4(room);
  return move ? { phase: 2, piece: move.piece, cell: move.cell } : null;
}
