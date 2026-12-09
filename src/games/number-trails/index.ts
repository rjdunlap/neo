import { Container } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { tile } from '../shared';
import type { GameModule } from '../types';
import { ENTRY_LEVELS, LEVELS, planFor, stickerDigit } from './logic';
import { lazyCreate } from '../lazy';
import { numeralArt } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const c = new Container(),
    d = stickerDigit(seed);
  const board = tile(260, 260, 'yellow');
  const digit = numeralArt(d, 120, swatch.purple.fill);
  digit.position.set(-60, -85);
  c.addChild(board, digit);
  return c;
}

export const numberTrails: GameModule = {
  id: 'number-trails',
  name: 'Number Trails',
  titleLine: 'game.number-trails',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['numerals', 'counting', 'fine-motor', 'writing'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  upright: true,
  // Level 5 brings writing how many: the pet counts the first two and says the last number tells how many. Level 7 brings
  // the teens: the pet shows ten and some more before she writes it (docs/definitions/pet-lessons.md).
  lessons: [5, 7],
  entryLevels: ENTRY_LEVELS,
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  coplayHint:
    'Say each number aloud with {name} as the things appear, and trace the same numeral in the air together.',
  offScreen:
    'Draw big numerals in sand, flour or on a foggy window, then line up that many pebbles beside each one.',
  hubIcon: () => placePicture('number-trails'),
  sticker,
  create: lazyCreate('number-trails', () => import('./game')),
  touchDemo: true,
};
