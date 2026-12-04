import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { lighten, paperCircle } from '../../art/paper';
import { sandwich } from './common';
import {
  CUP,
  CUP_CAP,
  isPizzaLevel,
  SCOOP_QUARTERS,
  type FractionRequest,
  type PieceShape,
  type Scoop,
  type Whole,
} from './logic';

// What Pet Kitchen's plates, food and tools look like: drawn only by the game, so imported only by `game.ts` and kept
// in its lazy chunk (`art.ts` holds the journal's picture, which the journal imports eagerly).

/** A plate: a pale blue rim round a white middle, paper with a gentle edge so a big pale disc stays round. */
export function plateArt(): Graphics {
  const g = new Graphics();
  paperCircle(g, 0, 0, 76, swatch.blue.light, { amp: 1.4, line: swatch.blue.line, seed: 'kitchen-plate' });
  paperCircle(g, 0, 0, 58, swatch.white.fill, {
    amp: 1,
    noShadow: true,
    line: lighten(swatch.blue.line, 0.45),
    seed: 'kitchen-plate-in',
  });
  return g;
}
function pizza() {
  const g = new Graphics();
  g.circle(0, 0, 82).fill(swatch.brown.fill).stroke({ width: 7, color: swatch.brown.line });
  g.circle(0, 0, 70).fill(swatch.yellow.light).stroke({ width: 3, color: swatch.yellow.line });
  for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6])
    g.moveTo(0, 0)
      .lineTo(Math.cos(a) * 70, Math.sin(a) * 70)
      .stroke({ width: 5, color: swatch.brown.line });
  for (const [x, y] of [
    [0, -34],
    [30, 17],
    [-30, 17],
  ])
    g.circle(x, y, 6).fill(swatch.red.fill).stroke({ width: 2, color: swatch.red.line });
  return g;
}
/** A round pie: a crimped rim and a lattice of two crossing strokes. */
function pie() {
  const g = new Graphics();
  g.circle(0, 0, 82).fill(swatch.brown.fill).stroke({ width: 7, color: swatch.brown.line });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    g.circle(Math.cos(a) * 78, Math.sin(a) * 78, 5)
      .fill(swatch.brown.light)
      .stroke({ width: 2, color: swatch.brown.line });
  }
  g.circle(0, 0, 66).fill(swatch.yellow.light).stroke({ width: 3, color: swatch.yellow.line });
  g.moveTo(-46, -46)
    .lineTo(46, 46)
    .moveTo(46, -46)
    .lineTo(-46, 46)
    .stroke({ width: 6, color: swatch.brown.line });
  return g;
}
/** One cut piece of a pie (half or quarter), drawn with its middle at the origin so a drag holds it by the body. */
function pieSlice(parts: number) {
  const r = 50,
    a = (Math.PI * 2) / parts,
    g = new Graphics();
  g.moveTo(0, 0)
    .arc(0, 0, r, -a / 2, a / 2)
    .closePath()
    .fill(swatch.yellow.light)
    .stroke({ width: 5, color: swatch.brown.line });
  g.moveTo(0, 0)
    .arc(0, 0, r, -a / 2, a / 2)
    .stroke({ width: 8, color: swatch.brown.fill });
  g.position.x = -(4 * r * Math.sin(a / 2)) / (3 * a);
  const c = new Container();
  c.addChild(g);
  return c;
}
/** One piece of a lopsided sandwich cut: its width follows its share of the whole, so the big piece looks big. */
export function slab(area: number) {
  const w = Math.round(area * 180),
    h = 56,
    g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 10)
    .fill(swatch.brown.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  g.roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 7).fill(cream);
  g.moveTo(-w / 2 + 10, 0)
    .lineTo(w / 2 - 10, 0)
    .stroke({ width: 6, color: swatch.green.fill });
  return g;
}
/** Level 14's halves: a sandwich cut down makes a tall half, cut across a wide one; the same area either way. */
export function halfPiece(shape: PieceShape) {
  const w = shape === 'tall' ? 48 : 96,
    h = shape === 'tall' ? 96 : 48,
    g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 10)
    .fill(swatch.brown.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  g.roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 7).fill(cream);
  if (shape === 'tall')
    g.moveTo(0, -h / 2 + 10)
      .lineTo(0, h / 2 - 10)
      .stroke({ width: 6, color: swatch.green.fill });
  else
    g.moveTo(-w / 2 + 10, 0)
      .lineTo(w / 2 - 10, 0)
      .stroke({ width: 6, color: swatch.green.fill });
  return g;
}
export function wholeOf(kind: Whole, level: number) {
  return isPizzaLevel(level) ? pizza() : kind === 'pie' ? pie() : sandwich();
}
export function pieceOf(kind: Whole, parts: number) {
  return kind === 'pie' && parts !== 3 ? pieSlice(parts) : sandwich(parts);
}
/** The asked amount as a picture: a sandwich with the asked part shaded, in a speech bubble. */
export function askBubble(request: FractionRequest) {
  const c = new Container(),
    w = 64,
    h = 50;
  c.addChild(
    new Graphics().circle(0, 0, 56).fill(swatch.white.fill).stroke({ width: 5, color: swatch.blue.line }),
  );
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 6).fill(cream);
  const shade = (x: number, y: number, ww: number, hh: number) =>
    g.rect(x, y, ww, hh).fill(swatch.yellow.fill);
  if (request.id === 'half') shade(-w / 2, -h / 2, w / 2, h);
  else {
    shade(-w / 2, -h / 2, w / 2, h / 2);
    if (request.id === 'three-quarters') {
      shade(w / 2 - w / 2, -h / 2, w / 2, h / 2);
      shade(-w / 2, 0, w / 2, h / 2);
    }
  }
  g.moveTo(0, -h / 2).lineTo(0, h / 2);
  if (request.denominator === 4) g.moveTo(-w / 2, 0).lineTo(w / 2, 0);
  g.stroke({ width: 3, color: swatch.brown.line })
    .roundRect(-w / 2, -h / 2, w, h, 6)
    .stroke({ width: 4, color: swatch.brown.line });
  c.addChild(g);
  return c;
}
/** Level 15's tool label: a strip of `parts` equal cells with one shaded, the scoop's share of one cup. */
export function scoopStrip(parts: number, w = 84, h = 28) {
  const g = new Graphics(),
    c = w / parts;
  g.roundRect(-w / 2, -h / 2, w, h, 6).fill(swatch.white.fill);
  g.rect(-w / 2, -h / 2, c, h).fill(swatch.orange.fill);
  for (let i = 1; i < parts; i++) g.moveTo(-w / 2 + i * c, -h / 2).lineTo(-w / 2 + i * c, h / 2);
  g.stroke({ width: 3, color: swatch.brown.line })
    .roundRect(-w / 2, -h / 2, w, h, 6)
    .stroke({ width: 4, color: swatch.brown.line });
  return g;
}
/** Level 15's recipe card: a cup and its strip of four quarters, all shaded (one whole cup). */
export function cupCard() {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-150, -58, 300, 116, 20)
      .fill(cream)
      .stroke({ width: 5, color: swatch.brown.line }),
  );
  const cup = new Graphics()
    .roundRect(-34, -30, 56, 62, 8)
    .fill(swatch.orange.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  cup
    .moveTo(22, -16)
    .arc(22, 0, 16, -Math.PI / 2, Math.PI / 2)
    .stroke({ width: 6, color: swatch.brown.line });
  cup.position.set(-90, 0);
  c.addChild(cup);
  const strip = new Graphics(),
    w = 140,
    h = 34;
  strip.roundRect(-w / 2, -h / 2, w, h, 6).fill(swatch.orange.fill);
  for (let i = 1; i < 4; i++) strip.moveTo(-w / 2 + (i * w) / 4, -h / 2).lineTo(-w / 2 + (i * w) / 4, h / 2);
  strip
    .stroke({ width: 3, color: swatch.brown.line })
    .roundRect(-w / 2, -h / 2, w, h, 6)
    .stroke({ width: 4, color: swatch.brown.line });
  strip.position.set(50, 0);
  c.addChild(strip);
  return c;
}
export const JUG_W = 170,
  QUARTER_H = 40;
