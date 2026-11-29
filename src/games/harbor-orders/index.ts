import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { icon } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'harbor-orders',
  name: 'Harbor Orders',
  titleLine: 'game.harbor-orders',
  region: 'cozy-village',
  challenge: 'logic',
  skills: [
    'Assign work to fill an order in the fewest mornings',
    'Compare what each workshop gives up to make one good',
  ],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => new WigglyIcon(icon()),
  sticker: () => icon(),
  upright: true,
  create: lazyCreate('harbor-orders', () => import('./game')),
  coplayHint: 'One person explains their plan. The other looks for a way to send it sooner.',
  offScreen: {
    all: 'Pick two jobs that both people can do. Compare how long each job takes, then decide who does which.',
  },
};
