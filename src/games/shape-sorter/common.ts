import { Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { shapePath, type ShapeKind } from '../../art/shapes';
import { PIECE_R } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Each shape's own color, used while colors still help. */
export const SHAPE_COLOR: Record<ShapeKind, ColorName> = {
  circle: 'red',
  square: 'blue',
  triangle: 'yellow',
  star: 'orange',
  heart: 'pink',
  hexagon: 'green',
  oval: 'teal',
  rectangle: 'purple',
  diamond: 'red',
  pentagon: 'blue',
  trapezoid: 'yellow',
};

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

export function drawPiece(kind: ShapeKind, color: ColorName, scale = 1): Graphics {
  const sw = swatch[color];
  const r = PIECE_R * scale;
  const g = shapePath(new Graphics(), kind, r).fill(sw.fill).stroke(line(sw.line));
  return g.ellipse(-r * 0.35, -r * 0.4, r * 0.14, r * 0.22).fill({ color: 0xffffff, alpha: 0.45 });
}
