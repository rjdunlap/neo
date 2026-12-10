import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import type { Invitation } from './logic';

export const SAND = 0xf2cf8a;
export const SAND_LINE = 0xd4a95a;
const stroke = (color: number, width = 5) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/** A grain of sand: a small dot. */
export function grainDot(): Graphics {
  return new Graphics().circle(0, 0, 7).fill(SAND).stroke(stroke(SAND_LINE, 2));
}

/** The bucket over the tray: a blue pail with its sand showing. It is decoration, not a target. `full` is 0..1. */
export function drawBucket(g: Graphics, full: number) {
  g.clear();
  const w = 150;
  const h = 110;
  // body, wider at the mouth
  g.poly([-w / 2, -h / 2, w / 2, -h / 2, w / 2 - 22, h / 2, -w / 2 + 22, h / 2])
    .fill(swatch.blue.fill)
    .stroke(stroke(swatch.blue.line));
  if (full > 0) {
    const top = h / 2 - 8 - (h - 26) * full;
    const inset = (y: number) => 22 * ((h / 2 - y) / h);
    g.poly([
      -w / 2 + 8 + inset(top),
      top,
      w / 2 - 8 - inset(top),
      top,
      w / 2 - 30,
      h / 2 - 8,
      -w / 2 + 30,
      h / 2 - 8,
    ]).fill(SAND);
  }
  g.roundRect(-w / 2, -h / 2 - 12, w, 20, 10)
    .fill(swatch.blue.light)
    .stroke(stroke(swatch.blue.line, 4));
  g.moveTo(-w / 2 + 10, -h / 2 - 12)
    .quadraticCurveTo(0, -h / 2 - 40, w / 2 - 10, -h / 2 - 12)
    .stroke(stroke(swatch.blue.line, 5));
}

/** The spill pail: a small red pail whose sand shows. `n` of 48 sets the level. */
export function drawPail(g: Graphics, n: number) {
  g.clear();
  const w = 96;
  const h = 84;
  g.poly([-w / 2, -h / 2, w / 2, -h / 2, w / 2 - 14, h / 2, -w / 2 + 14, h / 2])
    .fill(swatch.red.fill)
    .stroke(stroke(swatch.red.line));
  const level = Math.min(1, n / 12);
  const top = h / 2 - 8 - (h - 22) * level;
  g.poly([-w / 2 + 8, top, w / 2 - 8, top, w / 2 - 20, h / 2 - 8, -w / 2 + 20, h / 2 - 8]).fill(SAND);
  g.roundRect(-w / 2, -h / 2 - 8, w, 14, 7)
    .fill(swatch.red.light)
    .stroke(stroke(swatch.red.line, 3));
}

/** A paddle under a bay: a little wooden board with a scoop and an arrow that lifts away. */
export function paddleArt(w: number, h: number): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(wood.fill)
    .stroke(stroke(wood.line));
  // shovel: blade at the bottom, handle up
  g.roundRect(-8, -26, 16, 36, 6).fill(wood.light).stroke(stroke(wood.line, 3));
  g.poly([-26, 6, 26, 6, 18, 34, -18, 34]).fill(swatch.blue.fill).stroke(stroke(swatch.blue.line, 4));
  g.ellipse(0, 6, 26, 7).fill(SAND).stroke(stroke(SAND_LINE, 3));
  // arrow up, to the side
  g.moveTo(w / 2 - 38, 28)
    .lineTo(w / 2 - 38, -22)
    .stroke(stroke(swatch.green.line, 7));
  g.poly([w / 2 - 38, -34, w / 2 - 54, -14, w / 2 - 22, -14])
    .fill(swatch.green.fill)
    .stroke(stroke(swatch.green.line, 3));
  c.addChild(g);
  return c;
}

/** The flag button: a red flag on a pole in a round white button. */
export function flagArt(size: number): Container {
  const c = new Container();
  const r = size / 2;
  c.addChild(new Graphics().circle(0, 0, r).fill(0xffffff).stroke(stroke(swatch.green.line, 7)));
  const g = new Graphics();
  g.moveTo(-r * 0.3, r * 0.55)
    .lineTo(-r * 0.3, -r * 0.6)
    .stroke(stroke(wood.line, 7));
  g.poly([-r * 0.3, -r * 0.6, r * 0.5, -r * 0.3, -r * 0.3, 0])
    .fill(swatch.red.fill)
    .stroke(stroke(swatch.red.line, 4));
  g.circle(-r * 0.3, -r * 0.62, 7).fill(swatch.yellow.fill);
  c.addChild(g);
  return c;
}

