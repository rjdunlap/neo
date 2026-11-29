import { Graphics } from 'pixi.js';
import { CRITTERS, type CritterSpec } from '../../art/critter';
import { wood } from '../../art/palette';
import type { Friend } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SPECS: Record<Friend, CritterSpec> = {
  bunny: CRITTERS.bunny,
  duck: CRITTERS.duck,
  bear: CRITTERS.bear,
  mouse: {
    color: 'white',
    ears: 'round',
    earColor: 'pink',
    snout: 'nose',
    noseColor: 0xff8fa3,
    whiskers: true,
  },
  frog: { color: 'green', ears: 'none', snout: 'none', belly: true },
  cat: CRITTERS.cat,
  dog: CRITTERS.dog,
  pig: CRITTERS.pig,
  cow: CRITTERS.cow,
};
export const BRASS = { fill: 0xf2c14e, line: 0xb8862b };
export const ROPE = 0xa8865a;

/* Art -------------------------------------------------------------------------------------------- */

export function bellArt(): Graphics {
  return new Graphics()
    .moveTo(0, -80)
    .lineTo(0, -26)
    .stroke({ width: 3, color: wood.line })
    .moveTo(-22, 12)
    .quadraticCurveTo(-22, -26, 0, -28)
    .quadraticCurveTo(22, -26, 22, 12)
    .lineTo(28, 18)
    .lineTo(-28, 18)
    .closePath()
    .fill(BRASS.fill)
    .stroke({ width: 4, color: BRASS.line, join: 'round' })
    .circle(0, 22, 7)
    .fill(BRASS.line)
    .ellipse(-9, -10, 5, 9)
    .fill({ color: 0xffffff, alpha: 0.45 });
}
