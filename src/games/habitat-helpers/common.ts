import { Critter, CRITTERS } from '../../art/critter';
import type { Visitor } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function smallVisitor(visitor: Visitor, scale = 0.28): Critter {
  const c = new Critter(CRITTERS[visitor]);
  c.alive = false;
  c.scale.set(scale);
  return c;
}
