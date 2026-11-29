import type { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** The warden's stamp: a red ring with a tick, a little tilted. */
export function stampMark(g: Graphics, x: number, y: number, r: number) {
  g.circle(x, y, r).stroke({ width: Math.max(2, r * 0.16), color: swatch.red.line, alpha: 0.9 });
  g.moveTo(x - r * 0.45, y + r * 0.02)
    .lineTo(x - r * 0.1, y + r * 0.38)
    .lineTo(x + r * 0.5, y - r * 0.38)
    .stroke({ width: Math.max(2, r * 0.2), color: swatch.red.line, cap: 'round', join: 'round', alpha: 0.9 });
}
