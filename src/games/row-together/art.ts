import { Container, Graphics, Text } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, grass, ink, shadow, swatch, wood } from '../../art/palette';
import { crab, feather, shell, star } from '../../art/shore';
import { FONT } from '../../ui/text';
import {
  CARD_RATIO,
  LEAF_RADIUS,
  loopLayout,
  NOSE_Y,
  PAD_SIZE,
  SCENE_H,
  SCENE_W,
  TIP_Y,
  type Picture,
  type Side,
} from './logic';

export const START_Y = 600;
export const END_Y = 100;

export function riverArt() {
  const g = new Graphics()
    .roundRect(0, 0, SCENE_W, SCENE_H, 38)
    .fill(swatch.blue.fill)
    .roundRect(22, 16, SCENE_W - 44, SCENE_H - 32, 30)
    .fill({ color: swatch.teal.fill, alpha: 0.25 })
    .roundRect(0, 0, SCENE_W, 50, 26)
    .fill(grass)
    .roundRect(186, START_Y + 10, 228, 70, 28)
    .fill(swatch.orange.light);
  for (const x of [21, SCENE_W - 21]) {
    g.roundRect(x - 15, 42, 30, SCENE_H - 55, 15).fill(swatch.teal.line);
    for (let y = 89; y < SCENE_H - 15; y += 92) {
      g.ellipse(x, y + 4, 27, 17)
        .fill(grass)
        .moveTo(x - 12, y + 3)
        .quadraticCurveTo(x - 16, y - 14, x - 19, y - 25)
        .moveTo(x, y + 5)
        .quadraticCurveTo(x + 3, y - 16, x + 1, y - 33)
        .moveTo(x + 11, y + 4)
        .quadraticCurveTo(x + 17, y - 11, x + 20, y - 20)
        .stroke({ color: swatch.green.line, width: 5, cap: 'round' });
      g.ellipse(x + 1, y - 32, 4, 9).fill(swatch.brown.line);
    }
  }
  return g;
}

export function rippleArt() {
  const g = new Graphics();
  for (const [x, w, y] of [
    [-25, 52, 0],
    [19, 42, 13],
    [-41, 23, 24],
  ]) {
    g.moveTo(x, y)
      .quadraticCurveTo(x + w / 2, y - 10, x + w, y)
      .stroke({ color: swatch.blue.light, width: 3, cap: 'round' });
  }
  return g;
}

export function drawJetty(g: Graphics, wide: boolean) {
  const w = wide ? 500 : 220;
  g.clear()
    .roundRect(-w / 2, END_Y - 28, w, 45, 13)
    .fill({ color: shadow, alpha: 0.2 })
    .roundRect(-w / 2, END_Y - 39, w, 47, 11)
    .fill(wood.light)
    .stroke({ color: wood.line, width: 4 });
  for (let x = -w / 2 + 18; x < w / 2; x += 26)
    g.moveTo(x, END_Y - 34)
      .lineTo(x, END_Y + 3)
      .stroke({ color: wood.fill, width: 3 });
  for (const x of [-w / 2 + 11, w / 2 - 11])
    g.circle(x, END_Y, 10)
      .fill(wood.line)
      .circle(x, END_Y - 3, 7)
      .fill(wood.fill);
}

export function raftArt() {
  const g = new Graphics().ellipse(0, 15, 99, 48).fill({ color: shadow, alpha: 0.17 });
  for (const x of [-66, -22, 22, 66]) {
    g.roundRect(x - 22, -55, 44, 110, 21)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 4 })
      .ellipse(x, 39, 13, 8)
      .fill(wood.light)
      .moveTo(x - 13, -36)
      .quadraticCurveTo(x - 16, -8, x - 12, 16)
      .stroke({ color: wood.light, width: 4, cap: 'round' });
  }
  for (const y of [-27, 22])
    g.moveTo(-82, y).lineTo(82, y).stroke({ color: swatch.orange.light, width: 7, cap: 'round' });
  return g;
}

