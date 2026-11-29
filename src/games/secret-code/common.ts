import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { shapePath, type ShapeKind } from '../../art/shapes';
import { STONES } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Each stone has a shape as well as a color, so colors never have to be told apart by hue alone. */
export const MARKS: ShapeKind[] = ['circle', 'triangle', 'square', 'star', 'heart'];

export function stoneArt(color: number, r: number): Container {
  const c = new Container();
  const sw = swatch[STONES[color]];
  c.addChild(
    new Graphics()
      .circle(0, 0, r)
      .fill(sw.fill)
      .stroke({ width: Math.max(3, r * 0.1), color: sw.line })
      .circle(-r * 0.35, -r * 0.35, r * 0.18)
      .fill({ color: 0xffffff, alpha: 0.7 }),
  );
  c.addChild(shapePath(new Graphics(), MARKS[color], r * 0.38).fill({ color: 0xffffff, alpha: 0.85 }));
  return c;
}
