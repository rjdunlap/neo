import type { Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import type { View } from '../../engine/view';

// Tile Pairs' surroundings, cut from paper: the tiles are laid out on a felt mat on a wooden games table rather than on
// a bare sheet. Scenery only: nothing here takes taps, and it is redrawn behind the board on each resize (the paper pass
// bakes it once it holds still).

const TABLE = 0xecc99a;
const SEAM = wood.line;
const FELT = 0xd3e6c6;
const FELT_LINE = 0x7fa673;
const CUP = 0xf7f1e6;
const CUP_LINE = 0x9b8f80;
const TEA = 0xb7794a;
const BOX = 0xe07a6c;
const BOX_LINE = 0xa94e43;

/** The board's outer edge in view units (tile faces included). */
export interface BoardBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const hair = (color: number, width: number, alpha: number) => ({
  width,
  color,
  alpha,
  cap: 'round' as const,
  join: 'round' as const,
});

/**
 * The table and mat behind the board. `buttonsTop` is the top of the touch button row (or the view's bottom when the
 * buttons are hidden): a teacup and the tiles' box sit between the mat and the buttons, or beside the mat, only where
 * the room is clear.
 */
export function drawTable(g: Graphics, v: Pick<View, 'w' | 'h'>, board: BoardBox, buttonsTop: number) {
  g.clear()
    .rect(-8, -8, v.w + 16, v.h + 16)
    .fill(TABLE);
  drawPlanks(g, v);

  // The felt mat, a little bigger than the board, with a stitched edge.
  const pad = 30;
  const mat = {
    x: board.left - pad,
    y: board.top - pad,
    w: board.right - board.left + pad * 2,
    h: board.bottom - board.top + pad * 2,
  };
  g.roundRect(mat.x, mat.y, mat.w, mat.h, 26).fill(FELT).stroke({ width: 4, color: FELT_LINE });
  stitches(g, mat.x + 13, mat.y + 13, mat.w - 26, mat.h - 26);

  // Things on the table, only where they cannot crowd the board or the buttons.
  const below = buttonsTop - (mat.y + mat.h);
  const side = Math.min(mat.x, v.w - (mat.x + mat.w));
  if (below >= 190) {
    const y = mat.y + mat.h + below * 0.5;
    teacup(g, Math.min(v.w - 110, mat.x + mat.w - 70), y, 1);
    tileBox(g, Math.max(170, mat.x + 90), y + 6, 1);
  } else if (side >= 200) {
    const k = Math.min(1, side / 240);
    teacup(g, mat.x + mat.w + side / 2, mat.y + mat.h - 70, k);
    if (mat.y > 330) tileBox(g, mat.x - side / 2, mat.y + mat.h - 60, k);
  }
}

/** Long boards running across the table, each with a seam, a little crayon grain and the odd knot. */
function drawPlanks(g: Graphics, v: Pick<View, 'w' | 'h'>) {
  const plank = 150;
  for (let row = 0, y = 70; y < v.h + plank; row++, y += plank) {
    g.moveTo(-8, y).lineTo(v.w + 8, y);
    g.stroke(hair(SEAM, 3, 0.4));
    // Grain: two long lazy waves per plank, shifted by row so the boards do not line up.
    for (const f of [0.32, 0.68]) {
      const gy = y - plank * f;
      const phase = row * 1.7 + f * 4;
      g.moveTo(-8, gy);
      for (let x = 0; x <= v.w + 60; x += 60) g.lineTo(x, gy + Math.sin(x / 130 + phase) * 6);
    }
    g.stroke(hair(SEAM, 2, 0.18));
    // A knot on every other plank, its place stepping across the table.
    if (row % 2 === 0) {
      const kx = ((row * 263 + 140) % Math.max(300, v.w - 160)) + 80;
      const ky = y - plank / 2;
      g.ellipse(kx, ky, 18, 8).stroke(hair(SEAM, 2.5, 0.3));
      g.ellipse(kx, ky, 8, 3.5).stroke(hair(SEAM, 2, 0.3));
    }
    // A board end, so the planks read as boards rather than stripes.
    const end = ((row * 389 + 220) % Math.max(400, v.w)) + 40;
    g.moveTo(end, y - plank + 2)
      .lineTo(end, y - 2)
      .stroke(hair(SEAM, 3, 0.35));
  }
}

/** A running stitch round the mat's edge. */
function stitches(g: Graphics, x: number, y: number, w: number, h: number) {
  const dash = 12;
  const gap = 10;
  for (let s = x + 14; s < x + w - 14; s += dash + gap) {
    const e = Math.min(s + dash, x + w - 14);
    g.moveTo(s, y).lineTo(e, y);
    g.moveTo(s, y + h).lineTo(e, y + h);
  }
  for (let s = y + 14; s < y + h - 14; s += dash + gap) {
    const e = Math.min(s + dash, y + h - 14);
    g.moveTo(x, s).lineTo(x, e);
    g.moveTo(x + w, s).lineTo(x + w, e);
  }
  g.stroke(hair(FELT_LINE, 2.5, 0.55));
}

/** A cup of tea on its saucer, seen from the side and a little above, with two curls of steam. */
function teacup(g: Graphics, x: number, y: number, k: number) {
  g.ellipse(x, y + 34 * k, 62 * k, 16 * k)
    .fill(CUP)
    .stroke({ width: 3, color: CUP_LINE });
  // The handle first, so the cup's side covers its ends.
  g.circle(x + 44 * k, y + 2 * k, 17 * k).stroke({ width: 8 * k, color: CUP_LINE });
  g.poly([x - 44 * k, y - 18 * k, x + 44 * k, y - 18 * k, x + 32 * k, y + 30 * k, x - 32 * k, y + 30 * k])
    .fill(CUP)
    .stroke({ width: 3, color: CUP_LINE, join: 'round' });
  g.ellipse(x, y - 18 * k, 44 * k, 11 * k)
    .fill(TEA)
    .stroke({ width: 3, color: CUP_LINE });
  // A blue band round the cup.
  g.moveTo(x - 40 * k, y - 2 * k)
    .lineTo(x + 40 * k, y - 2 * k)
    .stroke(hair(0x6f9fd0, 4 * k, 0.8));
  for (const dx of [-14, 12]) {
    const sx = x + dx * k;
    g.moveTo(sx, y - 34 * k)
      .quadraticCurveTo(sx - 12 * k, y - 50 * k, sx, y - 64 * k)
      .quadraticCurveTo(sx + 12 * k, y - 78 * k, sx, y - 92 * k);
  }
  g.stroke(hair(CUP_LINE, 3 * k, 0.35));
}

/** The tiles' box with its lid propped against it: two spare tiles peep out. */
function tileBox(g: Graphics, x: number, y: number, k: number) {
  // The lid, leaning behind.
  g.poly([x - 70 * k, y - 46 * k, x + 34 * k, y - 62 * k, x + 44 * k, y + 2 * k, x - 60 * k, y + 18 * k])
    .fill(BOX)
    .stroke({ width: 3, color: BOX_LINE, join: 'round' });
  // Two spare tiles standing in the box.
  for (const [dx, tilt] of [
    [-22, -0.12],
    [14, 0.1],
  ] as const) {
    const cx = x + dx * k;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    const pts = [
      [-20, -26],
      [20, -26],
      [20, 26],
      [-20, 26],
    ].flatMap(([px, py]) => [cx + (px * c - py * s) * k, y - 10 * k + (px * s + py * c) * k]);
    g.poly(pts).fill(0xfff4e3).stroke({ width: 3, color: 0xc8956a, join: 'round' });
  }
  // The box's front.
  g.roundRect(x - 52 * k, y + 4 * k, 104 * k, 46 * k, 6 * k)
    .fill(BOX)
    .stroke({ width: 3, color: BOX_LINE });
  g.moveTo(x - 40 * k, y + 18 * k)
    .lineTo(x + 40 * k, y + 18 * k)
    .stroke(hair(0xfff0b3, 4 * k, 0.8));
}
