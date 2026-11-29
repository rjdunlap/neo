import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { prop, type PropKind } from '../../art/props';
import { flower, shapePath, SHAPES, MORE_SHAPES, type ShapeKind } from '../../art/shapes';
import { FLOWER, LOOKS, isFlower } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SHAPE_ART: readonly string[] = [...SHAPES, ...MORE_SHAPES];
/**
 * One of the four flower drawings inside the family's shared frame, a ring of pale pink petals: the frame says
 * "a flower, so it pairs with any flower", and the four flowers differ in petal count, outline and colour.
 */
export function flowerArt(n: number) {
  const g = new Graphics();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    g.circle(Math.cos(a) * 29, Math.sin(a) * 29, 8);
  }
  g.fill(swatch.pink.light).stroke({ width: 2, color: swatch.pink.line });
  g.circle(0, 0, 27).fill(cream);
  if (n === 0) flower(g, 25, swatch.red.fill, swatch.red.line);
  else if (n === 1) {
    // A daisy: ten thin white petals round a yellow middle.
    for (const [width, color] of [
      [11, swatch.white.line],
      [7, swatch.white.fill],
    ] as const)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8)
          .lineTo(Math.cos(a) * 21, Math.sin(a) * 21)
          .stroke({ width, color, cap: 'round' });
      }
    g.circle(0, 0, 8).fill(swatch.yellow.fill).stroke({ width: 2, color: swatch.yellow.line });
  } else if (n === 2) {
    // A tulip: a three-pointed cup on a short stem.
    g.moveTo(0, 6).lineTo(0, 24).stroke({ width: 4, color: swatch.green.line, cap: 'round' });
    g.poly([-15, -18, -7, -9, 0, -21, 7, -9, 15, -18, 15, -2, 9, 8, -9, 8, -15, -2])
      .fill(swatch.purple.fill)
      .stroke({ width: 3, color: swatch.purple.line, join: 'round' });
  } else {
    // Four round petals in a cross, with a white middle.
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      g.circle(Math.cos(a) * 12, Math.sin(a) * 12, 11);
    }
    g.fill(swatch.blue.fill).stroke({ width: 3, color: swatch.blue.line });
    g.circle(0, 0, 7).fill(swatch.white.fill).stroke({ width: 2, color: swatch.blue.line });
  }
  return g;
}
/** One picture 64–72 units across, in its look's colour; a container so Peek can scale it. */
export function pictureArt(kind: number, look = 0) {
  const c = new Container();
  if (isFlower(kind)) {
    c.addChild(flowerArt(kind - FLOWER));
    return c;
  }
  const { art, color } = LOOKS[look][kind];
  if (SHAPE_ART.includes(art))
    c.addChild(
      shapePath(new Graphics(), art as ShapeKind, 30)
        .fill(swatch[color].fill)
        .stroke({ width: 4, color: swatch[color].line }),
    );
  else {
    // Props are drawn about 100–120 units across; this brings the widest to the star's 72.
    const p = prop(art as PropKind, color);
    p.scale.set(0.58);
    c.addChild(p);
  }
  return c;
}

/** Pictures differ by shape as well as color. The raised edge makes a covered tile read as a stack. */
export function tileArt(kind: number, look = 0) {
  const c = new Container();
  c.addChild(new Graphics().roundRect(-50, -48, 108, 108, 14).fill(swatch.brown.line));
  c.addChild(
    new Graphics()
      .roundRect(-54, -54, 108, 108, 14)
      .fill(cream)
      .stroke({ width: 3, color: swatch.brown.fill }),
  );
  const picture = pictureArt(kind, look);
  c.addChild(picture);
  return Object.assign(c, { picture });
}
