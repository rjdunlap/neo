import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { picture } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'orbit-garden',
  name: 'Orbit Garden',
  titleLine: 'game.orbit-garden',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['forces', 'models', 'cause-and-effect'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.bubbles,
  offScreen: 'Talk it over: what would the pod do if the little world pulled less?',
  hubIcon: () => new WigglyIcon(picture()),
  sticker: (_seed) => picture(),
  upright: true,
  touchDemo: true,
  create: lazyCreate('orbit-garden', () => import('./game')),
};
