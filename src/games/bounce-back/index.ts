import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, FOLLOW_LEVEL, PAT_LEVEL } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { ballArt } from './common';

class BounceIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const t = new Graphics()
      .roundRect(-120, -170, 240, 150, 26)
      .fill(swatch.teal.light)
      .stroke({ width: 6, color: swatch.teal.line });
    t.roundRect(-100, -140, 18, 90, 9)
      .fill(swatch.pink.fill)
      .roundRect(82, -130, 18, 90, 9)
      .fill(swatch.blue.fill);
    const b = ballArt();
    b.position.set(10, -100);
    c.addChild(t, b);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const b = ballArt();
  b.scale.set(2.2);
  c.addChild(b);
  for (let i = 0; i < 3; i++) {
    const s = new Graphics().poly(starPoints(14, 6, 5)).fill(swatch.yellow.fill);
    s.position.set(rng.range(-90, 90), rng.range(-90, -50));
    c.addChild(s);
  }
  return c;
}

export const bounceBack: GameModule = {
  id: 'bounce-back',
  liveController: true,
  name: 'Bounce Back',
  titleLine: 'game.bounce-back',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: ['tracking', 'hand-eye', 'turn-taking', 'counting'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [FOLLOW_LEVEL, PAT_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Take the pink paddle on the left and play with {name}! Count the bounces out loud.',
  offScreen: {
    all: 'Roll a ball back and forth across the floor, counting each roll.',
    // School: a build or test with a result, predicting first.
    school:
      'Roll a ball at a wall from three different spots. Before each roll, point to where it will come back, then check.',
  },
  hubIcon: () => new BounceIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('bounce-back', () => import('./game')),
};
