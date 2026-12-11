import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';

// Where Box Balance's seesaws, piles, tray edges and buttons go; no Pixi, so the upright test can check it.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export interface TrayPlace {
  /** The tray itself, beneath its piles: tapped to start a swap. */
  strip: Box;
  /** Pile places: four in two rows (bottom row left, right; then top row), or three in one row on short screens. */
  piles: Box[];
}
export interface SeesawPlace {
  trays: [TrayPlace, TrayPlace];
  /** The plank's middle and its arm from the pivot to each tray's middle. */
  pivot: { x: number; y: number };
  arm: number;
  share: Box;
  /** Double (level 5) or Same on both (level 7): in the middle column above Share, as wide as it and a pile tall. */
  double: Box;
  /** Level 7's row of nine number tiles, 1 to 9, left to right across the board over the seesaw's upper piles. */
  tiles: Box[];
}
export interface Layout {
  /** The top bar: the move count and the letters' tags. */
  bar: Box;
  seesaws: SeesawPlace[];
  note: Box;
  /** Back, Start over and Help. */
  buttons: Box[];
  /**
   * When the seesaws cannot all show at 64-unit targets (four seesaws on a short captioned phone, or sideways), they
   * slide up and down under a window between the note and the buttons: its top and bottom on screen, and how far the
   * board can slide (`maxY`). Seesaw places are where they stand before any slide. Absent when everything fits.
   */
  slide?: { top: number; bottom: number; maxY: number };
}

/** Where the bar's move count and each letter's tag (its box icon to the left) sit, from the bar's middle. */
export function barPlaces(bar: Box, letters: number): { moves: number; tags: number[] } {
  // Three tags keep their 130-unit step; a fourth tag steps 112 so it stays clear of the move count.
  const step = letters >= 4 ? 112 : 130;
  return {
    moves: -bar.w / 2 + 90,
    tags: Array.from({ length: letters }, (_, i) => bar.w / 2 - 70 - (letters - 1 - i) * step),
  };
}

const GAP = 6;

function tray(cx: number, top: number, cellW: number, cellH: number, stripH: number, rows: 1 | 2): TrayPlace {
  if (rows === 1) {
    return {
      piles: [0, 1, 2].map((col) => box(cx + (col - 1) * (cellW + GAP), top + cellH / 2, cellW, cellH)),
      strip: box(cx, top + cellH + GAP + stripH / 2, 3 * cellW + 2 * GAP, stripH),
    };
  }
  const ys = [top + cellH + GAP + cellH / 2, top + cellH / 2];
  const cols = [cx - (cellW + GAP) / 2, cx + (cellW + GAP) / 2];
  return {
    piles: ys.flatMap((y) => cols.map((x) => box(x, y, cellW, cellH))),
    strip: box(cx, top + 2 * cellH + 2 * GAP + stripH / 2, 2 * cellW + GAP, stripH),
  };
}

/** The gap between level 7's number tiles. */
const TILE_GAP = 8;

/** Room under a seesaw's tray edge for its plank. */
const PLANK = 30;

function seesaw(
  cx: number,
  y0: number,
  cellW: number,
  cellH: number,
  stripH: number,
  middle: number,
  rows: 1 | 2,
  /** How far the row of number tiles may reach either side of the seesaw's middle. */
  reach: number,
): SeesawPlace {
  const trayW = rows === 1 ? 3 * cellW + 2 * GAP : 2 * cellW + GAP;
  const arm = trayW / 2 + middle / 2;
  const stripY = y0 + rows * cellH + rows * GAP + stripH / 2;
  const doubleH = cellH;
  const tile = Math.min(72, Math.floor((2 * reach - 8 * TILE_GAP) / 9));
  // As tall as a pile at most, top-aligned with the upper piles, so the row clears Same on both below it.
  const tileH = Math.min(tile, cellH);
  return {
    trays: [tray(cx - arm, y0, cellW, cellH, stripH, rows), tray(cx + arm, y0, cellW, cellH, stripH, rows)],
    pivot: { x: cx, y: stripY + stripH / 2 + (rows === 1 ? 12 : 14) },
    arm,
    share: box(cx, stripY, middle - 16, stripH),
    double: box(cx, stripY - stripH / 2 - GAP - doubleH / 2, middle - 16, doubleH),
    tiles: Array.from({ length: 9 }, (_, i) =>
      box(cx + (i - 4) * (tile + TILE_GAP), y0 + tileH / 2, tile, tileH),
    ),
  };
}

/**
 * The board for one to four seesaws, each with Share (and at level 5 Double, at level 7 Same on both, above it) between
 * its trays, and at level 7 a row of number tiles over its upper piles. Upright: the bar and the note to the right of
 * Home, the seesaws stacked, the buttons in a row above the caption; piles, tray edges and Share grow from the grown-up
 * minimum of 64 units to 88 (a comfortable thumb on a 390 × 844 phone) as the height allows. When three seesaws would
 * shrink a 2 × 2 tray below 64 units on a short captioned phone or tablet, trays lay up to three piles in a single row.
 * Sideways: the seesaws stacked beside a column with the note and the buttons.
 */
