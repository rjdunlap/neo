import { Container } from 'pixi.js';
import { fishArt, penguinArt, turtleArt } from '../../art/animals';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, type Swatch } from '../../art/palette';
import type { Friend } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const FISH: Swatch[] = [swatch.orange, swatch.pink, swatch.purple, swatch.yellow];

/** A friend with its feet on (0, 0), about 64 units tall. */
export function friendArt(kind: Friend, tint = 0): Container {
  const c = new Container();
  if (kind === 'fish') {
    const f = fishArt(FISH[tint % FISH.length]);
    f.scale.set(0.62);
    f.y = -26;
    c.addChild(f);
  } else if (kind === 'penguin') {
    const p = penguinArt();
    p.scale.set(0.8);
    p.y = -32;
    c.addChild(p);
  } else if (kind === 'turtle') {
    const t = turtleArt(70);
    t.rotation = -Math.PI / 2;
    t.y = -26;
    c.addChild(t);
  } else {
    const k = new Critter(CRITTERS[kind]);
    k.alive = false;
    k.scale.set(0.36);
    c.addChild(k);
  }
  c.eventMode = 'none';
  return c;
}
