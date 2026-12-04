import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'box-balance',
  name: 'Box Balance',
  titleLine: 'box-balance.title',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: [
    'Find the weight of each lettered box by doing the same to both sides of a seesaw',
    'Swap in what you already know to find the next weight',
  ],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: () => iconArt(),
  upright: true,
  create: lazyCreate('box-balance', () => import('./game')),
  coplayHint:
    'One person says the next move; the other says whether it keeps the seesaw level before it is made. Swap for each letter.',
  offScreen: {
    all: 'Hide coins in two matching cups and balance them with loose coins on a coat-hanger balance or the kitchen scale. Take the same off both sides until one cup stands alone.',
  },
};
