import type { CritterName } from '../../art/critter';
import { grass, swatch } from '../../art/palette';
import type { AnimalSound } from '../../audio/sfx';
import { Rng } from '../../engine/random';

/** What hangs in the sky of a picture. The side it takes is still chosen by the seed. */
export type SkyLight = 'sun' | 'moon' | 'none';

/** One picture to put together: a friend in a little place, with something to say. */
export interface SceneDef {
  /** Stable name. The first six keep the animal's name, so saved stickers keep their pictures. */
  id: string;
  animal: CritterName;
  sound: AnimalSound;
  /** Spoken after the picture is done: "You made {what}!" */
  what: string;
  sky: number;
  ground: number;
  /** The two hills behind the friend. */
  hills: number;
  cloud: number;
  light: SkyLight;
}

const BLUE_SKY = swatch.blue.light;
const GREEN_HILLS = swatch.green.light;

/**
 * The scenes. The first six are the original pictures and must stay first and in this order: a sticker stores only
 * its seed, and `stickerScene` picks from them, so a change here would repaint every sticker she already owns.
 */
export const SCENES: readonly SceneDef[] = [
  {
    id: 'cow',
    animal: 'cow',
    sound: 'moo',
    what: 'a cow on the farm',
    sky: BLUE_SKY,
    ground: grass,
    hills: GREEN_HILLS,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'duck',
    animal: 'duck',
    sound: 'quack',
    what: 'a duck in the pond',
    sky: BLUE_SKY,
    ground: swatch.green.light,
    hills: GREEN_HILLS,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'bunny',
    animal: 'bunny',
    sound: 'hop',
    what: 'a bunny in the garden',
    sky: BLUE_SKY,
    ground: grass,
    hills: GREEN_HILLS,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'cat',
    animal: 'cat',
    sound: 'meow',
    what: 'a cat at a party',
    sky: swatch.pink.light,
    ground: grass,
    hills: GREEN_HILLS,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'bear',
    animal: 'bear',
    sound: 'growl',
    what: 'a bear in the woods',
    sky: swatch.teal.light,
    ground: grass,
    hills: GREEN_HILLS,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'dog',
    animal: 'dog',
    sound: 'woof',
    what: 'a dog with a ball',
    sky: BLUE_SKY,
    ground: grass,
    hills: GREEN_HILLS,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'pig-mud',
    animal: 'pig',
    sound: 'oink',
    what: 'a pig in the mud',
    sky: BLUE_SKY,
    ground: 0xe6d0ae,
    hills: 0xcfe3b4,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'cow-snow',
    animal: 'cow',
    sound: 'moo',
    what: 'a cow in the snow',
    sky: 0xe3edf8,
    ground: 0xf7fafd,
    hills: 0xdce8f4,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'bunny-autumn',
    animal: 'bunny',
    sound: 'hop',
    what: 'a bunny in the autumn leaves',
    sky: swatch.orange.light,
    ground: 0xf3dcae,
    hills: 0xe9b97a,
    cloud: swatch.yellow.light,
    light: 'sun',
  },
  {
    id: 'cat-night',
    animal: 'cat',
    sound: 'meow',
    what: 'a cat at night',
    sky: 0x2d3a6e,
    ground: 0x45615f,
    hills: 0x37506b,
    cloud: 0x5a6a9a,
    light: 'moon',
  },
  {
    id: 'bear-picnic',
    animal: 'bear',
    sound: 'growl',
    what: 'a bear at a picnic',
    sky: BLUE_SKY,
    ground: swatch.green.light,
    hills: 0xbfe6a8,
    cloud: swatch.white.fill,
    light: 'sun',
  },
  {
    id: 'dog-rain',
    animal: 'dog',
    sound: 'woof',
    what: 'a dog in the rain',
    sky: 0xbdc8d8,
    ground: 0xcadfc2,
    hills: 0xa5c19c,
    cloud: 0x7f8aa0,
    light: 'none',
  },
];

export type Scene = (typeof SCENES)[number];

/** The pictures stickers and the map icon are drawn from. Never reorder or grow it. */
export const STICKER_SCENES: readonly SceneDef[] = SCENES.slice(0, 6);

/** The scene a saved sticker with this seed shows. */
export const stickerScene = (seed: number): SceneDef => new Rng(seed).pick(STICKER_SCENES);

