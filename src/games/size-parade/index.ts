import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { rangeFor } from '../../progress/difficulty';
import { LEVELS, type Friend, FRIENDS, sizePlan } from './logic';
import { lazyCreate } from '../lazy';
import { friend } from './common';

function paradeArt(animal: Friend = 'duck'): Container {
  const c = new Container();
  for (let i = 0; i < 3; i++) {
    const f = friend(i * 2, animal);
    f.x = (i - 1) * 95;
    c.addChild(f);
  }
  return c;
}
export const sizeParade: GameModule = {
  id: 'size-parade',
  name: 'Size Parade',
  titleLine: 'game.size-parade',
  region: 'puzzle-peaks',
  challenge: 'numbers',
  skills: ['comparison', 'measurement', 'ordering'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  // Levels 16, 9, 17, 10, 11, 12, 13 and 15 have high IDs and sit in the order where they fit; 16 is the lap's one growing friend, 9 its big-or-little pair, 17 the first drag a toddler meets, 11 the props after the lines of three, 12, 13 and 15 the lines after the lines of five.
  entryLevels: [9, 16, 17],
  // The first line each band meets (17 toddler and preschool, 5 preschool and pre-K, 7 pre-K and school): the pet shows lining
  // up by size, the littlest one left each time (docs/definitions/pet-lessons.md).
  lessons: [17, 5, 7],
  describeLevel: (l) => sizePlan(l).name,
  music: STYLES.hub,
  coplayHint: 'Use your hands to show {name} small and big, then compare the friends.',
  offScreen: 'Line up three spoons or shoes from smallest to biggest, then reverse the line.',
  hubIcon: () => new WigglyIcon(paradeArt()),
  touchDemo: true,
  sticker: (seed) => paradeArt(new Rng(seed).pick(FRIENDS)),
  create: lazyCreate('size-parade', () => import('./game')),
};
