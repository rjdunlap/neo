// Moon Window's code-drawn art: the wooden wall and round window, the night sky, the Moon at a stop, the Later button,
// cards, the request card and the hub icon and sticker. Everything draws into Pixi Graphics with the shared palette.
import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { amountOf, moonShape, type Box } from './logic';

export const SKY = 0x1e2a5a;
export const SKY_EDGE = 0x2d3f7a;
export const STAR = 0xfff4c8;
const MOON_LIT = 0xfff3c4;
const MOON_LINE = 0xe3c97a;
const MOON_DARK = 0x4b5a8a;
/** The full Moon in Earth's shadow: darkened, copper red. */
export const COPPER = 0x9c4a2c;
const COPPER_RIM = 0xc9703f;
const SHADOW = 0x070b1f;
const WOOD = swatch.brown.fill;
const WOOD_LINE = swatch.brown.line;

/** The wall behind the window: warm wood, with soft plank lines. */
export function drawWall(g: Graphics, w: number, h: number) {
  g.clear().rect(0, 0, w, h).fill(WOOD);
  for (let y = 90; y < h; y += 150) g.rect(0, y, w, 4).fill({ color: WOOD_LINE, alpha: 0.35 });
}

/** The round window: a sky disk with a few stars inside a wooden frame, centered on (0, 0). */
export function windowArt(d: number, stars: { x: number; y: number }[]): Graphics {
  const r = d / 2;
  const g = new Graphics();
  g.circle(0, 6, r + 22).fill(WOOD_LINE);
  g.circle(0, 0, r + 22)
    .fill(swatch.brown.light)
    .stroke({ width: 5, color: WOOD_LINE });
  g.circle(0, 0, r).fill(SKY).stroke({ width: 4, color: SKY_EDGE });
  for (const s of stars) g.circle(s.x * r, s.y * r, 3.5).fill(STAR);
  return g;
}

/** A sky disk for a card's small round frame. */
export function frameArt(r: number): Graphics {
  return new Graphics()
    .circle(0, 0, r + 10)
    .fill(swatch.brown.light)
    .stroke({ width: 4, color: WOOD_LINE })
    .circle(0, 0, r)
    .fill(SKY);
}

/** The Moon at stop `k`: the whole outline faintly, then the lit part. Nothing at k 0. Draws into `g`, centered on (0, 0). */
export function drawMoon(g: Graphics, k: number, r: number) {
  g.clear();
  const pts = moonShape(k, r);
  if (!pts.length) return g;
  g.circle(0, 0, r).fill(MOON_DARK).stroke({ width: 2, color: 0x6a78a8 });
  g.poly(
    pts.flatMap((p) => [p.x, p.y]),
    true,
  ).fill(MOON_LIT);
  if (amountOf(k) === 'full') g.circle(0, 0, r).stroke({ width: 3, color: MOON_LINE });
  return g;
}

/** An outline around the lit part, for a level-3 miss. */
export function drawLitOutline(g: Graphics, k: number, r: number) {
  g.clear();
  const pts = moonShape(k, r + 6);
  if (!pts.length) return g;
  g.poly(
    pts.flatMap((p) => [p.x, p.y]),
    true,
  ).stroke({ width: 6, color: swatch.yellow.fill });
  return g;
}

/** The Later button's picture: a curved arrow over three small dots (some days going by), never a clock. */
export function laterArt(): Graphics {
  const g = new Graphics();
  g.arc(0, -4, 42, Math.PI * 0.95, Math.PI * 1.95).stroke({
    width: 12,
    color: swatch.blue.line,
    cap: 'round',
  });
  g.poly([40, -30, 58, 4, 22, 0], true).fill(swatch.blue.line);
  for (let i = -1; i <= 1; i++) g.circle(i * 24, 40, 7).fill(swatch.blue.line);
  return g;
}

