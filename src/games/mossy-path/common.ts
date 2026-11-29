import type { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function flower(g: Graphics, x: number, y: number, size: number, color: number) {
  for (let p = 0; p < 5; p++) {
    const a = (p * Math.PI * 2) / 5;
    g.circle(x + Math.cos(a) * size * 0.65, y + Math.sin(a) * size * 0.65, size * 0.5).fill(color);
  }
  g.circle(x, y, size * 0.35).fill(swatch.yellow.fill);
}
