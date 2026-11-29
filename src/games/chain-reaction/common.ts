import { Circle, Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { Ramp } from './logic';
import { PART_HIT_R } from './layout';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A chunky wooden ramp. The pale groove shows exactly where the marble will leave it. */
export function rampArt(ramp: Ramp, loose = false): Container {
  const c = new Container();
  const fill = loose ? (ramp === 'left' ? swatch.purple.fill : swatch.teal.fill) : wood.fill;
  const line = loose ? (ramp === 'left' ? swatch.purple.line : swatch.teal.line) : wood.line;
  const g = new Graphics().roundRect(-48, -44, 96, 88, 22).fill(fill).stroke({ width: 6, color: line });
  const end = ramp === 'left' ? -34 : 34;
  g.moveTo(0, -28).lineTo(end, 25).stroke({ width: 18, color: cream, cap: 'round' });
  g.circle(0, -28, 10).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
  g.circle(end, 25, 10).fill(swatch.blue.light).stroke({ width: 3, color: swatch.blue.line });
  c.addChild(g);
  c.hitArea = new Circle(0, 0, PART_HIT_R);
  return c;
}

/** Level 10's spring: a green pad on a coil in a wooden socket. Fixed, so it never takes a touch. */
export function springArt(): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-48, -44, 96, 88, 22)
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line });
  const coil = new Graphics().moveTo(-22, 30);
  [-22, 22, -22, 22, -22].forEach((x, i) => coil.lineTo(-x, 30 - (i + 1) * 10));
  coil.stroke({ width: 7, color: ink, cap: 'round', join: 'round' });
  const pad = new Graphics()
    .roundRect(-34, -34, 68, 18, 9)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line });
  const base = new Graphics().roundRect(-30, 28, 60, 10, 5).fill(swatch.green.line);
  c.addChild(g, base, coil, pad);
  c.label = 'spring';
  return c;
}
/** A bell; level 9 gives each marble its own bell, tinted its colour with that marble on its face. */
export function bellArt(small = false, marble?: { fill: number; line: number; light: number }): Container {
  const c = new Container();
  const s = small ? 0.72 : 1;
  const g = new Graphics();
  g.moveTo(-34 * s, 18 * s)
    .quadraticCurveTo(-28 * s, -35 * s, 0, -42 * s)
    .quadraticCurveTo(28 * s, -35 * s, 34 * s, 18 * s)
    .lineTo(42 * s, 28 * s)
    .lineTo(-42 * s, 28 * s)
    .closePath()
    .fill(marble?.light ?? swatch.yellow.fill)
    .stroke({ width: 6 * s, color: marble?.line ?? swatch.yellow.line, join: 'round' });
  if (marble) g.circle(0, -8, 15).fill(marble.fill).stroke({ width: 4, color: marble.line });
  g.circle(0, 37 * s, 10 * s)
    .fill(swatch.orange.fill)
    .stroke({ width: 4 * s, color: swatch.orange.line });
  g.roundRect(-12 * s, -53 * s, 24 * s, 15 * s, 7 * s)
    .fill(wood.fill)
    .stroke({ width: 4 * s, color: wood.line });
  c.addChild(g);
  return c;
}
