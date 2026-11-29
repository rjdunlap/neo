import { Container } from 'pixi.js';
import { RAINBOW, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { BH } from './layout';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { blockArt } from './common';

class TowerIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    ['red', 'yellow', 'blue', 'green'].forEach((color, i) => {
      const b = blockArt(color as ColorName);
      b.position.set((i % 2) * 12 - 6, -i * BH);
      c.addChild(b);
    });
    const falling = blockArt('purple');
    falling.position.set(96, -2.6 * BH);
    falling.rotation = 0.5;
    c.addChild(falling);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const n = rng.int(3, 4);
  for (let i = 0; i < n; i++) {
    const b = blockArt(rng.pick(RAINBOW));
    b.scale.set(0.8);
    b.position.set(rng.int(-8, 8), 90 - i * BH * 0.8);
    c.addChild(b);
  }
  return c;
}

export const blockTower: GameModule = {
  id: 'block-tower',
  name: 'Block Tower',
  titleLine: 'game.block-tower',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['stacking', 'measuring height', 'comparing', 'balance'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  touchDemo: true,
  upright: true,
  coplayHint:
    'Stack real blocks or cups with {name} and knock them down together: "One, two, three... crash!"',
  offScreen: {
    all: 'On the floor, build towers with blocks or cups: which is taller? Try shifting the top block a little and see whether it stands.',
    // School: a build or test with a result, predicting first.
    school:
      'Build two towers from the same blocks, one wide at the bottom and one narrow. Guess which stands taller before it wobbles, then try.',
  },
  hubIcon: () => new TowerIcon(),
  sticker,
  create: lazyCreate('block-tower', () => import('./game')),
};
