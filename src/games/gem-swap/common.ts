import type { Graphics } from 'pixi.js';
import { RAINBOW, swatch } from '../../art/palette';
import { shapePath, SHAPES } from '../../art/shapes';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function gem(g: Graphics, kind: number, size: number) {
  const color = swatch[RAINBOW[kind]];
  shapePath(g, SHAPES[kind], size).fill(color.fill).stroke({ width: 4, color: color.line });
}
