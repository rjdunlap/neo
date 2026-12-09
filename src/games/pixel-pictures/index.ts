import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, PICTURES, planFor, toGrid, type Picture } from './logic';
import { lazyCreate } from '../lazy';
import { colorOf } from './common';
import { placePicture } from '../../art/place-objects';

/** A picture drawn in small squares, for the hub icon and stickers. */
function mini(p: Picture, s: number): Graphics {
  const g = new Graphics();
  const n = p.rows.length;
  toGrid(p).forEach((row, y) =>
    row.forEach((c, x) => {
      if (c) g.rect((x - n / 2) * s, (y - n / 2) * s, s - 2, s - 2).fill(swatch[colorOf(c)].fill);
    }),
  );
  return g;
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(mini(rng.pick([...PICTURES[5], ...PICTURES[6]]), 30));
  return c;
}

export const pixelPictures: GameModule = {
  id: 'pixel-pictures',
  name: 'Pixel Pictures',
  titleLine: 'game.pixel-pictures',
  region: 'treehouse',
  challenge: 'space',
  skills: ['spatial-reasoning', 'symmetry', 'logic', 'art'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  upright: true,
  coplayHint:
    'Guess together what the picture will be before it is finished. On My own picture, take turns: one of you names something to draw and the other colors it. On Window Mosaic, one of you colors panes while the other says whether the amount is still the same. On Ones and zeros, one of you flips the cards and reads the ones and zeros aloud, the other says which squares will fill before the arrow is pressed; then swap. On Two keys, one of you covers one key with a hand while the other flips the cards, then you both guess the row the hidden key would make before uncovering it. On Bead cups, one of you sets three cards (or three coins, heads for 1), the other pours that many buttons into a cup using cups of 4, 2 and 1, then swap.',
  offScreen: 'Color squares on graph paper to copy a simple picture, or make one for her to copy.',
  hubIcon: () => placePicture('pixel-pictures'),
  touchDemo: true,
  sticker,
  create: lazyCreate('pixel-pictures', () => import('./game')),
};
