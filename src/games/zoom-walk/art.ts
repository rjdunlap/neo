import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { swimmerArt } from '../puddle-lens/art';
import type { Bucket, Thing } from './logic';

/** Every thing is drawn with its model length 100 units long, standing on (0, 0) with its left edge at x = 0. */
export const UNIT = 100;

const ANT = 0x4a3530,
  ANT_LINE = 0x2e1f1b,
  LEAF = 0x8fcf6a,
  LEAF_LINE = 0x5a9a3c,
  SKIN = 0xf1c6a0,
  SKIN_LINE = 0xc9926a,
  WHALE = 0x6f93c9,
  WHALE_LINE = 0x46699c,
  WHALE_BELLY = 0xb9cde6,
  ROCK = 0x9a8fb4,
  ROCK_LINE = 0x6b6189,
  SNOW = 0xf6f7fb,
  MOON = 0xd8d6d0,
  MOON_LINE = 0x9c9a92,
  SEA = 0x4f8fe0,
  SEA_LINE = 0x2f64b0,
  LAND = 0x7cc464,
  SUN = 0xffd54a,
  SUN_LINE = 0xe39a1e;

export const SPACE = 0x23264a;
export const SPACE_GROUND = 0x3a3d66;

/** Levels 6–7's small stops: faceless, soft and round-edged, never a "germ" look. */
function tiny(g: Graphics) {
  // A short rounded rod, 100 long and 40 tall, with a paler middle.
  g.roundRect(0, -40, 100, 40, 20).fill(0x9fd8c8).stroke({ width: 4, color: 0x4f9a88 });
  g.roundRect(22, -28, 56, 16, 8).fill({ color: 0xd6f1e8, alpha: 0.8 });
}

function cell(g: Graphics) {
  // A red disc seen face on, with a paler dimple in the middle.
  g.circle(50, -50, 50).fill(0xe0605a).stroke({ width: 4, color: 0xa63a38 });
  g.circle(50, -50, 24).fill({ color: 0xf2a49a, alpha: 0.85 });
}

/** The pond swimmer, drawn as Puddle Lens draws it (a bean with a fringe of hairs), 100 long and 48 tall. */
function swimmer(_g: Graphics, c: Container) {
  const art = swimmerArt('bean', 92, true);
  art.position.set(50, -24);
  c.addChild(art);
}

function ant(g: Graphics) {
  // On a leaf: the leaf lies under her body along the ground.
  g.ellipse(50, -6, 58, 10).fill(LEAF).stroke({ width: 3, color: LEAF_LINE });
  for (const x of [26, 44, 62]) {
    g.moveTo(x, -26)
      .lineTo(x - 8, -8)
      .stroke({ width: 3, color: ANT_LINE, cap: 'round' });
    g.moveTo(x, -26)
      .lineTo(x + 8, -8)
      .stroke({ width: 3, color: ANT_LINE, cap: 'round' });
  }
  g.ellipse(22, -28, 20, 15).fill(ANT).stroke({ width: 3, color: ANT_LINE });
  g.ellipse(50, -30, 12, 10).fill(ANT).stroke({ width: 3, color: ANT_LINE });
  g.ellipse(78, -34, 15, 13).fill(ANT).stroke({ width: 3, color: ANT_LINE });
  g.moveTo(86, -44).quadraticCurveTo(94, -60, 100, -50).stroke({ width: 3, color: ANT_LINE, cap: 'round' });
  g.circle(84, -37, 3).fill(cream);
}

