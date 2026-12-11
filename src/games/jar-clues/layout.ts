import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { colOf, planFor, rowOf } from './logic';

/** A box by its centre, as the upright check takes targets. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
/** A box by its corners, turned into one by its centre. */
const span = (x0: number, y0: number, x1: number, y1: number): Box =>
  box((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);

export interface Layout {
  upright: boolean;
  /** The last look's cards stand over the faded board (sideways, and level 5 on a short upright phone) instead of in the clue card's place. */
  cardsOverBoard: boolean;
  /** The jar's box: the glass and its pile are fitted inside. */
  jar: Box;
  /** The clue card: tapped, it speaks the clue again. */
  clue: Box;
  /** The note: what to do or the earlier clues, one per line, or the working of a fault or a hint. */
  note: Box;
  /** The board's top-left corner, its square cell, its shape and the gap after every second row (level 5 only). */
  board: { x: number; y: number; cell: number; across: number; rows: number; pairGap: number };
  help: Box;
  next: Box;
  /** Where the last look's two or three cards go. */
  cards: Box;
  /**
   * Level 7 where ten rows do not fit: the board shows one half of 1–100 at a time in rows 1–5 (`page` 0 is 1–50, 1 is
   * 51–100), and its sixth row holds the two page tabs.
   */
  paged: boolean;
  tabs: readonly [Box, Box] | null;
}

/** The grown-up band's smallest target, and the largest cell the board grows to. */
export const MIN_CELL = 64;
const MAX_CELL = 74;
/** The button row's height. */
const BUTTON_H = 90;
/** School's smallest target (level 5): cells and buttons. */
export const SCHOOL_MIN = 100;
const SCHOOL_MAX_CELL = 110;
/** Level 5's wider gap after rows 2 and 4, so each ten reads as a pair of rows of five. */
const PAIR_GAP = 16;

/** The board's shape at a level: ten across for the grown-ups' 1–60, five across for level 5's 1–30. */
export interface Grid {
  across: number;
  rows: number;
  minCell: number;
  maxCell: number;
  pairGap: number;
  button: number;
}
export const GROWNUP_GRID: Grid = {
  across: 10,
  rows: 6,
  minCell: MIN_CELL,
  maxCell: MAX_CELL,
  pairGap: 0,
  button: BUTTON_H,
};
/** Level 7's hundred chart: ten rows of ten, where they fit (`layout` falls back to the paged six-row board). */
export const HUNDRED_GRID: Grid = { ...GROWNUP_GRID, rows: 10 };
export const gridFor = (level: number): Grid =>
  planFor(level).top === 100
    ? HUNDRED_GRID
    : planFor(level).across === 10
      ? GROWNUP_GRID
      : {
          across: planFor(level).across,
          rows: 6,
          minCell: SCHOOL_MIN,
          maxCell: SCHOOL_MAX_CELL,
          pairGap: PAIR_GAP,
          button: SCHOOL_MIN,
        };
/** How far row `r` starts below the board's top. */
const rowTop = (r: number, cell: number, pairGap: number) => r * cell + Math.floor(r / 2) * pairGap;
/** The board's height: six rows and its pair gaps. */
const boardH = (g: Pick<Grid, 'rows' | 'pairGap'>, cell: number) =>
  g.rows * cell + Math.floor((g.rows - 1) / 2) * g.pairGap;
/** First clue / Next clue on the wide layout: 104 units fills the gap between the note and Help (44 px on a phone held sideways). */
const WIDE_NEXT_H = 104;

/**
 * Upright, top to bottom: a strip with the jar on the left (clear of Home) and the clue card and the note to its right; the board, ten across and six down; Help and Next clue beneath it, all above the caption bubble on
 * a short phone and above the guide's corner otherwise. Sideways: the board on the left, below Home's column, and the jar,
 * the clues and the buttons on the right.
 */
export function layout(view: Pick<View, 'w' | 'h' | 'upright'>, grid: Grid = GROWNUP_GRID): Layout {
  if (grid === HUNDRED_GRID) return hundredLayout(view);
  if (grid !== GROWNUP_GRID) return schoolLayout(view, grid);
  return grownupLayout(view, 6);
}

/** The grown-ups' layout with the board `rows` high (6, or 10 for level 7's full board upright). */
function grownupLayout(view: Pick<View, 'w' | 'h' | 'upright'>, rows: number): Layout {
  const { w, h } = view;
  if (view.upright) {
    const bottom = uprightBottom(view);
    const stripB = 270;
    const right0 = 310;
    const cell = Math.floor(Math.min(MAX_CELL, (w - 20) / 10, (bottom - stripB - 8 - BUTTON_H - 12) / rows));
    const bw = cell * 10;
    const bx = Math.round((w - bw) / 2);
    const by = stripB + 8;
    const rowY = by + cell * rows + 12 + BUTTON_H / 2;
    return {
      upright: true,
      cardsOverBoard: false,
      jar: span(120, 10, 300, stripB),
      clue: span(right0, 10, w - 10, 112),
      note: span(right0, 118, w - 10, stripB),
      board: { x: bx, y: by, cell, across: 10, rows, pairGap: 0 },
      help: box(w / 2 - 170, rowY, 220, BUTTON_H),
      next: box(w / 2 + 120, rowY, 300, BUTTON_H),
      cards: span(right0, 10, w - 10, 112),
      paged: false,
      tabs: null,
    };
  }
  // Sideways: the board starts below Home's column; if it would reach the guide's corner it moves right of it.
  const y0 = 212;
  const panel = 256;
  let x0 = 118;
  let cell = Math.floor(
    Math.max(MIN_CELL, Math.min(MAX_CELL, (w - x0 - panel - 20) / 10, (h - 10 - y0) / 6)),
  );
  if (y0 + cell * 6 > h - 170) {
    x0 = 155;
    cell = Math.floor(Math.max(MIN_CELL, Math.min(MAX_CELL, (w - x0 - panel - 20) / 10, (h - 10 - y0) / 6)));
    if (y0 + cell * 6 > h - 170 && w - x0 - panel - 20 < cell * 10) cell = MIN_CELL;
  }
  const p0 = x0 + cell * 10 + 12;
  const p1 = w - 10;
  const pw = p1 - p0;
  return {
    upright: false,
    cardsOverBoard: true,
    jar: span(p0 + (pw - 200) / 2, 10, p0 + (pw + 200) / 2, 270),
    clue: span(p0, 278, p1, 384),
    note: span(p0, 390, p1, 552),
    board: { x: x0, y: y0, cell, across: 10, rows: 6, pairGap: 0 },
    // Taller than the other buttons: on a phone held sideways the wide view is scaled to about 0.42, and this is the one pressed every turn.
    next: box((p0 + p1) / 2, 612, pw, WIDE_NEXT_H),
    help: box((p0 + p1) / 2, Math.min(h - 10 - BUTTON_H / 2, 727), Math.min(pw, 220), Math.min(BUTTON_H, 80)),
    cards: span(x0, y0, x0 + cell * 10, y0 + cell * 6),
    paged: false,
    tabs: null,
  };
}

/** How far down an upright layout may reach: above the caption bubble on a short phone, else above the guide's corner. */
function uprightBottom(view: Pick<View, 'w' | 'h' | 'upright'>) {
  const caption = captionPlace({ ...view, scale: 1 } as View, true);
  const bubble = caption.mode === 'bubble' ? caption.band : null;
  return bubble ? bubble.y - 6 : view.h - 176;
}

/** Rows of a paged board that hold numbers: the sixth holds the tabs. */
const PAGE_ROWS = 5;
/** Numbers on one page of the paged board. */
export const PAGE = PAGE_ROWS * 10;
/** The page a number is on: 0 for 1–50, 1 for 51–100. */
export const pageOf = (n: number) => (n > PAGE ? 1 : 0);

/**
 * Level 7: the full ten-row board upright where ten rows of at least 64 units fit above the buttons (phone, small,
 * tall); elsewhere levels 1–4's six-row layout, its first five rows showing one half of the board and its sixth the
 * two page tabs, each five cells wide.
 */
function hundredLayout(view: Pick<View, 'w' | 'h' | 'upright'>): Layout {
  if (view.upright && (uprightBottom(view) - 380) / 10 >= MIN_CELL) return grownupLayout(view, 10);
  const l = grownupLayout(view, 6);
  const { x, y, cell } = l.board;
  const ty = y + PAGE_ROWS * cell;
  return {
    ...l,
    paged: true,
    tabs: [span(x, ty, x + 5 * cell, ty + cell), span(x + 5 * cell, ty, x + 10 * cell, ty + cell)],
  };
}

/**
 * Level 5 (school): the same strip, board and button row, with 100-unit targets, a board five across in pairs of rows,
 * and a taller clue card so the last look's cards are 100 high. Sideways the board starts near the top, right of Home's
 * column and the guide's corner.
 */
function schoolLayout(view: Pick<View, 'w' | 'h' | 'upright'>, g: Grid): Layout {
  const { w, h } = view;
  const fit = (room: number, across: number) =>
    Math.floor(Math.max(g.minCell, Math.min(g.maxCell, across, (room - 2 * g.pairGap) / g.rows)));
  if (view.upright) {
    const caption = captionPlace({ ...view, scale: 1 } as View, true);
    const bubble = caption.mode === 'bubble' ? caption.band : null;
    const bottom = bubble ? bubble.y - 6 : h - 176;
    const stripB = 270;
    const right0 = 310;
    if (stripB + 8 + boardH(g, g.minCell) + 12 + g.button > bottom) return shortUpright(w, bottom, g);
    const cell = fit(bottom - stripB - 8 - g.button - 12, (w - 20) / g.across);
    const bx = Math.round((w - cell * g.across) / 2);
    const by = stripB + 8;
    const rowY = by + boardH(g, cell) + 12 + g.button / 2;
    return {
      upright: true,
      cardsOverBoard: false,
      jar: span(120, 10, 300, stripB),
      clue: span(right0, 10, w - 10, 136),
      note: span(right0, 142, w - 10, stripB),
      board: { x: bx, y: by, cell, across: g.across, rows: g.rows, pairGap: g.pairGap },
      help: box(w / 2 - 170, rowY, 220, g.button),
      next: box(w / 2 + 120, rowY, 300, g.button),
      cards: span(right0, 10, w - 10, 136),
      paged: false,
      tabs: null,
    };
  }
  const x0 = 155;
  const panel = 256;
  const cell = fit(h - 20, (w - x0 - panel - 20) / g.across);
  const y0 = Math.max(10, Math.round((h - boardH(g, cell)) / 2));
  const p0 = x0 + cell * g.across + 16;
  const p1 = w - 10;
  const pw = p1 - p0;
  return {
    upright: false,
    cardsOverBoard: true,
    jar: span(p0 + (pw - 200) / 2, 10, p0 + (pw + 200) / 2, 270),
    clue: span(p0, 278, p1, 384),
    note: span(p0, 390, p1, 536),
    board: { x: x0, y: y0, cell, across: g.across, rows: g.rows, pairGap: g.pairGap },
    next: box((p0 + p1) / 2, 600, pw, WIDE_NEXT_H),
    help: box((p0 + p1) / 2, Math.min(h - 10 - g.button / 2, 712), Math.min(pw, 220), g.button),
    cards: span(x0, y0, x0 + cell * g.across, y0 + boardH(g, cell)),
    paged: false,
    tabs: null,
  };
}

/**
 * Level 5 upright on a short phone with the caption bubble: the strip, the board and the button row do not fit one above
 * the other at 100-unit cells, so the board stands on the right with the note above it, and the clue card, the jar and
 * the buttons stack on the left below Home. The last look's cards stand over the faded board.
 */
function shortUpright(w: number, bottom: number, g: Grid): Layout {
  const cell = g.minCell;
  const bh = boardH(g, cell);
  const x0 = w - 10 - cell * g.across;
  const y0 = bottom - bh;
  // The left column starts below Home's corner.
  const c0 = 10;
  const c1 = x0 - 12;
  const helpY = bottom - g.button / 2;
  const nextY = helpY - g.button - 12;
  return {
    upright: true,
    cardsOverBoard: true,
    note: span(x0, 10, w - 10, y0 - 10),
    clue: span(c0, 214, c1, 326),
    jar: span(c0, 332, c1, nextY - g.button / 2 - 6),
    board: { x: x0, y: y0, cell, across: g.across, rows: g.rows, pairGap: g.pairGap },
    next: box((c0 + c1) / 2, nextY, c1 - c0, g.button),
    help: box((c0 + c1) / 2, helpY, c1 - c0, g.button),
    cards: span(x0, y0, x0 + cell * g.across, y0 + bh),
    paged: false,
    tabs: null,
  };
}

/** A number's cell on the board; on a paged board, its cell when its page is showing. */
export function cellBox(l: Layout, n: number): Box {
  const { x, y, cell, across, pairGap } = l.board;
  if (l.paged) n = n - pageOf(n) * PAGE;
  const top = rowTop(rowOf(n, across), cell, pairGap);
  return box(x + (colOf(n, across) + 0.5) * cell, y + top + cell / 2, cell, cell);
}

/** The board's whole area. */
export const boardBox = (l: Layout): Box =>
  span(
    l.board.x,
    l.board.y,
    l.board.x + l.board.cell * l.board.across,
    l.board.y + boardH(l.board, l.board.cell),
  );

/**
 * The number under a point on the board, or null off it (and in the gap between pairs of rows, and on a paged board's
 * tabs). A paged board finds numbers on the page showing.
 */
export function numberAt(l: Layout, px: number, py: number, page = 0): number | null {
  const { x, y, cell, across, rows, pairGap } = l.board;
  const c = Math.floor((px - x) / cell);
  if (c < 0 || c >= across) return null;
  for (let r = 0; r < (l.paged ? PAGE_ROWS : rows); r++) {
    const t = y + rowTop(r, cell, pairGap);
    if (py >= t && py < t + cell) return r * across + c + 1 + (l.paged ? page * PAGE : 0);
  }
  return null;
}

/** The last look's cards, side by side in their area. */
export function cardBoxes(l: Layout, n: number): Box[] {
  const a = l.cards;
  const gap = 14;
  const cw = Math.min(190, (a.w - gap * (n + 1)) / n);
  const ch = Math.min(a.h - 20, 170);
  const total = cw * n + gap * (n - 1);
  return Array.from({ length: n }, (_, i) => box(a.x - total / 2 + cw / 2 + i * (cw + gap), a.y, cw, ch));
}
