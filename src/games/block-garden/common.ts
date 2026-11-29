import type { Graphics } from 'pixi.js';
import { ink, swatch, type Swatch } from '../../art/palette';
import type { Family, FlowerKind } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Each family's colour and pattern, so pieces in a tray differ by shape and pattern, never by colour alone. */
export const LOOK: Record<
  Family,
  { sw: Swatch; pattern: 'dots' | 'stripes' | 'rings' | 'plain' | 'cross' | 'leaf' }
> = {
  mono: { sw: swatch.pink, pattern: 'dots' },
  domino: { sw: swatch.blue, pattern: 'stripes' },
  I3: { sw: swatch.orange, pattern: 'rings' },
  corner3: { sw: swatch.purple, pattern: 'dots' },
  square2: { sw: swatch.yellow, pattern: 'cross' },
  I4: { sw: swatch.teal, pattern: 'stripes' },
  L4: { sw: swatch.red, pattern: 'leaf' },
  J4: { sw: swatch.pink, pattern: 'leaf' },
  T4: { sw: swatch.green, pattern: 'rings' },
  S4: { sw: swatch.blue, pattern: 'dots' },
  Z4: { sw: swatch.orange, pattern: 'cross' },
  I5: { sw: swatch.purple, pattern: 'stripes' },
  corner5: { sw: swatch.teal, pattern: 'plain' },
  square3: { sw: swatch.red, pattern: 'rings' },
};

export const SOIL = { fill: 0x9a6b47, line: 0x6e4a30, light: 0xb8865e };
export const STONE = { fill: 0xb9b6ad, line: 0x7d7a72 };

/** One seed-tray square of a piece, `s` units across, its top-left at (x, y). */
export function seedSquare(g: Graphics, x: number, y: number, s: number, family: Family) {
  const { sw, pattern } = LOOK[family];
  const pad = s * 0.05;
  g.roundRect(x + pad, y + pad, s - 2 * pad, s - 2 * pad, s * 0.16)
    .fill(sw.fill)
    .stroke({ width: Math.max(2, s * 0.05), color: sw.line });
  const cx = x + s / 2,
    cy = y + s / 2,
    k = s / 100;
  switch (pattern) {
    case 'dots':
      for (const [dx, dy] of [
        [-18, -18],
        [18, -18],
        [-18, 18],
        [18, 18],
      ])
        g.circle(cx + dx * k, cy + dy * k, 7 * k).fill(sw.light);
      break;
    case 'stripes':
      for (const d of [-20, 0, 20])
        g.roundRect(cx - 28 * k, cy + d * k - 4 * k, 56 * k, 8 * k, 4 * k).fill(sw.light);
      break;
    case 'rings':
      g.circle(cx, cy, 22 * k).stroke({ width: 7 * k, color: sw.light });
      break;
    case 'cross':
      g.roundRect(cx - 5 * k, cy - 26 * k, 10 * k, 52 * k, 5 * k)
        .fill(sw.light)
        .roundRect(cx - 26 * k, cy - 5 * k, 52 * k, 10 * k, 5 * k)
        .fill(sw.light);
      break;
    case 'leaf':
      g.ellipse(cx, cy, 12 * k, 24 * k).fill(sw.light);
      break;
    default:
      g.circle(cx, cy, 9 * k).fill(sw.light);
  }
}

export function flowerArt(
  g: Graphics,
  x: number,
  y: number,
  size: number,
  color: number,
  kind: FlowerKind = 'poppy',
) {
  switch (kind) {
    case 'tulip':
      // A tulip cup: two side petals and a taller middle one.
      g.ellipse(x - size * 0.26, y + size * 0.05, size * 0.28, size * 0.46).fill(color);
      g.ellipse(x + size * 0.26, y + size * 0.05, size * 0.28, size * 0.46).fill(color);
      g.ellipse(x, y - size * 0.08, size * 0.28, size * 0.52)
        .fill(color)
        .stroke({ width: 2, color: ink, alpha: 0.2 });
      return;
    case 'daisy':
      // A daisy ring: eight white petals round a yellow middle.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.circle(x + Math.cos(a) * size * 0.5, y + Math.sin(a) * size * 0.5, size * 0.2)
          .fill(swatch.white.fill)
          .stroke({ width: 1.5, color: swatch.white.line });
      }
      g.circle(x, y, size * 0.3)
        .fill(swatch.yellow.fill)
        .stroke({ width: 2, color: swatch.yellow.line });
      return;
    case 'sunflower':
      // A sunflower disc: a ring of yellow petals round a brown middle.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        g.circle(x + Math.cos(a) * size * 0.52, y + Math.sin(a) * size * 0.52, size * 0.2).fill(
          swatch.yellow.fill,
        );
      }
      g.circle(x, y, size * 0.36)
        .fill(swatch.brown.line)
        .stroke({ width: 2, color: swatch.brown.fill });
      return;
    default:
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.circle(x + Math.cos(a) * size * 0.45, y + Math.sin(a) * size * 0.45, size * 0.32).fill(color);
      }
      g.circle(x, y, size * 0.28)
        .fill(swatch.yellow.fill)
        .stroke({ width: 2, color: swatch.yellow.line });
  }
}

export const PETALS = [
  swatch.pink.fill,
  swatch.red.fill,
  swatch.purple.fill,
  swatch.orange.fill,
  swatch.blue.fill,
];
