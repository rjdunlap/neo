import { Container, Graphics } from 'pixi.js';
import { cream, ink, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import type { View } from '../../engine/view';
import { cutCloud } from '../../art/scenery';
import { label } from '../../ui/text';
import { blockArt, line } from './common';
import { BH, BW, edgeX, SPARE_TAB_R, type TowerLayout } from './layout';
import { reachX } from './logic';

// Block Tower's drawing, imported only by `game.ts` so it stays in the lazy chunk. Every helper draws into a
// `Graphics` it is given from explicit inputs; the game class decides what to draw and where.

type Pt = { readonly x: number; readonly y: number };
type Stroke = Parameters<Graphics['stroke']>[0];

export const colorFor = (i: number) => RAINBOW[i % RAINBOW.length];

/** A dashed line from (x0, y0) to (x1, y1). */
export function dashed(
  g: Graphics,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: number,
  width = 4,
) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.floor(len / 18));
  for (let i = 0; i < n; i += 2) {
    const a = i / n;
    const b = Math.min(1, (i + 1) / n);
    g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a).lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
  }
  g.stroke(line(color, width));
}

/** The playroom wall's lower panel, its rail, the skirting board and the floor's plank seams. */
const PANEL = 0xdcebd8;
const PANEL_RAIL = 0xa9c7a2;
const STRIPE = 0xf3e2c8;
const CURTAIN = swatch.red;
const PANEL_UP = 150;

/**
 * The playroom, in cut paper: a striped wall over a sage panel and skirting board, a plank floor, and a window with a
 * cloud, tied-back curtains and a sprout on its sill. A tall upright view also gets a bunting garland and a crayon
 * drawing pinned to the wall, kept above the leaning towers' beam. Scenery only: nothing here takes a tap.
 */
export function drawRoom(g: Graphics, v: View, L: TowerLayout) {
  const f = L.floor;
  g.clear().rect(0, 0, v.w, v.h).fill(cream);
  // Faint wallpaper stripes (under the paper pass's alpha floor, so they stay flat).
  for (let x = 18; x < v.w; x += 56) g.rect(x, 0, 20, f - PANEL_UP).fill({ color: STRIPE, alpha: 0.4 });
  // The sage panel with its rail, then the skirting board.
  g.rect(-8, f - PANEL_UP, v.w + 16, PANEL_UP)
    .fill(PANEL)
    .rect(-8, f - PANEL_UP - 10, v.w + 16, 14)
    .fill(PANEL_RAIL);
  for (let x = 40; x < v.w; x += 120) g.moveTo(x, f - PANEL_UP + 16).lineTo(x, f - 26);
  g.stroke({ width: 2.5, color: PANEL_RAIL, alpha: 0.6, cap: 'round' });
  g.rect(-8, f - 22, v.w + 16, 24).fill(wood.fill);
  // The plank floor.
  g.rect(-8, f, v.w + 16, v.h - f + 8).fill(wood.light);
  for (let x = 70, row = 0; x < v.w; x += 150, row++)
    g.moveTo(x + (row % 2) * 30, f + 8).lineTo(x + (row % 2) * 30, v.h);
  g.moveTo(0, f + (v.h - f) / 2).lineTo(v.w, f + (v.h - f) / 2);
  g.stroke({ width: 2.5, color: wood.fill, alpha: 0.5, cap: 'round' });

  drawWindow(g, Math.min(L.window.x, v.w - 205), L.window.y);
  // Room above the beam (a tall upright phone): a garland and a picture on the wall.
  const above = L.beamY - 60;
  if (above > 360) {
    drawBunting(g, v.w, Math.min(above * 0.32, 230));
    drawPicture(g, v.w * 0.2, Math.min(above * 0.62, above - 110));
  }
}

