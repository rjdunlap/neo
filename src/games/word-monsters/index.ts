import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { BIG_LEVEL, LEVELS, MINE_LEVEL, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { Monster } from './common';

class MonstersIcon extends WigglyIcon {
  private readonly pair: Monster[];
  constructor() {
    const c = new Container();
    const a = new Monster('a', false);
    const b = new Monster('b', false);
    a.position.set(-60, -80);
    b.position.set(60, -70);
    b.scale.set(0.85);
    c.addChild(a, b);
    super(c);
    this.pair = [a, b];
  }
  update(dt: number) {
    super.update(dt);
    for (const m of this.pair) m.update(dt);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const m = new Monster(rng.pick('abcdefghjkmnoprstuwz'.split('')), false);
  m.y = -10;
  c.addChild(m);
  return c;
}

export const wordMonsters: GameModule = {
  id: 'word-monsters',
  name: 'Word Monsters',
  titleLine: 'game.word-monsters',
  region: 'story-grove',
  challenge: 'words',
  skills: ['letter-sounds', 'phonics', 'vocabulary'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [BIG_LEVEL, MINE_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  upright: true,
  coplayHint: 'Make each monster\'s sound together, slowly: "mmm", "sss", then blend them into a word.',
  coplayHintLap:
    'Make each monster\'s sound slowly as {name} taps it: "mmm", "sss". Then blend them into a word.',
  offScreen: 'Play I-spy with sounds: "I spy something that starts with sss."',
  hubIcon: () => new MonstersIcon(),
  sticker,
  create: lazyCreate('word-monsters', () => import('./game')),
};