export function basketArt(open = false) {
  const g = new Graphics();
  if (open) {
    g.roundRect(-21, -35, 43, 25, 7)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 })
      .roundRect(-17, -24, 17, 13, 6)
      .fill(swatch.orange.light)
      .circle(12, -18, 9)
      .fill(swatch.red.fill);
  } else {
    g.moveTo(-17, -15).quadraticCurveTo(0, -48, 17, -15).stroke({ color: wood.line, width: 5, cap: 'round' });
  }
  return g
    .roundRect(-26, -17, 52, 31, 9)
    .fill(wood.light)
    .stroke({ color: wood.line, width: 3 })
    .roundRect(-25, -16, 50, 7, 3)
    .fill(swatch.red.fill)
    .circle(-9, 3, 2)
    .circle(0, 3, 2)
    .circle(9, 3, 2)
    .fill(wood.line);
}

export function oarArt(side: Side) {
  const g = new Graphics()
    .moveTo(0, 0)
    .lineTo(0, 76)
    .stroke({ color: wood.line, width: 11, cap: 'round' })
    .moveTo(-10, 59)
    .lineTo(10, 59)
    .quadraticCurveTo(22, 98, 0, 102)
    .quadraticCurveTo(-22, 98, -10, 59)
    .fill(side === 'left' ? swatch.orange.fill : swatch.teal.fill)
    .stroke({ color: wood.line, width: 4, join: 'round' })
    .moveTo(0, 68)
    .lineTo(0, 91)
    .stroke({ color: cream, width: 3, cap: 'round' });
  return g;
}

export function padArt(side: Side) {
  const c = side === 'left' ? swatch.orange : swatch.teal;
  const r = PAD_SIZE / 2;
  const rim = new Graphics()
    .circle(0, 6, r - 5)
    .fill({ color: shadow, alpha: 0.18 })
    .circle(0, 0, r - 7)
    .fill(c.light)
    .stroke({ color: c.line, width: 5 })
    .circle(0, -2, r - 17)
    .fill(c.fill);
  const oar = oarArt(side);
  oar.position.set(side === 'left' ? -30 : 30, -43);
  oar.rotation = side === 'left' ? -0.63 : 0.63;
  const base = new Container();
  base.addChild(rim, oar);
  return base;
}

export function picture(sticker = false) {
  const root = new Container();
  const art = new Container();
  const water = new Graphics()
    .ellipse(0, -6, 127, 37)
    .fill(swatch.blue.light)
    .moveTo(-94, 5)
    .quadraticCurveTo(-111, 0, -121, 8)
    .stroke({ color: swatch.blue.line, width: 5, cap: 'round' });
  const raft = raftArt();
  raft.y = -37;
  const basket = basketArt(sticker);
  basket.position.set(sticker ? 23 : 0, -45);
  const left = oarArt('left');
  left.position.set(-60, -95);
  left.rotation = 0.8;
  const right = oarArt('right');
  right.position.set(60, -95);
  right.rotation = -0.8;
  art.addChild(water, left, right, raft, basket);
  if (sticker) {
    const friend = new Critter(CRITTERS.bunny);
    friend.alive = false;
    friend.scale.set(0.39);
    friend.position.set(-38, -35);
    art.addChildAt(friend, art.children.length - 1);
  } else {
    art.addChild(new Graphics().circle(0, -35, 3).fill(ink));
  }
  art.scale.set(0.55);
  root.addChild(art);
  return root;
}

