import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';

export const BUTTON = { w: 168, h: 100 };

/**
 * The meadow and its buttons, from the view alone. Upright: heading, board, then a button row beside the guide, clear of the
 * caption bubble on a short phone. Sideways: the board left of centre and the buttons in a column on its right.
 */
export function bunnyLayout(view: View, n: number) {
  if (n === 8) return parLayout(view);
  const { w, h, upright } = view;
  const caption = upright ? captionPlace(view, true) : null;
  const boardTop = upright ? 168 : 92;
  const boardBottom =
    caption?.mode === 'bubble' && caption.band ? caption.band.y - 12 : h - (upright ? 170 : 40);
  const cell = Math.floor(
    Math.min(130, upright ? (w - 127) / n : (w - 420) / n, (boardBottom - boardTop) / n),
  );
  // Upright, a wide board slides right of the Home and help column so it can start higher.
  const cx = upright ? Math.max(w / 2, 119 + (n * cell) / 2) : (w - 200) / 2 + 40;
  const cy = Math.min((boardTop + boardBottom) / 2, upright ? boardBottom - (n * cell) / 2 : h);
  return {
    cell,
    first: { x: Math.round(cx - ((n - 1) * cell) / 2), y: Math.round(cy - ((n - 1) * cell) / 2) },
    heading: { x: cx, y: upright ? 128 : 48 },
    tally: { x: cx, y: 0 },
    // The lamp (level 3) and hint buttons.
    lamp: upright ? { x: (w + 150) / 2, y: h - 80 } : { x: w - 130, y: h / 2 - 70 },
    hint: upright ? { x: (w + 150) / 2 + 184, y: h - 80 } : { x: w - 130, y: h / 2 + 70 },
  };
}

export const PAR_BUBBLE_W = 464;

function parLayout(view: View) {
  const { w, h, upright } = view;
  if (!upright) {
    const cell = 64;
    const cx = w - 272;
    const controls = Math.min(304, cx - 450);
    return {
      cell,
      first: { x: cx - 3.5 * cell, y: h / 2 - 3.5 * cell },
      heading: { x: controls, y: h / 2 - 240 },
      tally: { x: controls, y: h / 2 - 196 },
      lamp: { x: controls - 92, y: h / 2 - 124 },
      hint: { x: controls + 92, y: h / 2 - 124 },
    };
  }

  // Reserve the maximum caption bubble on compact screens. On taller screens the board can use the full width
  // to the right of the shell buttons, inside the view already shortened by a caption strip.
  const caption = captionPlace(view, true);
  const bottom = caption.mode === 'bubble' ? caption.band!.y - 6 : h - 165;
  const cell = Math.floor(Math.min(80, (w - 128) / 8, (bottom - 76) / 8));
  const cx = Math.max(w / 2, 120 + 4 * cell);
  const boardTop = Math.min(bottom - 8 * cell, Math.max(104, (h - 8 * cell) * 0.32));
  return {
    cell,
    first: { x: cx - 3.5 * cell, y: boardTop + cell / 2 },
    heading: { x: cx - 145, y: boardTop - 28 },
    tally: { x: cx + 100, y: boardTop - 28 },
    lamp: { x: (w + 150) / 2 - 92, y: h - 80 },
    hint: { x: (w + 150) / 2 + 92, y: h - 80 },
  };
}

export const SHELF_CARD = { w: 240, h: 186 };
export const SHELF_BUTTON = { w: 220, h: 84 };

export const SHELF_NAV = { w: 146, h: 84 };

export function shelfLayout(view: View) {
  const { w, h, upright } = view;
  const x = upright ? Math.max(w / 2, 410) : w - 270;
  const middle = upright ? h / 2 - 80 : h / 2;
  return {
    x,
    title: middle - 306,
    menu: [middle - 64, middle + 44],
    cards: [
      { x: x - 135, y: middle - 160 },
      { x: x + 135, y: middle - 160 },
      { x: x - 135, y: middle + 48 },
      { x: x + 135, y: middle + 48 },
    ],
    footer: upright ? h - 80 : middle + 220,
    navOffset: 164,
  };
}
