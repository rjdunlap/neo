import { Container, Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { fruit } from '../fruit-sums/common';
import type { GameModule } from '../types';
import { LEVELS, LITTLE_LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

function picture() {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-42, -34, 84, 84, 12)
      .fill(wood.light)
      .stroke({ width: 4, color: wood.line })
      .moveTo(-34, -6)
      .lineTo(34, -6)
      .moveTo(-34, 22)
      .lineTo(34, 22)
      .stroke({ width: 3, color: wood.fill }),
  );
  const f = fruit(7, 'orange', 'round', true);
  f.scale.set(0.8);
  f.y = 0;
  c.addChild(f);
  return c;
}

export const game: GameModule = {
  id: 'sum-crates',
  name: 'Sum Crates',
  titleLine: 'game.sum-crates',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: [
    'Partitions of a number: which fruit pairs and triples make a sign, and using a crossing line to decide between them',
  ],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  // Pre-K's little crates (5 and 6): a saved 5 or 6 carried into school or grown-up starts that band at its easiest level.
  entryLevels: [...LITTLE_LEVELS],
  describeLevel,
  upright: true,
  coplayHint:
    'One of you reads a sign and the other finds the fruit; or each takes a direction, across or down, and calls out what the other needs.',
  offScreen:
    'Draw a small grid on paper with the signs in the margins: fill each line with different numbers that add up to its sign.',
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => placePicture('sum-crates'),
  sticker: (_seed) => picture(),
  create: lazyCreate('sum-crates', () => import('./game')),
};
