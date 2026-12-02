import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { emblem } from './art';
import { LEVELS } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

export const littleLoom: GameModule = {
  id: 'little-loom',
  name: 'Little Loom',
  titleLine: 'loom.title',
  region: 'treehouse',
  challenge: 'hands',
  skills: [
    'over and under',
    'free stripe choices',
    'alternating lifts',
    'weaving from a sample',
    'planning lift cards',
    'color-and-weave orders',
  ],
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
      "Lift cards: punch which threads lift in each row so the cloth matches a picture, under the loom's rules",
      'Same cards, new yarns: choose the order of light and dark threads that turns a fixed weave into a target look',
    ][Math.max(0, Math.min(6, l - 1))],
  music: STYLES.quiet,
  touchDemo: true,
  coplayHint:
    'Take turns choosing yarn or pressing a pedal and sending the shuttle. Find a stripe on your clothes together.',
  offScreen: {
    all: 'Find a striped or checked cloth at home together.',
    school: 'Look closely at a woven cloth together: which threads are on top?',
  },
  hubIcon: () => placePicture('little-loom'),
  sticker: () => emblem(),
  create: lazyCreate('little-loom', () => import('./game')),
};
