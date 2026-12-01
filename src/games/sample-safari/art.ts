import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { cutCloud, sunRays } from '../../art/scenery';
import {
  claimOf,
  type Box,
  type ClaimId,
  type Layout,
  type Mark,
  type Place,
  type Scope,
  type Verdict,
  type Word,
} from './logic';

const SUN_WASH = 0xfff0b3,
  SHADE_WASH = 0xcfdcea,
  PATH = 0xf3e6cf;
/** The invented critter's tints, by position, so neighbours differ but the mark is what matters. */
const TINTS = [
  swatch.peach.fill,
  swatch.lavender.fill,
  swatch.rose.fill,
  swatch.teal.light,
  swatch.coral.fill,
  swatch.lilac.fill,
];

function sun(g: Graphics, x: number, y: number, r: number) {
  sunRays(g, x, y, r / 54);
  g.circle(x, y, r)
    .fill(swatch.yellow.fill)
    .stroke({ width: Math.max(2, r * 0.1), color: swatch.yellow.line });
}
function cloud(g: Graphics, x: number, y: number, s: number) {
  const k = (s * 1.5) / 192;
  cutCloud(g, x, y + 12 * k, k, 0xffffff, 0x95a2b8);
}

/** A mark of radius `r`: a green leaf or a gold star, differing by shape as well as colour. */
export function markArt(g: Graphics, mark: Mark, x: number, y: number, r: number) {
  if (mark === 'star') {
    g.star(x, y, 5, r, r * 0.45)
      .fill(swatch.yellow.fill)
      .stroke({ width: Math.max(2, r * 0.14), color: swatch.orange.line, join: 'round' });
    return;
  }
  g.moveTo(x - r, y + r * 0.2)
    .bezierCurveTo(x - r * 0.5, y - r * 1.1, x + r * 0.6, y - r * 0.9, x + r, y - r * 0.2)
    .bezierCurveTo(x + r * 0.5, y + r * 0.9, x - r * 0.5, y + r * 0.9, x - r, y + r * 0.2)
    .fill(swatch.green.fill)
    .stroke({ width: Math.max(2, r * 0.14), color: swatch.green.line, join: 'round' });
  g.moveTo(x - r * 0.8, y + r * 0.2)
    .lineTo(x + r * 0.8, y - r * 0.15)
    .stroke({ width: Math.max(1.5, r * 0.1), color: swatch.green.line, cap: 'round' });
}

/** One invented round critter, tinted, with its mark on its back; about `s` across. */
export function critterArt(mark: Mark, tint: number, s: number): Graphics {
  const g = new Graphics();
  const r = s / 2;
  g.ellipse(0, r * 0.85, r * 0.8, r * 0.14).fill({ color: ink, alpha: 0.12 });
  for (const fx of [-0.42, 0.42])
    g.ellipse(fx * r, r * 0.7, r * 0.2, r * 0.13)
      .fill(tint)
      .stroke({ width: 3, color: ink });
  g.ellipse(0, r * 0.15, r * 0.82, r * 0.68)
    .fill(tint)
    .stroke({ width: 4, color: ink });
  for (const ex of [-0.28, 0.28]) {
    g.circle(ex * r, r * 0.05, r * 0.13)
      .fill(0xffffff)
      .stroke({ width: 2.5, color: ink });
    g.circle(ex * r + 2, r * 0.07, r * 0.06).fill(ink);
  }
  g.moveTo(-r * 0.12, r * 0.32)
    .quadraticCurveTo(0, r * 0.42, r * 0.12, r * 0.32)
    .stroke({ width: 3, color: ink, cap: 'round' });
  markArt(g, mark, 0, -r * 0.6, r * 0.36);
  return g;
}

export const tintFor = (i: number) => TINTS[(i * 5) % TINTS.length];

/** A card: its face (the critter) under a big leaf cover that lifts. */
export interface Card {
  node: Container;
  back: Graphics;
  face: Container;
  cover: Graphics;
  paw: Graphics;
}
export function cardArt(): Card {
  const node = new Container();
  const back = new Graphics(),
    face = new Container(),
    cover = new Graphics(),
    paw = new Graphics();
  for (const n of [back, face, cover, paw]) n.eventMode = 'none';
  node.addChild(back, face, cover, paw);
  return { node, back, face, cover, paw };
}

