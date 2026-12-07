import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { bubbleArt, cannonArt, poolArt } from './art';
import { FRIENDS, LEVELS, describeLevel } from './logic';

/** The conch cannon with a bubble rising toward a little cluster. */
function icon(): Container {
  const c = new Container();
  const cluster: [number, number, 'red' | 'blue' | 'yellow'][] = [
    [-60, -250, 'red'],
    [0, -250, 'blue'],
    [60, -250, 'red'],
    [-30, -198, 'yellow'],
    [30, -198, 'red'],
  ];
  for (const [x, y, k] of cluster) {
    const b = bubbleArt(k, undefined, 30);
    b.position.set(x, y);
    c.addChild(b);
  }
  const dots = new Graphics();
  for (let k = 1; k < 4; k++) dots.circle(10 * k, -40 - 26 * k, 5).fill({ color: 0xffffff, alpha: 0.9 });
  const rising = bubbleArt('red', undefined, 30);
  rising.position.set(42, -150);
  const cannon = cannonArt();
  cannon.scale.set(0.8);
  cannon.position.set(0, -40);
  c.addChild(dots, rising, cannon);
  return c;
}

/** A seeded friend in the tide pool with three popped-bubble sparkles. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(poolArt(-120, 10, 120, 80));
  const friend = new Critter(CRITTERS[rng.pick(FRIENDS)]);
  friend.alive = false;
  friend.scale.set(0.38);
  friend.position.set(0, 50);
  c.addChild(friend);
  const g = new Graphics();
  const colours = rng.shuffle(['red', 'blue', 'yellow', 'green'] as const);
  [-90, 0, 90].forEach((x, i) => {
    const y = i === 1 ? -120 : -70;
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      g.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10)
        .lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26)
        .stroke({ width: 6, color: swatch[colours[i]].fill, cap: 'round' });
    }
  });
  c.addChild(g);
  return c;
}

export const game: GameModule = {
  id: 'bubble-cannon',
  name: 'Bubble Cannon',
  titleLine: 'bubble-cannon.title',
  region: 'bubble-beach',
  challenge: 'space',
  skills: ['colors', 'matching', 'cause-and-effect', 'planning'],
  bands: ['preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel,
  music: STYLES.bubbles,
  coplayHint: 'One of you aims; the other names the colour to look for.',
  offScreen:
    'Hang paper circles from a string or a hanger with clothespins in a chain; take out one clip and see which circles come down with it.',
  hubIcon: () => new WigglyIcon(icon()),
  touchDemo: true,
  sticker,
  create: lazyCreate('bubble-cannon', () => import('./game')),
};
