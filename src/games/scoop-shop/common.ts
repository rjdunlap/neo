import { Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import type { ConeKind } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SCOOP_R = 34;
export const WAFFLE = { fill: 0xe8b46a, line: 0xb07a3a };

/** One scoop of ice cream, with a drippy edge and a shine. */
export function scoopArt(color: ColorName, r = SCOOP_R): Graphics {
  const sw = swatch[color];
  const g = new Graphics();
  g.circle(0, 0, r).fill(sw.fill).stroke({ width: 4, color: sw.line });
  for (const x of [-0.6, 0, 0.6]) g.circle(x * r, r * 0.62, r * 0.32).fill(sw.fill);
  g.moveTo(-r * 0.95, r * 0.35)
    .quadraticCurveTo(0, r * 0.75, r * 0.95, r * 0.35)
    .stroke({ width: 4, color: sw.line });
  g.ellipse(-r * 0.35, -r * 0.4, r * 0.24, r * 0.14).fill({ color: 0xffffff, alpha: 0.6 });
  return g;
}

export function coneArt(scale = 1): Graphics {
  const g = new Graphics()
    .poly([-34, 0, 34, 0, 0, 96])
    .fill(WAFFLE.fill)
    .stroke({ width: 5, color: WAFFLE.line, join: 'round' });
  for (const t of [0.3, 0.6])
    g.moveTo(-34 + 34 * t, 96 * t)
      .lineTo(34 - 34 * t + 10, 0)
      .moveTo(34 - 34 * t, 96 * t)
      .lineTo(-34 + 34 * t - 10, 0);
  g.stroke({ width: 3, color: WAFFLE.line });
  g.scale.set(scale);
  return g;
}

/** A paper cup with a fluted rim. Its top sits where a cone's does, so scoops stack the same. */
export function cupArt(scale = 1): Graphics {
  const fill = swatch.blue.light;
  const line = swatch.blue.line;
  const g = new Graphics()
    .poly([-38, 0, 38, 0, 28, 74, -28, 74])
    .fill(fill)
    .stroke({ width: 5, color: line, join: 'round' });
  for (const x of [-14, 0, 14]) g.moveTo(x * 1.4, 8).lineTo(x, 68);
  g.stroke({ width: 3, color: line, alpha: 0.6 });
  // The fluted rim: a row of little scallops along the top.
  for (let i = 0; i < 6; i++) {
    const x = -38 + 6.33 + i * 12.67;
    g.moveTo(x - 6.33, 0).arc(x, 0, 6.33, Math.PI, 0);
  }
  g.fill(0xffffff).stroke({ width: 3, color: line });
  g.scale.set(scale);
  return g;
}

/** A wide, shallow waffle bowl with the cone's lattice. */
export function bowlArt(scale = 1): Graphics {
  const pts: number[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (Math.PI * i) / 16;
    pts.push(48 * Math.cos(a), 34 * Math.sin(a));
  }
  const g = new Graphics()
    .poly(pts)
    .fill(WAFFLE.fill)
    .stroke({ width: 5, color: WAFFLE.line, join: 'round' });
  for (const x of [-24, 0, 24]) g.moveTo(x - 12, 4).lineTo(x + 8, 30 - Math.abs(x) * 0.4);
  for (const x of [-24, 0, 24]) g.moveTo(x + 12, 4).lineTo(x - 8, 30 - Math.abs(x) * 0.4);
  g.moveTo(-40, 16).lineTo(40, 16);
  g.stroke({ width: 3, color: WAFFLE.line });
  g.ellipse(0, 0, 50, 7).fill(WAFFLE.fill).stroke({ width: 4, color: WAFFLE.line });
  g.scale.set(scale);
  return g;
}

export const holderArt = (kind: ConeKind, scale = 1) =>
  kind === 'cup' ? cupArt(scale) : kind === 'bowl' ? bowlArt(scale) : coneArt(scale);
