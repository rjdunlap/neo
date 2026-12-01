import type { BandLevels } from '../../progress/difficulty';
import { spread } from '../../engine/view';
export interface PuzzlePlan {
  cols: number;
  rows: number;
  /** A faint copy of the picture inside the frame to match against. */
  ghost: boolean;
  /** A small copy of the finished picture beside the frame, like the lid of a puzzle box (levels 5-7). */
  lid?: boolean;
  /** Pieces already in place when the round starts. */
  preplaced: number;
  /**
   * Level 8, lap's first: one big piece out beside the frame at a time; a touch anywhere (the piece, the frame, the
   * background) hops it into its own place, and the next piece comes out because she touched. Nothing can be a miss.
   */
  oneAtATime?: boolean;
  /** Level 9, Turn it round: how many pieces arrive upside down in the tray (half turns). */
  turns?: number;
  /** Level 10, Two pictures, one tray: two boards side by side, each with its own faint picture, and one mixed tray. */
  twin?: boolean;
  /** Level 11, Mend the picture: the finished picture is already in the frame with two pieces swapped; she swaps them back. */
  mend?: boolean;
  /** Level 12, Quarter turns: a tap turns a piece a quarter turn (clockwise), so a piece can be on its side or upside down. */
  quarter?: boolean;
  /**
   * The part of the picture the frame shows, in picture units (the whole picture when absent). Level 12 cuts a 560 x 420
   * square-celled crop from the middle, so a quarter turn leaves a piece the same shape.
   */
  crop?: PictureBox;
  /**
   * Level 13, Which piece fits?: the picture is finished but for one hole, and three pieces wait: its own and two cut at
   * the same place from pictures whose sky and ground look different (`dealFits`). No faint picture, which would give it away.
   */
  fits?: boolean;
  name: string;
}

export interface PictureBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PUZZLE_PLANS: PuzzlePlan[] = [
  { cols: 2, rows: 1, ghost: true, preplaced: 1, name: 'Finish a picture: one half is already in place' },
  { cols: 2, rows: 1, ghost: true, preplaced: 0, name: 'Put two halves together over a faint picture' },
  { cols: 3, rows: 1, ghost: true, preplaced: 0, name: 'Three strips over a faint picture' },
  { cols: 2, rows: 2, ghost: true, preplaced: 0, name: 'Four pieces over a faint picture' },
  {
    cols: 3,
    rows: 2,
    ghost: false,
    lid: true,
    preplaced: 0,
    name: 'Six pieces: an empty frame and a small picture on the box lid',
  },
  {
    cols: 3,
    rows: 3,
    ghost: false,
    lid: true,
    preplaced: 0,
    name: 'Nine pieces: an empty frame and a small picture on the box lid',
  },
  {
    cols: 4,
    rows: 3,
    ghost: false,
    lid: true,
    preplaced: 0,
    name: 'Twelve pieces: an empty frame and a small picture on the box lid',
  },
  {
    cols: 3,
    rows: 1,
    ghost: true,
    preplaced: 0,
    oneAtATime: true,
    name: 'One big piece at a time: a touch anywhere hops it into a two- or three-piece picture',
  },
  {
    cols: 3,
    rows: 2,
    ghost: false,
    lid: true,
    preplaced: 0,
    turns: 3,
    name: 'Turn it round: tap an upside-down piece to turn it, then put six pieces together',
  },
  {
    cols: 2,
    rows: 2,
    ghost: true,
    preplaced: 0,
    twin: true,
    name: 'Two pictures, one tray: sort eight pieces onto two faint pictures',
  },
  {
    cols: 3,
    rows: 3,
    ghost: false,
    preplaced: 0,
    mend: true,
    name: 'Mend the picture: two pieces have swapped places, so tap one and then the other to swap them back',
  },
  {
    cols: 4,
    rows: 3,
    ghost: false,
    lid: true,
    preplaced: 0,
    turns: 5,
    quarter: true,
    crop: { x: 20, y: 0, w: 560, h: 420 },
    name: 'Quarter turns: twelve square pieces, five of them on their side or upside down, so tap to turn each the right way up',
  },
  {
    cols: 2,
    rows: 2,
    ghost: false,
    preplaced: 0,
    fits: true,
    name: 'Which piece fits?: a finished picture with one hole, and three pieces to choose from, one of them its own',
  },
];

