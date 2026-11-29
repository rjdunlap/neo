import { Graphics } from 'pixi.js';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});
export const SKIN = { fill: 0xf3c99b, line: 0xc98f5a };

// ----- drawings, all centered on (0, 0) -----

export function bandage(g = new Graphics(), s = 1) {
  g.roundRect(-34 * s, -13 * s, 68 * s, 26 * s, 13 * s)
    .fill(SKIN.fill)
    .stroke(line(SKIN.line, 4 * s));
  g.roundRect(-12 * s, -9 * s, 24 * s, 18 * s, 5 * s).fill(0xfbe4c8);
  for (const x of [-24, -18, 18, 24]) g.circle(x * s, 0, 2 * s).fill(SKIN.line);
  return g;
}
