/** Mystery Grid's drawing: places, times, the missing things, items, hats and plain cards. */
import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { blanketArt, bushArt, treeArt } from '../../art/picnic';
import { prop } from '../../art/props';
import { drawFarBarn } from '../../art/scenery';
import { HATS, isTime, TIMES, type Item, type Spot, type Thing } from './logic';
import { pieArt } from './common';

/** A grid square's side, and a plain card's default size. */
export const SQ = 100;

/** A pond: a blue oval with reeds. */
export function pondArt(): Graphics {
  const g = new Graphics();
  for (const [x, h] of [
    [-30, 46],
    [-20, 58],
    [26, 50],
  ]) {
    g.moveTo(x, -18)
      .lineTo(x + 3, -18 - h)
      .stroke({ width: 5, color: swatch.green.line, cap: 'round' });
    g.roundRect(x - 2, -18 - h, 9, 22, 4).fill(swatch.brown.fill);
  }
  g.ellipse(0, 0, 44, 20).fill(swatch.blue.fill).stroke({ width: 5, color: swatch.blue.line });
  g.ellipse(-10, -5, 16, 5).fill({ color: 0xffffff, alpha: 0.5 });
  return g;
}

/** A column's picture: a place, or (level 10) a time of day as level 8 draws it, by TIMES' own index. */
export function placeArt(p: Spot): Container {
  const c = new Container();
  if (isTime(p)) {
    c.addChild(timeArt(TIMES.indexOf(p)));
  } else if (p === 'pond') {
    const g = pondArt();
    g.position.set(0, 26);
    c.addChild(g);
  } else if (p === 'tree') {
    const g = treeArt(52, 34);
    g.scale.set(0.82);
    g.position.set(0, 42);
    c.addChild(g);
  } else if (p === 'bush') {
    const g = bushArt(84);
    g.position.set(0, 30);
    c.addChild(g);
  } else if (p === 'barn') {
    const g = new Graphics();
    drawFarBarn(g, 0, 36, 64);
    c.addChild(g);
  } else {
    const g = blanketArt('checks', 76, 44);
    g.position.set(0, 8);
    c.addChild(g);
  }
  return c;
}

/** Level 8's time row: a small hill with the sun climbing from dawn to noon and setting by evening. */
export function timeArt(t: number): Graphics {
  const g = new Graphics();
  const a = Math.PI * (1 - t / (TIMES.length - 1));
  const low = t === 0 || t === TIMES.length - 1;
  g.circle(Math.cos(a) * 34, 18 - Math.sin(a) * 38, 14)
    .fill(low ? swatch.orange.fill : swatch.yellow.fill)
    .stroke({ width: 4, color: low ? swatch.orange.line : swatch.yellow.line });
  g.ellipse(0, 26, 46, 14).fill(swatch.green.fill);
  return g;
}

/** The missing ball (levels 3–4): a striped circle. */
export function ballArt(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 30).fill(swatch.white.fill);
  g.moveTo(-30, 0)
    .arc(0, 0, 30, Math.PI, Math.PI * 1.5)
    .lineTo(0, 0)
    .closePath()
    .fill(swatch.red.fill);
  g.moveTo(30, 0)
    .arc(0, 0, 30, 0, Math.PI * 0.5)
    .lineTo(0, 0)
    .closePath()
    .fill(swatch.blue.fill);
  g.circle(0, 0, 30).stroke({ width: 5, color: ink });
  g.ellipse(-11, -14, 9, 5).fill({ color: 0xffffff, alpha: 0.7 });
  return g;
}

/** The missing kite (level 5): a diamond with a cross-spar and a bowed tail. */
export function kiteArt(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 26).bezierCurveTo(-14, 40, 14, 46, 0, 60).stroke({ width: 4, color: ink, cap: 'round' });
  for (const [x, y] of [
    [-4, 40],
    [4, 52],
  ])
    g.poly([x - 7, y - 5, x + 7, y + 5, x + 7, y - 5, x - 7, y + 5]).fill(swatch.red.fill);
  g.poly([0, -34, 24, -4, 0, 26, -24, -4])
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.orange.line, join: 'round' });
  g.poly([0, -34, 24, -4, 0, -4]).fill(swatch.orange.fill);
  g.poly([0, 26, -24, -4, 0, -4]).fill(swatch.orange.fill);
  g.moveTo(0, -34)
    .lineTo(0, 26)
    .moveTo(-24, -4)
    .lineTo(24, -4)
    .stroke({ width: 3, color: swatch.orange.line });
  return g;
}