function drawWindow(g: Graphics, x: number, y: number) {
  const W = 170;
  const H = 130;
  // Frame, sky and a cloud drifting behind the glazing bars.
  g.roundRect(x - 10, y - 10, W + 20, H + 20, 14).fill(wood.fill);
  g.roundRect(x, y, W, H, 8).fill(swatch.blue.light);
  cutCloud(g, x + 112, y + 40, 0.28);
  g.moveTo(x + W / 2, y + 2)
    .lineTo(x + W / 2, y + H - 2)
    .moveTo(x + 2, y + H / 2)
    .lineTo(x + W - 2, y + H / 2)
    .stroke(line(wood.line, 6));
  // The sill, and a sprout in a clay pot on it.
  g.roundRect(x - 22, y + H + 4, W + 44, 16, 6).fill(wood.fill);
  const px = x + W - 34;
  const py = y + H + 4;
  g.moveTo(px, py - 14)
    .quadraticCurveTo(px - 3, py - 30, px - 1, py - 44)
    .stroke({ width: 3.5, color: swatch.green.line, cap: 'round' });
  g.ellipse(px - 12, py - 40, 13, 7).fill(swatch.green.fill);
  g.ellipse(px + 11, py - 46, 13, 7).fill(swatch.green.fill);
  g.poly([px - 17, py - 22, px + 17, py - 22, px + 12, py, px - 12, py]).fill(swatch.orange.fill);
  // A curtain rod across the top, and a curtain tied back on each side.
  g.roundRect(x - 34, y - 26, W + 68, 9, 4).fill(wood.line);
  g.circle(x - 36, y - 22, 9)
    .circle(x + W + 36, y - 22, 9)
    .fill(swatch.yellow.fill);
  for (const side of [-1, 1] as const) {
    const out = side === -1 ? x - 30 : x + W + 30;
    const inner = side === -1 ? x + 30 : x + W - 30;
    const tie = y + H * 0.62;
    const edge = side === -1 ? x - 8 : x + W + 8;
    g.moveTo(out, y - 20)
      .lineTo(inner, y - 20)
      .quadraticCurveTo(edge + side * 2, tie - 30, edge, tie)
      .quadraticCurveTo(out - side * 4, tie + 36, out - side * 6, y + H + 2)
      .lineTo(out, y + H + 2)
      .closePath()
      .fill(CURTAIN.light);
    // Two soft folds and the tie band.
    for (const k of [0.35, 0.68])
      g.moveTo(out + (inner - out) * k, y - 16).quadraticCurveTo(
        out + (edge - out) * k * 0.9,
        tie - 20,
        out + (edge - out) * k * 0.7,
        tie - 4,
      );
    g.stroke({ width: 2.5, color: CURTAIN.fill, alpha: 0.6, cap: 'round' });
    g.roundRect(Math.min(edge, out) - 4, tie - 6, Math.abs(edge - out) + 8, 13, 6).fill(CURTAIN.fill);
  }
}

/** A swag of paper flags strung across the wall, low in the middle. */
function drawBunting(g: Graphics, w: number, y: number) {
  const sag = 46;
  const at = (x: number) => y + sag * (1 - ((2 * x) / w - 1) ** 2);
  g.moveTo(-10, at(-10));
  for (let x = 0; x <= w + 10; x += 20) g.lineTo(x, at(x));
  g.stroke({ width: 3, color: wood.line, cap: 'round' });
  let i = 0;
  for (let x = 34; x < w - 20; x += 84, i++) {
    const c = swatch[RAINBOW[(i * 2) % RAINBOW.length]];
    const a = at(x);
    const b = at(x + 58);
    g.poly([x, a + 1, x + 58, b + 1, x + 29 + (b - a) * 0.3, (a + b) / 2 + 62]).fill(c.fill);
  }
}

/** A child's crayon drawing (a house under a sun) taped to the wall. */
function drawPicture(g: Graphics, cx: number, cy: number) {
  const W = 150;
  const H = 116;
  g.roundRect(cx - W / 2, cy - H / 2, W, H, 4).fill(0xfffdf6);
  // The sun, then the house, as a small child would scribble them.
  g.circle(cx - 40, cy - 28, 15).fill(swatch.yellow.fill);
  g.poly([cx - 4, cy - 6, cx + 30, cy - 34, cx + 64, cy - 6]).fill(swatch.red.fill);
  g.rect(cx + 4, cy - 6, 52, 44).fill(swatch.blue.fill);
  g.moveTo(cx - W / 2 + 10, cy + 44).lineTo(cx + W / 2 - 10, cy + 42);
  g.stroke({ width: 5, color: swatch.green.fill, cap: 'round' });
  for (let r = 0; r < 8; r++) {
    const a = (r * Math.PI) / 4;
    g.moveTo(cx - 40 + Math.cos(a) * 20, cy - 28 + Math.sin(a) * 20).lineTo(
      cx - 40 + Math.cos(a) * 28,
      cy - 28 + Math.sin(a) * 28,
    );
  }
  g.stroke({ width: 3, color: swatch.yellow.line, cap: 'round' });
  g.rect(cx + 22, cy + 12, 14, 26).fill(wood.fill);
  // Two strips of tape at the top corners.
  g.poly([
    cx - W / 2 - 8,
    cy - H / 2 + 4,
    cx - W / 2 + 22,
    cy - H / 2 - 12,
    cx - W / 2 + 30,
    cy - H / 2 + 2,
    cx - W / 2,
    cy - H / 2 + 18,
  ])
    .poly([
      cx + W / 2 + 8,
      cy - H / 2 + 4,
      cx + W / 2 - 22,
      cy - H / 2 - 12,
      cx + W / 2 - 30,
      cy - H / 2 + 2,
      cx + W / 2,
      cy - H / 2 + 18,
    ])
    .fill({ color: 0xfff6c8, alpha: 0.85 });
}

