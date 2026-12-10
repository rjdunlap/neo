import type { Container, Graphics, Text } from 'pixi.js';
import { cream, ink, swatch, wood, type Swatch } from '../../art/palette';
import { label } from '../../ui/text';
import { toolFace } from '../../art/tool-icons';
import { DIGIT_COLORS } from './common';
import { COLS, type Slot } from './layout';
import { cageLabelCell, patchTints, type Geometry, type Hint } from './logic';

// The gameplay's drawing: the bed, a cage bed's outlines, the number tray and the hint's rings. Imported only by `game.ts`,
// so it stays in the lazy chunk; what the listing also draws stays in `common.ts`.

/** A patchwork bed's soil tints, laid at a little under half strength over the squares (a quarter did not read on the brown soil). */
const PATCH_TINTS = [swatch.green.fill, swatch.yellow.fill, swatch.brown.fill];
/** A number she entered, and a number that clashes (or a cage that does not add up). */
export const ENTERED = 0x2f78c9;
export const CLASH = 0xc23a40;
export const NOTE_POSITIONS = (d: number) => ({
  x: 0.2 + 0.3 * ((d - 1) % 3),
  y: 0.2 + 0.3 * Math.floor((d - 1) / 3),
});
/** On a cage bed the sum label takes the top third of a square, so the six marks sit in two lower rows. */
export const CAGE_NOTE_POSITIONS = (d: number) => ({ x: 0.2 + 0.3 * ((d - 1) % 3), y: d <= 3 ? 0.52 : 0.8 });
/** A cage bed's numbers and blossoms sit this far (of a square) below the middle, clear of the sum label. */
const CAGE_DROP = 0.06;

/** A number's blossom color. */
export const digitColor = (d: number): Swatch => swatch[DIGIT_COLORS[(d - 1) % DIGIT_COLORS.length]];

/** The middle of square `i`, in bed units. */
export function squareCenter(geo: Geometry, cell: number, i: number) {
  return { x: geo.colOf[i] * cell + cell / 2, y: geo.rowOf[i] * cell + cell / 2 };
}

/** Where a square's number and blossom sit: its middle, or a little lower on a cage bed. */
export function bloomPoint(geo: Geometry, cell: number, i: number) {
  const mid = squareCenter(geo, cell, i);
  return geo.cages.length ? { x: mid.x, y: mid.y + cell * CAGE_DROP } : mid;
}

/** What the bed's drawing reads. */
export interface BedLook {
  geo: Geometry;
  n: number;
  cell: number;
  grid: readonly number[];
  given: readonly boolean[];
  cursor: number;
  /** The frame's width beyond the squares, narrower where the bed runs nearly edge to edge. */
  pad: number;
  /** Squares whose number clashes, and squares left with no number that fits. */
  bad: ReadonlySet<number>;
  stuck: ReadonlySet<number>;
}

