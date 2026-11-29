import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function bunnyShape(size: number, given: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  const s = size / 100;
  g.ellipse(-14 * s, -38 * s, 9 * s, 26 * s)
    .fill(0xffffff)
    .stroke({ width: 3, color: swatch.white.line });
  g.ellipse(14 * s, -38 * s, 9 * s, 26 * s)
    .fill(0xffffff)
    .stroke({ width: 3, color: swatch.white.line });
  g.ellipse(-14 * s, -36 * s, 4 * s, 18 * s).fill(0xffb6c8);
  g.ellipse(14 * s, -36 * s, 4 * s, 18 * s).fill(0xffb6c8);
  g.ellipse(0, 10 * s, 30 * s, 26 * s)
    .fill(0xffffff)
    .stroke({ width: 3, color: swatch.white.line });
  g.circle(-10 * s, 4 * s, 3.5 * s).fill(ink);
  g.circle(10 * s, 4 * s, 3.5 * s).fill(ink);
  g.ellipse(0, 13 * s, 5 * s, 3.5 * s).fill(0xff8fa3);
  c.addChild(g);
  if (given) {
    const f = new Graphics()
      .moveTo(24 * s, -2 * s)
      .lineTo(24 * s, -44 * s)
      .stroke({ width: 4, color: ink })
      .poly([24 * s, -44 * s, 48 * s, -36 * s, 24 * s, -28 * s])
      .fill(swatch.red.fill);
    c.addChild(f);
  }
  return c;
}