function grownup(g: Graphics) {
  // 36 wide, 100 tall.
  g.roundRect(9, -46, 8, 46, 4).fill(swatch.blue.line).stroke({ width: 2, color: 0x24508a });
  g.roundRect(19, -46, 8, 46, 4).fill(swatch.blue.line).stroke({ width: 2, color: 0x24508a });
  g.roundRect(5, -80, 26, 38, 10).fill(swatch.orange.fill).stroke({ width: 3, color: swatch.orange.line });
  g.roundRect(0, -78, 6, 30, 3).fill(SKIN).stroke({ width: 2, color: SKIN_LINE });
  g.roundRect(30, -78, 6, 30, 3).fill(SKIN).stroke({ width: 2, color: SKIN_LINE });
  g.circle(18, -89, 11).fill(SKIN).stroke({ width: 3, color: SKIN_LINE });
  g.circle(14, -90, 1.6).fill(ink);
  g.circle(22, -90, 1.6).fill(ink);
}

function whale(g: Graphics) {
  // 100 long, 30 tall.
  g.moveTo(2, -16)
    .quadraticCurveTo(4, -30, 30, -29)
    .lineTo(82, -20)
    .quadraticCurveTo(90, -18, 92, -12)
    .lineTo(100, -24)
    .lineTo(98, -2)
    .lineTo(90, -8)
    .quadraticCurveTo(70, 0, 30, 0)
    .quadraticCurveTo(0, 0, 2, -16)
    .closePath()
    .fill(WHALE)
    .stroke({ width: 3, color: WHALE_LINE });
  g.ellipse(34, -5, 26, 4).fill(WHALE_BELLY);
  g.circle(16, -17, 2).fill(ink);
}

function mountain(g: Graphics) {
  // 130 wide, 100 tall.
  g.moveTo(0, 0)
    .lineTo(52, -88)
    .lineTo(62, -100)
    .lineTo(74, -86)
    .lineTo(130, 0)
    .closePath()
    .fill(ROCK)
    .stroke({ width: 3, color: ROCK_LINE });
  g.moveTo(44, -74)
    .lineTo(62, -100)
    .lineTo(83, -72)
    .lineTo(72, -78)
    .lineTo(64, -70)
    .lineTo(54, -78)
    .closePath()
    .fill(SNOW)
    .stroke({ width: 2, color: 0xb9bfd6 });
}

function moon(g: Graphics) {
  g.circle(50, -50, 50).fill(MOON).stroke({ width: 3, color: MOON_LINE });
  for (const [x, y, r] of [
    [34, -64, 10],
    [64, -38, 13],
    [58, -72, 6],
    [30, -32, 6],
  ])
    g.circle(x, y, r).fill(0xc0beb6);
}

function earth(g: Graphics) {
  g.circle(50, -50, 50).fill(SEA).stroke({ width: 3, color: SEA_LINE });
  g.ellipse(34, -66, 18, 13).fill(LAND);
  g.ellipse(64, -34, 20, 15).fill(LAND);
  g.ellipse(70, -74, 9, 6).fill(LAND);
}

function sun(g: Graphics) {
  g.circle(50, -50, 50).fill(SUN).stroke({ width: 3, color: SUN_LINE });
  g.circle(50, -50, 36).fill({ color: 0xffe98a, alpha: 0.5 });
}

// Past the Sun (levels 4–5) the small parts are drawn far too big so she can see them: the planets as dots on their
// rings, the stars as dots in the swirl, the galaxies as tiny swirls. The outer size of each stays on the true scale.

const STAR = 0xfff3c0,
  RING = 0x8f95c8,
  DEEP = 0x15183a,
  DEEP_LINE = 0x5b5f9a;

/** A tiny rough-but-repeatable spread of numbers in [0, 1). */
const spread = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

function paths(g: Graphics) {
  // Eight thin rings round a sun dot, a planet dot on each.
  const radii = [9, 13, 17, 22, 29, 36, 43, 50];
  for (const r of radii) g.circle(50, -50, r).stroke({ width: 1.2, color: RING, alpha: 0.85 });
  g.circle(50, -50, 4.5).fill(SUN).stroke({ width: 1, color: SUN_LINE });
  const colors = [MOON, 0xf2c98a, SEA, 0xd9734a, 0xe0b27a, 0xe8d39a, 0x9fe0e8, 0x6f93f0];
  radii.forEach((r, i) => {
    const a = i * 2.39 + 0.6;
    g.circle(50 + r * Math.cos(a), -50 + r * Math.sin(a), i < 4 ? 1.8 : 2.8)
      .fill(colors[i])
      .stroke({ width: 0.6, color: ink, alpha: 0.6 });
  });
}