/** A pictured invitation: one tall hill, two hills or a flat road. A suggestion only; nothing checks it. */
export function invitationCard(kind: Invitation): Container {
  const c = new Container();
  const w = 140;
  const h = 100;
  c.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 16)
      .fill(0xfffaf0)
      .stroke(stroke(wood.line, 5)),
  );
  const g = new Graphics();
  const base = h / 2 - 14;
  if (kind === 'flat')
    g.roundRect(-w / 2 + 14, base - 10, w - 28, 12, 6)
      .fill(SAND)
      .stroke(stroke(SAND_LINE, 3));
  else if (kind === 'tall')
    g.poly([-46, base, 0, -h / 2 + 16, 46, base])
      .fill(SAND)
      .stroke(stroke(SAND_LINE, 4));
  else {
    g.poly([-52, base, -26, -h / 2 + 24, 0, base])
      .fill(SAND)
      .stroke(stroke(SAND_LINE, 4));
    g.poly([0, base, 26, -h / 2 + 24, 52, base])
      .fill(SAND)
      .stroke(stroke(SAND_LINE, 4));
  }
  c.addChild(g);
  c.eventMode = 'none';
  return c;
}

/** A heap in a pail with a scoop, for the hub and the sticker. */
export function sandPicture(heights: number[], shell: boolean): Container {
  const c = new Container();
  const w = 260;
  const step = w / (heights.length - 1);
  const g = new Graphics();
  g.roundRect(-w / 2 - 20, 0, w + 40, 26, 10)
    .fill(wood.fill)
    .stroke(stroke(wood.line, 4));
  const pts: number[] = [-w / 2, 0];
  heights.forEach((v, i) => pts.push(-w / 2 + i * step, -v * 22));
  pts.push(w / 2, 0);
  g.poly(pts).fill(SAND).stroke(stroke(SAND_LINE, 4));
  c.addChild(g);
  if (shell) {
    const peak = heights.indexOf(Math.max(...heights));
    const s = new Graphics().ellipse(0, 0, 18, 14).fill(swatch.pink.fill).stroke(stroke(swatch.pink.line, 3));
    s.position.set(-w / 2 + peak * step, -Math.max(...heights) * 22 - 10);
    c.addChild(s);
  }
  return c;
}

/** Level 4's moved-grain tint: where the blown sand landed keeps this colour until the round ends. */
export const MOVED = swatch.orange.fill;
export const MOVED_LINE = swatch.orange.line;

/** A shell windmill: four shell-pink blades on a stick. `blades` turns while the breeze blows. */
export function windmill(size: number): { node: Container; blades: Graphics } {
  const node = new Container();
  const r = size / 2;
  const stick = new Graphics()
    .moveTo(0, 0)
    .lineTo(0, r * 1.05)
    .stroke(stroke(wood.line, Math.max(3, size / 18)));
  const blades = new Graphics();
  const colors = [swatch.pink, swatch.yellow, swatch.pink, swatch.yellow];
  colors.forEach((c, i) => {
    const a = (i * Math.PI) / 2;
    const tip = { x: Math.cos(a) * r * 0.9, y: Math.sin(a) * r * 0.9 };
    const side = { x: Math.cos(a + 0.9) * r * 0.45, y: Math.sin(a + 0.9) * r * 0.45 };
    blades.poly([0, 0, tip.x, tip.y, side.x, side.y]).fill(c.fill).stroke(stroke(c.line, 3));
  });
  blades
    .circle(0, 0, Math.max(4, size / 14))
    .fill(swatch.white.fill)
    .stroke(stroke(wood.line, 3));
  node.addChild(stick, blades);
  return { node, blades };
}

/** The Breeze button: a shell windmill in a round white button (level 4, in the flag's place). */
export function breezeButton(size: number): { node: Container; blades: Graphics } {
  const c = new Container();
  const r = size / 2;
  c.addChild(new Graphics().circle(0, 0, r).fill(0xffffff).stroke(stroke(swatch.teal.line, 7)));
  const w = windmill(size * 0.62);
  w.node.position.set(0, -r * 0.12);
  c.addChild(w.node);
  return { node: c, blades: w.blades };
}

