import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import { BUMPER, MARBLE, PAD, PADS, TABLE, type Bumper, type Point } from './logic';

const FELT = 0x7cc6a4,
  FELT_LINE = 0x4f9a78,
  WOOD = 0xc99a63,
  WOOD_LINE = 0x8a5f37,
  RAIL = 0xe9d6b4,
  SIGN_OFF = 0xd9cdb8;

/** One sign in the catch tray: its slots ('' while empty), the word it spells, and whether it is lit. */
export interface SignArt {
  tray: readonly string[];
  target: string;
  lit: boolean;
}

/**
 * The table in its own units: a wooden frame, the catch tray with its sign (or a pair's two, with "or" between), the
 * green field and the launch rail.
 */
export function tableArt(signs: readonly SignArt[], made: readonly string[]) {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-14, -14, TABLE.w + 28, TABLE.h + 28, 36)
    .fill(WOOD)
    .stroke({ width: 6, color: WOOD_LINE });
  g.rect(0, TABLE.tray, TABLE.w, TABLE.field - TABLE.tray).fill(FELT);
  // Faint diagonal stripes on the felt.
  for (let k = -TABLE.field; k < TABLE.w; k += 70)
    g.moveTo(Math.max(0, k), TABLE.tray + Math.max(0, -k))
      .lineTo(
        Math.min(TABLE.w, k + TABLE.field - TABLE.tray),
        TABLE.tray + Math.min(TABLE.field - TABLE.tray, TABLE.w - k),
      )
      .stroke({ width: 3, color: FELT_LINE, alpha: 0.25 });
  g.rect(0, TABLE.field, TABLE.w, TABLE.h - TABLE.field).fill(RAIL);
  g.moveTo(0, TABLE.field).lineTo(TABLE.w, TABLE.field).stroke({ width: 5, color: WOOD_LINE });
  // The tray: a shelf across the top.
  g.rect(0, 0, TABLE.w, TABLE.tray).fill(cream);
  g.moveTo(0, TABLE.tray).lineTo(TABLE.w, TABLE.tray).stroke({ width: 6, color: WOOD_LINE });
  c.addChild(g);
  // Slots, big enough to read on a phone; a pair's two signs sit either side of the middle.
  const two = signs.length > 1;
  const s = two ? 78 : 92,
    gap = two ? 8 : 14;
  signs.forEach(({ tray, target, lit }, k) => {
    const mid = two ? TABLE.w / 2 + (k ? 1 : -1) * 152 : TABLE.w / 2;
    drawSign(c, tray, target, lit, mid, s, gap);
  });
  if (two) {
    const or = label('or', 30, swatch.brown.line);
    or.position.set(TABLE.w / 2, TABLE.tray / 2);
    c.addChild(or);
  }
  // Family words already made, small on the left of the tray.
  made.forEach((w, i) => {
    const l = label(w, 30, swatch.green.line);
    l.position.set(56, 36 + i * 40);
    c.addChild(l);
  });
  if (!two && signs[0].lit) {
    const glow = new Graphics();
    for (const dx of [-1, 1])
      glow.star(TABLE.w / 2 + dx * 250, TABLE.tray / 2, 5, 26, 12).fill(swatch.yellow.fill);
    c.addChild(glow);
  }
  return c;
}

function drawSign(
  c: Container,
  tray: readonly string[],
  target: string,
  lit: boolean,
  mid: number,
  s: number,
  gap: number,
) {
  const n = tray.length;
  tray.forEach((ch, i) => {
    const x = mid + (i - (n - 1) / 2) * (s + gap);
    const t = new Graphics()
      .roundRect(x - s / 2, TABLE.tray / 2 - s / 2, s, s, 16)
      .fill(ch ? (lit ? swatch.yellow.fill : cream) : SIGN_OFF)
      .stroke({ width: 4, color: ch ? swatch.yellow.line : swatch.brown.light });
    c.addChild(t);
    // An empty slot shows the letter it wants, faintly (a family's first letter is a question mark).
    const shown = ch || (target[i] === '_' ? '?' : target[i]);
    const l = label(shown, s * 0.66, ink);
    l.alpha = ch ? 1 : 0.35;
    l.position.set(x, TABLE.tray / 2 + 2);
    c.addChild(l);
  });
}

