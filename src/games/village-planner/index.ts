import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { plannerPicture, plannerSticker } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'village-planner',
  name: 'Village Planner',
  titleLine: 'village-planner.title',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['planning', 'dependency reasoning'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One person places the bench jobs and the other schedules the cart stops, then check whether any job waits on another.',
  offScreen:
    'Pick two errands in different rooms or shops and one tool you have to share, and decide which order makes the fewest back-and-forth trips.',
  hubIcon: () => new WigglyIcon(plannerPicture()),
  touchDemo: true,
  upright: true,
  sticker: () => plannerSticker(),
  create: lazyCreate('village-planner', () => import('./game')),
};