/** The Replay button: a round arrow in a white button (level 4, in the pail's place, once the breeze has blown). */
export function replayButton(size: number): Container {
  const c = new Container();
  const r = size / 2;
  c.addChild(new Graphics().circle(0, 0, r).fill(0xffffff).stroke(stroke(swatch.blue.line, 7)));
  const g = new Graphics()
    .arc(0, 0, r * 0.45, -Math.PI * 0.35, Math.PI * 1.35)
    .stroke(stroke(swatch.blue.fill, 10));
  const a = -Math.PI * 0.35;
  const tx = Math.cos(a) * r * 0.45;
  const ty = Math.sin(a) * r * 0.45;
  g.poly([tx - 14, ty - 12, tx + 18, ty - 4, tx - 2, ty + 20])
    .fill(swatch.blue.fill)
    .stroke(stroke(swatch.blue.line, 3));
  c.addChild(g);
  return c;
}

/** An answer pad under a bay: a wooden board with a big arrow pointing up into the bay. */
export function answerPad(w: number, h: number): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(wood.light)
    .stroke(stroke(wood.line));
  g.moveTo(0, h / 2 - 18)
    .lineTo(0, -h / 2 + 34)
    .stroke(stroke(swatch.green.line, 12));
  g.poly([0, -h / 2 + 12, -30, -h / 2 + 44, 30, -h / 2 + 44])
    .fill(swatch.green.fill)
    .stroke(stroke(swatch.green.line, 4));
  c.addChild(g);
  return c;
}

/** Breeze lines at the upwind wall: three soft waves, `dir` 1 blowing right, -1 blowing left. */
export function drawBreezeLines(g: Graphics, x: number, y: number, dir: number, alpha: number) {
  g.clear();
  for (let i = 0; i < 3; i++) {
    const yy = y + i * 34;
    const x0 = x;
    const x1 = x + dir * (70 + i * 14);
    g.moveTo(x0, yy)
      .quadraticCurveTo((x0 + x1) / 2, yy - 14, x1, yy)
      .stroke({ width: 5, color: swatch.teal.line, alpha, cap: 'round' });
  }
}

// ---- Level 5: the grass mat and the two cups ---------------------------------------------------------------------------

const GRASS = swatch.green;

/** A strip of grass mat lying on the sand from `x0` to `x1` at `y` (the sand's top), with tufts standing up. */
export function drawGrassMat(g: Graphics, x0: number, x1: number, y: number) {
  g.roundRect(x0 + 2, y - 8, x1 - x0 - 4, 16, 7)
    .fill(GRASS.fill)
    .stroke(stroke(GRASS.line, 3));
  const n = Math.max(2, Math.round((x1 - x0) / 22));
  for (let k = 0; k < n; k++) {
    const x = x0 + ((k + 0.5) * (x1 - x0)) / n;
    g.moveTo(x - 6, y - 6)
      .lineTo(x - 9, y - 20)
      .moveTo(x, y - 6)
      .lineTo(x, y - 24)
      .moveTo(x + 6, y - 6)
      .lineTo(x + 9, y - 20);
  }
  g.stroke(stroke(GRASS.line, 4));
}

/**
 * A mat card (level 5, under the tray): the authored hill in miniature with the card's mat lying on its columns. Built at
 * 180 × 100 like a paddle, so the scene scales it the same way.
 */
export function matCardArt(heights: readonly number[], mat: readonly [number, number]): Container {
  const c = new Container();
  const w = 180;
  const h = 100;
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(wood.light)
    .stroke(stroke(wood.line));
  const cw = 150 / heights.length;
  const x = (i: number) => -75 + (i + 0.5) * cw;
  const base = h / 2 - 16;
  const top = (v: number) => base - v * 12;
  const pts: number[] = [-75, base, -75, top(heights[0])];
  heights.forEach((v, i) => pts.push(x(i), top(v)));
  pts.push(75, top(heights[heights.length - 1]), 75, base);
  g.poly(pts).fill(SAND).stroke(stroke(SAND_LINE, 3));
  c.addChild(g);
  const grass = new Graphics();
  for (let i = mat[0]; i <= mat[1]; i++) drawGrassMat(grass, x(i) - cw / 2, x(i) + cw / 2, top(heights[i]));
  grass.scale.set(1, 0.8);
  c.addChild(grass);
  return c;
}

