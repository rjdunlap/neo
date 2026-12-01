// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.
// Melt and Freeze's sealed jar (level 9) draws its fixed balance with `drawPlank` too.

import type { Graphics } from 'pixi.js';
import { wood } from '../../art/palette';

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/** The plank of a balance, centred on its pivot, with its wood grain: `arm` from the pivot to each end's tray. Render only. */
export function drawPlank(g: Graphics, arm: number) {
  g.roundRect(-arm - 44, -15, 2 * arm + 88, 30, 15)
    .fill(wood.fill)
    .stroke(line(wood.line));
  for (let x = -arm + 40; x < arm - 20; x += 80)
    g.moveTo(x, -6)
      .lineTo(x + 24, -6)
      .stroke(line(wood.light, 4));
  return g;
}