/** The request card's picture: a big glowing Moon with an arrow up (more) or a small faint one with an arrow down (less). */
export function requestArt(ask: 'more' | 'less'): Container {
  const c = new Container();
  const g = new Graphics();
  if (ask === 'more') {
    g.circle(-30, 0, 44).fill({ color: MOON_LIT, alpha: 0.35 });
    g.circle(-30, 0, 32).fill(MOON_LIT).stroke({ width: 3, color: MOON_LINE });
    g.moveTo(40, 26).lineTo(40, -26).stroke({ width: 10, color: swatch.green.line, cap: 'round' });
    g.poly([40, -40, 58, -14, 22, -14], true).fill(swatch.green.line);
  } else {
    g.circle(-30, 0, 32).fill(MOON_DARK).stroke({ width: 2, color: 0x6a78a8 });
    g.circle(-30, 0, 10).fill({ color: MOON_LIT, alpha: 0.8 });
    g.moveTo(40, -26).lineTo(40, 26).stroke({ width: 10, color: swatch.purple.line, cap: 'round' });
    g.poly([40, 40, 58, 14, 22, 14], true).fill(swatch.purple.line);
  }
  c.addChild(g);
  return c;
}

/** The shutter that dims the window between views. */
export function shutterArt(r: number): Graphics {
  return new Graphics().circle(0, 0, r).fill({ color: 0x0b1230, alpha: 0.92 });
}

// Levels 5–6 ----------------------------------------------------------------------------------------------

const EARTH = swatch.blue.fill;
const LAND = swatch.green.fill;
const SUN = swatch.yellow.fill;

/** The soft question shape in an empty strip frame: a round dashed outline with a dot. */
export function questionArt(r: number): Graphics {
  const g = new Graphics();
  dashedCircle(g, r, 12, { width: 5, color: STAR, alpha: 0.8 });
  g.moveTo(-r * 0.3, -r * 0.3)
    .arc(0, -r * 0.3, r * 0.3, Math.PI, Math.PI * 2.4)
    .stroke({ width: 6, color: STAR, cap: 'round' });
  g.circle(0, r * 0.45, 5).fill(STAR);
  return g;
}

/** Watch again and Go round: a curved arrow over a row (Watch again) or around a dot (Go round). */
export function replayArt(round: boolean): Graphics {
  const g = new Graphics();
  if (round) {
    g.arc(0, 0, 36, Math.PI * 0.2, Math.PI * 1.85).stroke({
      width: 10,
      color: swatch.purple.line,
      cap: 'round',
    });
    const a = Math.PI * 1.85;
    const tip = { x: 36 * Math.cos(a), y: 36 * Math.sin(a) };
    g.poly([tip.x - 14, tip.y - 12, tip.x + 16, tip.y - 2, tip.x - 2, tip.y + 18], true).fill(
      swatch.purple.line,
    );
    g.circle(0, 0, 9).fill(swatch.blue.line);
  } else {
    g.arc(0, 8, 38, Math.PI * 1.05, Math.PI * 1.95).stroke({
      width: 10,
      color: swatch.purple.line,
      cap: 'round',
    });
    g.poly([30, -18, 48, 14, 14, 10], true).fill(swatch.purple.line);
    for (let i = -2; i <= 2; i++) g.roundRect(i * 17 - 7, 26, 14, 14, 3).fill(swatch.purple.line);
  }
  return g;
}

/** Check: a big tick. */
export function checkArt(): Graphics {
  return new Graphics()
    .moveTo(-34, 2)
    .lineTo(-8, 28)
    .lineTo(36, -26)
    .stroke({ width: 16, color: swatch.green.line, cap: 'round', join: 'round' });
}

function dashedCircle(
  g: Graphics,
  r: number,
  n: number,
  style: { width: number; color: number; alpha?: number },
) {
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / n / 2;
    g.moveTo(r * Math.cos(a0), r * Math.sin(a0))
      .arc(0, 0, r, a0, a1)
      .stroke({ ...style, cap: 'round' });
  }
}

