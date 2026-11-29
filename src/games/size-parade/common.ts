import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import type { Swatch } from '../../art/palette';
import { type Friend, FRIEND_SCALE, stepScale } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A friend at a step of the size scale (in one of five shades at level 15): a ground shadow and the critter, both inside `body`, which hops and (at level 16) grows. */
export function friend(step: number, animal: Friend, extra = 1, shade?: Swatch): Container {
  const node = new Container(),
    body = new Container(),
    pet = new Critter(shade ? { ...CRITTERS[animal], shade } : CRITTERS[animal]);
  pet.alive = false;
  const s = stepScale(step) * FRIEND_SCALE * extra;
  pet.scale.set(s);
  // The shadow scales with the friend, so size shows twice.
  body.addChild(new Graphics().ellipse(0, 6, 105 * s, 22 * s).fill({ color: 0x2b2b3a, alpha: 0.14 }), pet);
  node.addChild(body);
  return node;
}
