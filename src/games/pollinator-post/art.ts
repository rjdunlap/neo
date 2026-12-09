import { Container, Graphics } from 'pixi.js';
import { drawBee } from '../../art/bee';
import { cream, grass, ink, swatch } from '../../art/palette';
import type { FlowerKind } from './logic';

const PETALS = { star: swatch.yellow, bell: swatch.pink, cup: swatch.blue, heart: swatch.purple };

/** A heart pointing away from (x, y) along `angle`, its tip at the centre side; `r` is its length. */
function heart(g: Graphics, x: number, y: number, r: number, angle: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  // Points in the heart's own frame: +v runs from the tip out to the notch.
  const at = (u: number, v: number): [number, number] => [x + v * c - u * s, y + v * s + u * c];
  g.moveTo(...at(0, 0))
    .bezierCurveTo(...at(-0.75 * r, 0.25 * r), ...at(-0.62 * r, 1.05 * r), ...at(0, 0.78 * r))
    .bezierCurveTo(...at(0.62 * r, 1.05 * r), ...at(0.75 * r, 0.25 * r), ...at(0, 0))
    .closePath();
}
export const BEE_COLORS = [swatch.teal, swatch.purple] as const;

export function pollen(g: Graphics, kind: FlowerKind, x: number, y: number, r: number, large = false) {
  const color = PETALS[kind];
  if (kind === 'star') g.star(x, y, 5, r, r * 0.54);
  if (kind === 'bell') {
    g.moveTo(x - r, y + r * 0.52)
      .quadraticCurveTo(x - r * 0.72, y + r * 0.05, x - r * 0.66, y - r * 0.38)
      .quadraticCurveTo(x, y - r * 1.58, x + r * 0.66, y - r * 0.38)
      .quadraticCurveTo(x + r * 0.72, y + r * 0.05, x + r, y + r * 0.52)
      .quadraticCurveTo(x, y + r, x - r, y + r * 0.52)
      .closePath();
  }
  if (kind === 'heart') {
    // A pollen dot is one small heart, point down; the flower is four heart petals around its middle.
    if (large) for (let i = 0; i < 4; i++) heart(g, x, y, r * 1.05, (i * Math.PI) / 2 - Math.PI / 4);
    else heart(g, x, y + r * 0.62, r * 1.3, -Math.PI / 2);
  }
  if (kind === 'cup') {
    g.moveTo(x - r, y - r * 0.5)
      .quadraticCurveTo(x, y - r * 0.26, x + r, y - r * 0.5)
      .quadraticCurveTo(x + r * 0.79, y + r, x, y + r)
      .quadraticCurveTo(x - r * 0.79, y + r, x - r, y - r * 0.5)
      .closePath();
  }
  g.fill(large ? color.fill : color.line);
  if (large) g.stroke({ color: color.line, width: r * 0.07, join: 'round' });
}

export function head(
  g: Graphics,
  kind: FlowerKind,
  x: number,
  y: number,
  r: number,
  sip = 0,
  helped = false,
) {
  pollen(g, kind, x, y, r, true);
  g.circle(x, y, r * 0.31)
    .fill(cream)
    .stroke({ color: PETALS[kind].line, width: r * 0.03 });
  const d = r * 0.22 * (1 - sip * 0.86);
  g.moveTo(x, y - d)
    .quadraticCurveTo(x + d * 1.85, y + d, x, y + d)
    .quadraticCurveTo(x - d * 1.85, y + d, x, y - d)
    .fill(swatch.blue.light);
  g.circle(x - d * 0.2, y + d * 0.25, d * 0.22).fill(swatch.white.fill);
  if (helped) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      pollen(g, kind, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.083);
    }
  }
}

export function plant(g: Graphics, r: number) {
  g.moveTo(0, 0)
    .quadraticCurveTo(-6, r * 0.63, 0, r * 1.27)
    .stroke({ color: swatch.green.line, width: r * 0.09, cap: 'round' });
  g.ellipse(r * 0.2, r * 0.91, r * 0.24, r * 0.09)
    .ellipse(-r * 0.21, r * 0.78, r * 0.25, r * 0.1)
    .fill(swatch.green.fill);
}

export function pod(g: Graphics, r: number) {
  g.ellipse(0, 0, r * 0.58, r * 0.25)
    .fill(swatch.green.light)
    .stroke({ color: swatch.green.line, width: 3 });
  for (const dx of [-0.29, 0, 0.29]) g.circle(r * dx, 0, r * 0.08).fill(swatch.green.line);
}

export function beePicture(scale: number) {
  const g = new Graphics();
  drawBee(g, 0, 0);
  g.circle(-9, -2, 1.5).fill(ink);
  g.scale.set(scale);
  return g;
}

export function hive(g: Graphics) {
  g.roundRect(-58, -44, 116, 92, 27)
    .fill(swatch.orange.light)
    .stroke({ color: swatch.orange.line, width: 4 });
  for (const y of [-24, 0, 24])
    g.moveTo(-45, y).lineTo(45, y).stroke({ color: swatch.orange.fill, width: 8, cap: 'round' });
  g.ellipse(0, 28, 13, 17).fill(swatch.brown.line);
  g.moveTo(-67, -38)
    .lineTo(0, -67)
    .lineTo(67, -38)
    .closePath()
    .fill(swatch.orange.fill)
    .stroke({ color: swatch.orange.line, width: 4, join: 'round' });
}

export function icon(kind: FlowerKind, sticker = false) {
  const g = new Graphics();
  g.ellipse(0, -5, 63, 9).fill(grass);
  head(g, kind, -38, -39, 29, 0, sticker);
  head(g, kind, 39, -35, 27);
  for (const x of [-19, 0, 19]) pollen(g, kind, x, -41, 4);
  const bee = beePicture(1.65);
  bee.y = -59;
  const picture = new Container();
  picture.addChild(g, bee);
  return picture;
}

/** Level 5's thought cloud: three puffs and three rising dots toward the bee (about 48 units, decorative). */
export function thought(g: Graphics, x: number, y: number, line: number) {
  for (const [dx, dy, r] of [
    [16, 30, 3.5],
    [10, 22, 5],
  ] as const)
    g.circle(x + dx, y + dy, r)
      .fill(swatch.white.fill)
      .stroke({ color: line, width: 2 });
  for (const [dx, dy, r] of [
    [-8, 4, 12],
    [6, -4, 14],
    [-6, -10, 11],
  ] as const)
    g.circle(x + dx, y + dy, r)
      .fill(swatch.white.fill)
      .stroke({ color: line, width: 2.5 });
  for (const [dx, dy, r] of [
    [-8, 4, 10],
    [6, -4, 12],
    [-6, -10, 9],
  ] as const)
    g.circle(x + dx, y + dy, r).fill(swatch.white.fill);
}
