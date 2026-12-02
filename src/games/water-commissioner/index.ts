import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { commissionerIcon, commissionerSticker } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'water-commissioner',
  name: 'The Water Commissioner',
  titleLine: 'water-commissioner.title',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['planning', 'logic'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One person reads the heights aloud while the other lays channels, and you argue the shortcut together.',
  offScreen:
    'Pour water down a sloping tray of paper cups joined by straws or folded-card gutters, and see which cup fills first.',
  ownKeys: true,
  hubIcon: () => new WigglyIcon(commissionerIcon()),
  touchDemo: true,
  upright: true,
  sticker: () => commissionerSticker(),
  create: lazyCreate('water-commissioner', () => import('./game')),
};
