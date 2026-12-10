import { Container, Graphics } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import type { FriendId, LandmarkId, WishId } from './logic';

const stroke = (color: number, width = 5) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});
const STONE = { fill: 0xc9c9d4, line: 0x8c8c9c };
const WATER = { fill: 0x9fd4fb, line: swatch.blue.line };
const PATH = 0xfff7d6;
const FOOTPRINT = swatch.brown.fill;

interface Pt {
  x: number;
  y: number;
}

/** Dots along a polyline: the dotted path that shows where the walker will go. */
export function dotted(g: Graphics, pts: Pt[], color = PATH, r = 6) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 20));
    for (let k = 0; k < n; k++)
      g.circle(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, r)
        .fill(color)
        .stroke(stroke(swatch.green.line, 2));
  }
}

/** Points along a curve from `a` through `c` to `b`. */
function curve(a: Pt, c: Pt, b: Pt, n = 10): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return {
      x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
      y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
    };
  });
}

const stone = (g: Graphics, x: number, y: number, w = 40, h = 24) =>
  g
    .ellipse(x, y, w / 2, h / 2)
    .fill(STONE.fill)
    .stroke(stroke(STONE.line, 3));

function brook(g: Graphics) {
  g.roundRect(-130, -34, 260, 68, 18).fill(WATER.fill).stroke(stroke(WATER.line));
  for (let i = 0; i < 4; i++)
    g.moveTo(-100 + i * 60, -8 + (i % 2) * 14)
      .quadraticCurveTo(-85 + i * 60, -18 + (i % 2) * 14, -70 + i * 60, -8 + (i % 2) * 14)
      .stroke(stroke(0xffffff, 3));
}

function reeds(g: Graphics, gap: boolean) {
  const xs = gap ? [-60, -44, -28, 28, 44, 60] : [-50, -30, -10, 10, 30, 50];
  for (const x of xs) {
    g.moveTo(x, 60)
      .quadraticCurveTo(x + (x < 0 ? -8 : 8), 0, x + (x < 0 ? -4 : 4), -62)
      .stroke(stroke(swatch.green.line, 6));
    g.ellipse(x + (x < 0 ? -4 : 4), -66, 6, 14)
      .fill(swatch.brown.fill)
      .stroke(stroke(swatch.brown.line, 2));
  }
}

function logOnRocks(g: Graphics) {
  stone(g, -70, 38, 50, 50);
  stone(g, 70, 38, 50, 50);
  g.roundRect(-110, -34, 220, 54, 24).fill(wood.fill).stroke(stroke(wood.line));
  g.circle(-100, -7, 18).fill(wood.light).stroke(stroke(wood.line, 3));
  g.circle(-100, -7, 7).stroke(stroke(wood.line, 2));
}

function boulder(g: Graphics) {
  g.ellipse(0, 6, 78, 66).fill(STONE.fill).stroke(stroke(STONE.line));
  g.ellipse(-26, -14, 22, 14).fill(0xe3e3ea);
  g.ellipse(34, 30, 20, 12).fill(swatch.green.fill);
}

function puddle(g: Graphics) {
  g.ellipse(0, 0, 118, 62).fill(WATER.fill).stroke(stroke(WATER.line));
  g.ellipse(-20, -12, 34, 10).fill({ color: 0xffffff, alpha: 0.5 });
}

