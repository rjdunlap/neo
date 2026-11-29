import { Graphics } from 'pixi.js';
import { cream, shadow, swatch, wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Three seeded tray looks. Orange stays for the hint rings and blue for the selection ring. */
export const LOOKS = [
  {
    name: 'oak',
    sky: swatch.teal.light,
    tray: wood.fill,
    edge: wood.line,
    rim: wood.light,
    deep: wood.line,
    marbles: [swatch.teal, swatch.blue, swatch.purple],
  },
  {
    name: 'slate',
    sky: swatch.blue.light,
    tray: swatch.white.line,
    edge: shadow,
    rim: swatch.white.light,
    deep: shadow,
    marbles: [swatch.green, swatch.teal, swatch.white],
  },
  {
    name: 'birch',
    sky: swatch.yellow.light,
    tray: swatch.white.light,
    edge: swatch.brown.line,
    rim: swatch.brown.light,
    deep: swatch.brown.line,
    marbles: [swatch.orange, swatch.red, swatch.pink],
  },
] as const;
export type Look = (typeof LOOKS)[number];
export function marbleArt(seed = 0, marbles: Look['marbles'] = LOOKS[0].marbles, r = 29): Graphics {
  const color = marbles[Math.abs(seed) % 3];
  return new Graphics()
    .circle(0, 0, r)
    .fill(color.fill)
    .stroke({ color: color.line, width: r / 7 })
    .arc(0, 0, r * 0.62, -2.5, -0.7)
    .stroke({ color: cream, width: r / 6, cap: 'round' });
}
