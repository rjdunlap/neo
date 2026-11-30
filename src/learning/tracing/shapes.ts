import type { Stroke } from './strokes';

/**
 * Shape Trails (Letter Trails level 19): the pre-writing strokes a toddler meets first, in the order they are usually
 * copied (a line down, a line across, a circle). Each is one stroke in the same 0..1 box as the capitals, drawn big.
 * A shape is keyed by a glyph so a round can be a "word" of shapes; the glyph is never shown or spoken.
 */
export const SHAPE_GLYPHS = '|-o';
export type ShapeGlyph = '|' | '-' | 'o';

/** The circle: starts at the top and goes anticlockwise (to the left first, as a c and an o do), closing where it began. */
const CIRCLE_POINTS = 24;
const circle: Stroke = Array.from({ length: CIRCLE_POINTS + 1 }, (_, i) => {
  const a = -Math.PI / 2 - (i / CIRCLE_POINTS) * Math.PI * 2;
  // The first and last points are the top, exactly, so the shape closes without round-off.
  return i === 0 || i === CIRCLE_POINTS
    ? ([0.5, 0.08] as const)
    : ([0.5 + Math.cos(a) * 0.42, 0.5 + Math.sin(a) * 0.42] as const);
});

export const SHAPES: Record<ShapeGlyph, readonly Stroke[]> = {
  '|': [
    [
      [0.5, 0.05],
      [0.5, 0.95],
    ],
  ],
  '-': [
    [
      [0.05, 0.5],
      [0.95, 0.5],
    ],
  ],
  o: [circle],
};

export const isShape = (glyph: string): glyph is ShapeGlyph => glyph in SHAPES;
