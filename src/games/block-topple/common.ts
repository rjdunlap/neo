import { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { BALL_R, type Block } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function ballArt(alpha = 1): Graphics {
  return new Graphics()
    .circle(0, 0, BALL_R)
    .fill({ color: swatch.pink.fill, alpha })
    .stroke({ width: 4, color: swatch.pink.line, alpha })
    .circle(-9, -10, 8)
    .fill({ color: 0xffffff, alpha: 0.6 * alpha });
}

export function blockArt(b: Block): Graphics {
  const s = swatch[b.color];
  const g = new Graphics()
    .roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 10)
    .fill(s.fill)
    .stroke({ width: 4, color: s.line });
  // Wood grain.
  for (let k = 1; k <= 2; k++) {
    const y = b.y0 + ((b.y1 - b.y0) * k) / 3;
    g.moveTo(b.x0 + 16, y)
      .quadraticCurveTo((b.x0 + b.x1) / 2, y + 8, b.x1 - 16, y)
      .stroke({ width: 3, color: s.light, alpha: 0.8 });
  }
  return g;
}