/** A part of a picture and the box it fills, in picture units, so a test can see what each piece of a puzzle holds. */
export interface Feature {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** A conservative filled interior, rather than the potentially empty bounds of a drawing. */
  solid?: boolean;
}

/** How much of a feature falls inside a box. */
export function overlapArea(f: Feature, box: { x: number; y: number; w: number; h: number }): number {
  const w = Math.min(f.x + f.w, box.x + box.w) - Math.max(f.x, box.x);
  const h = Math.min(f.y + f.h, box.y + box.h) - Math.max(f.y, box.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** A feature that fills less than this much of a piece is a sliver, not something to find the piece by (about 1% of a 4 by 3 piece). */
export const SLIVER = 600;

/**
 * What each piece of a grid holds, as the sorted names of visible filled interiors larger than a sliver.
 * Two pieces with the same list could not be told apart by what is on them.
 */
export function cellFeatures(
  features: readonly Feature[],
  cols: number,
  rows: number,
  width: number,
  height: number,
  /** Where the grid starts in the picture, for a plan that shows only a crop of it. */
  origin: { x: number; y: number } = { x: 0, y: 0 },
): string[][] {
  const out: string[][] = [];
  const cw = width / cols;
  const ch = height / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const box = { x: origin.x + col * cw, y: origin.y + row * ch, w: cw, h: ch };
      out.push(
        features
          .filter(
            (f) =>
              f.solid &&
              overlapArea(f, box) > SLIVER &&
              // A long thin edge is not a readable cue, even if its area clears the threshold.
              Math.min(f.x + f.w, box.x + box.w) - Math.max(f.x, box.x) >= 24 &&
              Math.min(f.y + f.h, box.y + box.h) - Math.max(f.y, box.y) >= 24,
          )
          .map((f) => f.name)
          .sort(),
      );
    }
  }
  return out;
}

/**
 * Two different scenes for the two-picture level: a different friend, a different sky and a different ground, so every
 * piece shows which picture it is from by its colours and not only by its friend.
 */
export function dealScenePair(rng: { pick<T>(items: readonly T[]): T }): [SceneDef, SceneDef] {
  const a = rng.pick(SCENES);
  const b = rng.pick(
    SCENES.filter((s) => s.id !== a.id && s.animal !== a.animal && s.sky !== a.sky && s.ground !== a.ground),
  );
  return [a, b];
}

/** How far apart two colours are: the plain distance between their red, green and blue parts (0 to about 441). */
export function colorDistance(a: number, b: number): number {
  const part = (c: number, shift: number) => (c >> shift) & 0xff;
  return Math.hypot(part(a, 16) - part(b, 16), part(a, 8) - part(b, 8), part(a, 0) - part(b, 0));
}

/**
 * Two colours told apart at a glance. Grass (0xddf2cf) and the pale meadow green (0xd6f5c8) are about 9 apart and read as
 * the same, so a plain `!==` would let a decoy look like it fits.
 */
export const looksDifferent = (a: number, b: number) => colorDistance(a, b) >= 40;

/** Neither the sky nor the ground of one scene could pass for the other's, so no piece of one fits a hole in the other. */
export const skyAndGroundDiffer = (a: SceneDef, b: SceneDef) =>
  looksDifferent(a.sky, b.sky) && looksDifferent(a.ground, b.ground);

/** Level 13, Which piece fits?: how many pieces wait beside the hole (its own and two decoys). */
export const FITS_CHOICES = 3;

/**
 * Level 13: which cell of the picture is the hole, and the two scenes the decoy pieces are cut from (at the hole's own
 * cell). Every 2 x 2 cell shows the sky or the ground, so a decoy whose sky and ground both look different from the
 * picture's cannot fit, and the two decoys look different from each other too, so the tray holds three clear choices.
 */
export function dealFits(
  target: SceneDef,
  cells: number,
  rng: { int(min: number, max: number): number; pick<T>(items: readonly T[]): T },
): { hole: number; decoys: [SceneDef, SceneDef] } {
  const hole = rng.int(0, cells - 1);
  const pool = SCENES.filter((s) => s.id !== target.id && skyAndGroundDiffer(s, target));
  const first = rng.pick(pool);
  const second = rng.pick(pool.filter((s) => s.id !== first.id && skyAndGroundDiffer(s, first)));
  return { hole, decoys: [first, second] };
}