/** How many pictures a plan builds at once. */
export const boardCount = (plan: Pick<PuzzlePlan, 'twin'>) => (plan.twin ? 2 : 1);

/** How many strips the one-at-a-time picture is cut into; each round picks one. */
export const ONE_AT_A_TIME_PIECES = [2, 3] as const;

/** The round's plan: the level's own, with the one-at-a-time picture cut into two or three strips by the seeded RNG. */
export function dealPlan(level: number, rng: { pick<T>(items: readonly T[]): T }): PuzzlePlan {
  const plan = puzzlePlan(level);
  return plan.oneAtATime ? { ...plan, cols: rng.pick(ONE_AT_A_TIME_PIECES) } : plan;
}

export const puzzlePlan = (level: number) =>
  PUZZLE_PLANS[Math.max(0, Math.min(PUZZLE_PLANS.length - 1, level - 1))];

/** The picture is drawn at this size, then cut into a grid. */
export const PICTURE_W = 600;
export const PICTURE_H = 420;

/** The part of the picture a plan's frame shows: its crop, or the whole picture. */
export const pictureBox = (plan: { crop?: PictureBox }): PictureBox =>
  plan.crop ?? { x: 0, y: 0, w: PICTURE_W, h: PICTURE_H };

export interface Piece {
  col: number;
  row: number;
}

export function piecesFor(plan: PuzzlePlan): Piece[] {
  const out: Piece[] = [];
  for (let row = 0; row < plan.rows; row++) for (let col = 0; col < plan.cols; col++) out.push({ col, row });
  return out;
}

/** The middle of a piece's place, in picture units. */
export function slotCenter(plan: Pick<PuzzlePlan, 'cols' | 'rows' | 'crop'>, p: Piece) {
  const box = pictureBox(plan);
  return { x: (box.w / plan.cols) * (p.col + 0.5), y: (box.h / plan.rows) * (p.row + 0.5) };
}

/**
 * Which empty place a drop lands in, in picture units, or null when it is off the board.
 * Small boards (few pieces) are more forgiving: anywhere over the frame counts.
 */
export function dropSlot(plan: PuzzlePlan, x: number, y: number, empty: Piece[]): Piece | null {
  const box = pictureBox(plan);
  const pw = box.w / plan.cols;
  const ph = box.h / plan.rows;
  const margin = 40;
  const overFrame = x > -margin && x < box.w + margin && y > -margin && y < box.h + margin;
  const reach = plan.cols * plan.rows <= 2 ? (overFrame ? Infinity : 0) : Math.min(pw, ph) * 0.6;
  const near = nearestSlot(plan, x, y, empty);
  return near && near.d <= reach ? near.piece : null;
}

/** The empty place whose middle is closest to a point in picture units, and how far away it is. */
export function nearestSlot<P extends Piece>(
  plan: Pick<PuzzlePlan, 'cols' | 'rows' | 'crop'>,
  x: number,
  y: number,
  empty: readonly P[],
): { piece: P; d: number } | null {
  let best: { piece: P; d: number } | null = null;
  for (const p of empty) {
    const c = slotCenter(plan, p);
    const d = Math.hypot(x - c.x, y - c.y);
    if (!best || d < best.d) best = { piece: p, d };
  }
  return best;
}

/** A piece of a two-picture puzzle: which board it belongs to as well as its place on it. */
export interface BoardPiece extends Piece {
  board: number;
}

export type TwinOutcome = 'off' | 'place' | 'wrong' | 'otherPicture';

/**
 * Level 10: a drop in each board's own picture units (`locals`, one per board). The nearest empty place on either
 * board is where it landed. Off both boards is free exploration; the right board and place is a 'place'; the right
 * board and another place is 'wrong'; the other board's place is 'otherPicture', which is a miss with its own words.
 */
export function judgeTwinDrop(
  plan: PuzzlePlan,
  locals: readonly { x: number; y: number }[],
  piece: BoardPiece,
  empty: readonly BoardPiece[],
): TwinOutcome {
  let best: { piece: BoardPiece; d: number } | null = null;
  locals.forEach((l, board) => {
    const near = nearestSlot(
      plan,
      l.x,
      l.y,
      empty.filter((e) => e.board === board),
    );
    if (near && (!best || near.d < best.d)) best = near;
  });
  const reach = Math.min(PICTURE_W / plan.cols, PICTURE_H / plan.rows) * 0.6;
  const hit = best as { piece: BoardPiece; d: number } | null;
  if (!hit || hit.d > reach) return 'off';
  if (hit.piece.board !== piece.board) return 'otherPicture';
  return hit.piece.col === piece.col && hit.piece.row === piece.row ? 'place' : 'wrong';
}

