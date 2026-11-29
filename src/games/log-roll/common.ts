import { Graphics } from 'pixi.js';
import { wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Code-drawn wood: rings distinguish the standing end from a log lying across two stones. */
export function drawLog(g: Graphics, w: number, h: number, upright: boolean) {
  g.clear()
    .roundRect(-w / 2, -h / 2, w, h, 12)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  if (upright) {
    g.circle(0, 0, Math.min(w, h) * 0.31).stroke({ width: 3, color: wood.line });
    g.circle(0, 0, Math.min(w, h) * 0.14).stroke({ width: 2, color: wood.line });
  } else if (w > h) {
    for (const y of [-h * 0.22, h * 0.22])
      g.moveTo(-w * 0.35, y)
        .lineTo(w * 0.35, y)
        .stroke({ width: 3, color: wood.line });
  } else {
    for (const x of [-w * 0.22, w * 0.22])
      g.moveTo(x, -h * 0.35)
        .lineTo(x, h * 0.35)
        .stroke({ width: 3, color: wood.line });
  }
  return g;
}
export function logArt(w: number, h: number, upright: boolean) {
  const g = drawLog(new Graphics(), w, h, upright);
  g.eventMode = 'none';
  return g;
}
