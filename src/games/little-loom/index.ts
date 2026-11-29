import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { emblem } from './art';
import { LEVELS } from './logic';
import { lazyCreate } from '../lazy';

export const littleLoom: GameModule = {
  id: 'little-loom',
  name: 'Little Loom',
  titleLine: 'loom.title',
  region: 'treehouse',
  challenge: 'hands',
  skills: ['over and under', 'free stripe choices', 'alternating lifts', 'weaving from a sample'],
  upright: true,
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) =>
    [
      'Zoom the shuttle: eight rows with automatic lifts',
      'Pick the yarn: freely choose each stripe',
      'Two pedals: alternate lifts before each row',
      'Checks: pick pedal and yarn to match a sample cloth',
      'Diagonal: three pedals make a line climb like the sample',
    ][Math.max(0, Math.min(4, l - 1))],
  music: STYLES.quiet,
  touchDemo: true,
  coplayHint:
    'Take turns choosing yarn or pressing a pedal and sending the shuttle. Find a stripe on your clothes together.',
  hubIcon: () => new WigglyIcon(emblem()),
  sticker: () => emblem(),
  create: lazyCreate('little-loom', () => import('./game')),
};
