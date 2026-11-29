import { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const PARCHMENT = 0xf3e2b8;

export function chestArt(): Graphics {
  return new Graphics()
    .roundRect(-30, -10, 60, 34, 6)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line })
    .roundRect(-30, -28, 60, 22, 10)
    .fill(wood.light)
    .stroke({ width: 4, color: wood.line })
    .rect(-6, -12, 12, 14)
    .fill(swatch.yellow.fill)
    .circle(0, -30, 6)
    .fill(swatch.yellow.light);
}
