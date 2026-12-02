import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { tabletsPicture } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { lakePicture } from '../../art/place-objects/lantern-lake';

export const game: GameModule = {
  id: 'two-tablets',
  name: 'Two Tablets',
  titleLine: 'two-tablets.title',
  region: 'story-grove',
  challenge: 'logic',
  skills: ['deduction', 'pattern recognition'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Share the first tablet: one reads a sign aloud while the other finds the picture it belongs to.',
  offScreen:
    'Write three short words on one page and invented symbols for their syllables on another, swap with a friend, and read each other’s new line from the first page.',
  ownKeys: true,
  hubIcon: () => lakePicture('two-tablets'),
  touchDemo: true,
  upright: true,
  sticker: () => tabletsPicture(),
  create: lazyCreate('two-tablets', () => import('./game')),
};
