import type { Graphics } from 'pixi.js';
import { ink } from '../../art/palette';
import type { Heading } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const MUD = 0xb69a78;
export const MUD_DARK = 0x6e5440;
export const MUD_LINE = 0x8a6f52;
export const GHOST = 0x9a9aa8;

/* Art -------------------------------------------------------------------------------------------- */

/** A footprint pad about 70 units across with three toes on the side it points to. */
export function drawPad(
  g: Graphics,
  x: number,
  y: number,
  heading: Heading,
  color: number,
  alpha = 1,
  s = 1,
) {
  g.ellipse(x - heading * 6 * s, y, 24 * s, 18 * s).fill({ color, alpha });
  for (const dy of [-13, 0, 13])
    g.circle(x + heading * (24 - Math.abs(dy) * 0.3) * s, y + dy * s, 6.5 * s).fill({ color, alpha });
}

/** The mud walker: a plain gray two-footed silhouette with a nub on the side it walks toward. No face. */
export function drawWalker(g: Graphics, heading: Heading, lift = 0) {
  g.clear();
  g.ellipse(0, 6, 22, 6).fill({ color: ink, alpha: 0.12 });
  const y = -lift;
  g.moveTo(-10, y - 6)
    .lineTo(-12, y + 6)
    .moveTo(10, y - 6)
    .lineTo(12, y + 6)
    .stroke({ width: 7, color: GHOST, cap: 'round' });
  g.ellipse(0, y - 34, 28, 30)
    .fill(GHOST)
    .stroke({ width: 4, color: 0x6f6f80 });
  g.ellipse(heading * 26, y - 44, 12, 8)
    .fill(GHOST)
    .stroke({ width: 3, color: 0x6f6f80 });
}