/** One cup of blown grains (level 5): a clear jar with `n` tinted grains stacked in it; the first `lit` glow while counted. */
const CUP_W = 84;
const CUP_H = 96;

/** The centre of grain `k` in a cup centred at `x, y`: rows of three from the bottom. */
export function cupGrain(x: number, y: number, k: number): { x: number; y: number } {
  return { x: x - 22 + (k % 3) * 22, y: y + CUP_H / 2 - 16 - Math.floor(k / 3) * 20 };
}

export function drawCup(g: Graphics, x: number, y: number, n: number, mat: boolean, lit: number) {
  const w = CUP_W;
  const h = CUP_H;
  g.roundRect(x - w / 2, y - h / 2, w, h, 16)
    .fill({ color: 0xffffff, alpha: 0.75 })
    .stroke(stroke(mat ? GRASS.line : SAND_LINE, 5));
  for (let k = 0; k < n; k++) {
    const { x: gx, y: gy } = cupGrain(x, y, k);
    if (k < lit) g.circle(gx, gy, 14).fill({ color: 0xfff3a0, alpha: 0.9 });
    g.circle(gx, gy, 9)
      .fill(mat ? GRASS.light : MOVED)
      .stroke(stroke(mat ? GRASS.line : MOVED_LINE, 3));
  }
  // the label on the rim: bare sand, or a grass tuft
  if (mat) drawGrassMat(g, x - 30, x + 30, y - h / 2);
  else
    g.roundRect(x - 28, y - h / 2 - 8, 56, 16, 7)
      .fill(SAND)
      .stroke(stroke(SAND_LINE, 3));
}

/**
 * Level 7's matching hint: a dotted arc joining grain k of each cup for the first `pairs` grains, and a ring round each
 * grain left over in the plain cup (`ring` scales it, so the scene can pulse it).
 */
export function drawCupMatch(
  g: Graphics,
  plain: { x: number; n: number },
  mat: { x: number; n: number },
  y: number,
  pairs: number,
  ring: number,
) {
  for (let k = 0; k < pairs; k++) {
    const a = cupGrain(plain.x, y, k);
    const b = cupGrain(mat.x, y, k);
    // an arc over the cup rims, higher for each pair, so it never runs across another grain
    const c = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 84 - 16 * k };
    const dots = Math.max(4, Math.floor((Math.abs(b.x - a.x) + 2 * (a.y - c.y)) / 18));
    for (let d = 1; d < dots; d++) {
      const t = d / dots;
      const u = 1 - t;
      g.circle(
        u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        u * u * a.y + 2 * u * t * c.y + t * t * b.y,
        4,
      ).fill({
        color: 0xfff3a0,
        alpha: 0.95,
      });
    }
  }
  if (ring > 0)
    for (let k = pairs; k < plain.n; k++) {
      const c = cupGrain(plain.x, y, k);
      g.circle(c.x, c.y, 13 + 5 * ring).stroke({ color: 0xfff3a0, width: 5, alpha: 0.95 });
    }
}

/** A level-5 answer pad: the plain cup, the mat cup, or two equal cups (same). 180 × 100 like a paddle. */
export function cupPad(kind: 'plain' | 'mat' | 'same'): Container {
  const c = new Container();
  const g = new Graphics().roundRect(-90, -50, 180, 100, 22).fill(wood.light).stroke(stroke(wood.line));
  const cup = (x: number, mat: boolean, n: number) => {
    const s = new Graphics();
    drawCup(s, 0, 0, n, mat, 0);
    s.scale.set(0.62);
    s.position.set(x, 6);
    c.addChild(s);
  };
  c.addChild(g);
  if (kind === 'same') {
    cup(-44, false, 3);
    cup(44, true, 3);
    const eq = new Graphics()
      .moveTo(-12, -2)
      .lineTo(12, -2)
      .moveTo(-12, 12)
      .lineTo(12, 12)
      .stroke(stroke(wood.line, 6));
    c.addChild(eq);
  } else cup(0, kind === 'mat', kind === 'mat' ? 1 : 3);
  return c;
}