/** The icons of the round buttons: Watch again, Continue, and level 7's Undo, Let go and Try again. */
export function buttonIcons() {
  const replay = new Graphics()
    .arc(0, 0, 24, 0.5, 5.7)
    .stroke(line(ink, 6))
    .poly([20, -22, 32, -15, 17, -8])
    .fill(ink);
  const next = new Graphics().poly([-16, -25, 20, 0, -16, 25]).stroke(line(ink, 7));
  // Level 7: a back arrow, two rope ends parting, and a rope loop.
  const undo = new Graphics()
    .moveTo(22, 12)
    .bezierCurveTo(22, -14, 0, -16, -16, -8)
    .stroke(line(ink, 7))
    .poly([-28, -10, -10, -24, -8, 4])
    .fill(ink);
  const letGo = new Graphics()
    .moveTo(-6, -28)
    .lineTo(-6, -4)
    .lineTo(-22, 22)
    .moveTo(6, -28)
    .lineTo(6, -4)
    .lineTo(22, 22)
    .stroke(line(ink, 7));
  const rope = new Graphics()
    .circle(0, 6, 17)
    .stroke(line(ink, 7))
    .moveTo(0, -11)
    .lineTo(0, -30)
    .stroke(line(ink, 7));
  return { replay, next, undo, letGo, rope };
}

/** The basket with three blocks peeking out, added to the tappable bin. */
export function fillBasket(bin: Container) {
  const basket = new Graphics()
    .poly([-70, -60, 70, -60, 56, 0, -56, 0])
    .fill(wood.fill)
    .stroke(line(wood.line, 5))
    .moveTo(-62, -36)
    .lineTo(62, -36)
    .stroke(line(wood.line, 4));
  const peek = new Container();
  ['red', 'blue', 'yellow'].forEach((c, i) => {
    const b = blockArt(c as ColorName);
    b.scale.set(0.55);
    b.position.set(-40 + i * 40, -50 - (i % 2) * 10);
    peek.addChild(b);
  });
  bin.addChild(peek, basket);
}

/** The flag on its pole at height `y`, the dashed line back to the tower from `fromX`, its number and pips. */
export function drawFlag(g: Graphics, x: number, y: number, floor: number, target: number, fromX: number) {
  g.rect(x - 4, y - 10, 8, floor - y + 10).fill(wood.line);
  g.poly([x, y + 22, x + 46, y - 10, x + 92, y + 22, x + 46, y + 54])
    .fill(swatch.red.fill)
    .stroke(line(swatch.red.line, 4));
  dashed(g, fromX, y, x, y, swatch.red.line);
  const n = label(String(target), 30, 0xffffff);
  n.position.set(x + 46, y + 22);
  // One pip per equal-height block; art never draws from the puzzle RNG.
  for (let i = 0; i < target; i++) g.circle(x + 12 + i * 14, y + 73, 5).fill(swatch.red.line);
  g.moveTo(x + 46, y + 54)
    .lineTo(x + 96, y + 65)
    .lineTo(x + 102, y + 91)
    .lineTo(x + 88, y + 107)
    .stroke(line(swatch.red.line, 3));
  g.addChild(n);
}

/** A beam across the room with a rope down to each held block. */
export function drawRopes(g: Graphics, beam: number, width: number, held: readonly Pt[]) {
  g.rect(0, beam, width, 22).fill(wood.fill);
  for (const b of held)
    g.moveTo(b.x, beam + 22)
      .lineTo(b.x, b.y - BH)
      .stroke(line(swatch.white.line, 4));
}

