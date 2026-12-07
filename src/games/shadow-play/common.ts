import type { Graphics } from 'pixi.js';
import { cream, shadow, swatch, toward, wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SHADE = toward(shadow, 0xffffff, 0.28);
export const CLOTH = toward(cream, 0xffffff, 0.5);
/** Level 5's half-shadow, where only one of the two lamps is blocked. */
export const PALE = toward(SHADE, CLOTH, 0.62);

export function lamp(g: Graphics, x: number, y: number, s: number, lit: boolean) {
  const glass = lit ? swatch.yellow : swatch.white;
  if (lit) g.circle(x, y - 10 * s, 20 * s).fill({ color: swatch.yellow.light, alpha: 0.8 });
  g.roundRect(x - 8 * s, y, 16 * s, 10 * s, 3 * s).fill(wood.line);
  g.circle(x, y - 10 * s, 11 * s)
    .fill(glass.fill)
    .stroke({ color: glass.line, width: 3 * s });
}