export function layout(view: View, seesaws: number): Layout {
  const { w, h, upright } = view;
  if (upright) {
    const caption = captionPlace(view, true);
    const bottom = caption.mode === 'bubble' ? caption.band!.y - 8 : h - 176;
    const cellW = 140;
    const middle = w - 24 - 4 * cellW - 2 * GAP;
    // The short captioned phone keeps 76-unit buttons so its piles stay at 64.
    const buttonH = bottom > 900 ? 88 : 76;
    const buttonsY = bottom - buttonH / 2;
    const top = 210;
    const room = buttonsY - buttonH / 2 - 4 - top;
    const size = Math.floor(
      Math.min(88, (room - seesaws * (2 * GAP + PLANK) - (seesaws - 1) * 12) / (3 * seesaws)),
    );
    const cx = w / 2;
    const right = w - 12;
    if (size >= 64) {
      const height = 3 * size + 2 * GAP + PLANK;
      const gap = Math.min(40, seesaws > 1 ? (room - seesaws * height) / (seesaws - 1) : 0);
      const y0 = top + (room - seesaws * height - (seesaws - 1) * gap) / 2;
      return {
        bar: box((130 + right) / 2, 45, right - 130, 70),
        note: box((130 + right) / 2, 130, right - 130, 80),
        seesaws: Array.from({ length: seesaws }, (_, i) =>
          seesaw(cx, y0 + i * (height + gap), cellW, size, size, middle, 2, (w - 24) / 2),
        ),
        buttons: [0, 1, 2].map((i) => box(cx + 80 + (i - 1) * 206, buttonsY, 196, buttonH)),
      };
    }
    const compactBtnH = 68;
    const compactBtnY = bottom - compactBtnH / 2;
    const compactRoom = compactBtnY - compactBtnH / 2 - 4 - top;
    const plank = 24;
    const compactSize = Math.floor(
      Math.min(88, (compactRoom - seesaws * (GAP + plank) - (seesaws - 1) * 6) / (2 * seesaws)),
    );
    const cCellW = 100;
    const cMiddle = w - 24 - 6 * cCellW - 4 * GAP;
    const base = {
      bar: box((130 + right) / 2, 45, right - 130, 70),
      note: box((130 + right) / 2, 130, right - 130, 80),
      buttons: [0, 1, 2].map((i) => box(cx + 80 + (i - 1) * 206, compactBtnY, 196, compactBtnH)),
    };
    if (compactSize < 64) {
      // Too many seesaws for the window at 64 units: lay them at 64 and let the board slide.
      const height = 2 * 64 + GAP + plank;
      const slideGap = 8;
      const content = seesaws * height + (seesaws - 1) * slideGap;
      const bottomY = compactBtnY - compactBtnH / 2 - 4;
      return {
        ...base,
        seesaws: Array.from({ length: seesaws }, (_, i) =>
          seesaw(cx, top + 4 + i * (height + slideGap), cCellW, 64, 64, cMiddle, 1, (w - 24) / 2),
        ),
        slide: { top, bottom: bottomY, maxY: Math.ceil(content + 8 - (bottomY - top)) },
      };
    }
    const height = 2 * compactSize + GAP + plank;
    const gap = Math.min(40, seesaws > 1 ? (compactRoom - seesaws * height) / (seesaws - 1) : 0);
    const y0 = top + (compactRoom - seesaws * height - (seesaws - 1) * gap) / 2;
    return {
      ...base,
      seesaws: Array.from({ length: seesaws }, (_, i) =>
        seesaw(cx, y0 + i * (height + gap), cCellW, compactSize, compactSize, cMiddle, 1, (w - 24) / 2),
      ),
    };
  }
  const rows: 1 | 2 = seesaws >= 3 ? 1 : 2;
  const cellW = rows === 1 ? 86 : 120;
  // Four seesaws stand at 64-unit piles over a shorter plank, so all four fit beside the column.
  const cellH = seesaws >= 4 ? 64 : 72;
  const middle = rows === 1 ? 128 : 170;
  const plank = seesaws >= 4 ? 20 : rows === 1 ? 24 : PLANK;
  const seesawW = (rows === 1 ? 6 * cellW + 4 * GAP : 4 * cellW + 2 * GAP) + middle;
  const height = rows * cellH + rows * GAP + 64 + plank;
  const columnW = 176;
  const x0 = Math.max(rows === 1 ? 156 : 160, (w - seesawW - columnW - 24) / 2);
  const cx = x0 + seesawW / 2;
  const top = 112;
  const colX = x0 + seesawW + 24 + columnW / 2;
  // Level 7's number tiles may reach past the trays: from the left margin to just short of the column.
  const reach = Math.min(cx - (rows === 1 ? 156 : 160), x0 + seesawW + 24 - 8 - cx);
  const base = {
    bar: box((135 + x0 + seesawW) / 2, 52, x0 + seesawW - 135, 76),
    note: box(colX, 232, columnW, 240),
    buttons: [0, 1, 2].map((i) => box(colX, 414 + i * 86, columnW, 76)),
  };
  // Seesaws need at least this much between them so a plank clears the piles below.
  const minGap = 8;
  const content = seesaws * height + (seesaws - 1) * minGap;
  if (content > h - 12 - top) {
    return {
      ...base,
      seesaws: Array.from({ length: seesaws }, (_, i) =>
        seesaw(cx, top + 4 + i * (height + minGap), cellW, cellH, 64, middle, rows, reach),
      ),
      slide: { top, bottom: h - 4, maxY: Math.ceil(content + 8 - (h - 4 - top)) },
    };
  }
  const gap = Math.min(30, seesaws > 1 ? (h - 12 - top - seesaws * height) / (seesaws - 1) : 0);
  return {
    ...base,
    seesaws: Array.from({ length: seesaws }, (_, i) =>
      seesaw(cx, top + i * (height + gap), cellW, cellH, 64, middle, rows, reach),
    ),
  };
}
