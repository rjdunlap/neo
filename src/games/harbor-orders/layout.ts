import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { MAX_MORNINGS } from './logic';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const BOX_GAP = 5;
const ROW_STEP = 93;
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** School boards (level 5) use 100-unit targets: bigger squares, signs and buttons, and only the given columns. */
const BIG = { step: 115, signH: 110, buttonH: 100, rowShift: 16, extra: 80 };

/** The board for two or three workshops and two or three goods; levels 1–2 keep their two-row places.
 * `lines` is the order card's lines in landscape: one per good, or four for level 6's two boats.
 * `columns` squares are laid out per row; `big` is the school form's larger board. */
export function layout(view: View, workshops = 2, lines = 2, columns = MAX_MORNINGS, big = false) {
  const { w, h, upright } = view;
  const caption = captionPlace(view, true);
  const availableBottom = caption.mode === 'bubble' ? caption.band!.y - 8 : h - 176;
  const extraRows = (workshops - 2) * (big ? BIG.step : ROW_STEP);
  const extra = big ? BIG.extra : 0;
  if (upright) {
    const step = big ? BIG.step : 94;
    const left = big ? (w - (156 + 5 + columns * step)) / 2 : (w - 750) / 2;
    const top = Math.max(106, Math.min(230, availableBottom - 495 - extraRows - extra));
    const below = top + extraRows + extra;
    const controls = Array.from({ length: 4 }, (_, i) => box(w / 2 + (i - 1.5) * 186, below + 446, 178, 88));
    // Only Help and Send it are drawn on the school board: two wide buttons side by side.
    if (big)
      for (const i of [2, 3]) controls[i] = box(w / 2 + (i - 2.5) * 230, below + 440, 220, BIG.buttonH);
    return {
      order: box(w / 2 + 58, top + 57, 624, 114),
      note: box(w / 2, top + 156, 740, 78),
      headersY: top + 208,
      rows: workshopRows(workshops, left, top + 264 + (big ? BIG.rowShift : 0), step, columns, big),
      controls,
      jetty: box(w - 217, below + 566 <= availableBottom ? below + 530 : h - 105, 400, 72),
    };
  }
  const rightW = 292;
  const left = Math.max(120, (w - 1060) / 2);
  const rightX = w - 12 - rightW / 2;
  const step = big ? BIG.step : Math.min(96, (w - left - 12 - rightW - 170) / MAX_MORNINGS);
  const buttonH = big ? BIG.buttonH : 86;
  // A third good, or a second boat, takes more lines on the order card.
  const card = 148 + (lines - 2) * 44;
  const shift = card - 148;
  return {
    order: box(rightX, 50 + card / 2, rightW, card),
    note: box(rightX, 249 + shift, rightW, 90),
    headersY: 129,
    rows: workshopRows(workshops, left, 195 + (big ? BIG.rowShift : 0), step, columns, big),
    controls: Array.from({ length: 4 }, (_, i) =>
      box(rightX + ((i % 2) - 0.5) * 149, 353 + shift + Math.floor(i / 2) * (buttonH + 8), 143, buttonH),
    ),
    jetty: box(w - 259, h - 126, 480, 118),
  };
}

function workshopRows(
  workshops: number,
  left: number,
  y: number,
  step: number,
  columns: number,
  big: boolean,
) {
  const signW = 156;
  const rowStep = big ? BIG.step : ROW_STEP;
  return Array.from({ length: workshops }, (_, row) => ({
    sign: box(left + signW / 2, y + row * rowStep, signW, big ? BIG.signH : 88),
    squares: Array.from({ length: columns }, (_, i) =>
      box(left + signW + 5 + step * (i + 0.5), y + row * rowStep, step - BOX_GAP, step - BOX_GAP),
    ),
  }));
}
