import { Graphics } from 'pixi.js';
import { CRITTERS, type CritterSpec } from '../../art/critter';
import { cream, ink, swatch, wood } from '../../art/palette';
import { CRATE_H, CRATE_W, WHEEL_R, type Friend, type Parcel } from './logic';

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
};
export const BRASS = { fill: 0xf2c14e, line: 0xb8862b };
export const ROPE = 0xa8865a;
export const STONE = 0x9a9aa8;

/* Art -------------------------------------------------------------------------------------------- */

export function wheelArt(r = WHEEL_R): Graphics {
  const g = new Graphics().circle(0, 0, r).fill(BRASS.fill).stroke({ width: 5, color: BRASS.line });
  g.circle(0, 0, r - 12).stroke({ width: 3, color: BRASS.line, alpha: 0.6 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    g.moveTo(0, 0).lineTo(Math.cos(a) * (r - 12), Math.sin(a) * (r - 12));
  }
  g.stroke({ width: 4, color: BRASS.line });
  g.circle(0, 0, 8).fill(BRASS.line);
  return g;
}

export function crateArt(w: number): Graphics {
  const g = new Graphics()
    .roundRect(-CRATE_W / 2, -CRATE_H, CRATE_W, CRATE_H, 10)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line })
    .moveTo(-CRATE_W / 2 + 8, -CRATE_H + 8)
    .lineTo(CRATE_W / 2 - 8, -8)
    .moveTo(CRATE_W / 2 - 8, -CRATE_H + 8)
    .lineTo(-CRATE_W / 2 + 8, -8)
    .stroke({ width: 4, color: wood.line, alpha: 0.5 });
  // Stone dots: one per stone of weight, in a row of up to three.
  for (let i = 0; i < w; i++) {
    const row = Math.floor(i / 3),
      col = i % 3,
      inRow = Math.min(3, w - row * 3);
    g.circle((col - (inRow - 1) / 2) * 34, -CRATE_H / 2 - 16 + row * 34, 13)
      .fill(STONE)
      .stroke({ width: 3, color: 0x6e6e7c });
  }
  return g;
}

/** A parcel standing on (0, 0), about 56 across and 50 tall. */
export function parcelArt(kind: Parcel): Graphics {
  const g = new Graphics();
  const { red, yellow, green, orange, blue, pink, white, brown, purple, teal } = swatch;
  switch (kind) {
    case 'apples':
      // A wicker basket heaped with three red apples.
      g.circle(-14, -30, 12)
        .circle(14, -30, 12)
        .circle(0, -38, 12)
        .fill(red.fill)
        .stroke({ width: 3, color: red.line });
      g.moveTo(0, -50).lineTo(3, -56).stroke({ width: 3, color: wood.line });
      g.moveTo(-28, -26)
        .lineTo(28, -26)
        .lineTo(22, 0)
        .lineTo(-22, 0)
        .closePath()
        .fill(brown.fill)
        .stroke({ width: 4, color: brown.line });
      g.moveTo(-25, -14).lineTo(25, -14).stroke({ width: 3, color: brown.line, alpha: 0.6 });
      break;
    case 'kite':
      // A diamond kite on its tail of bows.
      g.moveTo(0, -56)
        .lineTo(20, -32)
        .lineTo(0, -8)
        .lineTo(-20, -32)
        .closePath()
        .fill(blue.fill)
        .stroke({ width: 4, color: blue.line });
      g.moveTo(0, -56)
        .lineTo(0, -8)
        .moveTo(-20, -32)
        .lineTo(20, -32)
        .stroke({ width: 3, color: blue.line, alpha: 0.6 });
      g.moveTo(0, -8).quadraticCurveTo(10, -2, 4, 0).stroke({ width: 3, color: ink });
      g.ellipse(-6, -2, 6, 4).ellipse(14, -2, 6, 4).fill(yellow.fill);
      break;
    case 'cake':
      // Two tiers, pink icing and a candle.
      g.roundRect(-26, -22, 52, 22, 5).fill(cream).stroke({ width: 4, color: brown.line });
      g.roundRect(-18, -40, 36, 18, 5).fill(cream).stroke({ width: 4, color: brown.line });
      g.roundRect(-26, -24, 52, 8, 4).roundRect(-18, -42, 36, 8, 4).fill(pink.fill);
      g.rect(-3, -54, 6, 12).fill(blue.fill).ellipse(0, -59, 4, 6).fill(yellow.fill);
      break;
    case 'pumpkin':
      // A round orange pumpkin with three darker ribs and a green stem.
      g.ellipse(0, -22, 28, 22).fill(orange.fill).stroke({ width: 4, color: orange.line });
      g.moveTo(-10, -42)
        .quadraticCurveTo(-18, -22, -10, -2)
        .moveTo(10, -42)
        .quadraticCurveTo(18, -22, 10, -2)
        .moveTo(0, -44)
        .lineTo(0, 0)
        .stroke({ width: 3, color: orange.line });
      g.roundRect(-4, -54, 8, 13, 3).fill(green.fill).stroke({ width: 2, color: green.line });
      break;
    case 'books':
      // A stack of three books.
      g.roundRect(-26, -16, 52, 16, 3).fill(purple.fill).stroke({ width: 3, color: purple.line });
      g.roundRect(-22, -32, 46, 16, 3).fill(green.fill).stroke({ width: 3, color: green.line });
      g.roundRect(-24, -48, 44, 16, 3).fill(red.fill).stroke({ width: 3, color: red.line });
      g.rect(18, -13, 5, 10).rect(-19, -29, 5, 10).rect(14, -45, 5, 10).fill(white.fill);
      break;
    case 'teapot':
      // A round teapot with a spout, a handle and a lid knob.
      g.moveTo(18, -24).quadraticCurveTo(34, -28, 34, -44).stroke({ width: 7, color: teal.fill });
      g.ellipse(-24, -24, 8, 11).stroke({ width: 5, color: teal.fill });
      g.ellipse(0, -22, 22, 20).fill(teal.fill).stroke({ width: 4, color: teal.line });
      g.roundRect(-12, -46, 24, 7, 3).fill(teal.line).circle(0, -50, 5).fill(yellow.fill);
      g.roundRect(-16, -4, 32, 4, 2).fill(teal.line);
      break;
  }
  return g;
}
