import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { flowerArt } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const kind = rng.int(0, 4);
  c.addChild(
    new Graphics().circle(0, 0, 78).fill(swatch.green.light).stroke({ width: 6, color: swatch.green.line }),
  );
  c.addChild(flowerArt(kind, 120));
  return c;
}

export const gardenRows: GameModule = {
  id: 'garden-rows',
  name: 'Garden Rows',
  titleLine: 'game.garden-rows',
  region: 'puzzle-peaks',
  challenge: 'logic',
  upright: true,
  skills: ['logic', 'deduction', 'patterns', 'spatial-reasoning'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'Point at a row and ask together: which flower is missing here?',
  offScreen: {
    all: 'Lay out three or four different toys in a grid so no kind repeats in any row or column, then take a few away for her to put back.',
    school:
      'Make a line of three block towers at different heights. Look along the line from each end and compare how many tops you can see.',
  },
  hubIcon: () => placePicture('garden-rows'),
  touchDemo: true,
  sticker,
  entryLevels: [10],
  create: lazyCreate('garden-rows', () => import('./game')),
};