/** Paint a card at `b`'s size: back, critter (when lifted), cover (when hidden), Pip's paw prints. */
export function paintCard(c: Card, i: number, b: Box, mark: Mark, lifted: boolean, pip: boolean) {
  const { w, h } = b;
  c.back.clear();
  c.back
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(lifted ? cream : swatch.white.light)
    .stroke({ width: 4, color: swatch.white.line });
  c.face.removeChildren().forEach((n) => n.destroy());
  if (lifted) c.face.addChild(critterArt(mark, tintFor(i), Math.min(w, h) * 0.82));
  c.cover.clear();
  c.cover.alpha = 1;
  c.cover.scale.set(1);
  c.cover.visible = !lifted;
  const r = Math.min(w, h) * 0.46;
  c.cover
    .roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 20)
    .fill(swatch.green.light)
    .moveTo(-r * 1.15, r * 0.6)
    .bezierCurveTo(-r * 0.9, -r * 1.1, r * 0.7, -r * 1.05, r * 1.15, -r * 0.6)
    .bezierCurveTo(r * 0.9, r * 1.0, -r * 0.6, r * 1.05, -r * 1.15, r * 0.6)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line, join: 'round' })
    .moveTo(-r * 1.0, r * 0.5)
    .lineTo(r * 1.0, -r * 0.5)
    .stroke({ width: 4, color: swatch.green.line, cap: 'round' });
  c.paw.clear();
  c.paw.visible = pip && lifted;
  const px = w / 2 - 22,
    py = h / 2 - 20;
  c.paw.circle(px, py, 8).fill({ color: swatch.brown.line, alpha: 0.8 });
  for (const [dx, dy] of [
    [-9, -10],
    [0, -14],
    [9, -10],
  ])
    c.paw.circle(px + dx, py + dy, 3.6).fill({ color: swatch.brown.line, alpha: 0.8 });
}

/** The meadow under the cards: the sunny columns washed warm, the shady cool, the middle path a pale strip. */
export function meadowArt(l: Layout, sunnyLeft: boolean): Graphics {
  const g = new Graphics();
  const { x, y, w, h } = l.grid;
  const pad = 14;
  const x0 = x - w / 2 - pad,
    y0 = y - h / 2 - pad,
    half = w / 2 + pad;
  g.roundRect(x0, y0, half, h + 2 * pad, 26).fill(sunnyLeft ? SUN_WASH : SHADE_WASH);
  g.roundRect(x, y0, half, h + 2 * pad, 26).fill(sunnyLeft ? SHADE_WASH : SUN_WASH);
  const mid = l.cards[4];
  g.rect(x0, mid.y - mid.h / 2 - 6, w + 2 * pad, mid.h + 12).fill({ color: PATH, alpha: 0.9 });
  for (let k = 0; k < 7; k++)
    g.circle(x0 + 30 + k * ((w + 2 * pad - 60) / 6), mid.y + mid.h / 2 + 2, 5).fill(0xd9c3a0);
  return g;
}

/** A place's picture: the sun, a cloud, or the path's stepping stones. */
function placeIcon(g: Graphics, p: Place, x: number, y: number, s: number) {
  if (p === 'sunny') sun(g, x, y, s * 0.3);
  else if (p === 'shady') cloud(g, x, y - s * 0.05, s * 0.55);
  else
    for (const [dx, dy] of [
      [-0.3, 0.2],
      [0, -0.05],
      [0.3, 0.2],
    ])
      g.ellipse(x + dx * s, y + dy * s, s * 0.16, s * 0.1)
        .fill(0xd9c3a0)
        .stroke({ width: 3, color: 0xa08460 });
}

/** A window button: a magnifier lifting a leaf over its place's picture. */
export function paintWindow(g: Graphics, p: Place, b: Box, glow = false) {
  const { w, h } = b;
  g.clear();
  g.roundRect(-w / 2, -h / 2, w, h, 26)
    .fill(p === 'sunny' ? SUN_WASH : p === 'shady' ? SHADE_WASH : PATH)
    .stroke({ width: 5, color: glow ? swatch.yellow.line : swatch.white.line });
  placeIcon(g, p, -w * 0.12, 0, h * 0.75);
  // A magnifier: looking there.
  const mx = w * 0.24,
    my = -h * 0.05,
    mr = h * 0.2;
  g.moveTo(mx + mr * 0.7, my + mr * 0.7)
    .lineTo(mx + mr * 1.6, my + mr * 1.6)
    .stroke({ width: 8, color: swatch.brown.line, cap: 'round' });
  g.circle(mx, my, mr).fill({ color: 0xffffff, alpha: 0.6 }).stroke({ width: 6, color: ink });
}

