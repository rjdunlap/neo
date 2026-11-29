import { Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { VERTICES, type Shape } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function shape(shape: Shape, color: ColorName, outline = true) {
  return new Graphics()
    .poly(VERTICES[shape])
    .fill(swatch[color].fill)
    .stroke({ width: outline ? 5 : 0, color: swatch[color].line, join: 'round' });
}