/** The orbit picture's sky, the dashed path and the Earth, centered on the Earth. */
export function orbitArt(R: number, earthR: number): Graphics {
  const g = new Graphics();
  g.roundRect(-R - 80, -R - 80, 2 * R + 160, 2 * R + 160, 40)
    .fill(SKY)
    .stroke({ width: 5, color: SKY_EDGE });
  dashedCircle(g, R, 32, { width: 4, color: STAR, alpha: 0.55 });
  // The Earth, lit on the Sun's side.
  g.circle(0, 0, earthR).fill(MOON_DARK);
  g.circle(0, 0, earthR - 2).fill(EARTH);
  g.ellipse(-earthR * 0.2, -earthR * 0.25, earthR * 0.35, earthR * 0.25).fill(LAND);
  g.ellipse(earthR * 0.3, earthR * 0.3, earthR * 0.28, earthR * 0.2).fill(LAND);
  g.moveTo(0, -earthR)
    .arc(0, 0, earthR, -Math.PI / 2, Math.PI / 2, true)
    .fill({ color: 0x0b1230, alpha: 0.45 });
  return g;
}

/** The sunlight band at the picture's right edge: a soft glow with three big arrows pointing at the Earth. */
export function sunArt(w: number, h: number): Graphics {
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 30).fill({ color: SUN, alpha: 0.35 });
  for (const y of [-h / 3, 0, h / 3]) {
    g.moveTo(w / 2 - 18, y)
      .lineTo(-w / 2 + 30, y)
      .stroke({ width: 10, color: swatch.orange.line, cap: 'round' });
    g.poly([-w / 2 + 10, y, -w / 2 + 36, y - 18, -w / 2 + 36, y + 18], true).fill(swatch.orange.line);
  }
  return g;
}

/** The Moon in the orbit picture: its Sun-facing (right) half always lit, at every stop. */
export function modelMoonArt(r: number): Graphics {
  const g = new Graphics();
  g.circle(0, 0, r).fill(MOON_DARK).stroke({ width: 3, color: 0x6a78a8 });
  g.moveTo(0, -r)
    .arc(0, 0, r, -Math.PI / 2, Math.PI / 2)
    .fill(MOON_LIT);
  return g;
}

/** An open stop on the path: a pale ring. */
export function openStopArt(r: number): Graphics {
  return new Graphics()
    .circle(0, 0, r)
    .stroke({ width: 6, color: STAR, alpha: 0.75 })
    .circle(0, 0, r)
    .fill({ color: STAR, alpha: 0.08 });
}

/** The hub icon: a round window with a half-lit Moon. */
export function iconArt(k = 2, size = 100): Container {
  const c = new Container();
  const r = size / 2;
  const win = windowArt(size, [
    { x: -0.6, y: -0.5 },
    { x: 0.55, y: -0.6 },
    { x: 0.6, y: 0.55 },
  ]);
  const moon = drawMoon(new Graphics(), k, r * 0.5);
  c.addChild(win, moon);
  c.y = -r - 10;
  return c;
}

/** The sticker: a seeded Moon stop in a little round frame. */
export function stickerArt(seed: number): Container {
  return iconArt(1 + (Math.abs(Math.floor(seed)) % 7), 96);
}

export const boxCenter = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Levels 7–8's note: a rounded upright jar filled with moonlight from the bottom to the lit amount, five soft marks. */
export function drawNote(g: Graphics, amount: number, w: number, h: number) {
  g.clear();
  const jw = w - 30;
  const jh = h - 40;
  const x = -jw / 2;
  const y = -jh / 2 + 6;
  g.roundRect(x - 6, y - 14, jw + 12, 16, 6)
    .fill(swatch.brown.light)
    .stroke({ width: 3, color: WOOD_LINE });
  g.roundRect(x, y, jw, jh, 18).fill(SKY).stroke({ width: 4, color: SKY_EDGE });
  if (amount > 0.005) {
    const fh = Math.max(10, (jh - 8) * amount);
    g.roundRect(x + 4, y + jh - 4 - fh, jw - 8, fh, 14).fill(MOON_LIT);
  }
  for (let i = 1; i < 4; i++) {
    const my = y + jh - 4 - ((jh - 8) * i) / 4;
    g.moveTo(x + 4, my)
      .lineTo(x + 18, my)
      .stroke({ width: 3, color: MOON_LINE, alpha: 0.8, cap: 'round' });
  }
  return g;
}