/** A round letter bumper; `flash` lights it up just after a bump. */
export function bumperArt(b: Bumper, wanted: boolean, flash = false) {
  const c = new Container();
  const col = flash ? swatch.yellow : wanted ? swatch.blue : swatch.purple;
  const g = new Graphics();
  g.circle(0, 6, BUMPER).fill(col.line);
  g.circle(0, 0, BUMPER).fill(col.fill).stroke({ width: 6, color: col.line });
  g.circle(0, 0, BUMPER - 14).fill(cream);
  c.addChild(g);
  const l = label(b.letter, BUMPER * 1.05, ink);
  l.position.set(0, 2);
  c.addChild(l);
  c.position.set(b.x, b.y);
  return c;
}

/** A launch pad on the rail; the chosen one is sunny. */
export function padArt(chosen: boolean) {
  const g = new Graphics();
  const w = PAD.w - 16,
    h = TABLE.h - TABLE.field - 26;
  const col = chosen ? swatch.orange : { fill: 0xf3e7d1, line: 0xbcae9a };
  g.roundRect(-w / 2, -h / 2 + 5, w, h, 24).fill(col.line);
  g.roundRect(-w / 2, -h / 2, w, h, 24)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  g.moveTo(-26, h / 2 - 22)
    .lineTo(0, -h / 2 + 22)
    .lineTo(26, h / 2 - 22)
    .stroke({ width: 7, color: chosen ? cream : col.line, cap: 'round', join: 'round' });
  return g;
}

/** Where the pads sit, in table units. */
export const padCentre = (i: number): Point => ({ x: PADS[i], y: (TABLE.field + TABLE.h) / 2 });

/** The marble: a shiny blue glass ball. */
export function marbleArt() {
  const g = new Graphics();
  g.circle(0, 0, MARBLE).fill(swatch.blue.fill).stroke({ width: 3, color: swatch.blue.line });
  g.circle(-5, -5, 5).fill({ color: cream, alpha: 0.9 });
  return g;
}

/** The aim guide: dots along the path. */
export function guideArt(points: readonly Point[]) {
  const g = new Graphics();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 22; d < len; d += 26) {
      const t = d / len;
      g.circle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 6).fill({ color: cream, alpha: 0.95 });
    }
  }
  return g;
}

/** A round button with a bent arrow, for tilting the aim left (-1) or right (1). */
export function tiltArt(s: number, dir: -1 | 1, live: boolean) {
  const g = new Graphics();
  const col = live ? swatch.blue : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 4, color: col.line });
  // A bold arrow leaning the way the aim tilts.
  const sx = -dir * 16,
    sy = 30,
    ex = dir * 10,
    ey = -8;
  const len = Math.hypot(ex - sx, ey - sy);
  const ux = (ex - sx) / len,
    uy = (ey - sy) / len;
  g.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 12, color: cream, cap: 'round' });
  g.poly([ex + ux * 26, ey + uy * 26, ex - uy * 20, ey + ux * 20, ex + uy * 20, ey - ux * 20]).fill(cream);
  return g;
}

/** The round Shoot button: a green disc with an arrow up. */
export function shootArt(s: number) {
  const g = new Graphics();
  g.circle(0, 4, s / 2 - 2).fill(swatch.green.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(swatch.green.fill)
    .stroke({ width: 5, color: swatch.green.line });
  g.moveTo(0, 34).lineTo(0, -12).stroke({ width: 10, color: cream, cap: 'round' });
  g.poly([-24, -6, 0, -36, 24, -6]).fill(cream);
  return g;
}

/** The island and sticker picture: a little table with letter bumpers and the word lit in the tray. */
export function iconArt(word: string = 'SUN') {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-60, -60, 120, 120, 26).fill(FELT).stroke({ width: 4, color: WOOD_LINE });
  g.roundRect(-52, -52, 104, 34, 10).fill(cream);
  c.addChild(g);
  [...word].forEach((ch, i) => {
    const x = (i - 1) * 32;
    c.addChild(new Graphics().roundRect(x - 14, -49, 28, 28, 6).fill(swatch.yellow.fill));
    const l = label(ch, 22, ink);
    l.position.set(x, -35);
    c.addChild(l);
  });
  const spots = [
    [-30, 6],
    [26, 0],
    [0, 36],
  ];
  spots.forEach(([x, y], i) => {
    const b = new Graphics().circle(x, y, 15).fill(i === 2 ? swatch.blue.fill : swatch.purple.fill);
    b.circle(x, y, 9).fill(cream);
    c.addChild(b);
  });
  c.addChild(new Graphics().circle(-18, 44, 7).fill(swatch.blue.line));
  return c;
}
