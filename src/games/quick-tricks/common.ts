import { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import type { Sock } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

// ----- drawings -----

export function leafArt(width: number): Graphics {
  const h = Math.max(60, width * 0.28);
  return new Graphics()
    .moveTo(-width / 2, 0)
    .quadraticCurveTo(0, -h, width / 2, 0)
    .quadraticCurveTo(0, h * 0.55, -width / 2, 0)
    .fill(swatch.green.fill)
    .stroke(line(swatch.green.line, 5))
    .moveTo(-width / 2 + 16, 0)
    .lineTo(width / 2 - 12, -4)
    .stroke(line(swatch.green.line, 4));
}

export function sockArt(sock: Sock, s = 2.2): Graphics {
  const sw = swatch[sock.color];
  const g = new Graphics()
    .moveTo(-12 * s, -30 * s)
    .lineTo(12 * s, -30 * s)
    .lineTo(12 * s, 4 * s)
    .quadraticCurveTo(34 * s, 4 * s, 34 * s, 18 * s)
    .quadraticCurveTo(34 * s, 30 * s, 16 * s, 30 * s)
    .lineTo(-6 * s, 30 * s)
    .quadraticCurveTo(-12 * s, 30 * s, -12 * s, 20 * s)
    .closePath()
    .fill(sw.fill)
    .stroke(line(sw.line, 5));
  if (sock.pattern === 'stripes')
    for (const y of [-22, -12, -2]) g.rect(-11 * s, y * s, 22 * s, 4 * s).fill(0xffffff);
  if (sock.pattern === 'dots')
    for (const [x, y] of [
      [-5, -20],
      [5, -10],
      [-4, 0],
      [18, 18],
      [6, 20],
    ])
      g.circle(x * s, y * s, 3 * s).fill(0xffffff);
  return g;
}

export function plankArt(length: number): Graphics {
  return new Graphics().roundRect(0, -12, length, 24, 10).fill(wood.fill).stroke(line(wood.line, 5));
}
