import { Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import type { BallKind } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const BALL_R = 26;

export function ballArt(kind: BallKind = 'smile'): Graphics {
  if (kind === 'beach') {
    const g = new Graphics().circle(0, 0, BALL_R).fill(0xffffff);
    const cols = [swatch.red.fill, swatch.yellow.fill, swatch.blue.fill];
    cols.forEach((c, i) =>
      g
        .moveTo(0, 0)
        .arc(0, 0, BALL_R, (i * 2 * Math.PI) / 3, ((i * 2 + 1) * Math.PI) / 3)
        .lineTo(0, 0)
        .fill(c),
    );
    return g
      .circle(0, 0, BALL_R)
      .stroke({ width: 5, color: swatch.blue.line })
      .circle(-7, -4, 3.5)
      .circle(7, -4, 3.5)
      .fill(ink);
  }
  if (kind === 'duck') {
    return new Graphics()
      .circle(0, 0, BALL_R)
      .fill(swatch.yellow.fill)
      .stroke({ width: 5, color: swatch.yellow.line })
      .ellipse(0, 8, 11, 6)
      .fill(swatch.orange.fill)
      .circle(-8, -6, 4)
      .circle(8, -6, 4)
      .fill(ink);
  }
  return new Graphics()
    .circle(0, 0, BALL_R)
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.yellow.line })
    .circle(-8, -5, 4)
    .circle(8, -5, 4)
    .fill(ink)
    .moveTo(-8, 7)
    .quadraticCurveTo(0, 14, 8, 7)
    .stroke({ width: 3, color: ink, cap: 'round' });
}
