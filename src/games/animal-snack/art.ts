// Animal Snack's drawing: the feeding spots, each scene's furniture, the found ticks, level 11's mats, level 8's sign,
// levels 9–10's menu board and the ask bubble. Imported only by `game.ts`, so it stays in the game's lazy chunk; what
// the listing (`index.ts`) also draws lives in `common.ts`.

import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { cream, ink, shadow, swatch, wood } from '../../art/palette';
import { drawFarBarn } from '../../art/scenery';
import { Rng } from '../../engine/random';
import { label } from '../../ui/text';
import {
  FAVORITE,
  type BoardLine,
  type DietKind,
  type FarBarn,
  type Food,
  type Scene,
  type Spot,
} from './logic';
import { foodArt } from './common';

type Box = { x: number; y: number; w: number; h: number };

/** Level 7: a green tick over an eater already found, centred on (x, y). */
export function drawTick(g: Graphics, x: number, y: number) {
  g.circle(x, y, 26).fill(swatch.green.fill).stroke({ width: 4, color: swatch.green.line });
  g.moveTo(x - 12, y)
    .lineTo(x - 3, y + 10)
    .lineTo(x + 13, y - 10)
    .stroke({ width: 7, color: 0xffffff, cap: 'round', join: 'round' });
}

/** Level 11's foods on a mat, left to right: a tuft of grass for plants, a fish for meat, both for the middle. */
export function matFoods(kind: DietKind): Food[] {
  return kind === 'plants' ? ['grass'] : kind === 'meat' ? ['fish'] : ['grass', 'fish'];
}

/**
 * Level 11: two rounded outlines, green round plants and both, red round both and meat, so the middle mat reads as
 * the overlap.
 */
export function drawMatOutlines(g: Graphics, [p, b, m]: Box[]) {
  g.clear()
    .roundRect(p.x - 12, p.y - 12, b.x + b.w - p.x + 24, p.h + 24, 28)
    .stroke({ width: 6, color: swatch.green.line })
    .roundRect(b.x - 22, b.y - 22, m.x + m.w - b.x + 44, m.h + 44, 34)
    .stroke({ width: 6, color: swatch.red.line });
}

/** Level 11: one mat, centred on its container: green for plants, red for meat, half and half for both. */
export function drawMat(g: Graphics, kind: DietKind, w: number, h: number) {
  const [x, y] = [-w / 2, -h / 2];
  g.clear();
  if (kind === 'both')
    g.roundRect(x, y, w, h, 20)
      .fill(swatch.red.light)
      .roundRect(x, y, w / 2, h, 20)
      .fill(swatch.green.light)
      .rect(x + w / 4, y, w / 4, h)
      .fill(swatch.green.light);
  else g.roundRect(x, y, w, h, 20).fill(kind === 'plants' ? swatch.green.light : swatch.red.light);
  g.roundRect(x, y, w, h, 20).stroke({
    width: 5,
    color: kind === 'meat' ? swatch.red.fill : swatch.green.fill,
  });
}

/**
 * The snacks' place at the bottom of a view `h` high, between `left` and `right`: a picnic blanket in the meadow, a
 * trough in the orchard, a tin tub in the garden, a big bowl at dusk. `up` grows it upward by a row; its bottom stays put.
 */
