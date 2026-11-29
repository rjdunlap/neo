import { Container } from 'pixi.js';
import { batArt, fishArt, frogArt, owlArt, penguinArt, platypusArt, turtleArt } from '../../art/animals';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import type { FriendId } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A friend standing with its feet on (0, 0), about 150 units tall. */
export function friendArt(id: FriendId): Container {
  const c = new Container();
  let art: Container;
  if (id === 'owl') {
    art = owlArt('brown');
    art.scale.set(0.6);
  } else if (id === 'bat') {
    art = batArt();
    art.scale.set(0.56);
  } else if (id === 'penguin') {
    art = penguinArt();
    art.scale.set(1.8);
    art.y = -41 * 1.8;
  } else if (id === 'platypus') {
    art = platypusArt();
    art.scale.set(1.8);
    art.y = -34 * 1.8;
  } else if (id === 'frog') {
    art = frogArt();
    art.scale.set(1.7);
    art.y = -13 * 1.7;
  } else if (id === 'turtle') {
    art = turtleArt(130);
    art.y = -46;
  } else if (id === 'fish') {
    art = fishArt(swatch.blue);
    art.scale.set(1.6);
    art.y = -60;
  } else {
    art = new Critter(CRITTERS[id]);
    art.scale.set(0.6);
  }
  c.addChild(art);
  return c;
}
