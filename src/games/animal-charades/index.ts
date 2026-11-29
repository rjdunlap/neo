import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { animalCard, stickerArt } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'animal-charades',
  name: 'Animal Charades',
  titleLine: 'game.animal-charades',
  region: 'barnyard',
  challenge: 'noticing',
  skills: ['animal words', 'movement words', 'watching'],
  bands: ['preschool', 'prek'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  coplayHint:
    'Act out an animal for {name} any way you like (hands, face, voice or whole body) and let them point to it. Then swap.',
  offScreen: 'Move like one of the six animals together and take turns guessing which it is.',
  hubIcon: () => new WigglyIcon(animalCard('frog', 90)),
  sticker: (seed) => stickerArt(seed),
  create: lazyCreate('animal-charades', () => import('./game')),
};
