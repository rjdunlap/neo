import { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function frog(which: number, r = 65) {
  const s = which ? swatch.teal : swatch.green,
    g = new Graphics();
  g.ellipse(0, 10, r, r * 0.65)
    .fill(s.fill)
    .stroke({ width: 5, color: s.line });
  for (const x of [-r * 0.5, r * 0.5])
    g.circle(x, -r * 0.35, r * 0.28)
      .fill(s.fill)
      .stroke({ width: 4, color: s.line })
      .circle(x, -r * 0.36, r * 0.13)
      .fill(swatch.white.fill)
      .circle(x, -r * 0.36, r * 0.06)
      .fill(swatch.purple.line);
  g.moveTo(-r * 0.4, 12)
    .quadraticCurveTo(0, 35, r * 0.4, 12)
    .stroke({ width: 4, color: s.line });
  return g;
}
export function bird() {
  const g = new Graphics()
    .roundRect(-35, -100, 70, 180, 20)
    .fill(swatch.brown.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  g.ellipse(12, -45, 35, 48)
    .fill(swatch.orange.fill)
    .circle(15, -91, 30)
    .fill(swatch.red.fill)
    .poly([35, -98, 70, -87, 35, -82])
    .fill(swatch.yellow.fill)
    .circle(26, -98, 5)
    .fill(swatch.purple.line);
  return g;
}
