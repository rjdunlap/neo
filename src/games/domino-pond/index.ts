import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { pondIcon } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'domino-pond',
  name: 'Domino Pond',
  titleLine: 'game.domino-pond',
  region: 'puzzle-peaks',
  challenge: 'numbers',
  skills: ['Count dots', 'Add pairs', 'Compare totals'],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  upright: true,
  touchDemo: true,
  coplayHint: 'Take turns reading a patch clue and laying a stone.',
  offScreen: 'Draw two squares on paper, put a few dots in each, and find a domino to match.',
  hubIcon: () => new WigglyIcon(pondIcon()),
  sticker: () => pondIcon(),
  create: lazyCreate('domino-pond', () => import('./game')),
};
