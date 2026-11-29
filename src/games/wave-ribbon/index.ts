import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { ribbonPicture, stickerArt } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const waveRibbon: GameModule = {
  id: 'wave-ribbon',
  name: 'Wave Ribbon',
  titleLine: 'game.wave-ribbon',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['waves', 'cause-and-effect', 'observation'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint:
    'Before tapping Send, one of you points to where the bead will be when the wave reaches the flag, then watch together and swap.',
  hubIcon: () => new WigglyIcon(ribbonPicture()),
  sticker: (seed) => stickerArt(seed),
  create: lazyCreate('wave-ribbon', () => import('./game')),
};