function galaxy(g: Graphics) {
  // A two-armed swirl of pale dots round a bright middle.
  g.circle(50, -50, 50).fill({ color: 0x8f86d8, alpha: 0.18 });
  g.circle(50, -50, 30).fill({ color: 0xb8a8f0, alpha: 0.2 });
  for (let arm = 0; arm < 2; arm++)
    for (let t = 0; t < 34; t++) {
      const r = 7 + t * 1.25;
      const a = t * 0.19 + arm * Math.PI;
      const j = (spread(t, arm) - 0.5) * 5;
      g.circle(50 + (r + j) * Math.cos(a), -50 + (r + j) * Math.sin(a), 0.9 + spread(t, arm + 3) * 1.2).fill({
        color: STAR,
        alpha: 0.6 + 0.4 * spread(t, arm + 7),
      });
    }
  g.circle(50, -50, 10).fill({ color: STAR, alpha: 0.55 });
  g.circle(50, -50, 5.5).fill(0xfffbe8);
}

function sky(g: Graphics) {
  // A round patch of dark sky holding about thirty tiny swirls, ovals and patches.
  g.circle(50, -50, 50).fill(DEEP).stroke({ width: 2, color: DEEP_LINE });
  const tints = [0xfff3c0, 0xc9b8ff, 0xffc9a8, 0xb8e0ff];
  for (let i = 0; i < 32; i++) {
    const r = 46 * Math.sqrt(spread(i, 1));
    const a = spread(i, 2) * Math.PI * 2;
    const x = 50 + r * Math.cos(a);
    const y = -50 + r * Math.sin(a);
    const color = tints[i % 4];
    const size = 1.6 + spread(i, 3) * 2;
    const kind = i % 3;
    if (kind === 0) {
      g.circle(x, y, size * 0.5).fill(color);
      g.moveTo(x - size, y - size * 0.4)
        .quadraticCurveTo(x, y - size * 1.1, x + size, y)
        .moveTo(x + size, y + size * 0.4)
        .quadraticCurveTo(x, y + size * 1.1, x - size, y)
        .stroke({ width: 0.6, color, alpha: 0.85 });
    } else if (kind === 1) {
      g.ellipse(x, y, size, size * 0.55).fill({ color, alpha: 0.85 });
    } else {
      g.circle(x, y, size * 0.7).fill({ color, alpha: 0.55 });
    }
  }
}

const DRAW: Record<Thing, (g: Graphics, c: Container) => void> = {
  tiny,
  cell,
  swimmer,
  ant,
  grownup,
  whale,
  mountain,
  moon,
  earth,
  sun,
  paths,
  galaxy,
  sky,
};

/** A thing at its 100-unit model length, standing on (0, 0) with its left edge at x = 0. */
export function thingArt(thing: Thing): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  DRAW[thing](g, c);
  return c;
}

/** A thing too small to see at this scale: a 4-unit dot with a thin ring, so she can see it is there. */
export function dotArt(space: boolean): Graphics {
  const color = space ? 0xf3efe0 : ink;
  return new Graphics().circle(0, 0, 2).fill(color).circle(0, 0, 6).stroke({ width: 1, color, alpha: 0.6 });
}

/** A thing fitted into a square `size` across, centred on (0, 0): the slider's tick pictures and the sticker. */
export function thingIcon(thing: Thing, size: number, aspect: { w: number; h: number }): Container {
  const art = thingArt(thing);
  const s = size / (UNIT * Math.max(aspect.w, aspect.h));
  art.scale.set(s);
  art.position.set((-UNIT * aspect.w * s) / 2, (UNIT * aspect.h * s) / 2);
  const c = new Container();
  c.addChild(art);
  return c;
}

