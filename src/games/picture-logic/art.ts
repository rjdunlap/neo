// Picture Logic's gameplay drawing: helpers that draw into a given `Graphics`, imported only by `game.ts` so they stay in
// the lazy chunk. What the listing (`index.ts`) also draws stays in `common.ts`.

import type { Graphics, Text } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { label } from '../../ui/text';
import {
  CROSSED,
  isFill,
  type Fill,
  type Hint,
  type LineStatus,
  type Mark,
  type Rect,
  type Slot,
  type SlotKind,
  type TouchFrame,
} from './logic';
import { PAPER, GRID_LINE, GUIDE_LINE } from './common';

/** A clue line that is complete, and one that nothing can fit. */
const DONE = 0xa8a294;
export const OVER = 0xc23a40;

/** The colour of a one-colour clue number in a line with this status. */
export const clueInk = (s: LineStatus) => (s === 'done' ? DONE : s === 'over' ? OVER : ink);

/** A filled square at `x`, `y`, inset from the grid lines: the marks while she plays and the picture's colors at the end. */
export function fillSquare(g: Graphics, x: number, y: number, cell: number, color: number) {
  g.roundRect(x + 2, y + 2, cell - 4, cell - 4, Math.max(3, cell * 0.14)).fill(color);
}

/** Touch play: the paper behind the clues and squares, with the tinted strips the clue numbers sit in. */
export function drawTouchPaper(g: Graphics, f: TouchFrame) {
  const { paper, grid } = f;
  g.clear()
    .roundRect(paper.x, paper.y, paper.w, paper.h, 16)
    .fill(PAPER)
    .stroke({ width: 4, color: GUIDE_LINE });
  g.rect(paper.x + 2, grid.y, f.gutterX - 2, grid.h - 2).fill({ color: swatch.blue.light, alpha: 0.35 });
  g.rect(grid.x, paper.y + 2, grid.w - 2, f.gutterY - 2).fill({ color: swatch.blue.light, alpha: 0.35 });
}

/** Each button's colour, word and mark; Fill on a two-colour picture is a pot drawn in its own colour instead. */
const BUTTON_LOOK: Record<SlotKind, { color: ColorName; text: string; mark: string }> = {
  fill: { color: 'blue', text: 'Fill', mark: '■' },
  fill2: { color: 'teal', text: 'Start over', mark: '■' },
  cross: { color: 'red', text: 'Cross', mark: '✕' },
  slide: { color: 'orange', text: 'Slide', mark: '✥' },
  hint: { color: 'yellow', text: 'Hint', mark: '◇' },
  again: { color: 'teal', text: 'Start over', mark: '↺' },
};

/**
 * One tool or help button, a tile that sinks `down` units while pressed and is lit when `on`. `pot` names a two-colour
 * picture's colour on its Fill buttons. Returns the button's word for the caller's text layer.
 */
export function drawToolButton(g: Graphics, s: Slot, pot: ColorName | null, on: boolean, down: number): Text {
  const look = BUTTON_LOOK[s.kind];
  const sw = swatch[pot ?? look.color];
  const text = pot ? pot[0].toUpperCase() + pot.slice(1) : look.text;
  g.roundRect(s.x, s.y + 4, s.w, s.h, 14).fill(sw.line);
  g.roundRect(s.x, s.y + down, s.w, s.h, 14)
    .fill(on ? sw.fill : sw.light)
    .stroke({ width: on ? 6 : 3, color: on ? ink : sw.line });
  const t = label(
    `${look.mark} ${text}`,
    24,
    on && !pot && s.kind !== 'cross' && s.kind !== 'fill'
      ? ink
      : on && (!pot || pot === 'blue')
        ? 0xffffff
        : ink,
  );
  if (t.width > s.w - 12) t.scale.set((s.w - 12) / t.width);
  t.position.set(s.x + s.w / 2, s.y + s.h / 2 + down);
  return t;
}

