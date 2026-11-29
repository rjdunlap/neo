import { Container, Graphics } from 'pixi.js';
import type { ColorName } from '../../art/palette';
import { prop } from '../../art/props';
import type { Kind } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const COLOR: Record<Kind, ColorName> = {
  apple: 'red',
  orange: 'orange',
  lemon: 'yellow',
  pear: 'green',
  blueberries: 'blue',
  grapes: 'purple',
  strawberry: 'red',
  banana: 'yellow',
  plum: 'purple',
  balloon: 'pink',
  flower: 'pink',
  beachball: 'red',
  shell: 'pink',
  loaf: 'orange',
  bun: 'yellow',
  cupcake: 'pink',
  cookie: 'orange',
};
/** The fruit art is drawn about 100 across; this makes it about 110. */
export const ART = 1.1;

/** A fruit drawn on (0, 0), about 110 units across. */
export function fruitArt(kind: Kind): Container {
  const c = prop(kind, COLOR[kind]);
  c.scale.set(ART);
  return c;
}

/** One half of a fruit, cut along `angle`: the art behind a half-plane mask. */
export function halfArt(kind: Kind, angle: number, side: 1 | -1): Container {
  const c = new Container();
  const art = fruitArt(kind);
  const mask = new Graphics().rect(-90, side > 0 ? 0 : -90, 180, 90).fill(0xffffff);
  mask.rotation = angle;
  art.mask = mask;
  c.addChild(art, mask);
  return c;
}
