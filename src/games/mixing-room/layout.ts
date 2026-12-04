import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';

// Where Mixing Room's sample, vat, note, jar shelf and buttons go; no Pixi, so the upright test can check it.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export interface Layout {
  /** The sample card: tapped to hear its recipe. */
  sample: Box;
  /** The vat with its totals, drop meter and jar count. */
  vat: Box;
  note: Box;
  /** Up to six jar places: the top row left to right, then the bottom row. */
  jars: Box[];
  /** Undo, Empty and Check. */
  buttons: Box[];
}

const GAP = 12;

function shelf(x0: number, x1: number, y0: number, y1: number, jars: number): Box[] {
  const cols = 3;
  const rows = Math.ceil(jars / cols);
  const w = (x1 - x0 - (cols - 1) * GAP) / cols;
  const h = Math.min(230, (y1 - y0 - (rows - 1) * GAP) / rows);
  const top = (y0 + y1) / 2 - (rows * h + (rows - 1) * GAP) / 2;
  return Array.from({ length: jars }, (_, i) =>
    box(x0 + w / 2 + (i % cols) * (w + GAP), top + h / 2 + Math.floor(i / cols) * (h + GAP), w, h),
  );
}

const row = (x0: number, x1: number, y: number, h: number): Box[] => {
  const w = (x1 - x0 - 2 * GAP) / 3;
  return [0, 1, 2].map((i) => box(x0 + w / 2 + i * (w + GAP), y, w, h));
};

/**
 * Upright: the sample and the vat side by side right of Home, the note under them, the shelf in two rows of three and
 * Undo, Empty and Check above the caption. Sideways: the sample, vat and note in a column beside the shelf and buttons.
 */
export function layout(view: View, jars: number): Layout {
  const { w, h, upright } = view;
  if (upright) {
    const caption = captionPlace(view, true);
    const bottom = caption.mode === 'bubble' ? caption.band!.y - 8 : h - 176;
    const left = 130;
    const right = w - 12;
    const half = (right - left - GAP) / 2;
    const buttonH = bottom > 900 ? 96 : 80;
    return {
      sample: box(left + half / 2, 106, half, 184),
      vat: box(right - half / 2, 106, half, 184),
      note: box(w / 2, 250, w - 24, 76),
      jars: shelf(12, right, 300, bottom - buttonH - 2 * GAP, jars),
      buttons: row(12, right, bottom - buttonH / 2, buttonH),
    };
  }
  const colW = 360;
  const x0 = 140;
  const shelfX0 = x0 + colW + 2 * GAP;
  const right = w - 12;
  const buttonH = 84;
  return {
    sample: box(x0 + colW / 2, 110, colW, 184),
    vat: box(x0 + colW / 2, 316, colW, 204),
    note: box(x0 + colW / 2, 470, colW, 84),
    jars: shelf(shelfX0, right, 16, h - 16 - buttonH - GAP, jars),
    buttons: row(shelfX0, right, h - 16 - buttonH / 2, buttonH),
  };
}
