import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { icon } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'workshop-detective',
  name: 'Workshop Detective',
  titleLine: 'game.workshop-detective',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: [
    'deciding what two records can show',
    'choosing a test that tells two explanations apart',
    'claiming only what the records support',
    'whether a finding from one lamp holds in every lamp on the bench',
  ],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  hubIcon: () => new WigglyIcon(icon()),
  sticker: icon,
  upright: true,
  touchDemo: true,
  create: lazyCreate('workshop-detective', () => import('./game')),
};
