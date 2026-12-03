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
  /** Four pile places, the bottom row first (left, right), then the top row. */
  piles: Box[];
}
export interface SeesawPlace {
  trays: [TrayPlace, TrayPlace];
  /** The plank's middle and its arm from the pivot to each tray's middle. */
  pivot: { x: number; y: number };
  arm: number;
  share: Box;
}
export interface Layout {
  /** The top bar: the move count and the letters' tags. */
  bar: Box;
  seesaws: SeesawPlace[];
  note: Box;
  /** Back, Start over and Help. */
  buttons: Box[];
}

const GAP = 6;

function tray(cx: number, top: number, cellW: number, cellH: number, stripH: number): TrayPlace {
  const rows = [top + cellH + GAP + cellH / 2, top + cellH / 2];
  const cols = [cx - (cellW + GAP) / 2, cx + (cellW + GAP) / 2];
  return {
    piles: rows.flatMap((y) => cols.map((x) => box(x, y, cellW, cellH))),
    strip: box(cx, top + 2 * cellH + 2 * GAP + stripH / 2, 2 * cellW + GAP, stripH),
  };
}

/** Height of a seesaw below its piles: the gap, the tray's edge and the plank. */
const BELOW = GAP + 64 + 30;

function seesaw(cx: number, y0: number, cellW: number, cellH: number, middle: number): SeesawPlace {
  const trayW = 2 * cellW + GAP;
  const arm = trayW / 2 + middle / 2;
  const stripY = y0 + 2 * cellH + 2 * GAP + 32;
  return {
    trays: [tray(cx - arm, y0, cellW, cellH, 64), tray(cx + arm, y0, cellW, cellH, 64)],
    pivot: { x: cx, y: stripY + 32 + 20 },
    arm,
    share: box(cx, stripY, middle - 16, 64),
  };
}

/**
 * The board for one to three seesaws, each with Share between its trays. Upright: the bar and the note to the right of
 * Home, the seesaws stacked, the buttons in a row above the caption. Sideways: the seesaws stacked beside a column with
 * the note and the buttons.
 */
export function layout(view: View, seesaws: number): Layout {
  const { w, h, upright } = view;
  if (upright) {
    const caption = captionPlace(view, true);
    const bottom = caption.mode === 'bubble' ? caption.band!.y - 8 : h - 176;
    const cellW = 140;
    const middle = w - 24 - 4 * cellW - 2 * GAP;
    const buttonsY = bottom - 38;
    const top = 210;
    const room = buttonsY - 38 - 4 - top;
    const cellH = Math.floor(
      Math.min(80, (room - seesaws * BELOW - (seesaws - 1) * 12) / (2 * seesaws) - GAP / 2),
    );
    const height = 2 * cellH + GAP + BELOW;
    const gap = Math.min(40, seesaws > 1 ? (room - seesaws * height) / (seesaws - 1) : 0);
    const y0 = top + (room - seesaws * height - (seesaws - 1) * gap) / 2;
    const cx = w / 2;
    const right = w - 12;
    return {
      bar: box((130 + right) / 2, 45, right - 130, 70),
      note: box((130 + right) / 2, 130, right - 130, 80),
      seesaws: Array.from({ length: seesaws }, (_, i) =>
        seesaw(cx, y0 + i * (height + gap), cellW, cellH, middle),
      ),
      buttons: [0, 1, 2].map((i) => box(cx + 80 + (i - 1) * 206, buttonsY, 196, 76)),
    };
  }
  const cellW = 120;
  const cellH = 72;
  const middle = 170;
  const seesawW = 4 * cellW + 2 * GAP + middle;
  const height = 2 * cellH + GAP + BELOW;
  const columnW = 176;
  const x0 = Math.max(160, (w - seesawW - columnW - 24) / 2);
  const cx = x0 + seesawW / 2;
  const top = 112;
  const gap = Math.min(30, seesaws > 1 ? (h - 12 - top - seesaws * height) / (seesaws - 1) : 0);
  const colX = x0 + seesawW + 24 + columnW / 2;
  return {
    bar: box((135 + x0 + seesawW) / 2, 52, x0 + seesawW - 135, 76),
    note: box(colX, 232, columnW, 240),
    seesaws: Array.from({ length: seesaws }, (_, i) =>
      seesaw(cx, top + i * (height + gap), cellW, cellH, middle),
    ),
    buttons: [0, 1, 2].map((i) => box(colX, 414 + i * 86, columnW, 76)),
  };
}
