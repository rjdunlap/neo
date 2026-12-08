// Level 6, Will it all fit? (docs/definitions/common-ground-6.md). Level 4's floor and pieces, two extra needs a round;
// some rooms fit and some cannot, and those end with a porch or taking turns. Kept beside logic.ts so levels 1–5 stay put.
import type { Rng } from '../../engine/random';
import {
  CELLS4,
  PIECES4,
  emptyRoom4,
  lift4,
  place4,
  walkway,
  type Move4,
  type Piece4,
  type Room4,
} from './logic';

export type Extra6 = 'readWindow' | 'drumsWindow' | 'drawMiddle' | 'readMiddle' | 'drumsMiddle' | 'veryQuiet';

/** Which friend's card carries each extra need. */
export const EXTRA_OWNER6: Record<Extra6, Piece4> = {
  readWindow: 'reading',
  drumsWindow: 'drums',
  drawMiddle: 'drawing',
  readMiddle: 'reading',
  drumsMiddle: 'drums',
  veryQuiet: 'reading',
};

export type Case6 = 'F1' | 'F2' | 'F3' | 'W1' | 'W2' | 'W3';
export const CASES6: Record<Case6, readonly [Extra6, Extra6]> = {
  F1: ['drawMiddle', 'readWindow'],
  F2: ['drumsWindow', 'veryQuiet'],
  F3: ['drawMiddle', 'veryQuiet'],
  W1: ['readWindow', 'drumsWindow'],
  W2: ['drawMiddle', 'readMiddle'],
  W3: ['drawMiddle', 'drumsMiddle'],
};
export const FIT6: readonly Case6[] = ['F1', 'F2', 'F3'];
export const WONT6: readonly Case6[] = ['W1', 'W2', 'W3'];
export const fits6 = (c: Case6) => FIT6.includes(c);

/** The friends whose leaving makes a won't-fit room fit (empty for a room that fits). */
export const CLASH6: Record<Case6, readonly Piece4[]> = {
  F1: [],
  F2: [],
  F3: [],
  W1: ['drawing', 'drums', 'reading'],
  W2: ['drawing', 'reading'],
  W3: ['drawing', 'drums'],
};
export const clash6 = (c: Case6) => CLASH6[c];

/** The extra need on one friend's card this round, or null. */
export const extraOf6 = (c: Case6, piece: Piece4): Extra6 | null =>
  CASES6[c].find((e) => EXTRA_OWNER6[e] === piece) ?? null;

const rowCol = (c: number) => [Math.floor(c / 3), c % 3] as const;
const beside = (a: number, b: number) => {
  const [ra, ca] = rowCol(a),
    [rb, cb] = rowCol(b);
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
};
const touching = (a: number, b: number) => {
  const [ra, ca] = rowCol(a),
    [rb, cb] = rowCol(b);
  return Math.max(Math.abs(ra - rb), Math.abs(ca - cb)) === 1;
};

function extraKept(e: Extra6, at: Record<Piece4, number>): boolean {
  switch (e) {
    case 'readWindow':
      return at.reading < 3;
    case 'drumsWindow':
      return at.drums < 3;
    case 'drawMiddle':
      return at.drawing === 1;
    case 'readMiddle':
      return at.reading === 1;
    case 'drumsMiddle':
      return at.drums === 1;
    case 'veryQuiet':
      return !touching(at.reading, at.drums);
  }
}
/** The pieces an extra need names: dropped when any of them is out. */
const NAMES6: Record<Extra6, readonly Piece4[]> = {
  readWindow: ['reading'],
  drumsWindow: ['drums'],
  drawMiddle: ['drawing'],
  readMiddle: ['reading'],
  drumsMiddle: ['drums'],
  veryQuiet: ['reading', 'drums'],
};

export type Verdict6 = 'unplaced' | 'ok' | 'window' | 'beside' | 'quiet' | 'extra' | 'path';