/** Level 4: a round lily pad with a notch, inside its ripple boundary (radius `LEAF_RADIUS`, the part the raft's marker must not touch). */
export function lilyArt() {
  const ripple = new Graphics();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ripple.arc(0, 0, LEAF_RADIUS, a, a + 0.17).stroke({ color: swatch.blue.light, width: 5, cap: 'round' });
  }
  const leaf = new Graphics()
    .ellipse(3, 7, 60, 56)
    .fill({ color: shadow, alpha: 0.18 })
    .moveTo(0, 0)
    .arc(0, 0, 58, -Math.PI / 2 + 0.32, -Math.PI / 2 - 0.32 + Math.PI * 2)
    .closePath()
    .fill(swatch.green.fill)
    .stroke({ color: swatch.green.line, width: 4, join: 'round' });
  for (const a of [-0.2, 0.9, 2.0, 3.1, 4.2]) {
    const angle = -Math.PI / 2 + 0.6 + a;
    leaf.moveTo(0, 0).lineTo(Math.cos(angle) * 44, Math.sin(angle) * 44);
  }
  leaf.stroke({ color: swatch.green.line, width: 2.5, cap: 'round', alpha: 0.7 });
  const flower = new Graphics();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    flower
      .ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 9, 6)
      .fill(swatch.pink.light)
      .stroke({ color: swatch.pink.line, width: 2 });
  }
  flower.circle(0, 0, 6).fill(swatch.yellow.fill).stroke({ color: swatch.yellow.line, width: 2 });
  flower.position.set(-18, 14);
  const pad = new Container();
  pad.addChild(leaf, flower);
  const lily = new Container();
  lily.addChild(ripple, pad);
  return { lily, ripple, pad };
}

/** Level 4: the contrasting water marker at the raft's steering centre. */
export function markerArt() {
  return new Graphics()
    .circle(0, 0, 12)
    .fill(swatch.yellow.light)
    .stroke({ color: swatch.yellow.line, width: 4 })
    .circle(0, 0, 4)
    .fill(swatch.yellow.line);
}

/** Level 4: the dock arrow, 100 river units long, pointing up the river. */
export function arrowArt() {
  return new Graphics()
    .circle(0, 4, 62)
    .fill({ color: shadow, alpha: 0.16 })
    .circle(0, 0, 62)
    .fill(swatch.yellow.light)
    .stroke({ color: swatch.yellow.line, width: 5 })
    .poly([0, -50, 38, -6, 15, -6, 15, 50, -15, 50, -15, -6, -38, -6])
    .fill(swatch.orange.fill)
    .stroke({ color: swatch.orange.line, width: 4, join: 'round' });
}

/** Level 4: a dotted route through the open water, from the start dock past the lily pad to the jetty (scene units). */
export function drawOpening(g: Graphics, pad: { x: number; y: number }) {
  g.clear();
  const side = pad.x > 0 ? -1 : 1;
  const cx = SCENE_W / 2;
  const px = cx + pad.x + side * (LEAF_RADIUS + 52);
  const py = START_Y - pad.y;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    // Quadratic through the start dock, beside the pad on the open side, and the jetty.
    const x = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * (2 * px - cx) + t * t * cx;
    const y =
      (1 - t) * (1 - t) * (START_Y - 30) +
      2 * (1 - t) * t * (2 * py - (START_Y + END_Y) / 2) +
      t * t * (END_Y + 40);
    g.circle(x, y, i % 2 ? 6 : 8)
      .fill({ color: cream, alpha: 0.9 })
      .stroke({ color: swatch.blue.line, width: 2 });
  }
}

/** Level 5: one beach picture, about 64 units across, centred on (0, 0). */
export function pictureArt(picture: Picture) {
  const g = new Graphics();
  if (picture === 'star') star(g, 0, 4, 3.6, swatch.orange);
  if (picture === 'shell') shell(g, 0, 27, 2.6);
  if (picture === 'crab') crab(g, -2, 30, 1);
  if (picture === 'feather') feather(g, 2, 6, 1.05);
  if (picture === 'crab') g.scale.set(1.9);
  return g;
}

