import { Container, Graphics } from 'pixi.js';
import { cream, ink, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import type { View } from '../../engine/view';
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

/** The playroom: wall, floor and a window. */
export function drawRoom(g: Graphics, v: View, L: TowerLayout) {
  const f = L.floor;
  g.clear()
    .rect(0, 0, v.w, v.h)
    .fill(cream)
    .rect(0, f, v.w, v.h - f)
    .fill(wood.light)
    .rect(0, f - 6, v.w, 8)
    .fill(wood.fill);
  // A window, for a playroom feel.
  g.roundRect(L.window.x, L.window.y, 170, 130, 12)
    .fill(swatch.blue.light)
    .stroke(line(wood.line, 6))
    .moveTo(L.window.x + 85, L.window.y)
    .lineTo(L.window.x + 85, L.window.y + 130)
    .moveTo(L.window.x, L.window.y + 65)
    .lineTo(L.window.x + 170, L.window.y + 65)
    .stroke(line(wood.line, 5));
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
