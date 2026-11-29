import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { miniClock } from './common';

class ClockIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .roundRect(-80, -180, 160, 180, 20)
        .fill(0xe8dcc8)
        .stroke({ width: 5, color: wood.line })
        .poly([-96, -176, 0, -240, 96, -176])
        .fill(swatch.red.fill)
        .stroke({ width: 5, color: swatch.red.line, join: 'round' }),
    );
    const face = miniClock(3, 0, 58);
    face.y = -100;
    c.addChild(face);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(miniClock(rng.int(1, 12), rng.pick([0, 30]), 90));
  return c;
}

export const clockTower: GameModule = {
  id: 'clock-tower',
  name: 'Clock Tower',
  titleLine: 'game.clock-tower',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['telling-time', 'daily-routines', 'number-sense'],
  bands: ['preschool', 'prek', 'school'],
  // Level 3 is where the long hand leaves 12: the pet shows half past (docs/definitions/pet-lessons.md).
  lessons: [3],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Look at a real clock together at mealtimes: "The short hand is on 12. Lunch time!"',
  offScreen: 'Make a paper-plate clock with a split pin and set it for bedtime, bath time and breakfast.',
  hubIcon: () => new ClockIcon(),
  sticker,
  touchDemo: true,
  upright: true,
  create: lazyCreate('clock-tower', () => import('./game')),
};
