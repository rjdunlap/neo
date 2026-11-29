import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { drawerIcon } from './art';
import { describeLevel, LEVELS } from './logic';
import { lazyCreate } from '../lazy';

export const toyDrawer: GameModule = {
  id: 'toy-drawer',
  name: 'Toy Drawer',
  titleLine: 'game.toy-drawer',
  region: 'cozy-village',
  challenge: 'space',
  skills: ['spatial-reasoning', 'area'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  upright: true,
  coplayHint:
    'Fit the toys in together. Let {name} choose where each one goes, and move one if another will not fit.',
  offScreen:
    'Pack a real shoebox or lunch box together and talk about what goes where. Tidy a toy basket and let her choose the layout.',
  hubIcon: () => new WigglyIcon(drawerIcon()),
  sticker: () => drawerIcon(),
  create: lazyCreate('toy-drawer', () => import('./game')),
};
