import { Graphics } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** The missing pie: a round crust with a lattice. */
export function pieArt(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 8, 40, 18).fill(swatch.brown.line);
  g.ellipse(0, 0, 40, 18).fill(swatch.yellow.fill).stroke({ width: 5, color: swatch.brown.line });
  for (const x of [-18, 0, 18])
    g.moveTo(x, -15).lineTo(x, 15).stroke({ width: 5, color: swatch.orange.line });
  for (const y of [-7, 7]) g.moveTo(-34, y).lineTo(34, y).stroke({ width: 5, color: swatch.orange.line });
  return g;
}

export function friendArt(f: CritterName, scale: number): Critter {
  const c = new Critter(CRITTERS[f]);
  c.scale.set(scale);
  return c;
}
