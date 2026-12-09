import type { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { ellipsePoints, paperLine } from '../../art/paper';

/** The ring round the picked piece or slot: a soft crayon-blue paper line, a little thicker than a vector hairline. */
export function selectRing(g: Graphics, x: number, y: number, r: number) {
  const pts = ellipsePoints(x, y, r, r);
  paperLine(g, [...pts, pts[0], pts[1]], swatch.blue.line, 7);
}