/**
 * Level 11: which two pieces (indexes into `piecesFor`) start in each other's places. The two never hold the same
 * things (`sameLook` says so for a cell, from `cellFeatures`), so the odd places can be found by looking. With no look
 * given every pair is allowed. Never the same piece twice.
 */
export function dealMend(
  count: number,
  rng: { shuffle<T>(items: readonly T[]): T[] },
  sameLook: (a: number, b: number) => boolean = () => false,
): [number, number] {
  const order = rng.shuffle(Array.from({ length: count }, (_, i) => i));
  for (const a of order) for (const b of order) if (a < b && !sameLook(a, b)) return [a, b];
  return [order[0], order[1]];
}

/**
 * The outcome of swapping two pieces in a mend round, given where each sits now (`at`) and where it belongs (`home`):
 * 'mended' when both end up home, 'back' when the swap fixes nothing it should and goes back as a miss.
 */
export function judgeSwap(
  a: { at: number; home: number },
  b: { at: number; home: number },
): 'mended' | 'back' {
  return a.home === b.at && b.home === a.at ? 'mended' : 'back';
}

/** Quarter turns clockwise from upright: 0 upright, 1 on its side, 2 upside down, 3 on its other side. */
export type Turn = 0 | 1 | 2 | 3;

export type DropOutcome = 'off' | 'place' | 'turn' | 'wrong';

/** Flip a piece half a turn (180 degrees) and back. */
export const flipTurn = (turn: Turn): Turn => ((turn + 2) % 4) as Turn;

/** Level 12: a tap turns a piece a quarter turn clockwise, so four taps bring it back. */
export const quarterTurn = (turn: Turn): Turn => ((turn + 1) % 4) as Turn;

/** How many taps bring a piece upright: the only way is clockwise, so a piece a quarter past upright takes three taps and one three quarters past takes one. */
export const tapsToUpright = (turn: Turn): number => (4 - turn) % 4;

/**
 * Pick which pieces start turned: never empty and never all pieces when turning is active. Half turns (level 9) arrive
 * upside down; quarter turns (level 12) arrive on a side or upside down, each way dealt by the seeded RNG.
 */
export function dealTurns(
  count: number,
  turned: number,
  rng: { shuffle<T>(items: readonly T[]): T[] },
  quarter = false,
): Turn[] {
  if (turned <= 0 || count < 2) return Array.from({ length: count }, () => 0);
  const want = Math.min(count - 1, Math.max(1, turned));
  const picked = rng.shuffle(Array.from({ length: count }, (_, i) => i)).slice(0, want);
  const out: Turn[] = Array.from({ length: count }, () => 0);
  for (const i of picked) out[i] = quarter ? rng.shuffle<Turn>([1, 2, 3])[0] : 2;
  return out;
}

/**
 * Outcome of dropping a piece in picture units:
 * off the frame is free exploration ('off'), wrong slot is a miss ('wrong'),
 * right slot while still upside down hops back without a miss ('turn'), right slot upright places it ('place').
 */
export function judgeDrop(
  plan: PuzzlePlan,
  x: number,
  y: number,
  piece: Piece,
  turn: Turn,
  empty: Piece[],
): DropOutcome {
  const slot = dropSlot(plan, x, y, empty);
  if (!slot) return 'off';
  if (slot.col !== piece.col || slot.row !== piece.row) return 'wrong';
  return turn === 0 ? 'place' : 'turn';
}

/** Tray rows: one row of big pieces for small puzzles, two rows of smaller ones otherwise. */
export const trayRows = (count: number) => (count <= 4 ? 1 : 2);

export function outerSides(plan: PuzzlePlan, p: Piece) {
  return {
    top: p.row === 0,
    bottom: p.row === plan.rows - 1,
    left: p.col === 0,
    right: p.col === plan.cols - 1,
  };
}