/** Try the other mat (level 5, in the flag's place once a mat run has blown): a round button with a grass mat and an arrow. */
export function otherMatButton(size: number): Container {
  const c = new Container();
  const r = size / 2;
  c.addChild(new Graphics().circle(0, 0, r).fill(0xffffff).stroke(stroke(GRASS.line, 7)));
  const g = new Graphics();
  drawGrassMat(g, -r * 0.55, r * 0.55, r * 0.3);
  g.moveTo(-r * 0.4, -r * 0.2)
    .quadraticCurveTo(0, -r * 0.65, r * 0.4, -r * 0.2)
    .stroke(stroke(swatch.blue.fill, 9));
  g.poly([r * 0.4 + 14, -r * 0.3, r * 0.4 - 12, -r * 0.34, r * 0.38, -r * 0.02])
    .fill(swatch.blue.fill)
    .stroke(stroke(swatch.blue.line, 3));
  c.addChild(g);
  return c;
}

// ---- Level 6: the fence, the path, the dune flag and the spot pads -----------------------------------------------------

/** A sand fence standing on the sand at `x` from `y` (the sand's top): three slatted posts and two wires, `h` tall. */
export function drawSandFence(g: Graphics, x: number, y: number, h: number) {
  for (const dx of [-12, 0, 12])
    g.roundRect(x + dx - 4, y - h, 8, h + 6, 3)
      .fill(wood.light)
      .stroke(stroke(wood.line, 3));
  g.moveTo(x - 18, y - h * 0.7)
    .lineTo(x + 18, y - h * 0.7)
    .moveTo(x - 18, y - h * 0.3)
    .lineTo(x + 18, y - h * 0.3)
    .stroke(stroke(wood.line, 3));
}

/** The path's stepping stones on the sand from `x0` to `x1` at `y`: grey stones, sandy once sand has buried them. */
export function drawPathStones(g: Graphics, x0: number, x1: number, y: number, buried: boolean) {
  const n = Math.max(2, Math.round((x1 - x0) / 34));
  for (let k = 0; k < n; k++) {
    const x = x0 + ((k + 0.5) * (x1 - x0)) / n;
    g.ellipse(x, y + 2, 14, 7)
      .fill(buried ? SAND : swatch.white.light)
      .stroke(stroke(buried ? SAND_LINE : swatch.white.line, 3));
  }
}

/** The dune flag at `x` standing on `y`, and its dashed line at `lineY` across `x0…x1`: green once the dune reaches it. */
export function drawDuneFlag(
  g: Graphics,
  x: number,
  y: number,
  lineY: number,
  x0: number,
  x1: number,
  met: boolean,
) {
  const color = met ? swatch.green : swatch.red;
  for (let px = x0; px < x1; px += 18) g.moveTo(px, lineY).lineTo(Math.min(x1, px + 10), lineY);
  g.stroke(stroke(color.line, 4));
  const top = Math.min(y, lineY) - 58;
  g.moveTo(x, y).lineTo(x, top).stroke(stroke(wood.line, 4));
  g.poly([x, top, x + 34, top + 12, x, top + 24])
    .fill(color.fill)
    .stroke(stroke(color.line, 3));
}

/**
 * A level-6 spot pad: a board with the piece it places (a grass mat or a sand fence) and an arrow up to its spot. 180 × 100 like
 * a paddle. `set(true)` shows the piece placed: a yellow board with a tick.
 */
export function spotPad(kind: 'mat' | 'fence'): { node: Container; set: (on: boolean) => void } {
  const c = new Container();
  const board = new Graphics();
  const icon = new Graphics();
  if (kind === 'mat') drawGrassMat(icon, -40, 40, 22);
  else drawSandFence(icon, 0, 30, 46);
  icon.poly([-58, -26, -74, -8, -42, -8]).fill(swatch.green.fill).stroke(stroke(swatch.green.line, 3));
  const tick = new Graphics()
    .moveTo(48, 0)
    .lineTo(58, 12)
    .lineTo(76, -14)
    .stroke(stroke(swatch.green.line, 8));
  const set = (on: boolean) => {
    board
      .clear()
      .roundRect(-90, -50, 180, 100, 22)
      .fill(on ? swatch.yellow.light : wood.light)
      .stroke(stroke(on ? swatch.yellow.line : wood.line, on ? 7 : 5));
    tick.visible = on;
  };
  set(false);
  c.addChild(board, icon, tick);
  return { node: c, set };
}
