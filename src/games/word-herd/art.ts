import { Container, Graphics } from 'pixi.js';
import { sheepArt } from '../../art/animals';
import { cream, ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import type { Side } from './logic';

const GRASS = 0xa8d98a,
  GRASS_ALT = 0x9bd17c,
  GRASS_LINE = 0x7fb865,
  FENCE = 0xc69a6a,
  FENCE_LINE = 0x8a5f37,
  ROCK = 0xb7b1a8,
  ROCK_LINE = 0x7c766e,
  STUMP = 0xc89a63,
  STUMP_TOP = 0xe8c995;

/** One grass cell, checkered a little so the rows and columns read. */
export function cellArt(size: number, alt: boolean) {
  return new Graphics()
    .roundRect(-size / 2, -size / 2, size, size, 12)
    .fill(alt ? GRASS_ALT : GRASS)
    .stroke({ width: 2, color: GRASS_LINE });
}

/** The fence around the pen: rails a little outside the cells. */
export function fenceArt(w: number, h: number) {
  const g = new Graphics();
  const pad = 10;
  g.roundRect(-w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad, 18).stroke({
    width: 10,
    color: FENCE_LINE,
  });
  g.roundRect(-w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad, 18).stroke({ width: 5, color: FENCE });
  return g;
}

/** A rock the sheep cannot walk through. */
export function rockArt(size: number) {
  const r = size * 0.36;
  const g = new Graphics();
  g.ellipse(0, r * 0.55, r * 1.05, r * 0.3).fill({ color: 0x000000, alpha: 0.12 });
  g.poly([
    -r,
    r * 0.4,
    -r * 0.8,
    -r * 0.4,
    -r * 0.2,
    -r * 0.85,
    r * 0.6,
    -r * 0.6,
    r,
    r * 0.1,
    r * 0.7,
    r * 0.5,
  ])
    .fill(ROCK)
    .stroke({ width: 4, color: ROCK_LINE, join: 'round' });
  g.moveTo(-r * 0.3, -r * 0.3)
    .lineTo(r * 0.2, -r * 0.45)
    .stroke({ width: 3, color: 0xd8d3cb, cap: 'round' });
  return g;
}

/** The shelter: a little red barn with an open door. */
export function barnArt(size: number) {
  const s = size * 0.42;
  const g = new Graphics();
  g.rect(-s * 0.8, -s * 0.2, s * 1.6, s * 1.0)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line });
  g.poly([-s, -s * 0.15, 0, -s * 0.9, s, -s * 0.15])
    .fill(swatch.red.line)
    .stroke({ width: 4, color: swatch.red.line, join: 'round' });
  g.roundRect(-s * 0.32, s * 0.15, s * 0.64, s * 0.65, 6).fill(0x5b3a2a);
  g.moveTo(-s * 0.32, s * 0.15)
    .lineTo(s * 0.32, s * 0.8)
    .moveTo(s * 0.32, s * 0.15)
    .lineTo(-s * 0.32, s * 0.8)
    .stroke({ width: 3, color: cream });
  return g;
}

/** A stump; with a WAIT on it, a little sign. `ready` (WAIT in the tray) gives it a yellow ring. */
export function stumpArt(size: number, held: boolean, ready: boolean) {
  const c = new Container();
  const r = size * 0.26;
  const g = new Graphics();
  if (ready) g.circle(0, 0, size * 0.44).stroke({ width: 6, color: swatch.yellow.fill });
  g.roundRect(-r, -r * 0.2, 2 * r, r * 1.1, 8)
    .fill(STUMP)
    .stroke({ width: 4, color: FENCE_LINE });
  g.ellipse(0, -r * 0.2, r, r * 0.45)
    .fill(STUMP_TOP)
    .stroke({ width: 4, color: FENCE_LINE });
  g.ellipse(0, -r * 0.2, r * 0.45, r * 0.2).stroke({ width: 2, color: FENCE_LINE });
  c.addChild(g);
  if (held) {
    const sign = new Graphics();
    sign
      .moveTo(0, -r * 0.2)
      .lineTo(0, -size * 0.34)
      .stroke({ width: 5, color: FENCE_LINE });
    sign
      .roundRect(-size * 0.34, -size * 0.5, size * 0.68, size * 0.22, 8)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
    c.addChild(sign);
    const l = label('WAIT', size * 0.15, ink);
    l.position.set(0, -size * 0.39);
    c.addChild(l);
  }
  return c;
}