/** The missing picnic basket (level 7): a woven tub with a handle. */
export function basketArt(): Graphics {
  const g = new Graphics();
  g.moveTo(-30, -6)
    .bezierCurveTo(-30, -52, 30, -52, 30, -6)
    .stroke({ width: 7, color: swatch.brown.line, cap: 'round' });
  g.roundRect(-40, -8, 80, 38, 10).fill(swatch.yellow.fill).stroke({ width: 5, color: swatch.brown.line });
  for (const y of [4, 17]) g.moveTo(-36, y).lineTo(36, y).stroke({ width: 3, color: swatch.orange.line });
  for (const x of [-20, 0, 20]) g.moveTo(x, -6).lineTo(x, 28).stroke({ width: 3, color: swatch.orange.line });
  return g;
}

export const thingArt = (t: Thing) =>
  t === 'ball' ? ballArt() : t === 'kite' ? kiteArt() : t === 'basket' ? basketArt() : pieArt();

export const ITEM_COLOR = {
  apple: 'red',
  balloon: 'blue',
  flower: 'purple',
  orange: 'orange',
  lemon: 'yellow',
  pear: 'green',
} as const;

/** Level 5's items and level 7's snacks, from `prop()`, about 60 across. */
export function itemArt(i: Item): Container {
  if (isTime(i)) {
    const t = new Container();
    t.addChild(timeArt(TIMES.indexOf(i)));
    return t;
  }
  const c = prop(i, ITEM_COLOR[i]);
  c.scale.set(i === 'balloon' ? 0.56 : 0.62);
  return c;
}

export const HAT_COLOR = {
  red: swatch.red,
  blue: swatch.blue,
  yellow: swatch.yellow,
  green: swatch.green,
  purple: swatch.purple,
} as const;
export const HAT_NAME = {
  red: 'red striped',
  blue: 'blue spotty',
  yellow: 'yellow starry',
  green: 'green zigzag',
  purple: 'purple checked',
} as const;

/**
 * Level 4's hat, in critter body coordinates (as `strawHat` sits): a brimmed dome in the hat's colour with its own pattern in
 * white, so stripes, spots, stars and (level 6) a zigzag tell the hats apart without the colour.
 */
export function hatArt(h: number): Graphics {
  const { color, pattern } = HATS[h];
  const sw = HAT_COLOR[color];
  const g = new Graphics();
  g.moveTo(-62, -238)
    .bezierCurveTo(-62, -316, 62, -316, 62, -238)
    .closePath()
    .fill(sw.fill)
    .stroke({ width: 6, color: sw.line });
  if (pattern === 'stripes')
    for (const x of [-34, 0, 34])
      g.roundRect(x - 7, -286 + Math.abs(x) * 0.5, 14, 44 - Math.abs(x) * 0.5, 6).fill(0xffffff);
  else if (pattern === 'spots')
    for (const [x, y] of [
      [-30, -254],
      [0, -282],
      [30, -254],
    ])
      g.circle(x, y, 13).fill(0xffffff);
  else if (pattern === 'stars')
    for (const [x, y] of [
      [-32, -258],
      [0, -280],
      [32, -258],
    ])
      g.star(x, y, 5, 18, 8).fill(0xffffff);
  else if (pattern === 'checks')
    for (const [x, y] of [
      [-36, -262],
      [-12, -284],
      [12, -262],
      [36, -284],
      [-12, -244],
      [36, -244],
    ])
      g.rect(x - 9, y - 9, 18, 18).fill(0xffffff);
  else
    g.moveTo(-48, -256)
      .lineTo(-30, -280)
      .lineTo(-12, -256)
      .lineTo(6, -280)
      .lineTo(24, -256)
      .lineTo(42, -280)
      .stroke({ width: 10, color: 0xffffff, cap: 'round', join: 'round' });
  g.ellipse(0, -236, 104, 20).fill(sw.fill).stroke({ width: 6, color: sw.line });
  return g;
}

export function card(color: { fill: number; line: number }, w = SQ, h = SQ, r = 18): Graphics {
  return new Graphics().roundRect(0, 0, w, h, r).fill(color.fill).stroke({ width: 4, color: color.line });
}
