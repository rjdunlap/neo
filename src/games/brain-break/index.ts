import { Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { stoneArt } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

export const brainBreak: GameModule = {
  id: 'brain-break',
  name: 'Brain Break',
  titleLine: 'game.brain-break',
  region: 'puzzle-peaks',
  challenge: 'noticing',
  skills: [
    'Visual search',
    'Number order',
    'Adding and taking away',
    'Counting by steps',
    'Comparing numbers',
    'Alternating number and letter order',
    'Fractions and decimals',
    'Mental arithmetic',
  ],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  touchDemo: true,
  upright: true,
  coplayHint:
    'Take turns finding the next stone, or let one person call the number and the other find it. With sums, one person reads a sum aloud and the other says what it makes. With fractions and decimals, one person says which is smaller aloud. With sums, take-aways and times, one person works each out aloud and the other says which is smaller. In Two trails, one person finds the numbers and the other finds the letters.',
  offScreen:
    'Shuffle numbered paper squares on a table and point to them in order, at your own pace; later, write sums on the squares and lay them out in order.',
  hubIcon: () => lakePicture('brain-break'),
  sticker: (seed) => {
    const c = stoneArt(String(1 + ((seed >>> 0) % 25)));
    c.addChild(
      new Graphics().circle(34, -34, 12).fill(cream).stroke({ width: 3, color: swatch.yellow.line }),
    );
    return c;
  },
  create: lazyCreate('brain-break', () => import('./game')),
};