/** Corners first; then build out from a placed piece, preferring the frame's edge. */
export function hintPiece(plan: PuzzlePlan, placed: readonly Piece[]): Piece | undefined {
  const waiting = piecesFor(plan).filter((p) => !placed.some((q) => q.col === p.col && q.row === p.row));
  const rank = (p: Piece) => {
    const sides = outerSides(plan, p);
    if ((sides.top || sides.bottom) && (sides.left || sides.right)) return 0;
    const beside = placed.some((q) => Math.abs(q.col - p.col) + Math.abs(q.row - p.row) === 1);
    if (beside && Object.values(sides).some(Boolean)) return 1;
    return beside ? 2 : 3;
  };
  return waiting.sort((a, b) => rank(a) - rank(b))[0];
}

/** A position that is true even for the single-row halves and strips. */
export function whereWords(plan: PuzzlePlan, p: Piece) {
  const sides = outerSides(plan, p);
  if (plan.rows === 1) return sides.left ? 'left' : sides.right ? 'right' : 'middle';
  if (sides.top) return sides.left ? 'top-left' : sides.right ? 'top-right' : 'top';
  if (sides.bottom) return sides.left ? 'bottom-left' : sides.right ? 'bottom-right' : 'bottom';
  return sides.left ? 'left' : sides.right ? 'right' : 'middle';
}

/**
 * What a capable child does next: carry the first piece still in the tray to its own place. The ghost finger follows
 * this, so a test can check that letting each piece go on the middle of its place finds that place and no other.
 */
/**
 * Lap: on the one- and two-piece pictures a piece that is tapped (picked up and let go without moving) hops into its
 * own place, so a finger that only taps can finish. Bigger puzzles keep the carry, which is their point.
 */
export const tapHops = (plan: Pick<PuzzlePlan, 'cols' | 'rows'>): boolean => plan.cols * plan.rows <= 2;
/** How far a piece may have moved from its tray spot and still count as a tap rather than a carry. */
export const TAP_HOP = 30;

export function nextToPlace<P extends { placed: boolean }>(pieces: readonly P[]): P | undefined {
  return pieces.find((p) => !p.placed);
}

/**
 * Level 8 is lap's first; 1 and 2 follow. Levels 9 (Turn it round), 10 (Two pictures) and, school only, 11 (Mend the picture) and 12 (Quarter turns) sit at the top of pre-K and
 * school, skipping lap's 8 via `order` so no saved level is renumbered. Level 13 (Which piece fits?) opens toddler and
 * preschool, below level 1 in the dive's ladder, so it is listed first in their orders.
 */
export const LEVELS: BandLevels = {
  lap: { min: 1, max: 8, order: [8, 1, 2] },
  toddler: { min: 2, max: 13, order: [13, 2, 3, 4] },
  preschool: { min: 4, max: 13, order: [13, 4, 5, 6] },
  prek: { min: 5, max: 10, order: [5, 6, 7, 9, 10] },
  school: { min: 6, max: 12, order: [6, 7, 9, 10, 11, 12] },
};

// Layout ---------------------------------------------------------------------------------------------------------------

export interface PuzzleLayout {
  /** The frame's picture area: its top-left corner and width (its height follows the picture's shape). */
  board: { x: number; y: number; w: number };
  /** Two-picture levels: every board, left to right (the first is `board`). */
  boards?: { x: number; y: number; w: number }[];
  /** Board units per picture unit, and the smaller scale of a piece waiting in the tray. */
  scale: number;
  trayScale: number;
  /** Where each waiting piece rests (its centre), in tray order. */
  homes: { x: number; y: number }[];
  /** The tray's cream panel. */
  panel: { x: number; y: number; w: number; h: number };
}

/** Upright, the frame starts below the corner buttons, which it is wide enough to reach. */
export const UPRIGHT_TOP = 236;

/**
 * The frame and the tray for `total` pieces of which `waiting` are still out. Sideways: the frame above a tray of one or
 * two rows, right of the pet. Upright (a phone): the frame across the width under the corner buttons and the tray filling
 * the height below it, its pieces in as many rows as keeps them biggest, so a six-, nine- or twelve-piece puzzle's pieces
 * stay over 100 units on a 768-wide area. The tray keeps right of the pet's corner in both.
 */
