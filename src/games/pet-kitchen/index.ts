import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, SHAPES_LEVEL, DEAL_LEVEL, LESSON_LEVELS, planFor, SAME_LEVEL } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { sandwich, fruit } from './common';

export const petKitchen: GameModule = {
  id: 'pet-kitchen',
  name: 'Pet Kitchen',
  titleLine: 'game.pet-kitchen',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['equal-shares', 'fractions', 'doubling', 'measuring'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [DEAL_LEVEL, SAME_LEVEL, SHAPES_LEVEL],
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint: 'Share the food together. Help {name} give a piece to each friend, then serve it.',
  offScreen:
    'Share a sandwich or paper circle in equal parts. Put every piece back together to see the whole.',
  hubIcon: () => {
    const c = new Container();
    const f = sandwich();
    f.y = -75;
    c.addChild(f);
    return new WigglyIcon(c);
  },
  sticker: (seed) => {
    const c = new Container();
    c.addChild(sandwich());
    const f = fruit(new Rng(seed).int(0, 1));
    f.position.set(50, -60);
    c.addChild(f);
    return c;
  },
  // Dealing (10), the first fair cut (1) and a named fraction (7) open with the pet's lesson (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  create: lazyCreate('pet-kitchen', () => import('./game')),
};