/** One way past a landmark, drawn inside about 260 × 220 units centred on (0, 0): the landmark and its dotted path. */
export function wayPicture(key: string, prints = false): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  // `prints`: the way has been walked, so its dots are footprints (the map's tiles).
  const walk = (pts: Pt[]) => (prints ? dotted(g, pts, FOOTPRINT, 8) : dotted(g, pts));
  switch (key) {
    case 'brook.over': {
      brook(g);
      g.moveTo(-52, 36)
        .quadraticCurveTo(0, -64, 52, 36)
        .lineTo(52, 50)
        .lineTo(-52, 50)
        .closePath()
        .fill(wood.fill)
        .stroke(stroke(wood.line));
      for (const x of [-30, 0, 30])
        g.moveTo(x, -16 + Math.abs(x) * 0.5)
          .lineTo(x, 36)
          .stroke(stroke(wood.line, 3));
      walk([{ x: 0, y: 100 }, ...curve({ x: 0, y: 70 }, { x: 0, y: -70 }, { x: 0, y: -100 }, 8)]);
      break;
    }
    case 'brook.across': {
      brook(g);
      stone(g, -36, 24, 48, 26);
      stone(g, 16, 0, 48, 26);
      stone(g, -26, -22, 48, 26);
      walk([
        { x: 0, y: 100 },
        { x: -36, y: 60 },
        { x: -36, y: 24 },
        { x: 16, y: 0 },
        { x: -26, y: -22 },
        { x: -10, y: -64 },
        { x: 0, y: -100 },
      ]);
      break;
    }
    case 'reeds.through': {
      reeds(g, true);
      walk([
        { x: 0, y: 100 },
        { x: 0, y: 66 },
        { x: 0, y: 30 },
        { x: 0, y: -10 },
        { x: 0, y: -50 },
        { x: 0, y: -100 },
      ]);
      break;
    }
    case 'reeds.around': {
      reeds(g, false);
      walk([{ x: 0, y: 100 }, ...curve({ x: 0, y: 80 }, { x: 118, y: 0 }, { x: 0, y: -100 }, 10)]);
      break;
    }
    case 'log.under': {
      logOnRocks(g);
      walk([
        { x: 0, y: 100 },
        { x: 0, y: 70 },
        { x: 0, y: 40 },
        { x: 0, y: 20 },
        { x: 0, y: -60 },
        { x: 0, y: -100 },
      ]);
      g.rect(-24, 0, 48, 0);
      break;
    }
    case 'log.over': {
      logOnRocks(g);
      g.roundRect(-18, -52, 36, 22, 6).fill(wood.light).stroke(stroke(wood.line, 3));
      walk([{ x: 0, y: 100 }, ...curve({ x: 0, y: 70 }, { x: 0, y: -80 }, { x: 0, y: -100 }, 8)]);
      break;
    }
    case 'boulder.around': {
      boulder(g);
      walk([{ x: 0, y: 100 }, ...curve({ x: 0, y: 84 }, { x: -118, y: 0 }, { x: 0, y: -100 }, 10)]);
      break;
    }
    case 'boulder.over': {
      boulder(g);
      for (const [x, y] of [
        [-14, 52],
        [10, 20],
        [-6, -12],
        [8, -40],
      ])
        g.roundRect(x - 14, y - 6, 28, 12, 5)
          .fill(0xe3e3ea)
          .stroke(stroke(STONE.line, 2));
      walk([
        { x: 0, y: 100 },
        { x: 0, y: 70 },
        { x: 0, y: 40 },
        { x: 0, y: 8 },
        { x: 0, y: -28 },
        { x: 0, y: -60 },
        { x: 0, y: -100 },
      ]);
      break;
    }
    case 'puddle.across': {
      puddle(g);
      stone(g, -18, 20, 46, 24);
      stone(g, 24, -14, 46, 24);
      walk([
        { x: 0, y: 100 },
        { x: -10, y: 56 },
        { x: -18, y: 20 },
        { x: 24, y: -14 },
        { x: 10, y: -60 },
        { x: 0, y: -100 },
      ]);
      break;
    }
    default: {
      puddle(g);
      walk([{ x: 0, y: 100 }, ...curve({ x: 0, y: 84 }, { x: 150, y: 0 }, { x: 0, y: -100 }, 10)]);
    }
  }
  return c;
}

/** The friend, as a badge picture that speaks the request. */
export function friendBadge(friend: FriendId, size: number, wish?: WishId): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, 24)
      .fill(0xffffff)
      .stroke(stroke(swatch.orange.line, 5)),
  );
  const pet = new Critter(CRITTERS[friend]);
  pet.alive = false;
  pet.scale.set((size * 0.78) / 250);
  pet.position.set(0, size * 0.42);
  c.addChild(pet);
  if (wish) {
    // Level 8: the friend holds the wish's picture in the badge's top corner.
    const prop = wishProp(wish);
    prop.scale.set(size / 260);
    prop.position.set(size * 0.3, -size * 0.18);
    c.addChild(prop);
  }
  return c;
}

/**
 * Level 8's wish as a small paper prop, about 120 high with its handle or string at the bottom: a little umbrella (stay
 * dry) or a tall kite on a short string (don't get it stuck).
 */