/** The bed: its wooden frame, soil, the numbers' blossoms and the box (or patch) lines. */
export function paintBed(g: Graphics, b: BedLook) {
  const { geo, n, cell, grid, given, cursor, pad, bad, stuck } = b,
    w = n * cell;
  const here = grid[cursor],
    tints = geo.patches ? patchTints(geo) : null;
  const thin = pad < 8;
  g.roundRect(-pad, -pad, w + 2 * pad, w + 2 * pad, thin ? 14 : 26)
    .fill(wood.light)
    .stroke({ width: thin ? 4 : 7, color: wood.line });
  for (let i = 0; i < grid.length; i++) {
    const x = geo.colOf[i] * cell + 3,
      y = geo.rowOf[i] * cell + 3,
      s = cell - 6;
    // On a cage bed each square's own edge is faint, so the dashed cage outlines are the lines that read.
    g.roundRect(x, y, s, s, 12)
      .fill(given[i] ? cream : swatch.brown.light)
      .stroke({ width: 2, color: swatch.brown.line, alpha: geo.cages.length ? 0.3 : 1 });
    // Each patch's soil is faintly tinted so the patches read without counting borders.
    if (tints) g.roundRect(x, y, s, s, 12).fill({ color: PATCH_TINTS[tints[geo.boxOf[i]]], alpha: 0.45 });
    if (bad.has(i)) g.roundRect(x, y, s, s, 12).fill({ color: swatch.red.light, alpha: 0.75 });
    else if (geo.peers[cursor].includes(i) || i === cursor)
      g.roundRect(x, y, s, s, 12).fill({ color: 0xffffff, alpha: 0.3 });
    if (stuck.has(i))
      g.roundRect(x + 2, y + 2, s - 4, s - 4, 11).stroke({ width: 5, color: swatch.orange.fill });
    const d = grid[i];
    if (d) {
      const c = digitColor(d),
        mid = bloomPoint(geo, cell, i);
      g.circle(mid.x, mid.y, cell * (geo.cages.length ? 0.34 : 0.38))
        .fill(c.light)
        .stroke({ width: 3, color: given[i] ? ink : c.line });
      if (here && d === here && i !== cursor)
        g.circle(mid.x, mid.y, cell * 0.44).stroke({ width: 4, color: swatch.yellow.fill });
    }
  }
  if (geo.patches) {
    // A patchwork bed: one stroke along each edge between squares of different patches.
    for (let i = 0; i < grid.length; i++) {
      const x = geo.colOf[i] * cell,
        y = geo.rowOf[i] * cell;
      if (geo.colOf[i] < n - 1 && geo.boxOf[i] !== geo.boxOf[i + 1])
        g.moveTo(x + cell, y + 2)
          .lineTo(x + cell, y + cell - 2)
          .stroke({ width: 6, color: wood.line, cap: 'round' });
      if (geo.rowOf[i] < n - 1 && geo.boxOf[i] !== geo.boxOf[i + n])
        g.moveTo(x + 2, y + cell)
          .lineTo(x + cell - 2, y + cell)
          .stroke({ width: 6, color: wood.line, cap: 'round' });
    }
  } else {
    for (let k = 1; k < n / geo.bc; k++)
      g.moveTo(k * geo.bc * cell, 2)
        .lineTo(k * geo.bc * cell, w - 2)
        .stroke({ width: 6, color: wood.line, cap: 'round' });
    for (let k = 1; k < n / geo.br; k++)
      g.moveTo(2, k * geo.br * cell)
        .lineTo(w - 2, k * geo.br * cell)
        .stroke({ width: 6, color: wood.line, cap: 'round' });
  }
}

/**
 * A cage bed's cages: a dashed outline 6 units inside each cage's outer edges (red while its numbers do not add up, `off`
 * holding those cages' indexes), and its sum on a small paper patch in its first square, which places the cage's label.
 */
export function paintCages(
  g: Graphics,
  geo: Geometry,
  n: number,
  cell: number,
  off: ReadonlySet<number>,
  sums: Text[],
) {
  const inset = 6;
  const font = Math.max(13, Math.round(cell * 0.2));
  for (const c of geo.cages) {
    const color = off.has(c.index) ? CLASH : ink,
      alpha = off.has(c.index) ? 0.95 : 0.75;
    const at = (r: number, k: number) =>
      r >= 0 && r < n && k >= 0 && k < n && geo.cageOf[r * n + k] === c.index;
    for (const i of c.cells) {
      const r = geo.rowOf[i],
        k = geo.colOf[i],
        x = k * cell,
        y = r * cell;
      const up = at(r - 1, k),
        down = at(r + 1, k),
        left = at(r, k - 1),
        right = at(r, k + 1);
      // Each outer side runs along the inset outline, reaching to the square's edge where the cage goes on beside it.
      const x0 = left ? x : x + inset,
        x1 = right ? x + cell : x + cell - inset,
        y0 = up ? y : y + inset,
        y1 = down ? y + cell : y + cell - inset;
      if (!up) dashedEdge(g, x0, y + inset, x1, y + inset);
      if (!down) dashedEdge(g, x0, y + cell - inset, x1, y + cell - inset);
      if (!left) dashedEdge(g, x + inset, y0, x + inset, y1);
      if (!right) dashedEdge(g, x + cell - inset, y0, x + cell - inset, y1);
      // Where the outline turns back inside the cage, close the little corner between this square's two neighbours.
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const) {
        if (!at(r, k + dx) || !at(r + dy, k) || at(r + dy, k + dx)) continue;
        const cx = dx < 0 ? x + inset : x + cell - inset,
          cy = dy < 0 ? y + inset : y + cell - inset;
        dashedEdge(g, cx, cy, dx < 0 ? x : x + cell, cy);
        dashedEdge(g, cx, cy, cx, dy < 0 ? y : y + cell);
      }
    }
    // One stroke for the whole cage's dashes, so its color and alpha land on its own outline only.
    g.stroke({ width: 2, color, alpha });
    const first = cageLabelCell(c),
      t = sums[c.index];
    if (!t) continue;
    t.style.fontSize = font;
    t.style.fill = color === CLASH ? CLASH : ink;
    const lx = geo.colOf[first] * cell + 9,
      ly = geo.rowOf[first] * cell + 9;
    t.position.set(lx, ly);
    g.roundRect(lx - 2, ly - 1, t.width + 4, t.height + 2, 4).fill({ color: cream, alpha: 0.85 });
  }
}