/** Level 5: a cream picture card with a crayon rim, `size` units across, drawn round (0, 0). */
function card(size: number, rim: { fill: number; line: number }) {
  const h = size * CARD_RATIO;
  return new Graphics()
    .roundRect(-size / 2 + 3, -h / 2 + 5, size, h, 16)
    .fill({ color: shadow, alpha: 0.2 })
    .roundRect(-size / 2, -h / 2, size, h, 16)
    .fill(cream)
    .stroke({ color: rim.line, width: 5 })
    .roundRect(-size / 2 + 8, -h / 2 + 8, size - 16, h - 16, 11)
    .stroke({ color: rim.fill, width: 3, alpha: 0.6 });
}

/**
 * Level 5: a picture on a card on a short post. `size` is the card's width; `post` the post's length below the card.
 * `setPicture` swaps the picture in place.
 */
export function pictureSign(size: number, post: number, rim = swatch.orange) {
  const root = new Container();
  const stand = new Graphics();
  if (post > 0)
    stand
      .roundRect(-6, 0, 12, size * 0.43 + post, 5)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 });
  const face = new Container();
  face.addChild(card(size, rim));
  const holder = new Container();
  holder.scale.set(size / 110);
  face.addChild(holder);
  root.addChild(stand, face);
  return {
    root,
    face,
    setPicture(picture: Picture) {
      for (const child of holder.removeChildren()) child.destroy();
      holder.addChild(pictureArt(picture));
    },
  };
}

/** Level 5: the island's half-width at river distance `y`, drawn 90 inside the wall the raft's centre keeps to. */
export function islandHalf(y: number) {
  return y < NOSE_Y || y > TIP_Y + 20 ? 0 : Math.max(0, Math.min(150, 2 * (y - NOSE_Y)) - 90);
}

/** Level 5: the sandy island that splits the river, from its nose (river y 300) to its tip (y 440), in scene units. */
export function islandArt() {
  const g = new Graphics();
  const cx = SCENE_W / 2;
  const top = START_Y - TIP_Y;
  const nose = START_Y - (NOSE_Y + 45);
  // The beach: a pointed nose facing the start dock, a rounded tip toward the jetties.
  const outline = (grow: number) => {
    g.moveTo(cx, nose + grow)
      .bezierCurveTo(cx + 40 + grow, nose - 14, cx + 60 + grow, nose - 40, cx + 60 + grow, top + 30)
      .bezierCurveTo(cx + 60 + grow, top - 8 - grow, cx - 60 - grow, top - 8 - grow, cx - 60 - grow, top + 30)
      .bezierCurveTo(cx - 60 - grow, nose - 40, cx - 40 - grow, nose - 14, cx, nose + grow)
      .closePath();
  };
  outline(10);
  g.fill({ color: swatch.blue.light, alpha: 0.7 });
  outline(0);
  g.fill(swatch.orange.light).stroke({ color: swatch.orange.line, width: 4, join: 'round' });
  for (const [x, y] of [
    [-22, top + 40],
    [18, top + 22],
    [26, top + 58],
    [-6, top + 70],
  ])
    g.circle(cx + x, y, 2.5).fill({ color: swatch.orange.line, alpha: 0.6 });
  for (const [x, y, lean] of [
    [-30, top + 26, -1],
    [-20, top + 18, 0],
    [32, top + 34, 1],
  ]) {
    g.moveTo(cx + x, y + 6)
      .quadraticCurveTo(cx + x + lean * 4, y - 14, cx + x + lean * 9, y - 30)
      .stroke({ color: swatch.green.line, width: 4, cap: 'round' });
    g.ellipse(cx + x + lean * 9, y - 30, 4, 9).fill(swatch.brown.line);
  }
  return g;
}

