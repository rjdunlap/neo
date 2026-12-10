import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'lift-rounds',
  name: 'Lift Rounds',
  titleLine: 'lift-rounds.title',
  region: 'counting-cove',
  challenge: 'logic',
  skills: [
    'Count the distance between stops above and below the water, across zero',
    'Plan a route that delivers every rider in the fewest stops, a few seats at a time',
    'At level 6 two lifts share the riders and one count of stops',
  ],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: () => iconArt(),
  upright: true,
  create: lazyCreate('lift-rounds', () => import('./game')),
  coplayHint:
    'One person plans the next ride aloud; the other keeps the count of stops before the lift moves. Swap each round.',
  offScreen: {
    all: 'On a staircase or a taped line with a zero, carry two toys at a time to numbered steps and count every step walked, then try to beat it.',
  },
};