/** The three Moon tags, each a colour and a shape: a red circle, a blue square, a yellow triangle. */
export function tagArt(tag: 'red' | 'blue' | 'yellow', s = 18): Graphics {
  const g = new Graphics();
  const style = { width: 3, color: swatch[tag].line };
  if (tag === 'red') g.circle(0, 0, s).fill(swatch.red.fill).stroke(style);
  else if (tag === 'blue')
    g.roundRect(-s, -s, s * 2, s * 2, 4)
      .fill(swatch.blue.fill)
      .stroke(style);
  else
    g.poly([0, -s * 1.15, s * 1.1, s * 0.85, -s * 1.1, s * 0.85], true)
      .fill(swatch.yellow.fill)
      .stroke(style);
  return g;
}

/** A sealed envelope, centered on (0, 0). */
export function envelopeArt(w: number, h: number): Graphics {
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 10)
    .fill(swatch.white.fill)
    .stroke({ width: 4, color: swatch.brown.line });
  g.moveTo(-w / 2 + 4, -h / 2 + 6)
    .lineTo(0, h * 0.05)
    .lineTo(w / 2 - 4, -h / 2 + 6)
    .stroke({ width: 4, color: swatch.brown.line, join: 'round' });
  g.circle(0, h * 0.05, 10).fill(swatch.red.fill);
  return g;
}

/** Can't tell: a magnifier with a question mark in its glass. */
export function magnifierArt(): Graphics {
  const g = new Graphics();
  g.moveTo(16, 16).lineTo(42, 42).stroke({ width: 14, color: swatch.brown.line, cap: 'round' });
  g.circle(-6, -6, 32)
    .fill({ color: swatch.white.fill, alpha: 0.6 })
    .stroke({ width: 8, color: swatch.blue.line });
  g.moveTo(-16, -16)
    .arc(-6, -16, 10, Math.PI, Math.PI * 2.4)
    .stroke({ width: 6, color: swatch.blue.line, cap: 'round' });
  g.circle(-6, 10, 4).fill(swatch.blue.line);
  return g;
}

/** A pebble left on a place that fits the note. */
export function pebbleArt(): Graphics {
  return new Graphics().ellipse(0, 0, 13, 9).fill(swatch.white.fill).stroke({ width: 3, color: STAR });
}

// Levels 9–10, Eclipses --------------------------------------------------------------------------------------------------

/** The full Moon inside Earth's shadow: a darkened copper-red disk with a faint warmer rim. */
export function drawCopperMoon(g: Graphics, r: number) {
  g.clear();
  g.circle(0, 0, r).fill(COPPER).stroke({ width: 3, color: COPPER_RIM });
  g.circle(-r * 0.25, -r * 0.2, r * 0.22).fill({ color: SHADOW, alpha: 0.18 });
  g.circle(r * 0.3, r * 0.25, r * 0.15).fill({ color: SHADOW, alpha: 0.15 });
  return g;
}

/** Earth's shadow on the orbit picture: a dark wedge stretching left (away from the Sun) from the Earth past stop 4. */
export function shadowWedgeArt(R: number, earthR: number): Graphics {
  const g = new Graphics();
  const far = R + 70;
  g.poly([0, -earthR, -far, -earthR * 0.7, -far, earthR * 0.7, 0, earthR], true).fill({
    color: SHADOW,
    alpha: 0.55,
  });
  return g;
}

/** The solar line-up as a path picture only: the Sun's arrows at the right, the Moon between, its small shadow dot on Earth. */
export function solarCardArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, 70).fill(SKY).stroke({ width: 4, color: SKY_EDGE });
  for (const y of [-26, 0, 26]) {
    g.moveTo(60, y).lineTo(36, y).stroke({ width: 5, color: swatch.orange.line, cap: 'round' });
  }
  g.circle(-28, 0, 22).fill(EARTH);
  g.circle(14, 0, 10).fill(MOON_DARK).stroke({ width: 2, color: 0x6a78a8 });
  g.moveTo(14, -10)
    .arc(14, 0, 10, -Math.PI / 2, Math.PI / 2)
    .fill(MOON_LIT);
  g.poly([4, -9, -8, -3, -8, 3, 4, 9], true).fill({ color: SHADOW, alpha: 0.5 });
  g.circle(-8, 0, 4).fill(SHADOW);
  c.addChild(g);
  return c;
}

