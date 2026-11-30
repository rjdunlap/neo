import type { Graphics } from 'pixi.js';
import { ink, swatch } from './palette';

export function drawBee(g: Graphics, x: number, y: number) {
  g.ellipse(x - 4, y - 12, 7, 9)
    .ellipse(x + 5, y - 12, 7, 9)
    .fill({ color: swatch.white.fill, alpha: 0.85 });
  g.ellipse(x, y, 13, 9).fill(swatch.yellow.fill).stroke({ color: ink, width: 2 });
  g.rect(x - 3, y - 8, 4, 16)
    .rect(x + 5, y - 7, 3, 14)
    .fill(ink);
}