/** Level 15's jug: quarter marks, a bold one-cup line, and each scoop poured so far as its own band. */
export function jug(pours: readonly Scoop[]) {
  const g = new Graphics(),
    h = CUP_CAP * QUARTER_H,
    bottom = h / 2;
  g.roundRect(-JUG_W / 2, -h / 2, JUG_W, h, 14).fill(swatch.white.light);
  let y = bottom;
  pours.forEach((s, i) => {
    const hh = SCOOP_QUARTERS[s] * QUARTER_H;
    g.rect(-JUG_W / 2 + 4, y - hh, JUG_W - 8, hh)
      .fill(i % 2 ? swatch.orange.light : swatch.orange.fill)
      .stroke({ width: 2, color: swatch.orange.line });
    y -= hh;
  });
  for (let q = 1; q < CUP_CAP; q++)
    if (q !== CUP)
      g.moveTo(-JUG_W / 2, bottom - q * QUARTER_H).lineTo(-JUG_W / 2 + 28, bottom - q * QUARTER_H);
  g.stroke({ width: 3, color: swatch.blue.line });
  g.moveTo(-JUG_W / 2 - 14, bottom - CUP * QUARTER_H)
    .lineTo(JUG_W / 2 + 14, bottom - CUP * QUARTER_H)
    .stroke({ width: 7, color: swatch.blue.line });
  g.roundRect(-JUG_W / 2, -h / 2, JUG_W, h, 14).stroke({ width: 6, color: swatch.blue.line });
  g.moveTo(JUG_W / 2, -h / 2 + 30)
    .bezierCurveTo(JUG_W / 2 + 50, -h / 2 + 30, JUG_W / 2 + 50, -h / 2 + 120, JUG_W / 2, -h / 2 + 120)
    .stroke({ width: 9, color: swatch.blue.line });
  return g;
}
