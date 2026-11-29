import { Container } from 'pixi.js';
import type { Critter } from '../../art/critter';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { eggArt, hen, basketArt } from './common';

class EggIcon extends WigglyIcon {
  private readonly h: Critter;
  constructor() {
    const c = new Container();
    const h = hen();
    h.scale.set(0.5);
    h.y = -60;
    const b = basketArt();
    b.scale.set(0.8);
    b.y = -10;
    const e1 = eggArt('brown');
    e1.position.set(-30, -40);
    const e2 = eggArt('white');
    e2.position.set(20, -36);
    c.addChild(h, e1, e2, b);
    super(c);
    this.h = h;
  }
  update(dt: number) {
    super.update(dt);
    this.h.update(dt);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const b = basketArt();
  b.y = 30;
  c.addChild(b);
  for (let i = 0; i < 3; i++) {
    const e = eggArt(rng.chance(0.6) ? 'brown' : 'white');
    e.position.set((i - 1) * 44, -10 - (i % 2) * 10);
    c.addChildAt(e, 0);
  }
  return c;
}

export const eggCatch: GameModule = {
  id: 'egg-catch',
  liveController: true,
  name: 'Egg Catch',
  titleLine: 'game.egg-catch',
  region: 'barnyard',
  challenge: 'hands',
  skills: ['tracking', 'hand-eye', 'colors', 'prediction'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8, 9, 12],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Point and say "here it comes!" as each egg rolls down.',
  offScreen: 'Roll a ball down a cardboard tube and catch it in a bowl.',
  hubIcon: () => new EggIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('egg-catch', () => import('./game')),
};
