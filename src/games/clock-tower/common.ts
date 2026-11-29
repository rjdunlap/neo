import { Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A small clock face for the hub icon and sticker. */
export function miniClock(hour: number, minute: number, r: number): Graphics {
  const g = new Graphics()
    .circle(0, 0, r + 8)
    .fill(wood.line)
    .circle(0, 0, r)
    .fill(cream);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    g.circle(Math.sin(a) * r * 0.82, -Math.cos(a) * r * 0.82, r * 0.05).fill(ink);
  }
  const ha = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
  const ma = (minute / 60) * Math.PI * 2;
  g.moveTo(0, 0)
    .lineTo(Math.sin(ha) * r * 0.5, -Math.cos(ha) * r * 0.5)
    .stroke({ width: r * 0.1, color: swatch.blue.line, cap: 'round' });
  g.moveTo(0, 0)
    .lineTo(Math.sin(ma) * r * 0.8, -Math.cos(ma) * r * 0.8)
    .stroke({ width: r * 0.06, color: swatch.red.line, cap: 'round' });
  return g.circle(0, 0, r * 0.07).fill(ink);
}
