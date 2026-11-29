import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function tentShape(size: number, pennant: boolean): Container {
  const c = new Container();
  const s = size / 100;
  const g = new Graphics();
  g.poly([-40 * s, 30 * s, 0, -36 * s, 40 * s, 30 * s])
    .fill(swatch.orange.fill)
    .stroke({ width: 4, color: swatch.orange.line });
  g.poly([-12 * s, 30 * s, 0, 4 * s, 12 * s, 30 * s]).fill(ink);
  g.moveTo(0, -36 * s)
    .lineTo(0, 30 * s)
    .stroke({ width: 2, color: swatch.orange.line, alpha: 0.6 });
  c.addChild(g);
  if (pennant) {
    const f = new Graphics()
      .moveTo(0, -36 * s)
      .lineTo(0, -60 * s)
      .stroke({ width: 3, color: ink })
      .poly([0, -60 * s, 22 * s, -53 * s, 0, -46 * s])
      .fill(swatch.blue.fill);
    // A camper peeking out of the door.
    f.circle(0, 20 * s, 9 * s).fill(swatch.yellow.light);
    f.circle(-3 * s, 18 * s, 1.6 * s).fill(ink);
    f.circle(3 * s, 18 * s, 1.6 * s).fill(ink);
    c.addChild(f);
  }
  return c;
}

export function treeShape(size: number): Graphics {
  const s = size / 100;
  return new Graphics()
    .rect(-7 * s, 8 * s, 14 * s, 30 * s)
    .fill(swatch.brown.fill)
    .stroke({ width: 3, color: swatch.brown.line })
    .circle(0, -8 * s, 30 * s)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line })
    .circle(-11 * s, -14 * s, 9 * s)
    .fill({ color: swatch.green.light, alpha: 0.6 });
}
