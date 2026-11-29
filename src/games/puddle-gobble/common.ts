import type { Graphics } from 'pixi.js';
import { ink } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const WATER = 0x8fd0f5;
export const WATER_EDGE = 0x4f9fd6;

/** The puddle's face and body at diameter d, centered on (0, 0). */
export function drawPuddle(g: Graphics, d: number, t: number, rim?: number) {
  const r = d / 2;
  g.clear();
  g.moveTo(r, 0);
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const k = r * (1 + 0.035 * Math.sin(a * 3 + t * 2));
    g.lineTo(Math.cos(a) * k, Math.sin(a) * k * 0.92);
  }
  g.closePath().fill({ color: WATER, alpha: 0.92 }).stroke({ width: 5, color: WATER_EDGE });
  if (rim !== undefined) g.ellipse(0, 0, r * 0.93, r * 0.85).stroke({ width: 3, color: rim, alpha: 0.45 });
  g.ellipse(-r * 0.4, -r * 0.45, r * 0.22, r * 0.08).fill({ color: 0xffffff, alpha: 0.55 });
  const e = Math.max(6, r * 0.09);
  for (const s of [-1, 1])
    g.circle(s * r * 0.28, -r * 0.15, e)
      .fill(0xffffff)
      .circle(s * r * 0.28 + 1, -r * 0.13, e * 0.55)
      .fill(ink);
  g.moveTo(-r * 0.2, r * 0.12)
    .quadraticCurveTo(0, r * 0.3, r * 0.2, r * 0.12)
    .stroke({ width: Math.max(3, r * 0.04), color: ink, cap: 'round' });
}