export function wishProp(wish: WishId): Graphics {
  const g = new Graphics();
  if (wish === 'dry') {
    g.moveTo(0, -30).lineTo(0, 46).arc(-10, 46, 10, 0, Math.PI).stroke(stroke(swatch.brown.line, 6));
    g.moveTo(-52, -20)
      .quadraticCurveTo(0, -78, 52, -20)
      .quadraticCurveTo(39, -30, 26, -20)
      .quadraticCurveTo(13, -30, 0, -20)
      .quadraticCurveTo(-13, -30, -26, -20)
      .quadraticCurveTo(-39, -30, -52, -20)
      .closePath()
      .fill(swatch.blue.fill)
      .stroke(stroke(swatch.blue.line, 4));
    g.moveTo(0, -60).lineTo(0, -20).stroke(stroke(swatch.blue.line, 3));
    return g;
  }
  g.moveTo(0, -70)
    .lineTo(30, -20)
    .lineTo(0, 20)
    .lineTo(-30, -20)
    .closePath()
    .fill(swatch.red.fill)
    .stroke(stroke(swatch.red.line, 4));
  g.moveTo(0, -70).lineTo(0, 20).moveTo(-30, -20).lineTo(30, -20).stroke(stroke(swatch.red.line, 2));
  g.moveTo(0, 20)
    .quadraticCurveTo(14, 34, 0, 46)
    .quadraticCurveTo(-14, 58, 0, 66)
    .stroke(stroke(swatch.brown.line, 3));
  for (const [x, y] of [
    [10, 34],
    [-10, 54],
  ])
    g.circle(x, y, 5).fill(swatch.yellow.fill).stroke(stroke(swatch.yellow.line, 2));
  return g;
}

/** The picnic blanket where the walk ends. */
export function blanket(w = 300): Graphics {
  const g = new Graphics()
    .roundRect(-w / 2, -26, w, 52, 10)
    .fill(swatch.red.light)
    .stroke(stroke(swatch.red.fill, 4));
  for (let i = -3; i <= 3; i++) g.rect(i * (w / 8) - 10, -26, 20, 52).fill({ color: 0xffffff, alpha: 0.7 });
  return g;
}

/** A small trail across the top: home, the stops and the picnic. `lit` is the stop in front of her. */
export function drawTrail(g: Graphics, w: number, stops: number, lit: number) {
  g.clear();
  const n = stops + 2;
  g.moveTo(10, 20)
    .lineTo(w - 10, 20)
    .stroke(stroke(swatch.green.line, 4));
  for (let i = 0; i < n; i++) {
    const x = 10 + (i * (w - 20)) / (n - 1);
    const on = i === lit + 1;
    g.circle(x, 20, on ? 15 : 10)
      .fill(on ? swatch.yellow.fill : i <= lit ? swatch.green.fill : 0xffffff)
      .stroke(stroke(swatch.green.line, 3));
  }
}

const LANDMARK_ICON: Record<LandmarkId, string> = {
  brook: 'brook.over',
  reeds: 'reeds.through',
  log: 'log.over',
  boulder: 'boulder.over',
  puddle: 'puddle.across',
};

/** A seeded sticker: one landmark with a tiny blanket behind it. */
export function walkSticker(landmark: LandmarkId): Container {
  const c = new Container();
  const b = blanket(240);
  b.position.set(0, 60);
  const pic = wayPicture(LANDMARK_ICON[landmark]);
  pic.scale.set(0.8);
  c.addChild(b, pic);
  return c;
}

/**
 * A landmark on the map: both of its ways side by side (`first` on the left, as on the stop screen), the chosen one
 * (`taken`) on a lit half, with footprints when `walked` matches it. Centred on (0, 0).
 */
export function mapTile(
  landmark: LandmarkId,
  ways: readonly [string, string],
  taken: 0 | 1 | null,
  w: number,
  h: number,
  walked: 0 | 1 | null = taken,
): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 24)
    .fill(0xe9f7da)
    .stroke(stroke(swatch.green.line, 5));
  c.addChild(g);
  const half = w / 2 - 8;
  ways.forEach((key, i) => {
    const x = (i === 0 ? -1 : 1) * (w / 4 - 2);
    if (taken === i)
      g.roundRect(x - half / 2, -h / 2 + 8, half, h - 16, 16).fill({
        color: swatch.yellow.light,
        alpha: 0.9,
      });
    const pic = wayPicture(key, walked === i);
    pic.scale.set(Math.min(half / 250, (h - 20) / 220));
    pic.position.set(x, 0);
    c.addChild(pic);
  });
  g.moveTo(0, -h / 2 + 16)
    .lineTo(0, h / 2 - 16)
    .stroke(stroke(swatch.green.line, 2));
  c.label = landmark;
  return c;
}

