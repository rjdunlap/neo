import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { CELL } from './layout';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Colors for the boats besides the ferry. */
export const HULLS: ColorName[] = [
  'blue',
  'green',
  'purple',
  'orange',
  'teal',
  'pink',
  'yellow',
  'brown',
  'blue',
  'green',
];

/** A boat lying sideways in `len` cells, its stern at the left, drawn at the origin. A ferry is red, or yellow for the second one. */
export function boatArt(len: number, ferry: boolean, color: ColorName): Container {
  const w = len * CELL;
  const sw = swatch[color];
  const g = new Graphics()
    .roundRect(6, 16, w - 12, CELL - 32, 30)
    .fill(sw.line)
    .roundRect(6, 10, w - 12, CELL - 32, 30)
    .fill(sw.fill)
    .stroke({ width: 5, color: sw.line })
    .roundRect(22, 26, w - 44, CELL - 62, 16)
    .fill(sw.light);
  if (ferry) {
    // A cabin with a funnel and a flag at the bow.
    g.roundRect(w * 0.2, 22, w * 0.44, CELL - 54, 12)
      .fill(0xffffff)
      .stroke({ width: 4, color: swatch.white.line });
    g.roundRect(w * 0.34, 8, 22, 22, 6)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
    g.moveTo(w - 26, 18)
      .lineTo(w - 26, -4)
      .stroke({ width: 4, color: swatch.brown.line, cap: 'round' });
    g.poly([w - 26, -4, w - 6, 3, w - 26, 10])
      .fill(swatch.yellow.fill)
      .stroke({ width: 2, color: swatch.yellow.line, join: 'round' });
    for (const x of [0.28, 0.4, 0.52])
      g.circle(w * x, 42, 6)
        .fill(swatch.blue.light)
        .stroke({ width: 2, color: swatch.blue.line });
  } else {
    for (let i = 0; i < len; i++)
      g.circle(CELL * (i + 0.5), 40, 9)
        .fill(0xffffff)
        .stroke({ width: 3, color: sw.line });
  }
  const c = new Container();
  c.addChild(g);
  return c;
}
