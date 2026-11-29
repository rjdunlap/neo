import type { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function lantern(g: Graphics, x: number, y: number, k: number, lit = false) {
  g.roundRect(x - 14 * k, y - 30 * k, 28 * k, 8 * k, 3 * k).fill(wood.line);
  g.roundRect(x - 20 * k, y - 22 * k, 40 * k, 46 * k, 9 * k)
    .fill(lit ? swatch.yellow.light : swatch.yellow.fill)
    .stroke({ width: 4 * k, color: wood.line });
  g.circle(x, y + 2 * k, 9 * k).fill(lit ? 0xffffff : swatch.orange.fill);
  g.roundRect(x - 16 * k, y + 24 * k, 32 * k, 7 * k, 3 * k).fill(wood.line);
}

export function paw(g: Graphics, x: number, y: number, k: number) {
  const c = swatch.purple.fill;
  g.ellipse(x, y + 10 * k, 20 * k, 16 * k).fill(c);
  for (const [dx, dy] of [
    [-20, -10],
    [-7, -22],
    [7, -22],
    [20, -10],
  ])
    g.circle(x + dx * k, y + dy * k, 7.5 * k).fill(c);
}
