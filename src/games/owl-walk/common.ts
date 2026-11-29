import { Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { shapePath } from '../../art/shapes';
import type { Stone } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const OWL_COLORS: ColorName[] = ['purple', 'brown', 'pink'];
export const line = (color: number, width = 5) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/**
 * A stone in its color with its shape on top. On the color levels the shape is a small light mark (every color has its
 * own); on Color or shape it is a big white mark with an ink edge, read on any color, because it matters as much.
 */
export function stoneArt(stone: Stone, bold = false): Graphics {
  const sw = swatch[stone.color];
  const g = new Graphics()
    .ellipse(0, 6, 44, 20)
    .fill({ color: 0x000000, alpha: 0.18 })
    .ellipse(0, 0, 44, 22)
    .fill(sw.fill)
    .stroke(line(sw.line, 4));
  const m = bold
    ? shapePath(new Graphics(), stone.shape, 16).fill(0xffffff).stroke(line(ink, 3))
    : shapePath(new Graphics(), stone.shape, 11).fill(sw.light);
  m.scale.set(1, bold ? 0.8 : 0.7);
  g.addChild(m);
  return g;
}
