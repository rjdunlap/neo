import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { roomSticker } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'common-ground',
  name: 'Common Ground',
  titleLine: 'common-ground.title',
  region: 'story-grove',
  challenge: 'space',
  skills: ['listening', 'perspective-taking', 'spatial reasoning'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  upright: true,
  offScreen: 'Arrange real cushions and a basket for a toy visitor who asks for two things.',
  hubIcon: () => new WigglyIcon(roomSticker(7)),
  sticker: (seed) => roomSticker(seed),
  create: lazyCreate('common-ground', () => import('./game')),
};
