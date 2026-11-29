import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { label } from '../../ui/text';
import type { FruitShape } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const FRUIT: ColorName[] = ['red', 'orange', 'yellow', 'green', 'purple', 'pink'];

/**
 * A numbered fruit, centered on (0, 0) and 100 units across, in its tree's shape; the colour still tells the fruit apart.
 * `dots` adds that many dots under a smaller numeral, so a younger player can count it (Sum Crates).
 */
export function fruit(value: number, color: ColorName, shape: FruitShape = 'round', dots = false): Container {
  const c = new Container(),
    sw = swatch[color];
  const g = new Graphics().ellipse(0, 44, 36, 7).fill({ color: ink, alpha: 0.12 });
  const stem = () =>
    g
      .moveTo(0, -42)
      .quadraticCurveTo(4, -56, 12, -62)
      .stroke({ width: 6, color: wood.line, cap: 'round' })
      .ellipse(20, -52, 17, 8)
      .fill(swatch.green.fill)
      .stroke({ width: 3, color: swatch.green.line });
  if (shape === 'coconut') {
    // A brown coconut with three eyes, ringed in its colour so two coconuts never look alike.
    g.circle(0, 4, 48)
      .fill(swatch.brown.light)
      .stroke({ width: 7, color: sw.fill })
      .circle(-13, -32, 4.5)
      .circle(0, -36, 4.5)
      .circle(13, -32, 4.5)
      .fill(swatch.brown.line);
  } else if (shape === 'pear') {
    g.ellipse(0, 14, 40, 34)
      .fill(sw.fill)
      .stroke({ width: 5, color: sw.line })
      .circle(0, -18, 28)
      .fill(sw.fill)
      .stroke({ width: 5, color: sw.line })
      .ellipse(0, 14, 35, 29)
      .fill(sw.fill);
    stem();
  } else if (shape === 'plum') {
    g.ellipse(0, 4, 44, 48)
      .fill(sw.fill)
      .stroke({ width: 5, color: sw.line })
      .moveTo(0, -40)
      .quadraticCurveTo(-8, 4, 0, 48)
      .stroke({ width: 3, color: sw.line, alpha: 0.5 });
    stem();
  } else {
    g.circle(0, 4, 48).fill(sw.fill).stroke({ width: 5, color: sw.line });
    stem();
  }
  c.addChild(g);
  const n = label(`${value}`, dots ? 44 : value >= 100 ? 38 : value >= 10 ? 50 : 60, ink);
  n.position.set(0, dots ? -8 : 6);
  c.addChild(n);
  if (dots) {
    const d = new Graphics();
    const rows = value > 5 ? [5, value - 5] : [value];
    rows.forEach((count, r) => {
      for (let i = 0; i < count; i++) d.circle((i - (count - 1) / 2) * 11, 24 + r * 11, 4).fill(ink);
    });
    c.addChild(d);
  }
  return c;
}