/** Level 5: a dotted route from the start dock down one channel to its jetty (scene units). */
export function drawChannel(g: Graphics, side: Side, loopEnd?: { x: number; y: number }) {
  g.clear();
  const sign = side === 'left' ? -1 : 1;
  const cx = SCENE_W / 2;
  const points: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    // A quadratic from the start dock, out round the island at the channel's middle, to the jetty.
    const x =
      (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * (cx + sign * 250) + t * t * (loopEnd?.x ?? cx + sign * 170);
    const y = (1 - t) * (1 - t) * (START_Y - 30) + 2 * (1 - t) * t * 260 + t * t * (loopEnd?.y ?? END_Y + 40);
    points.push([x, y]);
  }
  for (const [i, [x, y]] of points.entries())
    g.circle(x, y, i % 2 ? 6 : 8)
      .fill({ color: cream, alpha: 0.9 })
      .stroke({ color: swatch.blue.line, width: 2 });
}

/** Level 6: numerals 84 units high in the font, at least 40 view units of digit at the smallest scene scale (0.7). */
export const NUMERAL_SIZE = 84;
/** Level 6: an apple dot's radius and pitch, at least 10 view units across with clear gaps at scale 0.7. */
export const APPLE_R = 8;
const APPLE_PITCH = 21;

function numeral(size = NUMERAL_SIZE) {
  const t = new Text({ text: '', style: { fontFamily: FONT, fontSize: size, fontWeight: '700', fill: ink } });
  t.anchor.set(0.5, 0.5);
  return t;
}

/** A paper apple with a crayon outline, round (x, y). */
export function drawApple(g: Graphics, x: number, y: number, r = APPLE_R, alpha = 1) {
  g.circle(x, y + 1, r)
    .fill({ color: swatch.red.fill, alpha })
    .stroke({ color: swatch.red.line, width: 2.5, alpha })
    .moveTo(x, y - r + 2)
    .lineTo(x + 1, y - r - 3)
    .stroke({ color: swatch.brown.line, width: 2.5, cap: 'round', alpha })
    .ellipse(x + 4, y - r - 1, 3.5, 2)
    .fill({ color: swatch.green.fill, alpha });
}

/** `n` apples in rows of five, centred on (x, y). */
export function drawApples(g: Graphics, n: number, x: number, y: number) {
  const rows = Math.ceil(n / 5);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 5);
    const inRow = Math.min(5, n - row * 5);
    const col = i % 5;
    drawApple(g, x + (col - (inRow - 1) / 2) * APPLE_PITCH, y + (row - (rows - 1) / 2) * APPLE_PITCH);
  }
}

/** Level 6: a floating crate of apples, `size` wide: its numeral on the front and its apples as dots in rows of five. */
export function crateArt(size: number) {
  const root = new Container();
  const box = new Graphics();
  const h = size * 1.18;
  box
    .ellipse(0, h / 2 - 2, size * 0.62, 16)
    .fill({ color: swatch.blue.light, alpha: 0.8 })
    .roundRect(-size / 2 + 3, -h / 2 + 6, size, h, 12)
    .fill({ color: shadow, alpha: 0.2 })
    .roundRect(-size / 2, -h / 2, size, h, 12)
    .fill(wood.light)
    .stroke({ color: wood.line, width: 4 });
  for (const y of [-h / 2 + 10, h / 2 - 10])
    box
      .moveTo(-size / 2 + 8, y)
      .lineTo(size / 2 - 8, y)
      .stroke({ color: wood.fill, width: 3 });
  box
    .roundRect(-size / 2 + 10, -h / 2 + 12, size - 20, 66, 10)
    .fill(cream)
    .stroke({ color: wood.fill, width: 2 });
  const apples = new Graphics();
  const label = numeral();
  label.position.set(0, -h / 2 + 46);
  root.addChild(box, apples, label);
  return {
    root,
    set(count: number, left = count) {
      label.text = String(count);
      apples.clear();
      drawApples(apples, left, 0, h / 2 - 34);
    },
  };
}

