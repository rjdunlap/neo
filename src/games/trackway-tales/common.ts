import type { Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import type { Heading, Landmark } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const MUD = 0xb69a78;
export const MUD_DARK = 0x6e5440;
export const MUD_LINE = 0x8a6f52;
export const GHOST = 0x9a9aa8;
/** Level 5's little walker: lighter, sandier prints with a crayon outline in a darker shade of their own colour. */
export const LITTLE = wood.light;
export const LITTLE_LINE = wood.line;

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

/** A little walker's print: a sandy pad over a slightly larger darker one, so it reads as outlined. */
export function drawLittlePad(g: Graphics, x: number, y: number, heading: Heading, alpha = 1, s = 0.6) {
  drawPad(g, x, y, heading, LITTLE_LINE, alpha, s * 1.14);
  drawPad(g, x, y, heading, LITTLE, alpha, s);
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

/**
 * A level 4 landmark, about 36 units across, sitting on (x, y) as on the strip's top edge: paper cut-outs with a
 * crayon outline, shore things the island already draws.
 */
export function drawLandmark(g: Graphics, id: Landmark, x: number, y: number, s = 1) {
  const line = { width: 3 * s, color: ink, alpha: 0.75, join: 'round' as const, cap: 'round' as const };
  if (id === 'shell') {
    g.moveTo(x - 18 * s, y)
      .arc(x, y, 18 * s, Math.PI, 0)
      .closePath()
      .fill(swatch.pink.fill)
      .stroke(line);
    for (const a of [-0.75, -0.25, 0.25, 0.75])
      g.moveTo(x, y)
        .lineTo(x + Math.sin(a) * 16 * s, y - Math.cos(a) * 16 * s)
        .stroke({ ...line, width: 2 * s, color: swatch.pink.line, alpha: 1 });
  } else if (id === 'stick') {
    g.moveTo(x - 18 * s, y - 4 * s)
      .lineTo(x + 18 * s, y - 12 * s)
      .stroke({ ...line, width: 9 * s, color: wood.line, alpha: 1 });
    g.moveTo(x - 18 * s, y - 4 * s)
      .lineTo(x + 18 * s, y - 12 * s)
      .stroke({ ...line, width: 5 * s, color: wood.fill, alpha: 1 });
    g.moveTo(x + 4 * s, y - 8 * s)
      .lineTo(x + 10 * s, y - 22 * s)
      .stroke({ ...line, width: 4 * s, color: wood.line, alpha: 1 });
  } else if (id === 'fern') {
    g.moveTo(x, y)
      .quadraticCurveTo(x + 2 * s, y - 20 * s, x + 8 * s, y - 34 * s)
      .stroke({ ...line, width: 3 * s, color: swatch.green.line, alpha: 1 });
    for (let i = 0; i < 4; i++) {
      const fy = y - 8 * s - i * 7 * s,
        fx = x + 1.5 * s + i * 1.6 * s,
        len = (16 - i * 3) * s;
      g.ellipse(fx - len / 2, fy, len / 2, 3.5 * s).fill(swatch.green.fill);
      g.ellipse(fx + len / 2, fy - 2 * s, len / 2, 3.5 * s).fill(swatch.green.fill);
    }
  } else {
    g.moveTo(x - 18 * s, y)
      .quadraticCurveTo(x - 18 * s, y - 22 * s, x - 2 * s, y - 24 * s)
      .quadraticCurveTo(x + 18 * s, y - 22 * s, x + 18 * s, y)
      .closePath()
      .fill(swatch.white.line)
      .stroke(line);
    g.ellipse(x - 6 * s, y - 15 * s, 6 * s, 3 * s).fill({ color: 0xffffff, alpha: 0.4 });
  }
}
