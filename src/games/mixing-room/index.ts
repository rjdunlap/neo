import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'mixing-room',
  name: 'Mixing Room',
  titleLine: 'mixing-room.title',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: [
    'Combine whole jars so the totals keep a recipe’s proportions at a bigger size',
    'Compare ratios exactly, and fit a mix within a limited space',
    'Scale a recipe to an exact size',
  ],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: () => iconArt(),
  upright: true,
  create: lazyCreate('mixing-room', () => import('./game')),
  coplayHint:
    'One person chooses the next jar; the other reads the vat’s totals and decides when to Check. Swap each round.',
  offScreen: {
    all: 'With two kinds of counters, such as buttons and beans, make one pattern, then make the same pattern twice as big.',
  },
};
