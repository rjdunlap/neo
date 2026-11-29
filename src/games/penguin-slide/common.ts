import { Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import type { FishColor } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const ICE = 0xe3f4ff;

export function fishArt(color: FishColor = 'orange'): Graphics {
  const g = new Graphics();
  const { fill, line } = swatch[color];
  g.poly([22, 0, 40, -16, 40, 16]).fill(fill).stroke({ width: 4, color: line, join: 'round' });
  g.ellipse(0, 0, 28, 17).fill(fill).stroke({ width: 4, color: line });
  g.circle(-12, -4, 4).fill(ink);
  return g;
}
