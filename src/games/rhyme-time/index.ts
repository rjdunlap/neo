import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, LESSONS, FAMILIES, planFor } from './logic';
import { picture } from './pictures';
import { lazyCreate } from '../lazy';

class RhymeIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const cat = picture('cat');
    cat.position.set(-50, -60);
    const hat = picture('hat');
    hat.scale.set(0.7);
    hat.position.set(55, -80);
    c.addChild(cat, hat);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const fam = FAMILIES[rng.pick(Object.keys(FAMILIES))];
  const c = new Container();
  const a = picture(fam[0]);
  a.position.set(-60, 0);
  const b = picture(fam[1]);
  b.position.set(60, 0);
  c.addChild(a, b);
  return c;
}

export const rhymeTime: GameModule = {
  id: 'rhyme-time',
  name: 'Rhyme Time',
  titleLine: 'game.rhyme-time',
  region: 'story-grove',
  challenge: 'words',
  skills: ['rhyming', 'listening', 'phonological-awareness', 'words'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'Say the words slowly and stretch the ends: "caaat, haaat". Then make up a silly rhyme together, or ask the pet\'s riddle back: it rhymes with cat and you wear it. What is it?',
  offScreen: 'Play "I spy something that rhymes with..." around the house or on a walk.',
  hubIcon: () => new RhymeIcon(),
  touchDemo: true,
  // Where each band starts (9 preschool, 1 pre-K, 2 school), the pet shows what makes two words rhyme.
  lessons: LESSONS,
  sticker,
  create: lazyCreate('rhyme-time', () => import('./game')),
};
