import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { mosaic } from './art';
import { LEVELS, NAMES, picture } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

export const relayWoods: GameModule = {
  id: 'relay-woods',
  name: 'Relay Woods',
  titleLine: 'relay-woods.title',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['connections', 'route-planning', 'comparing-hops'],
  bands: ['toddler', 'preschool', 'prek', 'school', 'grownup'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => NAMES[Math.max(0, Math.min(NAMES.length - 1, l - 1))],
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint: 'One person points out a path, the other taps. Swap roles.',
  offScreen: 'With a grown-up, pass a drawn picture along a row of toy friends.',
  hubIcon: () => placePicture('relay-woods'),
  sticker: (seed) =>
    mosaic(picture(new Rng(seed).pick(['flower', 'cake', 'kite', 'portrait', 'tune'] as const)), 80),
  create: lazyCreate('relay-woods', () => import('./game')),
};