/** Level 6: the friend's order card, `size` wide: the numeral wanted and one apple. */
export function orderArt(size: number) {
  const root = new Container();
  const face = new Container();
  const h = size * 1.05;
  const g = new Graphics()
    .roundRect(-size / 2 + 3, -h / 2 + 5, size, h, 16)
    .fill({ color: shadow, alpha: 0.2 })
    .roundRect(-size / 2, -h / 2, size, h, 16)
    .fill(cream)
    .stroke({ color: swatch.yellow.line, width: 5 });
  drawApple(g, 0, h / 2 - 20, 11);
  const label = numeral();
  label.position.set(0, -10);
  face.addChild(g, label);
  root.addChild(face);
  return { root, face, set: (n: number) => (label.text = String(n)) };
}

/** Level 6: the raft's load tag, `size` wide: a heap of apples on top and the number aboard. */
export function loadTagArt(size: number) {
  const root = new Container();
  const heap = new Graphics();
  for (const [x, y] of [
    [-24, -42],
    [-8, -46],
    [8, -45],
    [24, -42],
    [-16, -54],
    [0, -57],
    [16, -54],
  ])
    drawApple(heap, x, y, 9);
  const h = size * 0.82;
  const g = new Graphics()
    .roundRect(-size / 2 + 3, -h / 2 + 4, size, h, 14)
    .fill({ color: shadow, alpha: 0.2 })
    .roundRect(-size / 2, -h / 2, size, h, 14)
    .fill(cream)
    .stroke({ color: swatch.blue.line, width: 5 });
  const label = numeral();
  label.position.set(0, 2);
  root.addChild(heap, g, label);
  heap.y = h / 2 - 32;
  return { root, set: (n: number) => (label.text = String(n)) };
}

/**
 * Level 6: the jetty's slot row, one slot per apple wanted in rows of five, drawn left-aligned from (0, 0).
 * `filled` slots hold an apple; `lit` slots glow (help, or blinking empties); `extra` apples wait beside the row.
 */
export function drawSlots(
  g: Graphics,
  want: number,
  filled: number,
  options: { lit?: number; blink?: number; extra?: number; groups?: readonly number[] } = {},
) {
  g.clear();
  const rows = Math.ceil(want / 5);
  const lit = options.lit ?? 0;
  g.roundRect(-14, -14, 5 * APPLE_PITCH + 7, rows * APPLE_PITCH + 7, 10)
    .fill({ color: cream, alpha: 0.95 })
    .stroke({ color: wood.line, width: 3 });
  let group = 0;
  let endOfGroup = filled + (options.groups?.[0] ?? want);
  for (let i = 0; i < want; i++) {
    if (i === endOfGroup) {
      group++;
      endOfGroup += options.groups?.[group] ?? want;
    }
    const x = (i % 5) * APPLE_PITCH;
    const y = Math.floor(i / 5) * APPLE_PITCH;
    const glow = i < lit;
    const grouped = options.groups && i >= filled;
    g.circle(x, y, APPLE_R + 1)
      .fill({ color: glow ? swatch.yellow.light : swatch.orange.light, alpha: glow ? 1 : 0.7 })
      .stroke({
        color: grouped
          ? group % 2
            ? swatch.blue.line
            : swatch.green.line
          : glow
            ? swatch.yellow.line
            : swatch.orange.line,
        width: grouped ? 3.5 : 2,
        alpha: i >= filled && options.blink !== undefined ? options.blink : 0.8,
      });
    if (i < filled) drawApple(g, x, y);
  }
  const extra = options.extra ?? 0;
  for (let i = 0; i < extra; i++)
    drawApple(g, (i % 5) * APPLE_PITCH, rows * APPLE_PITCH + 6 + Math.floor(i / 5) * APPLE_PITCH);
}