/** A dashed straight line (Pixi has no dashed stroke): dashes 7 long with gaps of 5, added to the path for one stroke. */
function dashedEdge(g: Graphics, x0: number, y0: number, x1: number, y1: number) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 0.5) return;
  const ux = (x1 - x0) / len,
    uy = (y1 - y0) / len;
  for (let t = 0; t < len; t += 12) {
    const e = Math.min(len, t + 7);
    g.moveTo(x0 + ux * t, y0 + uy * t).lineTo(x0 + ux * e, y0 + uy * e);
  }
}

/** A tray tile: its edge color as a shadow 4 below, and the face, `down` units sunk while pressed. */
function tile(g: Graphics, x: number, y: number, w: number, h: number, edge: number, face: number, down = 0) {
  g.roundRect(x, y + 4, w, h, 14).fill(edge);
  g.roundRect(x, y + down, w, h, 14)
    .fill(face)
    .stroke({ width: 3, color: edge });
}

/** A pencil: a slanted body, a point and a pink eraser, around (`mx`, `my`). */
function pencil(g: Graphics, mx: number, my: number) {
  g.poly([mx - 14, my + 12, mx + 18, my - 20, mx + 26, my - 12, mx - 6, my + 20])
    .fill(swatch.orange.fill)
    .stroke({ width: 2, color: swatch.orange.line });
  g.poly([mx - 14, my + 12, mx - 6, my + 20, mx - 20, my + 24])
    .fill(cream)
    .stroke({ width: 2, color: swatch.orange.line });
  g.poly([mx + 18, my - 20, mx + 26, my - 12, mx + 32, my - 18, mx + 24, my - 26])
    .fill(swatch.pink.fill)
    .stroke({ width: 2, color: swatch.pink.line });
}

/**
 * The controller's tray at the right of the bed: one tile for each number with how many are still to place (`left`), and
 * the Marks bar with its pencil. Tiles go into `g`, their words into `texts`.
 */
export function paintPadTray(
  g: Graphics,
  texts: Container,
  n: number,
  size: number,
  left: readonly number[],
  noting: boolean,
) {
  for (let d = 1; d <= n; d++) {
    const col = (d - 1) % COLS,
      row = Math.floor((d - 1) / COLS);
    const x = col * (size + 10),
      y = row * (size + 10),
      c = digitColor(d),
      done = left[d - 1] <= 0;
    tile(g, x, y, size, size, c.line, done ? swatch.white.light : c.light);
    const t = label(String(d), Math.round(size * 0.5), done ? swatch.white.line : ink);
    t.position.set(x + size / 2, y + size / 2 - 3);
    const rest = label(
      done ? '✓' : String(left[d - 1]),
      15,
      done ? swatch.green.line : swatch.white.line,
      '500',
    );
    rest.position.set(x + size - 13, y + size - 12);
    texts.addChild(t, rest);
  }
  const rows = Math.ceil(n / COLS),
    py = rows * (size + 10),
    pw = COLS * size + (COLS - 1) * 10;
  tile(g, 0, py, pw, size * 0.8, swatch.yellow.line, noting ? swatch.yellow.fill : swatch.yellow.light);
  pencil(g, pw / 2 - 52, py + size * 0.4);
  const word = label(noting ? 'Marks: on' : 'Marks', Math.round(size * 0.3), ink);
  word.position.set(pw / 2 + 12, py + size * 0.4 - 2);
  texts.addChild(word);
}

/**
 * The touch tray: a tile for each number (with how many are still to place), and Marks, Erase, Hint, Fill marks and
 * Start over. The tile at `pressed` is drawn sunk.
 */
