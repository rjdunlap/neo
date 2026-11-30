import { Graphics } from 'pixi.js';
import { swatch, wood } from './palette';

/** A round window onto a sunny sky, `r` units in radius. */
export function windowArt(r: number): Graphics {
  const g = new Graphics()
    .circle(0, 0, r + 10)
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line })
    .circle(0, 0, r)
    .fill(swatch.blue.light)
    .circle(-r * 0.3, -r * 0.3, r * 0.26)
    .fill(swatch.yellow.fill)
    .ellipse(r * 0.25, r * 0.2, r * 0.42, r * 0.18)
    .fill(0xffffff)
    .ellipse(r * 0.45, r * 0.3, r * 0.3, r * 0.14)
    .fill(0xffffff);
  g.moveTo(-r, 0).lineTo(r, 0).moveTo(0, -r).lineTo(0, r).stroke({ width: 6, color: wood.line });
  return g.circle(0, 0, r).stroke({ width: 4, color: wood.line });
}
