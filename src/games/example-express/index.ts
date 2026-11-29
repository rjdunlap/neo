import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS } from './logic';
import { emblem } from './art';
import { lazyCreate } from '../lazy';

export const exampleExpress: GameModule = {
  id: 'example-express',
  name: 'Example Express',
  titleLine: 'ee.title',
  region: 'tinker-lab',
  upright: true,
  challenge: 'logic',
  skills: [
    'changing labelled examples',
    'observing a fitted rule',
    'testing and revising',
    'choosing a telling test',
  ],
  bands: ['school', 'grownup'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) =>
    l <= 1
      ? 'Show, then send: label two examples and check fresh parcels'
      : l === 2
        ? 'A surprising parcel: repair a color rule with examples'
        : l === 3
          ? 'Choose the lesson: pick up to four examples and their docks'
          : l === 4
            ? 'A request it cannot learn: compare three lessons on an either/or rule'
            : 'Sorter Inspector (about 10 and up): two rules tie; test a parcel that tells them apart, then add one example',
  music: STYLES.quiet,
  touchDemo: true,
  coplayHint:
    'One person chooses an example, the other chooses a practice parcel. Watch the route, then swap.',
  hubIcon: () => new WigglyIcon(emblem()),
  sticker: () => emblem(),
  create: lazyCreate('example-express', () => import('./game')),
};