/** Level 10's year picture, centered on the Sun: a sky panel, the dashed yearly ring and the Sun. */
export function yearArt(R: number): Graphics {
  const g = new Graphics();
  g.roundRect(-R - 80, -R - 80, 2 * R + 160, 2 * R + 160, 40)
    .fill(SKY)
    .stroke({ width: 5, color: SKY_EDGE });
  dashedCircle(g, R, 28, { width: 4, color: STAR, alpha: 0.5 });
  g.circle(0, 0, 44).fill({ color: SUN, alpha: 0.4 });
  g.circle(0, 0, 32).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.orange.line });
  return g;
}

/** The Earth piece on the year ring: Earth, its small Moon ring, and its shadow pointing straight away from the Sun. */
export function yearEarthArt(): Container {
  const c = new Container();
  const shadow = new Graphics()
    .poly([0, -14, 56, -9, 56, 9, 0, 14], true)
    .fill({ color: SHADOW, alpha: 0.7 });
  shadow.label = 'shadow';
  const g = new Graphics();
  g.circle(0, 0, 32).stroke({ width: 2, color: STAR, alpha: 0.5 });
  g.circle(0, 0, 16).fill(EARTH).stroke({ width: 2, color: MOON_DARK });
  g.ellipse(-4, -4, 6, 4).fill(LAND);
  c.addChild(shadow, g);
  return c;
}

/** Draws the edge-on view into `g`, centered: the Sun–Earth plane, Earth's shadow band, the tilted path and the full Moon. */
export function drawEdgeOn(g: Graphics, w: number, h: number, z: number) {
  g.clear();
  g.roundRect(-w / 2, -h / 2, w, h, 26)
    .fill(SKY)
    .stroke({ width: 5, color: SKY_EDGE });
  // The Sun's light from the left edge.
  g.roundRect(-w / 2 + 10, -h / 2 + 30, 34, h - 60, 16).fill({ color: SUN, alpha: 0.45 });
  // The Sun–Earth plane, dashed across the frame.
  for (let x = -w / 2 + 54; x < w / 2 - 14; x += 26)
    g.moveTo(x, 0)
      .lineTo(x + 13, 0)
      .stroke({ width: 3, color: STAR, alpha: 0.5 });
  // Earth's shadow band, behind Earth along that plane.
  const ex = -40;
  const er = 26;
  const reach = w / 2 - 16;
  g.poly([ex, -er, reach, -er * 0.75, reach, er * 0.75, ex, er], true).fill({ color: SHADOW, alpha: 0.6 });
  // The Moon's path through Earth, tilted (drawn bigger than real): the full Moon at the end away from the Sun.
  const d = reach - ex - 36;
  const lift = -z * Math.tan((22 * Math.PI) / 180) * d;
  g.moveTo(ex - d * 0.6, -lift * 0.6)
    .lineTo(ex + d, lift)
    .stroke({ width: 4, color: swatch.teal.light, alpha: 0.85 });
  g.circle(ex, 0, er).fill(EARTH).stroke({ width: 2, color: MOON_DARK });
  g.ellipse(ex - 6, -6, 9, 6).fill(LAND);
  const mx = ex + d;
  if (z === 0) {
    g.circle(mx, lift, 20).fill(COPPER).stroke({ width: 3, color: COPPER_RIM });
  } else {
    g.circle(mx, lift, 20).fill(MOON_LIT).stroke({ width: 3, color: MOON_LINE });
  }
}

/** The Mark button: a copper shadow ring, filled while the stop is marked. */
export function drawMarkArt(g: Graphics, on: boolean) {
  g.clear();
  g.circle(0, 0, 40).stroke({ width: 10, color: COPPER });
  if (on) g.circle(0, 0, 26).fill(COPPER);
  else g.circle(0, 0, 26).stroke({ width: 4, color: COPPER, alpha: 0.6 });
  return g;
}

/** A copper ring on a marked year stop. */
export function markedRingArt(): Graphics {
  return new Graphics().circle(0, 0, 50).stroke({ width: 8, color: COPPER_RIM });
}
