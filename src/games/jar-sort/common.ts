import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { jarHeight, JAR_W, PIECE, RIM } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A fruit drawn about 44 units across, centred on (0, 0). Each kind has its own outline so colour is never the only cue. */
export function fruitArt(kind: number, size = 1): Container {
  const g = new Graphics();
  switch (kind) {
    case 0: // strawberry: a rounded heart point-down, seeds, a green cap
      g.moveTo(0, 22)
        .bezierCurveTo(-26, 4, -24, -18, -8, -17)
        .bezierCurveTo(-3, -17, 0, -14, 0, -14)
        .bezierCurveTo(0, -14, 3, -17, 8, -17)
        .bezierCurveTo(24, -18, 26, 4, 0, 22)
        .fill(swatch.red.fill)
        .stroke({ width: 3, color: swatch.red.line, join: 'round' });
      for (const [x, y] of [
        [-8, -5],
        [7, -6],
        [0, 3],
        [-6, 9],
        [6, 9],
        [0, -9],
      ])
        g.ellipse(x, y, 1.8, 2.6).fill(swatch.yellow.light);
      g.poly([-12, -17, -4, -13, 0, -21, 4, -13, 12, -17, 6, -9, -6, -9])
        .fill(swatch.green.fill)
        .stroke({ width: 2, color: swatch.green.line, join: 'round' });
      break;
    case 1: // blueberry: a round berry with a star-shaped crown
      g.circle(0, 2, 20).fill(swatch.blue.fill).stroke({ width: 3, color: swatch.blue.line });
      g.circle(-7, -5, 5).fill({ color: 0xffffff, alpha: 0.35 });
      g.star(0, -8, 5, 7, 3).fill(swatch.blue.line);
      break;
    case 2: // orange: a big round fruit with dimples and a leaf
      g.circle(0, 2, 21).fill(swatch.orange.fill).stroke({ width: 3, color: swatch.orange.line });
      for (const [x, y] of [
        [-9, 0],
        [6, 7],
        [-2, 11],
        [9, -6],
      ])
        g.circle(x, y, 1.6).fill(swatch.orange.line);
      g.ellipse(7, -20, 8, 4).fill(swatch.green.fill).stroke({ width: 2, color: swatch.green.line });
      break;
    case 3: // pear: a small top on a wide bottom, with a stem
      g.circle(0, -6, 11).fill(swatch.green.fill);
      g.circle(0, 8, 16).fill(swatch.green.fill);
      g.moveTo(-11, -6)
        .bezierCurveTo(-11, 0, -16, 2, -16, 8)
        .arc(0, 8, 16, Math.PI, 0, true)
        .bezierCurveTo(16, 2, 11, 0, 11, -6)
        .arc(0, -6, 11, 0, Math.PI, true)
        .stroke({ width: 3, color: swatch.green.line, join: 'round' });
      g.moveTo(0, -17).lineTo(3, -24).stroke({ width: 3, color: swatch.brown.line, cap: 'round' });
      break;
    case 4: // plum: an oval with a crease and a stem
      g.ellipse(0, 2, 17, 21).fill(swatch.purple.fill).stroke({ width: 3, color: swatch.purple.line });
      g.moveTo(-2, -16)
        .bezierCurveTo(-8, -4, -8, 10, -2, 21)
        .stroke({ width: 2, color: swatch.purple.line, alpha: 0.7 });
      g.moveTo(0, -18).lineTo(-3, -25).stroke({ width: 3, color: swatch.brown.line, cap: 'round' });
      g.ellipse(7, -8, 4, 6).fill({ color: 0xffffff, alpha: 0.3 });
      break;
    case 5: // cherries: two small round berries on stems joined at the top, so never a strawberry
      g.moveTo(-10, 6)
        .quadraticCurveTo(-8, -12, 2, -22)
        .stroke({ width: 3, color: swatch.green.line, cap: 'round' });
      g.moveTo(11, 9)
        .quadraticCurveTo(10, -8, 2, -22)
        .stroke({ width: 3, color: swatch.green.line, cap: 'round' });
      g.ellipse(6, -21, 7, 3.5).fill(swatch.green.fill).stroke({ width: 2, color: swatch.green.line });
      g.circle(-10, 11, 11).fill(swatch.red.line).stroke({ width: 3, color: ink, alpha: 0.6 });
      g.circle(11, 13, 11).fill(swatch.red.line).stroke({ width: 3, color: ink, alpha: 0.6 });
      g.circle(-13, 7, 3)
        .fill({ color: 0xffffff, alpha: 0.45 })
        .circle(8, 9, 3)
        .fill({ color: 0xffffff, alpha: 0.45 });
      break;
    default: // lemon: a pointed oval, a bump at each end
      g.moveTo(-24, 2)
        .quadraticCurveTo(-20, -18, 0, -18)
        .quadraticCurveTo(20, -18, 24, 2)
        .quadraticCurveTo(20, 20, 0, 20)
        .quadraticCurveTo(-20, 20, -24, 2)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line, join: 'round' });
      g.ellipse(-8, -7, 6, 3).fill({ color: 0xffffff, alpha: 0.4 });
      for (const [x, y] of [
        [4, -4],
        [10, 6],
        [-4, 9],
      ])
        g.circle(x, y, 1.4).fill(swatch.yellow.line);
  }
  const c = new Container();
  c.addChild(g);
  c.scale.set(size);
  return c;
}

export const JAM = [
  swatch.red.fill,
  swatch.blue.fill,
  swatch.orange.fill,
  swatch.green.fill,
  swatch.purple.fill,
  swatch.pink.fill,
  swatch.yellow.fill,
];

/** An empty glass jar of a capacity, its base at (0, 0). */
export function jarArt(cap: number): Graphics {
  const h = jarHeight(cap);
  const w = JAR_W;
  return new Graphics()
    .roundRect(-w / 2, -h + RIM - 8, w, h - RIM + 8, 22)
    .fill({ color: swatch.teal.light, alpha: 0.45 })
    .stroke({ width: 5, color: swatch.teal.line })
    .roundRect(-w / 2 - 6, -h + RIM - 18, w + 12, 18, 8)
    .fill({ color: swatch.teal.light, alpha: 0.7 })
    .stroke({ width: 4, color: swatch.teal.line })
    .roundRect(-w / 2 + 12, -h + RIM + 6, 10, h - RIM - 30, 5)
    .fill({ color: 0xffffff, alpha: 0.45 });
}

/** Where a jar's `i`-th piece (0 at the bottom) sits, relative to the jar's base. */
export const slotY = (i: number) => -(i * PIECE + PIECE / 2) - 6;