export function drawSpot(g: Graphics, spot: Spot, left: number, right: number, h: number, up: number) {
  const mid = (left + right) / 2;
  switch (spot) {
    case 'blanket':
      g.roundRect(left, h - 150 - up, right - left, 130 + up, 26)
        .fill(swatch.red.light)
        .stroke({ width: 5, color: swatch.red.fill });
      break;
    case 'trough':
      for (const x of [left + 40, right - 40]) g.rect(x - 12, h - 60, 24, 45).fill(wood.line);
      g.roundRect(left, h - 145 - up, right - left, 110 + up, 14)
        .fill(wood.fill)
        .stroke({ width: 5, color: wood.line });
      g.rect(left + 8, h - 137 - up, right - left - 16, 26).fill(wood.light);
      for (const x of [left + 90, mid, right - 90])
        g.moveTo(x, h - 105 - up)
          .lineTo(x, h - 48)
          .stroke({ width: 4, color: wood.line, alpha: 0.5 });
      break;
    case 'tub': {
      const tin = { fill: 0xc9d3de, line: 0x7f8a99, light: 0xe6ecf2 };
      for (const x of [left - 6, right + 6])
        g.circle(x, h - 100 - up / 2, 22).stroke({ width: 7, color: tin.line });
      const top = h - 145 - up;
      const taper = 30 / (120 + up);
      g.poly([left - 10, top, right + 10, top, right - 20, h - 25, left + 20, h - 25])
        .fill(tin.fill)
        .stroke({ width: 5, color: tin.line, join: 'round' });
      g.rect(left - 14, top - 7, right - left + 28, 16)
        .fill(tin.light)
        .stroke({ width: 5, color: tin.line });
      for (const y of up ? [h - 215, h - 155, h - 95, h - 55] : [h - 95, h - 55])
        g.moveTo(left + 4 + (y - top) * taper, y)
          .lineTo(right - 4 - (y - top) * taper, y)
          .stroke({ width: 3, color: tin.line, alpha: 0.45 });
      break;
    }
    case 'bowl':
      g.moveTo(left, h - 130 - up)
        .lineTo(right, h - 130 - up)
        .quadraticCurveTo(right - 20, h - 30, right - 70, h - 25)
        .lineTo(left + 70, h - 25)
        .quadraticCurveTo(left + 20, h - 30, left, h - 130 - up)
        .fill(swatch.blue.fill)
        .stroke({ width: 5, color: swatch.blue.line, join: 'round' });
      g.ellipse(mid, h - 130 - up, (right - left) / 2, 20)
        .fill(swatch.blue.light)
        .stroke({ width: 5, color: swatch.blue.line });
      g.moveTo(left + 60, h - 60)
        .quadraticCurveTo(mid, h - 40, right - 60, h - 60)
        .stroke({ width: 6, color: swatch.blue.light, alpha: 0.6, cap: 'round' });
      break;
  }
}

/**
 * A scene's furniture behind the animals, for a view `w` by `h`: the far barn (where `barn` places one), then the
 * orchard's apple tree, the garden's fence and vegetable rows, or dusk's moon, fence and stars (the stars into `stars`,
 * which the game twinkles).
 */
export function drawDecor(
  g: Graphics,
  stars: Graphics,
  scene: Scene,
  w: number,
  h: number,
  barn: FarBarn | null,
) {
  const ground = h * 0.5;
  if (barn) {
    if (scene === 'dusk') drawFarBarn(g, barn.x, barn.base, barn.height, 0x6e3c4c, 0xc9c6dc);
    else drawFarBarn(g, barn.x, barn.base, barn.height);
  }
  const fence = (color: number, rail: number) => {
    for (let x = -10; x <= w + 10; x += 96)
      g.roundRect(x - 8, ground - 30, 16, 60, 5)
        .fill(color)
        .stroke({ width: 3, color: rail });
    for (const y of [ground - 12, ground + 10])
      g.rect(-20, y, w + 40, 8)
        .fill(color)
        .stroke({ width: 3, color: rail });
  };
  const apple = (x: number, y: number) =>
    g.circle(x, y, 10).fill(swatch.red.fill).stroke({ width: 3, color: swatch.red.line });
  switch (scene) {
    case 'orchard': {
      g.rect(96, ground - 70, 36, 140)
        .fill(wood.fill)
        .stroke({ width: 5, color: wood.line });
      for (const [x, y, r] of [
        [114, ground - 90, 72],
        [60, ground - 60, 50],
        [170, ground - 60, 50],
        [86, ground - 130, 46],
        [146, ground - 128, 46],
      ] as const)
        g.circle(x, y, r).fill(swatch.green.fill);
      for (const [x, y, r] of [
        [114, ground - 90, 60],
        [86, ground - 130, 34],
        [146, ground - 128, 34],
      ] as const)
        g.circle(x, y, r).fill(0x8fdc6a);
      // Five apples in the tree and two already fallen in the grass.
      for (const [x, y] of [
        [70, ground - 70],
        [118, ground - 130],
        [160, ground - 80],
        [100, ground - 100],
        [150, ground - 120],
        [240, ground + 36],
        [300, ground + 50],
      ] as const)
        apple(x, y);
      break;
    }
    case 'garden': {
      fence(wood.light, wood.line);
      for (let x = 40, i = 0; x <= w - 40; x += 58, i++) {
        const y = ground + 58;
        if (i % 2 === 0)
          g.circle(x, y, 17)
            .fill(swatch.green.light)
            .stroke({ width: 4, color: swatch.green.line })
            .circle(x, y, 8)
            .fill(swatch.green.fill);
        else {
          g.poly([x - 9, y + 12, x + 9, y + 12, x, y + 30])
            .fill(swatch.orange.fill)
            .stroke({ width: 3, color: swatch.orange.line });
          for (const dx of [-10, 0, 10])
            g.moveTo(x, y + 12)
              .quadraticCurveTo(x + dx, y - 6, x + dx * 1.6, y - 18)
              .stroke({ width: 4, color: swatch.green.line, cap: 'round' });
        }
      }
      break;
    }
    case 'dusk': {
      const moonX = Math.min(w * 0.72, w - 170);
      g.circle(moonX, 130, 38).fill(0xfff3c4).stroke({ width: 4, color: 0xe6cf8e });
      g.circle(moonX - 12, 118, 7)
        .circle(moonX + 10, 140, 5)
        .circle(moonX + 14, 112, 4)
        .fill(0xf1e3ad);
      const rng = new Rng(19);
      for (let i = 0; i < 16; i++)
        stars.circle(rng.range(20, w - 20), rng.range(40, ground - 90), rng.range(2.5, 4.5)).fill(0xffffff);
      fence(0x3a4a3e, 0x2b3a30);
      break;
    }
  }
}

