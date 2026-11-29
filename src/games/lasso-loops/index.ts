import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { Firefly, Jar } from './common';

class LassoIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const jar = new Jar(0);
    jar.scale.set(0.8);
    jar.position.set(30, 0);
    c.addChild(jar);
    const loop = new Graphics().ellipse(-60, -150, 62, 44).stroke({ width: 6, color: 0xffffff, alpha: 0.9 });
    c.addChild(loop);
    for (const [x, y] of [
      [-80, -160],
      [-45, -140],
      [-62, -175],
      [30, -40],
      [16, -80],
    ]) {
      const f = new Firefly({ x: 0, y: 0 });
      f.caught = true;
      f.position.set(x, y);
      c.addChild(f);
    }
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const jar = new Jar(0);
  jar.position.set(0, 80);
  c.addChild(jar);
  const n = rng.int(3, 6);
  for (let k = 0; k < n; k++) {
    const f = new Firefly({ x: 0, y: 0 });
    f.caught = true;
    const s = jar.slot(k, n);
    f.position.set(s.x, 80 + s.y);
    c.addChild(f);
  }
  return c;
}

export const lassoLoops: GameModule = {
  id: 'lasso-loops',
  name: 'Lasso Loops',
  titleLine: 'game.lasso-loops',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['grouping', 'counting by fives and tens', 'place value', 'equal groups', 'estimating'],
  bands: ['preschool', 'prek', 'school'],
  // Level 3 is where grouping starts to count: loop fives, then count the jars by fives (docs/definitions/pet-lessons.md).
  lessons: [3],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint:
    'Draw loops around groups of toys or pasta with {name}, then count the groups: "ten, twenty, and three more!"',
  offScreen:
    'Bundle straws or sticks into tens with rubber bands, then count the bundles and the loose ones.',
  hubIcon: () => new LassoIcon(),
  sticker,
  touchDemo: true,
  upright: true,
  create: lazyCreate('lasso-loops', () => import('./game')),
};
