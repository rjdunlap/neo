import { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { puffs } from '../../art/shapes';
import type { Weather } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/** A small picture of a weather: a sun, a rain cloud, a snowflake or three wind curls with a leaf, centered on (0, 0). */
export function weatherIcon(w: Weather, size = 60): Graphics {
  const g = new Graphics();
  const s = size / 60;
  if (w === 'windy') {
    for (const [y, len] of [
      [-16, 44],
      [2, 56],
      [20, 40],
    ] as const) {
      const x0 = -len / 2;
      g.moveTo(x0 * s, y * s)
        .lineTo((x0 + len - 12) * s, y * s)
        .quadraticCurveTo((x0 + len + 4) * s, (y - 2) * s, (x0 + len) * s, (y - 12) * s)
        .quadraticCurveTo((x0 + len - 6) * s, (y - 18) * s, (x0 + len - 10) * s, (y - 10) * s);
    }
    g.stroke(line(swatch.blue.line, 5 * s));
    g.ellipse(-22 * s, 24 * s, 11 * s, 6 * s)
      .fill(swatch.green.fill)
      .stroke(line(swatch.green.line, 2 * s));
  } else if (w === 'sunny') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.moveTo(Math.cos(a) * 30 * s, Math.sin(a) * 30 * s).lineTo(Math.cos(a) * 42 * s, Math.sin(a) * 42 * s);
    }
    g.stroke(line(swatch.yellow.line, 5 * s))
      .circle(0, 0, 24 * s)
      .fill(swatch.yellow.fill)
      .stroke(line(swatch.yellow.line, 4 * s));
  } else if (w === 'rainy') {
    for (const x of [-16, 0, 16]) g.moveTo(x * s, 14 * s).lineTo((x - 5) * s, 32 * s);
    g.stroke(line(swatch.blue.fill, 5 * s));
    puffs(
      g,
      [
        [-18 * s, 0, 16 * s],
        [4 * s, -10 * s, 20 * s],
        [22 * s, 2 * s, 14 * s],
      ],
      swatch.white.light,
      swatch.white.line,
      4 * s,
    );
  } else {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      g.moveTo(-Math.cos(a) * 30 * s, -Math.sin(a) * 30 * s).lineTo(
        Math.cos(a) * 30 * s,
        Math.sin(a) * 30 * s,
      );
    }
    g.stroke(line(swatch.blue.line, 6 * s))
      .circle(0, 0, 7 * s)
      .fill(swatch.blue.light);
  }
  return g;
}
