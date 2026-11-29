import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { U } from './layout';
import { lazyCreate } from '../lazy';
import { wormArt, thingArt } from './common';

class WormIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const leaf = thingArt('leaf', 2.4);
    leaf.position.set(-105, -60);
    c.addChild(leaf);
    for (let k = 0; k < 2; k++) {
      const w = wormArt();
      w.scale.set(1.1);
      w.position.set(-58 + k * 96, -96);
      c.addChild(w);
    }
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const n = rng.int(2, 3);
  const leaf = thingArt('leaf', n);
  leaf.position.set((-n * U) / 2, 30);
  c.addChild(leaf);
  for (let k = 0; k < n; k++) {
    const w = wormArt();
    w.position.set((-n * U) / 2 + k * U + U / 2, 0);
    c.addChild(w);
  }
  return c;
}

export const inchworm: GameModule = {
  id: 'inchworm',
  name: 'Inchworm Measure',
  titleLine: 'game.inchworm',
  region: 'tinker-lab',
  challenge: 'numbers',
  skills: ['measuring', 'length', 'units', 'comparing'],
  bands: ['prek', 'school'],
  // Level 1 is where measuring starts: the pet shows worms laid end to end, no gaps or overlaps (docs/definitions/pet-lessons.md).
  lessons: [1],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint: 'Measure something real together with paper clips or hands: "The book is five hands long!"',
  offScreen: 'Measure toys with LEGO bricks or spoons laid end to end. Which toy is longest?',
  hubIcon: () => new WormIcon(),
  sticker,
  create: lazyCreate('inchworm', () => import('./game')),
};