export function puzzleLayout(
  v: { w: number; h: number },
  plan: Pick<PuzzlePlan, 'cols' | 'rows' | 'crop'>,
  total: number,
  waiting: number,
): PuzzleLayout {
  const box = pictureBox(plan);
  const pw = box.w / plan.cols;
  const ph = box.h / plan.rows;
  const aspect = box.h / box.w;
  if (v.h > v.w) {
    const gap = 16;
    const left = 170,
      right = v.w - 30;
    const boardW = Math.min(640, v.w - 80, (v.h - UPRIGHT_TOP - 60 - 400) / aspect);
    const scale = boardW / box.w;
    const y0 = UPRIGHT_TOP + boardW * aspect + 60;
    const H = v.h - 30 - y0;
    // As many rows as the whole puzzle needs, so the pieces left do not jump about as the tray empties.
    let best = { s: 0, perRow: total };
    for (let perRow = total; perRow >= 1; perRow--) {
      const rows = Math.ceil(total / perRow);
      const s = Math.min(scale, ((right - left) / perRow - gap) / pw, (H / rows - gap) / ph);
      if (s > best.s + 1e-9) best = { s, perRow };
    }
    const { s, perRow } = best;
    const rows = Math.ceil(total / perRow);
    const stepY = ph * s + gap;
    const blockTop = y0 + (H - rows * stepY) / 2;
    const homes = Array.from({ length: waiting }, (_, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, waiting - row * perRow);
      return {
        x: spread(inRow, left, right, pw * s + gap + 24)[i % perRow],
        y: blockTop + stepY * (row + 0.5),
      };
    });
    return {
      board: { x: (v.w - boardW) / 2, y: UPRIGHT_TOP, w: boardW },
      scale,
      trayScale: s,
      homes,
      panel: { x: left - 10, y: y0 - 10, w: right - left + 20, h: H + 20 },
    };
  }
  const rows = trayRows(total);
  const trayH = rows === 1 ? 210 : 240;
  const top = 112;
  const boardW = Math.min(640, v.w - 300, ((v.h - top - trayH - 24) * box.w) / box.h);
  const scale = boardW / box.w;
  // Waiting pieces shrink to fit the tray; lifted and placed ones are full size.
  const maxH = rows === 1 ? 170 : 100;
  const maxW = rows === 1 ? 240 : 130;
  const perRow = Math.ceil(waiting / rows);
  const homes = Array.from({ length: waiting }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, waiting - row * perRow);
    return {
      x: spread(inRow, 180, v.w - 40, rows === 1 ? 270 : 145)[i % perRow],
      y: rows === 1 ? v.h - trayH / 2 - 10 : v.h - trayH + 60 + row * 112,
    };
  });
  return {
    board: { x: v.w / 2 + 50 - boardW / 2, y: top, w: boardW },
    scale,
    trayScale: Math.min(scale, maxH / ph, maxW / pw),
    homes,
    panel: { x: 160, y: v.h - trayH - 6, w: v.w - 185, h: trayH - 8 },
  };
}

/** One at a time (level 8): the frame, and where the one big waiting piece sits (right of it sideways, under it upright). */
export function oneAtATimeLayout(v: { w: number; h: number }, cols: number) {
  const sideways = v.w >= v.h;
  const top = sideways ? 112 : UPRIGHT_TOP;
  const left = 180;
  const gap = 40;
  const aspect = PICTURE_H / PICTURE_W;
  const across = 1 + 1 / cols;
  const boardW = sideways
    ? Math.min(640, (v.w - left - 40 - gap) / across, (v.h - top - 40) / aspect)
    : Math.min(640, v.w - 80, (v.h - top - 40 - gap) / (2 * aspect));
  const x = sideways ? left + (v.w - left - 40 - boardW * across - gap) / 2 : (v.w - boardW) / 2;
  const y = sideways ? Math.max(top, (v.h - boardW * aspect) / 2) : top;
  const bh = boardW * aspect;
  const home = sideways
    ? { x: x + boardW + gap + boardW / cols / 2, y: y + bh / 2 }
    : { x: x + boardW / 2, y: y + bh + gap + bh / 2 };
  return { board: { x, y, w: boardW }, scale: boardW / PICTURE_W, home };
}

/**
 * The box lid: a small copy of the finished picture, 170 x 119. Sideways it sits in the strip left of the frame, under
 * the corner buttons and clear of the pet's corner. Upright that strip is too narrow, so it sits top right, above the
 * frame (the buttons are on the left), in the band the frame already leaves free.
 */
export function lidLayout(v: { w: number; h: number }, plan: { crop?: PictureBox } = {}) {
  const w = 170;
  const box = pictureBox(plan);
  const h = (w * box.h) / box.w;
  return v.h > v.w ? { x: v.w - w - 32, y: 44, w, h } : { x: 24, y: 232, w, h };
}

