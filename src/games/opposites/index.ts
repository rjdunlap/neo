import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { BIG_LEVEL, ONE_PAIR_LEVEL, LEVELS, STICKER_CONCEPTS, LESSONS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { picture } from './common';

class OppIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const a = picture({ concept: 'size', side: 0 });
    a.scale.set(0.8);
    a.position.set(-55, -80);
    const b = picture({ concept: 'size', side: 1 });
    b.scale.set(0.8);
    b.position.set(55, -80);
    c.addChild(a, b);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const concept = rng.pick(STICKER_CONCEPTS);
  const a = picture({ concept, side: 0 });
  a.position.set(-70, 0);
  const b = picture({ concept, side: 1 });
  b.position.set(70, 0);
  c.addChild(a, b);
  return c;
}

export const oppositesGame: GameModule = {
  id: 'opposites',
  name: 'Opposites',
  titleLine: 'game.opposites',
  region: 'story-grove',
  challenge: 'words',
  skills: ['words', 'concepts', 'opposites', 'listening'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [BIG_LEVEL, ONE_PAIR_LEVEL],
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.paint,
  coplayHint: 'Act them out together: stretch up big, curl up small, a happy face, a sad face.',
  offScreen: 'Play opposites with toys: put the teddy up high, then down low; open the box, close the box.',
  hubIcon: () => new OppIcon(),
  touchDemo: true,
  // Level 1 (a toddler's first opposites, shown) and level 3 (finding an opposite, where pre-K starts).
  lessons: LESSONS,
  sticker,
  create: lazyCreate('opposites', () => import('./game')),
};