/**
 * `unplaced`, then `ok`, or the first unmet need: `window`, `beside`, `quiet` (level 4's), `extra` (a card's extra need)
 * or `path` (the way from the door). The friend `out` is not in the room: their needs, and every need that names them,
 * are dropped, and their piece is ignored by `unplaced`.
 */
export function check6(room: Room4, c: Case6, out: Piece4 | null = null): Verdict6 {
  const at = {
    drawing: room.indexOf('drawing'),
    drums: room.indexOf('drums'),
    reading: room.indexOf('reading'),
  };
  const inRoom = (p: Piece4) => p !== out;
  if (PIECES4.some((p) => inRoom(p) && at[p] < 0)) return 'unplaced';
  if (inRoom('drawing') && at.drawing >= 3) return 'window';
  if (inRoom('drawing') && inRoom('drums') && beside(at.drawing, at.drums)) return 'beside';
  if (inRoom('drums') && inRoom('reading') && beside(at.reading, at.drums)) return 'quiet';
  for (const e of CASES6[c]) if (NAMES6[e].every(inRoom) && !extraKept(e, at)) return 'extra';
  return walkway(room) ? 'ok' : 'path';
}

/** The friend whose card names the first unmet need (null for the way from the door). */
export function missedBy6(room: Room4, c: Case6, out: Piece4 | null): Piece4 | null {
  const v = check6(room, c, out);
  if (v === 'window') return 'drawing';
  if (v === 'beside') return 'drums';
  if (v === 'quiet') return 'reading';
  if (v !== 'extra') return null;
  const at = {
    drawing: room.indexOf('drawing'),
    drums: room.indexOf('drums'),
    reading: room.indexOf('reading'),
  };
  const e = CASES6[c].find((x) => NAMES6[x].every((p) => p !== out) && !extraKept(x, at))!;
  return EXTRA_OWNER6[e];
}

export type Plan6 = readonly [number, number, number];

/** Every accepted plan as [drawing, drums, reading] in reading order, with -1 for the friend out. */
export function accepted6(c: Case6, out: Piece4 | null = null): Plan6[] {
  const plans: Plan6[] = [];
  const range = (p: Piece4) => (p === out ? [-1] : Array.from({ length: CELLS4 }, (_, i) => i));
  for (const a of range('drawing'))
    for (const d of range('drums'))
      for (const r of range('reading')) {
        const cells = [a, d, r].filter((x) => x >= 0);
        if (new Set(cells).size !== cells.length) continue;
        let room = emptyRoom4();
        PIECES4.forEach((p, i) => {
          const cell = [a, d, r][i];
          if (cell >= 0) room = place4(room, p, cell);
        });
        if (check6(room, c, out) === 'ok') plans.push([a, d, r]);
      }
  return plans;
}

/** A fair coin picks fits or won't fit, then one case of that kind, never the same case twice running. */
export function pickCase6(rng: Rng, previous?: Case6): Case6 {
  const kind = rng.chance(0.5) ? FIT6 : WONT6;
  const pool = kind.filter((c) => c !== previous);
  return pool[rng.int(0, pool.length - 1)];
}

export type Ending6 = 'porch' | 'later';

export interface State6 {
  case: Case6;
  claimed: 'none' | 'wrong' | 'right';
  ending: Ending6 | null;
  out: Piece4 | null;
  room: Room4;
}

export const createState6 = (c: Case6): State6 => ({
  case: c,
  claimed: 'none',
  ending: null,
  out: null,
  room: emptyRoom4(),
});

/** Won't fit: in a room that fits it is 1 miss and the button retires; in one that cannot, the conflict is shown. */
export function claimWontFit(s: State6): { state: State6; miss: boolean } {
  if (s.claimed !== 'none') return { state: s, miss: false };
  if (fits6(s.case)) return { state: { ...s, claimed: 'wrong' }, miss: true };
  return { state: { ...s, claimed: 'right' }, miss: false };
}

/** Either ending is accepted, after a right claim, and can change until a friend is out. */
export function chooseEnding(s: State6, ending: Ending6): State6 {
  if (s.claimed !== 'right' || s.out) return s;
  return { ...s, ending };
}