/**
 * Two pictures, one tray (level 10): two frames side by side and the tray of eight pieces under them. Sideways the
 * frames share the width right of the pet's strip; upright they share the full width under the corner buttons and the
 * tray fills the height below, in as many rows as keeps its pieces biggest.
 */
export function twinLayout(
  v: { w: number; h: number },
  plan: Pick<PuzzlePlan, 'cols' | 'rows'>,
  total: number,
  waiting: number,
): PuzzleLayout {
  const pw = PICTURE_W / plan.cols;
  const ph = PICTURE_H / plan.rows;
  const aspect = PICTURE_H / PICTURE_W;
  const gap = 44;
  if (v.h > v.w) {
    const left = 170,
      right = v.w - 30;
    const boardW = Math.min(420, (v.w - 60 - gap) / 2);
    const scale = boardW / PICTURE_W;
    const y0 = UPRIGHT_TOP + boardW * aspect + 60;
    const H = v.h - 30 - y0;
    let best = { s: 0, perRow: total };
    const tgap = 16;
    for (let perRow = total; perRow >= 1; perRow--) {
      const rows = Math.ceil(total / perRow);
      const s = Math.min(scale * 1.3, ((right - left) / perRow - tgap) / pw, (H / rows - tgap) / ph);
      if (s > best.s + 1e-9) best = { s, perRow };
    }
    const { s, perRow } = best;
    const rows = Math.ceil(total / perRow);
    const stepY = ph * s + tgap;
    const blockTop = y0 + (H - rows * stepY) / 2;
    const homes = Array.from({ length: waiting }, (_, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, waiting - row * perRow);
      return {
        x: spread(inRow, left, right, pw * s + tgap + 24)[i % perRow],
        y: blockTop + stepY * (row + 0.5),
      };
    });
    const x0 = (v.w - (2 * boardW + gap)) / 2;
    const boards = [0, 1].map((i) => ({ x: x0 + i * (boardW + gap), y: UPRIGHT_TOP, w: boardW }));
    return {
      board: boards[0],
      boards,
      scale,
      trayScale: s,
      homes,
      panel: { x: left - 10, y: y0 - 10, w: right - left + 20, h: H + 20 },
    };
  }
  const trayH = 240;
  const top = 112;
  const availW = v.w - 180 - 40;
  const boardW = Math.min(640, (availW - gap) / 2, ((v.h - top - trayH - 24) * PICTURE_W) / PICTURE_H);
  const scale = boardW / PICTURE_W;
  const perRow = Math.ceil(waiting / 2);
  const homes = Array.from({ length: waiting }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, waiting - row * perRow);
    return { x: spread(inRow, 180, v.w - 40, 145)[i % perRow], y: v.h - trayH + 60 + row * 112 };
  });
  const x0 = 180 + (availW - (2 * boardW + gap)) / 2;
  const boards = [0, 1].map((i) => ({ x: x0 + i * (boardW + gap), y: top, w: boardW }));
  return {
    board: boards[0],
    boards,
    scale,
    trayScale: Math.min(scale, 100 / ph, 130 / pw),
    homes,
    panel: { x: 160, y: v.h - trayH - 6, w: v.w - 185, h: trayH - 8 },
  };
}

/**
 * Mend the picture (level 11): the whole picture is in the frame and there is no tray, so the frame can be big. Sideways
 * it sits right of the pet's strip under the corner buttons; upright it spans the width under the buttons and is
 * centred in the height that is left, clear of the pet's corner.
 */
export function mendLayout(v: { w: number; h: number }) {
  const aspect = PICTURE_H / PICTURE_W;
  if (v.h > v.w) {
    const boardW = Math.min(v.w - 80, 700);
    const free = v.h - UPRIGHT_TOP - 40;
    return {
      x: (v.w - boardW) / 2,
      y: UPRIGHT_TOP + Math.max(0, (free - boardW * aspect) / 2),
      w: boardW,
      scale: boardW / PICTURE_W,
    };
  }
  const top = 112;
  const left = 180;
  const boardW = Math.min(760, v.w - left - 40, ((v.h - top - 40) * PICTURE_W) / PICTURE_H);
  return {
    x: left + (v.w - left - 40 - boardW) / 2,
    y: top + Math.max(0, (v.h - top - 40 - boardW * aspect) / 2),
    w: boardW,
    scale: boardW / PICTURE_W,
  };
}
