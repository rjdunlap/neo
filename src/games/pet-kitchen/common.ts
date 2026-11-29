import { Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function sandwich(parts = 1) {
  if (parts === 3) {
    const g = new Graphics();
    g.moveTo(0, 0)
      .arc(0, 0, 43, -Math.PI / 3, Math.PI / 3)
      .closePath()
      .fill(cream)
      .stroke({ width: 5, color: swatch.brown.line });
    for (const [x, y] of [
      [18, -13],
      [29, 0],
      [18, 13],
    ])
      g.circle(x, y, 4).fill(swatch.red.fill).stroke({ width: 1, color: swatch.red.line });
    return g;
  }
  const g = new Graphics(),
    w = parts === 2 ? 90 : parts === 4 ? 62 : 135,
    h = parts === 2 ? 48 : parts === 4 ? 62 : 110;
  g.roundRect(-w / 2, -h / 2, w, h, 10)
    .fill(swatch.brown.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  g.roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 7).fill(cream);
  g.moveTo(-w / 2 + 10, 0)
    .lineTo(w / 2 - 10, 0)
    .stroke({ width: 6, color: swatch.green.fill });
  return g;
}
/** 0 berry, 1 apple, 2 banana. */
export function fruit(which: number, size = 24) {
  const g = new Graphics();
  if (which === 2) {
    g.moveTo(-size, -size * 0.2)
      .quadraticCurveTo(0, size * 1.2, size, -size * 0.6)
      .quadraticCurveTo(size * 0.1, size * 0.5, -size, -size * 0.2)
      .closePath()
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
    g.rect(size - 3, -size * 0.8, 6, 8).fill(swatch.brown.line);
    return g;
  }
  const s = which ? swatch.green : swatch.red;
  g.circle(0, 0, size).fill(s.fill).stroke({ width: 3, color: s.line });
  g.ellipse(9, -size, 11, 5).fill(swatch.green.line);
  if (!which)
    for (const [x, y] of [
      [-7, -4],
      [7, -4],
      [0, 8],
    ])
      g.circle(x, y, 2).fill(swatch.yellow.fill);
  return g;
}
