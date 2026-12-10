import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { penArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class MeadowIcon extends WigglyIcon {
  constructor() {
    const art = penArt(
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ],
      50,
    );
    super(art);
  }
}

const SHAPES: [number, number][][] = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [2, 2],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
  ],
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [1, 2],
  ],
];

/** A seeded pen with its fence and a flower. */
function sticker(seed: number): Container {
  const c = penArt(new Rng(seed).pick(SHAPES), 52);
  c.scale.set(1.1);
  return c;
}

export const meadowPens: GameModule = {
  id: 'meadow-pens',
  name: 'Meadow Pens',
  titleLine: 'game.meadow-pens',
  region: 'rainbow-meadow',
  challenge: 'numbers',
  skills: ['area', 'perimeter', 'arrays', 'spatial-reasoning'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  // Level 2 brings counting a field by its rows (the pet counts a row at a time) and level 3 the fence round the outside
  // (the same grass, a different fence) (docs/definitions/pet-lessons.md).
  lessons: [2, 3],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  upright: true,
  touchDemo: true,
  coplayHint:
    'Take turns counting squares of grass or fence pieces with {name}; compare the pens, or count both parts of a bent field together.',
  offScreen:
    'Cover a placemat with sticky notes and count them, then count the edges. Make an L with two blocks of notes and count both parts.',
  hubIcon: () => new MeadowIcon(),
  sticker,
  create: lazyCreate('meadow-pens', () => import('./game')),
};