export function paintTouchTray(
  g: Graphics,
  texts: Container,
  slots: readonly Slot[],
  left: readonly number[],
  state: { noting: boolean; sweeping: boolean; pressed: number | null },
) {
  slots.forEach((s, k) => {
    const down = state.pressed === k ? 3 : 0;
    let sw = swatch.purple,
      face = swatch.purple.light,
      text = '',
      sub = '',
      ink2 = ink,
      size = 22;
    if (s.kind === 'digit') {
      const done = left[s.d - 1] <= 0;
      sw = digitColor(s.d);
      face = done ? swatch.white.light : sw.light;
      text = String(s.d);
      size = Math.round(s.h * 0.5);
      sub = done ? '✓' : String(left[s.d - 1]);
      ink2 = done ? swatch.white.line : ink;
    } else if (s.kind === 'marks') {
      sw = swatch.yellow;
      face = state.noting ? sw.fill : sw.light;
      text = state.noting ? 'Marks: on' : 'Marks';
    } else if (s.kind === 'erase') {
      sw = swatch.pink;
      face = sw.light;
      text = 'Erase';
    } else if (s.kind === 'hint') {
      sw = swatch.blue;
      face = sw.light;
      text = 'Hint';
    } else if (s.kind === 'fill') {
      sw = swatch.green;
      face = state.sweeping ? sw.fill : sw.light;
      text = 'Fill marks ✎';
    } else {
      sw = swatch.teal;
      face = sw.light;
      text = 'Start over';
    }
    tile(g, s.x, s.y, s.w, s.h, sw.line, face, down);
    if (s.kind === 'hint' || s.kind === 'again') {
      // Helper buttons carry their cut-paper picture (light bulb, arrow coming round) beside or above the word.
      const f = toolFace(s.kind === 'hint' ? 'hint' : 'again', text, s.w, s.h, 22, ink2);
      f.position.set(s.x + s.w / 2, s.y + s.h / 2 + down);
      texts.addChild(f);
      return;
    }
    const t = label(text, size, ink2);
    if (t.width > s.w - 14) t.scale.set((s.w - 14) / t.width);
    t.position.set(s.x + s.w / 2, s.y + s.h / 2 - (sub ? 3 : 0) + down);
    texts.addChild(t);
    if (sub) {
      const rest = label(
        sub,
        15,
        s.kind === 'digit' && left[s.d - 1] <= 0 ? swatch.green.line : swatch.white.line,
        '500',
      );
      rest.position.set(s.x + s.w - 13, s.y + s.h - 12 + down);
      texts.addChild(rest);
    }
  });
}

/** A rounded ring `inset` inside square `i` (or outside it, for a negative inset). */
function squareRing(
  g: Graphics,
  geo: Geometry,
  cell: number,
  i: number,
  inset: number,
  radius: number,
  stroke: { width: number; color: number; alpha?: number },
) {
  const m = squareCenter(geo, cell, i);
  g.roundRect(
    m.x - cell / 2 + inset,
    m.y - cell / 2 + inset,
    cell - 2 * inset,
    cell - 2 * inset,
    radius,
  ).stroke(stroke);
}

/**
 * The hint on the bed: the house or lines it reads (thin yellow), the pattern or cage that rules numbers out (blue), and a
 * ring around its square, pulsing `pulse` units wide (red for a number to take out).
 */
export function hintRings(g: Graphics, geo: Geometry, cell: number, h: Hint, pulse: number) {
  const read = { width: 3, color: swatch.yellow.line, alpha: 0.9 };
  if (h.kind === 'place') for (const c of h.house.cells) squareRing(g, geo, cell, c, 6, 10, read);
  if (h.kind === 'rules-out')
    for (const line of h.via.lines ?? [])
      for (const c of line.cells) squareRing(g, geo, cell, c, 6, 10, read);
  if (h.kind === 'rules-out' || h.kind === 'cage-last')
    for (const c of h.kind === 'cage-last' ? h.cage.cells : (h.via.pattern ?? []))
      squareRing(g, geo, cell, c, 4, 12, { width: 6, color: swatch.blue.fill });
  squareRing(g, geo, cell, h.cell, -3, 16, {
    width: pulse,
    color: h.kind === 'fix' ? swatch.red.fill : swatch.yellow.fill,
  });
}

/** Squares flashed after an entry: a thick ring just inside each. */
export function flashRings(
  g: Graphics,
  geo: Geometry,
  cell: number,
  cells: readonly number[],
  color: number,
) {
  for (const i of cells) squareRing(g, geo, cell, i, 3, 12, { width: 6, color });
}

/** The cursor's square: a dark ring, bold while the controller is on the bed. */
export function cursorRing(g: Graphics, geo: Geometry, cell: number, i: number, onBed: boolean) {
  squareRing(g, geo, cell, i, 1, 14, { width: onBed ? 7 : 4, color: ink, alpha: onBed ? 1 : 0.55 });
}
