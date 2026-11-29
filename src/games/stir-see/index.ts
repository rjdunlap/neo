import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { describeLevel, LEVELS } from './logic';
import { lazyCreate } from '../lazy';

export const stirSee: GameModule = {
  id: 'stir-see',
  name: 'Stir and See',
  titleLine: 'stirsee.title',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['mixtures', 'cause-and-effect', 'observation', 'prediction'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.bubbles,
  upright: true,
  coplayHint: 'Ask {name} where the sugar went. Is it still in there?',
  offScreen: {
    all: 'Stir a spoon of sugar into a clear glass of water together, and a spoon of sand into another. What do you see?',
    school:
      'Try a pinch of salt, a pebble and a leaf in three cups of water. Which vanish, which sink, which float?',
  },
  hubIcon: () => new WigglyIcon(iconArt()),
  touchDemo: true,
  sticker: (seed) => iconArt(seed),
  create: lazyCreate('stir-see', () => import('./game')),
};