/** The card by the willow arch shows the size of one bunch. */
export function loopTreeArt() {
  const root = new Container();
  const g = new Graphics()
    .roundRect(-55, -63, 110, 126, 15)
    .fill(cream)
    .stroke({ color: swatch.green.line, width: 5 });
  g.moveTo(37, -47)
    .bezierCurveTo(22, -56, 19, -32, 33, -32)
    .stroke({ color: swatch.green.line, width: 4, cap: 'round' })
    .moveTo(29, -38)
    .lineTo(35, -32)
    .lineTo(29, -27)
    .stroke({ color: swatch.green.line, width: 4, cap: 'round' });
  const label = numeral();
  label.y = -13;
  const apples = new Graphics();
  root.addChild(g, apples, label);
  return {
    root,
    set(count: number) {
      label.text = String(count);
      apples.clear();
      drawApples(apples, count, 0, 34);
    },
  };
}

function drawWillow(g: Graphics, x: number, y: number, lean: number) {
  g.moveTo(x, y + 20)
    .quadraticCurveTo(x, y - 20, x + lean * 24, y - 34)
    .stroke({ color: wood.line, width: 14, cap: 'round' });
  for (const offset of [-20, 0, 20])
    g.ellipse(x + lean * 23 + offset, y - 24 - (20 - Math.abs(offset)) / 2, 20, 26)
      .fill(swatch.green.fill)
      .stroke({ color: swatch.green.line, width: 3 });
}

function drawArch(g: Graphics, x: number, y: number) {
  g.moveTo(x - 47, y + 18)
    .lineTo(x - 47, y - 2)
    .bezierCurveTo(x - 47, y - 58, x + 47, y - 58, x + 47, y - 2)
    .lineTo(x + 47, y + 18)
    .closePath()
    .fill(swatch.teal.line)
    .stroke({ color: swatch.green.line, width: 9, join: 'round' });
  for (const dx of [-40, 40]) {
    g.ellipse(x + dx, y - 13, 9, 25)
      .fill(swatch.green.fill)
      .ellipse(x + dx, y - 21, 6, 14)
      .fill(swatch.green.light);
  }
}

/** The river disappears behind the bank and reappears at the dock. */
export function drawLoopBank(g: Graphics, layout: ReturnType<typeof loopLayout>, bunch: number) {
  const { upper, lower, bankX } = layout;
  const sign = Math.sign(bankX - SCENE_W / 2);
  const edge = sign > 0 ? SCENE_W : 0;
  g.clear()
    .roundRect(
      Math.min(edge, upper.x - sign * 124),
      upper.y - 5,
      Math.abs(edge - upper.x + sign * 124),
      42,
      20,
    )
    .fill(swatch.orange.light)
    .stroke({ color: swatch.orange.line, width: 4 })
    .roundRect(bankX - 22, upper.y + 21, 44, lower.y - upper.y - 6, 22)
    .fill({ color: swatch.green.light, alpha: 0.82 });
  const treeX = upper.x - sign * 87;
  for (const y of [upper.y + 88, upper.y + 184, upper.y + 285]) drawWillow(g, bankX + sign * 8, y, -sign);
  drawWillow(g, treeX, upper.y + 30, -sign);
  drawApples(g, bunch, treeX - sign * 20, upper.y + 2);
  drawArch(g, upper.x, upper.y);
  drawArch(g, lower.x, lower.y);
}

export function drawLoopCurrent(
  g: Graphics,
  { upper, lower, bankX }: ReturnType<typeof loopLayout>,
  ride: number,
) {
  g.clear();
  for (let i = 0; i < 8; i++) {
    const y = upper.y + 46 + (lower.y - upper.y - 80) * (i / 7);
    const lit = ride >= 0.82 + i * 0.12;
    g.moveTo(bankX - 9, y - 5)
      .lineTo(bankX, y + 4)
      .lineTo(bankX + 9, y - 5)
      .stroke({ color: lit ? cream : swatch.teal.line, alpha: lit ? 1 : 0.55, width: 5, cap: 'round' });
  }
}