/** A stamp: a green tick for Yes, a red cross for No, a magnifier with a question mark for Can't tell yet. */
export function paintStamp(g: Graphics, v: Verdict, b: Box) {
  const { w, h } = b;
  g.clear();
  const color = v === 'yes' ? swatch.green : v === 'no' ? swatch.red : swatch.purple;
  g.roundRect(-w / 2, -h / 2, w, h, 28)
    .fill(color.light)
    .stroke({ width: 6, color: color.line });
  const s = Math.min(w, h) * 0.32;
  if (v === 'yes')
    g.moveTo(-s, 0)
      .lineTo(-s * 0.3, s * 0.7)
      .lineTo(s, -s * 0.7)
      .stroke({ width: 16, color: color.line, cap: 'round', join: 'round' });
  else if (v === 'no')
    g.moveTo(-s * 0.8, -s * 0.8)
      .lineTo(s * 0.8, s * 0.8)
      .moveTo(s * 0.8, -s * 0.8)
      .lineTo(-s * 0.8, s * 0.8)
      .stroke({ width: 16, color: color.line, cap: 'round' });
  else {
    g.moveTo(s * 0.5, s * 0.5)
      .lineTo(s * 1.1, s * 1.1)
      .stroke({ width: 12, color: color.line, cap: 'round' });
    g.circle(-s * 0.1, -s * 0.1, s * 0.8)
      .fill(0xffffff)
      .stroke({ width: 8, color: color.line });
    // A question mark inside the glass.
    g.arc(-s * 0.1, -s * 0.35, s * 0.28, Math.PI * 1.1, Math.PI * 2.4)
      .stroke({ width: 7, color: ink, cap: 'round' })
      .circle(-s * 0.1, s * 0.35, 4.5)
      .fill(ink);
  }
}

/** How many of a strip of dots carry the mark, per word: most four of six, every six, some one, half six of twelve. */
const WORD_DOTS: Record<Word, [number, number]> = {
  most: [4, 6],
  every: [6, 6],
  some: [1, 6],
  half: [6, 12],
};

/** A claim in pictures across a row of width `w`: where (sun, cloud or both), how many (dots), and the mark. */
export function claimRow(g: Graphics, id: ClaimId, w: number, h: number) {
  const c = claimOf(id);
  const s = Math.min(h * 0.8, 110);
  const x0 = -w / 2 + s * 0.65;
  scopeIcon(g, c.scope, x0, 0, s);
  const [on, n] = WORD_DOTS[c.word];
  const rows = n > 6 ? 2 : 1;
  const per = n / rows;
  const dotR = Math.min(h * 0.13, 16);
  const dx = dotR * 2.5;
  const cx = x0 + s * 0.75 + (per * dx) / 2;
  for (let k = 0; k < n; k++) {
    const col = k % per,
      row = Math.floor(k / per);
    const x = cx - ((per - 1) * dx) / 2 + col * dx,
      y = (rows === 1 ? 0 : (row - 0.5) * dotR * 2.6) - 0;
    if (k < on) markArt(g, c.mark, x, y, dotR);
    else
      g.circle(x, y, dotR * 0.75)
        .fill(0xffffff)
        .stroke({ width: 3, color: swatch.white.line });
  }
  markArt(g, c.mark, w / 2 - s * 0.55, 0, s * 0.36);
}
function scopeIcon(g: Graphics, scope: Scope, x: number, y: number, s: number) {
  if (scope === 'sunny') sun(g, x, y, s * 0.26);
  else if (scope === 'shady') cloud(g, x, y, s * 0.55);
  else {
    sun(g, x - s * 0.15, y - s * 0.1, s * 0.18);
    cloud(g, x + s * 0.12, y + s * 0.08, s * 0.4);
  }
}

/** The claim card (or a fix-step chip): paper with the claim in pictures. */
export function paintClaim(g: Graphics, id: ClaimId, b: Box, note = false) {
  const { w, h } = b;
  g.clear();
  g.roundRect(-w / 2, -h / 2, w, h, 24)
    .fill(note ? 0xfffbe8 : 0xffffff)
    .stroke({ width: 5, color: note ? swatch.yellow.line : swatch.white.line });
  claimRow(g, id, w - 30, h);
}

/** The hub icon and sticker: a magnifier over a leaf-marked critter. */
export function iconArt(mark: Mark = 'leaf'): Container {
  const c = new Container();
  const critter = critterArt(mark, swatch.peach.fill, 84);
  critter.position.set(-6, 6);
  const g = new Graphics();
  g.moveTo(22, 22).lineTo(46, 46).stroke({ width: 10, color: swatch.brown.line, cap: 'round' });
  g.circle(10, 10, 24).fill({ color: 0xffffff, alpha: 0.35 }).stroke({ width: 7, color: ink });
  c.addChild(critter, g);
  return c;
}
