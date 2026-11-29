import { Container, Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { TABLE } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Colors a flower can be; on color levels the first is the one to bloom. */
export const FLOWER_COLORS: ColorName[] = ['yellow', 'pink', 'blue', 'purple'];
export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/** The ladybug ball. */
export function ladybug(): Container {
  const c = new Container();
  const r = TABLE.ball;
  const g = new Graphics()
    .circle(0, -r * 0.75, r * 0.55)
    .fill(ink)
    .circle(0, 0, r)
    .fill(swatch.red.fill)
    .stroke(line(swatch.red.line, 3))
    .moveTo(0, -r)
    .lineTo(0, r)
    .stroke(line(ink, 3));
  for (const [x, y] of [
    [-8, -4],
    [8, -4],
    [-7, 8],
    [7, 8],
  ])
    g.circle(x, y, 3.5).fill(ink);
  c.addChild(g);
  return c;
}
