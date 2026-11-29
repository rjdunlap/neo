import { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function flower(color: number, grown: boolean): Graphics {
  const g = new Graphics()
    .moveTo(0, 30)
    .lineTo(0, -10)
    .stroke({ width: 6, color: swatch.green.line })
    .ellipse(-12, 10, 15, 7)
    .ellipse(12, 0, 15, 7)
    .fill(swatch.green.fill);
  if (grown) {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      g.circle(Math.cos(a) * 17, -23 + Math.sin(a) * 17, 12).fill(color);
    }
    g.circle(0, -23, 10).fill(swatch.yellow.fill);
  } else g.ellipse(0, -15, 8, 12).fill(swatch.green.fill);
  return g;
}
