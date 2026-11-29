import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { hubArt, stickerArt } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const measuringPost: GameModule = {
  id: 'measuring-post',
  name: 'Measuring Post',
  titleLine: 'game.measuring-post',
  region: 'tinker-lab',
  challenge: 'numbers',
  skills: ['measurement', 'choose-a-tool', 'unit-size'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  upright: true,
  coplayHint:
    "Take turns: one of you asks a friend's question, the other runs the counter and picks the tool, then swap.",
  hubIcon: () => new WigglyIcon(hubArt()),
  sticker: (seed) => stickerArt(seed),
  create: lazyCreate('measuring-post', () => import('./game')),
};