/** The slider's track: a long paper bar with a tick per stop. */
export function trackArt(x0: number, x1: number, ticks: number[]): Graphics {
  const g = new Graphics();
  g.roundRect(x0 - 40, -14, x1 - x0 + 80, 28, 14)
    .fill(wood())
    .stroke({ width: 4, color: 0x9c6b3c });
  for (const x of ticks) g.roundRect(x - 4, -22, 8, 44, 4).fill(0x9c6b3c);
  return g;
}

const wood = () => 0xe8c08a;

/** The handle: a big round knob with a little magnifier, 120 across. */
export function handleArt(size: number, lit: boolean): Container {
  const c = new Container();
  const r = size / 2;
  const g = new Graphics();
  g.circle(0, 0, r - 4)
    .fill(lit ? swatch.yellow.light : cream)
    .stroke({ width: 6, color: swatch.orange.line });
  g.circle(-6, -6, r * 0.36)
    .fill(0xdff1ff)
    .stroke({ width: 6, color: swatch.blue.line });
  g.moveTo(r * 0.2, r * 0.2)
    .lineTo(r * 0.5, r * 0.5)
    .stroke({ width: 10, color: swatch.blue.line, cap: 'round' });
  c.addChild(g);
  return c;
}

/** A guess card: one to five little rows of dots for a few, tens, hundreds, thousands and millions. */
export function cardArt(b: Bucket, w: number, h: number, picked: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  const tone = picked ? swatch.yellow : swatch.white;
  g.roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(picked ? tone.light : cream)
    .stroke({ width: picked ? 7 : 5, color: picked ? tone.line : swatch.brown.light });
  const rows = BUCKET_ROWS[b];
  const dots = b === 'few' ? 3 : 8;
  // Five rows on a 96-high card sit closer.
  const gap = Math.min(22, (h - 26) / Math.max(1, rows - 1));
  const r6 = Math.min(6, gap * 0.36);
  const step = Math.min(17, (w - 30) / (dots - 1));
  const fill =
    b === 'few'
      ? swatch.purple.fill
      : b === 'tens'
        ? swatch.teal.line
        : b === 'hundreds'
          ? swatch.pink.line
          : b === 'thousands'
            ? swatch.blue.line
            : swatch.orange.line;
  for (let r = 0; r < rows; r++) {
    const y = (r - (rows - 1) / 2) * gap;
    for (let i = 0; i < dots; i++) {
      const x = (i - (dots - 1) / 2) * (b === 'few' ? Math.min(34, (w - 40) / 2) : step);
      g.circle(x, y, b === 'few' ? 11 : r6).fill(fill);
    }
  }
  c.addChild(g);
  return c;
}

const BUCKET_ROWS: Record<Bucket, number> = { few: 1, tens: 2, hundreds: 3, thousands: 4, millions: 5 };

/** The check: a big tick on a green tile. */
export function checkArt(size: number, ready: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  const s = size / 2;
  g.roundRect(-s, -s, size, size, 26)
    .fill(ready ? swatch.green.fill : swatch.green.light)
    .stroke({ width: 5, color: swatch.green.line });
  g.moveTo(-s * 0.45, 0)
    .lineTo(-s * 0.1, s * 0.38)
    .lineTo(s * 0.5, -s * 0.38)
    .stroke({ width: 14, color: ready ? cream : swatch.green.line, cap: 'round', join: 'round' });
  c.addChild(g);
  return c;
}

