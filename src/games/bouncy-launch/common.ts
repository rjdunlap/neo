import { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { puffs, starPoints } from '../../art/shapes';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SPRING = { fill: 0xc9d3dc, line: 0x8c9aa8 };

/** A soft landing cloud resting on the grass. */
export function padArt(w: number): Graphics {
  const r = w / 4;
  return puffs(
    new Graphics(),
    [
      [-r * 1.4, 0, r],
      [-r * 0.5, -r * 0.5, r * 1.2],
      [r * 0.5, -r * 0.4, r * 1.15],
      [r * 1.4, 0, r],
    ],
    0xffffff,
    0xbfe0f4,
    6,
  );
}

export function starArt(r: number): Graphics {
  return new Graphics()
    .poly(starPoints(r, r * 0.45, 5))
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.yellow.line, join: 'round' });
}