/** The companion's little door in a grassy mound: home on the map. Centred on (0, 0), about 120 x 130. */
export function homeDoor(): Graphics {
  return new Graphics()
    .ellipse(0, 20, 60, 44)
    .fill(swatch.green.fill)
    .stroke(stroke(swatch.green.line, 4))
    .roundRect(-22, -6, 44, 62, 20)
    .fill(wood.fill)
    .stroke(stroke(wood.line, 4))
    .circle(10, 28, 4)
    .fill(swatch.yellow.fill)
    .moveTo(-30, -44)
    .lineTo(0, -66)
    .lineTo(30, -44)
    .stroke(stroke(swatch.red.fill, 6));
}

// ---- Trails (level 5) ---------------------------------------------------------------------------------------------------

export type TrailMark = 'dot' | 'dash' | 'triangle';
export interface TrailStyle {
  fill: number;
  line: number;
  mark: TrailMark;
}
/** Each trail has its own colour and its own mark, so colour is never the only difference. */
export const TRAIL_STYLES: readonly TrailStyle[] = [
  { ...swatch.red, mark: 'dot' },
  { ...swatch.blue, mark: 'dash' },
  { ...swatch.yellow, mark: 'triangle' },
];
/** A walked trail's footprints keep its mark, in the footprint colour. */
export const footprintStyle = (s: TrailStyle): TrailStyle => ({
  fill: FOOTPRINT,
  line: swatch.brown.line,
  mark: s.mark,
});

/** One of a trail's marks at (x, y), pointing along (ux, uy). */
function trailMark(g: Graphics, s: TrailStyle, x: number, y: number, ux: number, uy: number, size: number) {
  const px = -uy;
  const py = ux;
  if (s.mark === 'dot') g.circle(x, y, size);
  else if (s.mark === 'dash') {
    const a = size * 1.5;
    const b = size * 0.6;
    g.poly([
      x - ux * a - px * b,
      y - uy * a - py * b,
      x + ux * a - px * b,
      y + uy * a - py * b,
      x + ux * a + px * b,
      y + uy * a + py * b,
      x - ux * a + px * b,
      y - uy * a + py * b,
    ]);
  } else {
    const a = size * 1.3;
    g.poly([
      x + ux * a,
      y + uy * a,
      x - ux * a - px * a,
      y - uy * a - py * a,
      x - ux * a + px * a,
      y - uy * a + py * a,
    ]);
  }
  g.fill(s.fill).stroke(stroke(s.line, 2.5));
}

/** A ribbon: a pale band from `a` to `b` with the trail's marks along it. */
export function ribbon(g: Graphics, s: TrailStyle, a: Pt, b: Pt, size = 8, gap = 26) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d < 1) return;
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  g.moveTo(a.x, a.y)
    .lineTo(b.x, b.y)
    .stroke({ width: size * 2 + 8, color: 0xffffff, alpha: 0.75, cap: 'round' });
  const n = Math.max(1, Math.floor(d / gap));
  for (let k = 0; k <= n; k++) {
    const t = n === 0 ? 0.5 : k / n;
    trailMark(g, s, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, ux, uy, size);
  }
}

/** A trail's flag: its colour on the pennant and its mark, three times, underneath. Centred on (0, 0). */
export function trailFlag(s: TrailStyle, w: number, h: number): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(0xffffff)
    .stroke(stroke(s.line, 5));
  // The pole and the pennant.
  g.moveTo(-w / 2 + 34, -h / 2 + 14)
    .lineTo(-w / 2 + 34, h / 2 - 40)
    .stroke(stroke(wood.line, 6));
  g.poly([-w / 2 + 34, -h / 2 + 16, w / 2 - 22, -h / 2 + 36, -w / 2 + 34, -h / 2 + 58])
    .fill(s.fill)
    .stroke(stroke(s.line, 4));
  for (let i = -1; i <= 1; i++) trailMark(g, s, i * 36, h / 2 - 22, 1, 0, 9);
  c.addChild(g);
  return c;
}

/** The small mark a trail keeps where it turned back: a ring in its colour with a turn-around arrow. */
export function turnedMark(g: Graphics, s: TrailStyle, x: number, y: number) {
  g.circle(x, y, 17).fill(0xffffff).stroke(stroke(s.line, 4));
  g.moveTo(x - 6, y + 8)
    .lineTo(x - 6, y - 2)
    .quadraticCurveTo(x - 6, y - 9, x + 1, y - 9)
    .quadraticCurveTo(x + 8, y - 9, x + 8, y - 2)
    .lineTo(x + 8, y + 4)
    .stroke(stroke(s.line, 3.5));
  g.poly([x + 2, y + 2, x + 14, y + 2, x + 8, y + 10]).fill(s.line);
}