/** A soft strip with an arrow along each edge of the window `grid` that has more of the picture beyond it. */
export function drawEdgeStrips(
  g: Graphics,
  grid: Rect,
  scrollX: number,
  scrollY: number,
  maxX: number,
  maxY: number,
) {
  const { x, y, w, h } = grid,
    t = 12,
    col = swatch.orange.fill;
  const tri = (cx: number, cy: number, dx: number, dy: number) =>
    g
      .poly([
        cx + dx * 7,
        cy + dy * 7,
        cx - dy * 8 - dx * 5,
        cy + dx * 8 - dy * 5,
        cx + dy * 8 - dx * 5,
        cy - dx * 8 - dy * 5,
      ])
      .fill(col);
  if (scrollX > 1) {
    g.rect(x, y, t, h - 2).fill({ color: col, alpha: 0.3 });
    tri(x + t / 2, y + h / 2, -1, 0);
  }
  if (scrollX < maxX - 1) {
    g.rect(x + w - t - 2, y, t, h - 2).fill({ color: col, alpha: 0.3 });
    tri(x + w - t / 2 - 2, y + h / 2, 1, 0);
  }
  if (scrollY > 1) {
    g.rect(x, y, w - 2, t).fill({ color: col, alpha: 0.3 });
    tri(x + w / 2, y + t / 2, 0, -1);
  }
  if (scrollY < maxY - 1) {
    g.rect(x, y + h - t - 2, w - 2, t).fill({ color: col, alpha: 0.3 });
    tri(x + w / 2, y + h - t / 2 - 2, 0, 1);
  }
}

/** The yellow card behind the hint's words, `w` by `h` around the text. */
export function drawBannerCard(g: Graphics, w: number, h: number) {
  g.roundRect(0, 0, w + 24, h + 16, 14)
    .fill({ color: swatch.yellow.light, alpha: 0.95 })
    .stroke({ width: 3, color: swatch.yellow.line });
}

/**
 * The squares of an `n` by `n` picture: paper, the guide lines every five, the cursor's row and column (when `cursor` is not
 * null) and the marks, each fill in `fillColor(mark)`.
 */
export function drawGrid(
  g: Graphics,
  n: number,
  cell: number,
  cursor: number | null,
  marks: readonly Mark[],
  fillColor: (m: Fill) => number,
) {
  const w = n * cell;
  g.roundRect(-14, -14, w + 28, w + 28, 14)
    .fill(PAPER)
    .stroke({ width: 4, color: GUIDE_LINE });
  if (cursor !== null) {
    const cr = Math.floor(cursor / n),
      cc = cursor % n;
    g.rect(0, cr * cell, w, cell).fill({ color: swatch.blue.fill, alpha: 0.12 });
    g.rect(cc * cell, 0, cell, w).fill({ color: swatch.blue.fill, alpha: 0.12 });
  }
  for (let k = 1; k < n; k++) {
    const guide = k % 5 === 0;
    g.moveTo(k * cell, 0)
      .lineTo(k * cell, w)
      .stroke({ width: guide ? 3 : 1, color: guide ? GUIDE_LINE : GRID_LINE });
    g.moveTo(0, k * cell)
      .lineTo(w, k * cell)
      .stroke({ width: guide ? 3 : 1, color: guide ? GUIDE_LINE : GRID_LINE });
  }
  for (let i = 0; i < marks.length; i++) {
    const x = (i % n) * cell,
      y = Math.floor(i / n) * cell,
      m = marks[i];
    if (isFill(m)) fillSquare(g, x, y, cell, fillColor(m));
    else if (m === CROSSED) {
      const a = cell * 0.3;
      g.moveTo(x + a, y + a)
        .lineTo(x + cell - a, y + cell - a)
        .moveTo(x + cell - a, y + a)
        .lineTo(x + a, y + cell - a)
        .stroke({ width: Math.max(2, cell * 0.08), color: 0x8a8478, cap: 'round' });
    }
  }
}

/**
 * A hint's glow on an `n` by `n` picture: its line outlined (unless it is a fix) and its square ringed with a pulse of width
 * `pulse`, red for a fix and yellow otherwise.
 */
export function drawHintGlow(g: Graphics, n: number, cell: number, h: Hint, pulse: number) {
  if (h.kind !== 'fix') {
    const at = h.line.index * cell;
    if (h.line.kind === 'row')
      g.roundRect(-6, at + 1, n * cell + 12, cell - 2, 8).stroke({ width: 4, color: swatch.yellow.fill });
    else g.roundRect(at + 1, -6, cell - 2, n * cell + 12, 8).stroke({ width: 4, color: swatch.yellow.fill });
  }
  const x = (h.cell % n) * cell,
    y = Math.floor(h.cell / n) * cell;
  g.roundRect(x - 3, y - 3, cell + 6, cell + 6, 10).stroke({
    width: pulse,
    color: h.kind === 'fix' ? swatch.red.fill : swatch.yellow.fill,
  });
}

/** The ring round the square under a painting finger or a couch player's cursor. */
export function drawCursorRing(g: Graphics, x: number, y: number, cell: number) {
  g.roundRect(x, y, cell, cell, 8).stroke({ width: 4, color: ink });
}