/** The side-by-side badge: a dashed frame with two arrows pointing apart. */
export function apartArt(): Graphics {
  const g = new Graphics();
  const w = 96,
    h = 44;
  for (let x = -w / 2; x < w / 2; x += 12) {
    g.moveTo(x, -h / 2).lineTo(Math.min(x + 7, w / 2), -h / 2);
    g.moveTo(x, h / 2).lineTo(Math.min(x + 7, w / 2), h / 2);
  }
  for (let y = -h / 2; y < h / 2; y += 12) {
    g.moveTo(-w / 2, y).lineTo(-w / 2, Math.min(y + 7, h / 2));
    g.moveTo(w / 2, y).lineTo(w / 2, Math.min(y + 7, h / 2));
  }
  g.stroke({ width: 3, color: 0xf3efe0 });
  for (const d of [-1, 1]) {
    g.moveTo(d * 8, 0)
      .lineTo(d * 36, 0)
      .moveTo(d * 26, -9)
      .lineTo(d * 36, 0)
      .lineTo(d * 26, 9)
      .stroke({ width: 5, color: swatch.yellow.fill, cap: 'round', join: 'round' });
  }
  return g;
}

/** The drawn-big frame: a dashed frame holding a magnifier, no words (levels 4–5, from the planets' paths on). */
export function bigArt(): Graphics {
  const g = new Graphics();
  const w = 96,
    h = 60;
  for (let x = -w / 2; x < w / 2; x += 12) {
    g.moveTo(x, -h / 2).lineTo(Math.min(x + 7, w / 2), -h / 2);
    g.moveTo(x, h / 2).lineTo(Math.min(x + 7, w / 2), h / 2);
  }
  for (let y = -h / 2; y < h / 2; y += 12) {
    g.moveTo(-w / 2, y).lineTo(-w / 2, Math.min(y + 7, h / 2));
    g.moveTo(w / 2, y).lineTo(w / 2, Math.min(y + 7, h / 2));
  }
  g.stroke({ width: 3, color: 0xf3efe0 });
  g.circle(-6, -5, 15).fill({ color: 0xdff1ff, alpha: 0.35 }).stroke({ width: 5, color: swatch.yellow.fill });
  g.circle(-6, -5, 4).fill(STAR);
  g.moveTo(5, 6).lineTo(18, 19).stroke({ width: 8, color: swatch.yellow.fill, cap: 'round' });
  return g;
}

const ORDER: Thing[] = ['ant', 'grownup', 'whale', 'mountain', 'moon', 'earth', 'sun'];
const ASPECT: Record<Thing, { w: number; h: number }> = {
  tiny: { w: 1, h: 0.4 },
  cell: { w: 1, h: 1 },
  swimmer: { w: 1, h: 0.48 },
  ant: { w: 1, h: 0.5 },
  grownup: { w: 0.36, h: 1 },
  whale: { w: 1, h: 0.3 },
  mountain: { w: 1.3, h: 1 },
  moon: { w: 1, h: 1 },
  earth: { w: 1, h: 1 },
  sun: { w: 1, h: 1 },
  paths: { w: 1, h: 1 },
  galaxy: { w: 1, h: 1 },
  sky: { w: 1, h: 1 },
};

/** The hub icon: the slider handle between a tiny ant and a sun. */
export function iconArt(): Container {
  const c = new Container();
  const bar = new Graphics()
    .roundRect(-48, -8, 96, 16, 8)
    .fill(0xe8c08a)
    .stroke({ width: 3, color: 0x9c6b3c });
  bar.y = -20;
  c.addChild(bar);
  const a = thingIcon('ant', 18, ASPECT.ant);
  a.position.set(-56, -42);
  const s = thingIcon('sun', 40, ASPECT.sun);
  s.position.set(48, -52);
  const h = handleArt(46, false);
  h.position.set(-6, -20);
  c.addChild(a, s, h);
  return c;
}

/** The sticker: the seven things in a row, each bigger than the last, the ant a speck. */
export function stickerArt(): Container {
  const c = new Container();
  const sizes = [4, 10, 16, 24, 32, 44, 60];
  let x = -88;
  ORDER.forEach((t, i) => {
    const n = i === 0 ? dotArt(false) : thingIcon(t, sizes[i], ASPECT[t]);
    const s = sizes[i];
    x += s / 2;
    n.position.set(x, 20 - s / 2);
    c.addChild(n);
    x += s / 2 + 3;
  });
  return c;
}