/** A white rounded card, the background of the ask bubble and level 8's sign. */
function card(x: number, y: number, w: number, h: number, r: number) {
  return new Graphics()
    .roundRect(x, y, w, h, r)
    .fill(0xffffff)
    .stroke({ width: 5, color: swatch.white.line });
}

/** A still animal for a sign or board line. */
function stillCritter(name: CritterName, scale: number, x: number, y: number) {
  const critter = new Critter(CRITTERS[name]);
  critter.alive = false;
  critter.scale.set(scale);
  critter.position.set(x, y);
  return critter;
}

/** Level 8's picture sign: each animal with a row of dots for how many it wants, in the order they stand. */
export function signArt(animals: CritterName[], wants: number[]): Container[] {
  const parts: Container[] = [card(-170, -68, 340, 136, 36)];
  animals.forEach((name, i) => {
    const x = (i - 0.5) * 170;
    const dots = new Graphics();
    for (let d = 0; d < wants[i]; d++) dots.circle(x + (d - (wants[i] - 1) / 2) * 30, 46, 11).fill(ink);
    parts.push(stillCritter(name, 0.24, x, 16), dots);
  });
  return parts;
}

/** Levels 9–10's menu board: a wooden frame round a chalkboard `width` wide, from `top` down `height`. */
export function boardFrame(width: number, top: number, height: number) {
  return new Graphics()
    .roundRect(-width / 2 - 10, top - 10, width + 20, height + 20, 22)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line })
    .roundRect(-width / 2, top, width, height, 14)
    .fill(shadow);
}

/**
 * One menu line's art, left to right across a board `width` wide: a speaker, the animal, the printed numeral and the
 * printed food word, and (at level 9) the food's picture at the right end.
 */
export function boardLineArt(line: BoardLine, width: number, picture: boolean): Container[] {
  const left = -width / 2;
  const speaker = new Graphics().poly([-18, -10, -6, -10, 10, -26, 10, 26, -6, 10, -18, 10]).fill(cream);
  for (const r of [16, 28]) speaker.arc(12, 0, r, -0.9, 0.9).stroke({ width: 5, color: cream, cap: 'round' });
  speaker.position.set(left + 38, 0);
  const numeral = label(line.numeral, 58, cream);
  numeral.position.set(left + 200, 0);
  const word = label(line.word, 46, cream);
  word.anchor.set(0, 0.5);
  word.position.set(left + 240, 0);
  const parts: Container[] = [speaker, stillCritter(line.animal, 0.22, left + 120, 36), numeral, word];
  if (picture) {
    const art = foodArt(FAVORITE[line.animal]!);
    art.scale.set(0.9);
    art.position.set(width / 2 - 52, 0);
    parts.push(art);
  }
  return parts;
}

/** The ask bubble for a sound question: a speaker on a white card (tapping it plays the clue again). */
export function soundBubbleArt(): Container[] {
  const horn = new Graphics().poly([-40, -14, -20, -14, 6, -38, 6, 38, -20, 14, -40, 14]).fill(ink);
  const waves = new Graphics();
  for (const r of [22, 40]) waves.arc(8, 0, r, -0.9, 0.9).stroke({ width: 7, color: ink, cap: 'round' });
  return [card(-80, -60, 160, 120, 40), horn, waves];
}

/** The ask bubble for a food: its picture, and for a count also the numeral and a row of `n` dots. */
export function foodBubbleArt(food: Food, n?: number): Container[] {
  const counting = n !== undefined;
  const art = foodArt(food);
  art.scale.set(1.4);
  const parts: Container[] = [counting ? card(-100, -60, 200, 150, 40) : card(-80, -60, 160, 120, 40), art];
  if (counting) {
    art.x = -42;
    const number = label(String(n), 48);
    number.position.set(45, 0);
    const dots = new Graphics();
    for (let i = 0; i < n; i++) dots.circle((i - (n - 1) / 2) * 28, 60, 9).fill(ink);
    parts.push(number, dots);
  }
  return parts;
}