/** A bell on a post by the fence; it rings toward the pen. `ready` (CALL in the tray) lights it. */
export function bellArt(size: number, side: Side, ready: boolean) {
  const c = new Container();
  const g = new Graphics();
  const col = ready ? swatch.yellow : { fill: 0xe9d9a8, line: 0xb39a5c };
  g.circle(0, 0, size / 2 - 2)
    .fill(ready ? 0xfff3c4 : cream)
    .stroke({ width: 4, color: ready ? swatch.yellow.line : FENCE_LINE });
  const b = size * 0.24;
  g.moveTo(-b, b * 0.6)
    .quadraticCurveTo(-b, -b * 1.2, 0, -b * 1.2)
    .quadraticCurveTo(b, -b * 1.2, b, b * 0.6)
    .lineTo(b * 1.25, b * 0.9)
    .lineTo(-b * 1.25, b * 0.9)
    .closePath()
    .fill(col.fill)
    .stroke({ width: 4, color: col.line, join: 'round' });
  g.circle(0, b * 1.1, b * 0.25).fill(col.line);
  g.circle(0, -b * 1.35, b * 0.2).fill(col.line);
  c.addChild(g);
  // A small arrow toward the pen, so the bell's pull reads.
  const a = new Graphics();
  const tip = size / 2 - 4;
  a.poly([0, tip + 2, -12, tip - 12, 12, tip - 12]).fill(ready ? swatch.yellow.line : FENCE_LINE);
  a.rotation = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[side];
  c.addChild(a);
  return c;
}

/** A letter tile on the rack; a used one is pale. */
export function tileArt(letter: string, size: number, used: boolean) {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-size / 2, -size / 2 + 5, size, size - 5, 16).fill(used ? 0xd9cdb8 : swatch.brown.light);
  g.roundRect(-size / 2, -size / 2, size, size - 6, 16)
    .fill(used ? 0xefe7da : cream)
    .stroke({ width: 4, color: used ? 0xd9cdb8 : swatch.brown.light });
  c.addChild(g);
  const l = label(letter, size * 0.55, used ? 0xbcae9a : ink);
  l.position.set(0, -2);
  c.addChild(l);
  return c;
}

/** The tray: four slots, filled with the letters spelled so far; green once they spell a call. */
export function trayArt(w: number, h: number, letters: string, whole: boolean) {
  const c = new Container();
  const slot = Math.min(h - 10, w / 4 - 8);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * (slot + 8);
    const ch = letters[i];
    c.addChild(
      new Graphics()
        .roundRect(x - slot / 2, -slot / 2, slot, slot, 12)
        .fill(ch ? (whole ? 0xd9f2c8 : cream) : 0xf3ecdf)
        .stroke({ width: 3, color: ch ? (whole ? swatch.green.line : swatch.brown.light) : 0xd9cdb8 }),
    );
    if (ch) {
      const l = label(ch, slot * 0.6, ink);
      l.position.set(x, 0);
      c.addChild(l);
    }
  }
  return c;
}

/** The back arrow: a letter off the tray, or the last move undone. */
export function backArt(s: number, live: boolean) {
  const g = new Graphics();
  const col = live ? swatch.orange : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 4, color: col.line });
  g.arc(4, 4, 22, Math.PI * 1.05, Math.PI * 2.35).stroke({ width: 8, color: cream, cap: 'round' });
  g.moveTo(-26, -8).lineTo(-16, 10).lineTo(-4, -6).closePath().fill(cream);
  return g;
}

/** The herd: `n` sheep huddled together, fitting a cell of `size`; the grown-up rung's second herd is brown. */
export function herdArt(size: number, n = 3, coat: 'white' | 'brown' = 'white') {
  const c = new Container();
  const spots: [number, number][] = [
    [-0.18, -0.08],
    [0.16, -0.02],
    [-0.02, 0.22],
    [0.2, 0.26],
  ];
  for (let i = 0; i < n; i++) {
    const s = sheepArt(coat, size * 0.42);
    s.position.set(spots[i][0] * size, spots[i][1] * size + size * 0.1);
    if (i % 2) s.scale.x = -1;
    c.addChild(s);
  }
  return c;
}

/** The island and sticker picture: sheep by a barn under a bell. */
export function iconArt(flock = 3) {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-60, -60, 120, 120, 26).fill(GRASS).stroke({ width: 4, color: GRASS_LINE }),
  );
  const barn = barnArt(90);
  barn.position.set(22, -14);
  c.addChild(barn);
  const herd = herdArt(80, Math.min(4, flock));
  herd.position.set(-14, 16);
  c.addChild(herd);
  return c;
}
