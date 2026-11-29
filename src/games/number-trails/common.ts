import { Graphics } from 'pixi.js';
import { DIGITS } from './digits';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** The numeral drawn with the same stroke table the game traces, for icons and stickers. */
export function numeralArt(digit: number, width: number, color: number): Graphics {
  const g = new Graphics();
  for (const stroke of DIGITS[String(digit)]) {
    stroke.forEach(([x, y], i) =>
      i === 0 ? g.moveTo(x * width, y * width * 1.4) : g.lineTo(x * width, y * width * 1.4),
    );
    g.stroke({ width: width * 0.16, color, cap: 'round', join: 'round' });
  }
  return g;
}
