import type { Graphics } from 'pixi.js';
import { ink } from '../../art/palette';
import type { Picture } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const MUD = 0xa89a86;
export const MUD_LINE = 0x7d705f;
export const SEA = 0x7cc7ec;
/** The rock colour of a pictured layer: a twin pair shares it, plain mud never tells. */
export const ROCK: Record<Picture, number> = {
  curl: 0xe2b77a,
  fan: 0xc9d48f,
  ribbon: 0xe8c9a6,
  dot: 0xd4a58a,
};

/* Art -------------------------------------------------------------------------------------------- */

/** One invented creature as a flat dark-ink symbol about 60 units across, centred on (x, y). */
export function drawPicture(g: Graphics, p: Picture, x: number, y: number, s = 1, alpha = 1) {
  const st = { width: 5 * s, color: ink, alpha, cap: 'round' as const, join: 'round' as const };
  if (p === 'curl') {
    const pts: number[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.42,
        r = (4 + i * 0.62) * s;
      pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke(st);
  } else if (p === 'fan') {
    const bx = x,
      by = y + 24 * s;
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.32;
      g.moveTo(bx, by).lineTo(bx + Math.cos(a) * 46 * s, by + Math.sin(a) * 46 * s);
    }
    g.stroke(st);
    g.moveTo(bx, by)
      .lineTo(bx, by + 8 * s)
      .stroke(st);
  } else if (p === 'ribbon') {
    g.ellipse(x - 6 * s, y, 22 * s, 11 * s).stroke(st);
    g.moveTo(x + 16 * s, y)
      .quadraticCurveTo(x + 26 * s, y - 14 * s, x + 34 * s, y)
      .quadraticCurveTo(x + 42 * s, y + 14 * s, x + 50 * s, y - 2 * s)
      .stroke(st);
    g.circle(x - 18 * s, y - 2 * s, 2.5 * s).fill({ color: ink, alpha });
  } else {
    g.circle(x + 4 * s, y - 4 * s, 18 * s).stroke(st);
    for (const [dx, dy] of [
      [-4, -10],
      [10, -8],
      [2, 4],
      [14, 4],
    ])
      g.circle(x + (4 + dx) * s, y + (-4 + dy) * s, 3 * s).fill({ color: ink, alpha });
    g.moveTo(x - 26 * s, y + 16 * s)
      .lineTo(x + 26 * s, y + 16 * s)
      .stroke(st);
    g.moveTo(x - 20 * s, y + 16 * s)
      .lineTo(x - 28 * s, y + 2 * s)
      .stroke(st);
  }
}

/** A wavy line across a width: the sea-worn edge where rock was taken. */
export function wavy(g: Graphics, x0: number, x1: number, y: number, amp = 7, color = 0x3d6f8f, width = 5) {
  const n = 6,
    w = (x1 - x0) / n;
  g.moveTo(x0, y);
  for (let i = 0; i < n; i++)
    g.quadraticCurveTo(x0 + w * (i + 0.5), y + (i % 2 ? amp : -amp) * 1.6, x0 + w * (i + 1), y);
  g.stroke({ width, color, cap: 'round' });
}
