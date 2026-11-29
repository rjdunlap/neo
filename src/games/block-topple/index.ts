import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { ballArt, blockArt } from './common';

class ToppleIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const tower = new Container();
    for (let k = 0; k < 3; k++)
      tower.addChild(
        blockArt({
          x0: -40,
          x1: 40,
          y0: -80 * (k + 1),
          y1: -80 * k,
          color: (['blue', 'yellow', 'red'] as const)[k],
        }),
      );
    tower.pivot.set(40, 0);
    tower.position.set(60, 0);
    tower.rotation = 0.25;
    tower.scale.set(0.8);
    const path = new Graphics();
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      path.circle(-120 + t * 130, -60 - 140 * t * (1 - t) * 2, 5).fill({ color: 0xffffff, alpha: 0.9 });
    }
    const ball = ballArt();
    ball.position.set(-10, -130);
    c.addChild(tower, path, ball);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-110, 50, 220, 30, 15)
      .fill(swatch.pink.light)
      .stroke({ width: 4, color: swatch.pink.line }),
  );
  const colors = rng.shuffle(['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const);
  for (let k = 0; k < 3; k++) {
    const b = blockArt({ x0: -100 + k * 62, x1: -44 + k * 62, y0: 0, y1: 50, color: colors[k] });
    c.addChild(b);
  }
  const friend = new Critter(CRITTERS[rng.pick(['bunny', 'bear', 'duck', 'pig', 'cat'] as const)]);
  friend.alive = false;
  friend.scale.set(0.4);
  friend.position.set(60, 2);
  c.addChild(friend);
  const ball = ballArt();
  ball.position.set(-70, -70);
  c.addChild(ball);
  return c;
}

export const blockTopple: GameModule = {
  id: 'block-topple',
  name: 'Block Topple',
  titleLine: 'game.block-topple',
  region: 'tinker-lab',
  challenge: 'hands',
  skills: ['estimation', 'cause-and-effect', 'prediction'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'One of you pulls; the other says "higher" or "harder" from the last dotted path.',
  offScreen:
    'Stack cardboard boxes or blocks, then roll or toss a soft ball at different heights: which stacks tip, and where?',
  hubIcon: () => new ToppleIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('block-topple', () => import('./game')),
};
