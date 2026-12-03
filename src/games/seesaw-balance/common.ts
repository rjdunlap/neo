// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.
// Melt and Freeze's sealed jar (level 9) draws its fixed balance with `drawPlank` too.

import type { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';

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

export type BoxLook = 'parcel' | 'crate' | 'hatbox';

/**
 * A box look standing on y = 0: the paper parcel tied with string and the slatted crate (100 × 92, levels 6–7) and the
 * orange hatbox (92 × 96, level 11's round box). Box Balance draws its lettered boxes with them. Render only.
 */
export function drawBoxLook(g: Graphics, look: BoxLook): Graphics {
  if (look === 'hatbox') {
    const sw = swatch.orange;
    return g
      .roundRect(-46, -80, 92, 80, 30)
      .fill(sw.fill)
      .stroke(line(sw.line, 6))
      .ellipse(0, -80, 52, 16)
      .fill(sw.light)
      .stroke(line(sw.line, 6))
      .moveTo(-46, -62)
      .quadraticCurveTo(0, -48, 46, -62)
      .stroke(line(sw.line, 4));
  }
  if (look === 'parcel') {
    g.roundRect(-50, -92, 100, 92, 10).fill(0xd9b98a).stroke(line(0x9a7448, 6));
    g.moveTo(0, -92).lineTo(0, 0).moveTo(-50, -46).lineTo(50, -46).stroke(line(0x8a4b2a, 5));
    return g.ellipse(-12, -98, 12, 8).ellipse(12, -98, 12, 8).stroke(line(0x8a4b2a, 4));
  }
  g.roundRect(-50, -92, 100, 92, 6).fill(wood.fill).stroke(line(wood.line, 6));
  for (const y of [-62, -31]) g.moveTo(-50, y).lineTo(50, y).stroke(line(wood.line, 4));
  return g.moveTo(-44, -86).lineTo(44, -6).moveTo(44, -86).lineTo(-44, -6).stroke(line(wood.line, 4));
}