/** The heart above the tower she thinks will stand. */
export function drawHeart(g: Graphics) {
  g.moveTo(0, 18)
    .bezierCurveTo(-30, -6, -16, -28, 0, -12)
    .bezierCurveTo(16, -28, 30, -6, 0, 18)
    .fill(swatch.pink.fill)
    .stroke(line(swatch.pink.line, 4));
}

/** The faint outline of a block that fell, its top-left corner at (`left`, `top`). */
export function outlineBlock(g: Graphics, left: number, top: number) {
  g.roundRect(left, top, BW, BH, 10).stroke({
    width: 3,
    color: ink,
    alpha: 0.35,
  });
}

/** The short red mark at the edge a falling block passed. */
export function edgeMark(g: Graphics, x: number, y: number) {
  g.moveTo(x, y - 10)
    .lineTo(x, y + 18)
    .stroke(line(swatch.red.line, 6));
}

/** A yellow line from the tower's nearest block to the star it fell short of. */
export function shortLine(g: Graphics, x: number, goal: number, y: number) {
  g.moveTo(x, y).lineTo(goal, y).stroke(line(swatch.yellow.line, 5));
  g.circle(goal, y, 6).fill(swatch.yellow.fill);
}

/** A glowing block where the hint says to put the next one. */
export function hintBlock(g: Graphics, alpha: number, stroke: Stroke) {
  g.clear()
    .roundRect(-BW / 2, -BH, BW, BH, 10)
    .fill({ color: 0xfff3a0, alpha })
    .stroke(stroke);
}

/** The outline where a dragged block would land. */
export function aimBlock(g: Graphics) {
  g.clear()
    .roundRect(-BW / 2, -BH, BW, BH, 10)
    .stroke({ width: 4, color: ink, alpha: 0.5 });
}

/** The pulsing glow around the top block. */
export function glowBlock(g: Graphics, top: Pt, alpha: number) {
  g.roundRect(top.x - BW / 2 - 16, top.y - BH - 16, BW + 32, BH + 32, 18).fill({
    color: 0xfff3a0,
    alpha,
  });
}

/** The table out to its edge, its legs, and the star on its dashed line above the tower. */
export function drawTable(
  g: Graphics,
  v: View,
  top: number,
  floor: number,
  direction: 1 | -1,
  star: number,
  blocks: number,
  dimStar: boolean,
) {
  const e = edgeX(v, direction);
  const left = direction === 1 ? -20 : e;
  const right = direction === 1 ? e : v.w + 20;
  g.rect(left, top, right - left, 26)
    .fill(wood.fill)
    .stroke(line(wood.line, 5));
  g.rect(direction === 1 ? 40 : v.w - 62, top + 26, 22, floor - top - 26)
    .rect(e - direction * 59 - 11, top + 26, 22, floor - top - 26)
    .fill(wood.line);
  const sx = reachX(star, e, BW, direction);
  const highest = top - (blocks + 0.6) * BH;
  const starLine = dimStar ? wood.line : swatch.yellow.line;
  dashed(g, sx, top + 20, sx, highest, starLine, 5);
  g.poly(
    [0, -30, 9, -10, 30, -9, 13, 5, 19, 27, 0, 15, -19, 27, -13, 5, -30, -9, -9, -10].map(
      (n, i) => n + (i % 2 ? highest - 10 : sx),
    ),
  )
    .fill(dimStar ? wood.light : swatch.yellow.fill)
    .stroke(line(starLine, 4));
}

/** Level 9: a spare block's pull tab, its string out to the block, ringed yellow when the hint points at it. */
export function drawSpareTab(
  tab: Graphics,
  color: ColorName,
  direction: 1 | -1,
  finishX: number,
  hinted: boolean,
) {
  const sw = swatch[color];
  tab
    .clear()
    .moveTo(direction * (SPARE_TAB_R - 8), 0)
    .lineTo(finishX, 0)
    .stroke(line(sw.line, 10))
    .circle(0, 0, SPARE_TAB_R - 5)
    .fill(sw.fill)
    .stroke(line(hinted ? swatch.yellow.line : sw.line, hinted ? 8 : 4))
    .circle(0, 0, 13)
    .fill(sw.light);
}