/** After an ending, a friend in the clash leaves (their piece lifts off the floor); anyone else is refused with a miss. */
export function sendOut(s: State6, piece: Piece4): { state: State6; ok: boolean } {
  if (!s.ending || s.out) return { state: s, ok: true };
  if (!clash6(s.case).includes(piece)) return { state: s, ok: false };
  return { state: { ...s, out: piece, room: lift4(s.room, piece) }, ok: true };
}

/** Put a piece on a cell (or back in the tray with -1); the friend out's piece never goes back on the floor. */
export function move6(s: State6, piece: Piece4, cell: number): State6 {
  if (piece === s.out) return s;
  return { ...s, room: cell < 0 ? lift4(s.room, piece) : place4(s.room, piece, cell) };
}

export type Hint6 =
  | { kind: 'claim' }
  | { kind: 'ending'; ending: Ending6 }
  | { kind: 'out'; piece: Piece4 }
  | ({ kind: 'move' } & Move4);

/**
 * One step toward finishing: in a room that fits, the move toward the accepted plan that keeps the most pieces in place
 * (at most three); in one that cannot, claim, then the porch, then the first friend in `order` who is in the clash, then
 * the moves toward the nearest plan without them (at most two). Null when the room is ready for Visit.
 */
export function hintAction6(s: State6, order: readonly Piece4[] = PIECES4): Hint6 | null {
  if (!fits6(s.case)) {
    if (s.claimed !== 'right') return { kind: 'claim' };
    if (!s.ending) return { kind: 'ending', ending: 'porch' };
    if (!s.out) return { kind: 'out', piece: order.find((p) => clash6(s.case).includes(p))! };
  }
  if (check6(s.room, s.case, s.out) === 'ok') return null;
  const plans = accepted6(s.case, s.out);
  const at = (p: Piece4) => s.room.indexOf(p);
  const kept = (plan: Plan6) => PIECES4.filter((p, i) => plan[i] >= 0 && at(p) === plan[i]).length;
  const plan = plans.reduce((best, p) => (kept(p) > kept(best) ? p : best));
  const i = PIECES4.findIndex((p, k) => plan[k] >= 0 && at(p) !== plan[k]);
  return { kind: 'move', piece: PIECES4[i], cell: plan[i] };
}

/** Apply one hint as the pet would on the third hint (and as the ghost finger does). */
export function applyHint6(s: State6, h: Hint6): State6 {
  switch (h.kind) {
    case 'claim':
      return claimWontFit(s).state;
    case 'ending':
      return chooseEnding(s, h.ending);
    case 'out':
      return sendOut(s, h.piece).state;
    case 'move':
      return move6(s, h.piece, h.cell);
  }
}

/** Each friend's own needs (level 4's and their card's extra), kept right now; the friend out counts as kept. */
export function needsKept6(room: Room4, c: Case6, out: Piece4 | null): Record<Piece4, boolean> {
  const at = {
    drawing: room.indexOf('drawing'),
    drums: room.indexOf('drums'),
    reading: room.indexOf('reading'),
  };
  const has = (p: Piece4) => p !== out && at[p] >= 0;
  const extras = (p: Piece4) =>
    CASES6[c].every(
      (e) =>
        EXTRA_OWNER6[e] !== p ||
        !NAMES6[e].every((q) => q !== out) ||
        (NAMES6[e].every(has) && extraKept(e, at)),
    );
  return {
    drawing: out === 'drawing' || (has('drawing') && at.drawing < 3 && extras('drawing')),
    drums:
      out === 'drums' ||
      (has('drums') &&
        (out === 'drawing' || (has('drawing') && !beside(at.drawing, at.drums))) &&
        extras('drums')),
    reading:
      out === 'reading' ||
      (has('reading') &&
        (out === 'drums' || (has('drums') && !beside(at.reading, at.drums))) &&
        extras('reading')),
  };
}
