import { Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { BH, BW } from './layout';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 5) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

export function blockArt(color: ColorName): Graphics {
  const sw = swatch[color];
  return new Graphics()
    .roundRect(-BW / 2, -BH, BW, BH, 10)
    .fill(sw.fill)
    .stroke(line(sw.line, 5))
    .circle(0, -BH / 2, 13)
    .fill(sw.light);
}
