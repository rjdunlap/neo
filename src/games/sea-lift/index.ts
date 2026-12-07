import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Friend } from './logic';
import { lazyCreate } from '../lazy';
import { friendArt } from './common';

function liftArt(): Container {
  const c = new Container(),
    g = new Graphics();
  g.rect(-8, -150, 16, 170).fill(wood.fill).stroke({ width: 3, color: wood.line });
  g.roundRect(-36, -150, 72, 170, 14)
    .fill({ color: 0xffffff, alpha: 0.35 })
    .stroke({ width: 5, color: swatch.teal.line });
  g.rect(-110, -40, 220, 60).fill(swatch.blue.fill);
  g.moveTo(-110, -40)
    .bezierCurveTo(-75, -52, -40, -28, 0, -40)
    .bezierCurveTo(40, -52, 75, -28, 110, -40)
    .stroke({ width: 5, color: 0xffffff });
  g.roundRect(-30, -95, 60, 52, 10)
    .fill({ color: swatch.teal.light, alpha: 0.9 })
    .stroke({ width: 5, color: swatch.teal.line });
  c.addChild(g);
  const duck = friendArt('duck');
  duck.scale.set(0.7);
  duck.y = -46;
  c.addChild(duck);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container(),
    g = new Graphics(),
    below = Math.abs(seed) % 2 === 0;
  g.rect(-90, -160, 180, 100).fill(swatch.blue.light).rect(-90, -60, 180, 80).fill(swatch.blue.fill);
  g.moveTo(-90, -60)
    .bezierCurveTo(-50, -72, -20, -48, 0, -60)
    .bezierCurveTo(20, -72, 60, -48, 90, -60)
    .stroke({ width: 5, color: 0xffffff });
  g.rect(-8, -160, 16, 180)
    .fill({ color: 0xffffff, alpha: 0.4 })
    .stroke({ width: 3, color: swatch.teal.line });
  const carY = below ? 0 : -78;
  g.roundRect(-34, carY - 56, 68, 56, 10)
    .fill({ color: 0xffffff, alpha: 0.6 })
    .stroke({ width: 5, color: swatch.teal.line });
  c.addChild(g);
  const kinds: Friend[] = below ? ['fish', 'turtle', 'penguin'] : ['duck', 'cat', 'bunny', 'pig'];
  const f = friendArt(kinds[Math.abs(seed >> 1) % kinds.length], seed);
  f.scale.set(0.75);
  f.y = carY - 6;
  c.addChild(f);
  return c;
}

export const seaLift: GameModule = {
  id: 'sea-lift',
  name: 'Sea Lift',
  titleLine: 'game.sea-lift',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['negative-numbers', 'number-line', 'counting-back', 'ordering', 'distance', 'opposites'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  // Level 1 brings stops counted from the water both ways (below wears a minus sign), level 2 rides through the water
  // (split the ride there), level 4 distance across the water:
  // split the ride at the water and add the parts (docs/definitions/pet-lessons.md).
  lessons: [1, 2, 4],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint:
    'Caller and driver: you call a ride ("four below the water!") and {name} drives the lift, then swap. At Twin stops, you name a stop and {name} names its twin, then swap.',
  offScreen:
    'Tape a line on the floor with a zero in the middle, and take turns calling "two below" and hopping there.',
  touchDemo: true,
  hubIcon: () => new WigglyIcon(liftArt()),
  sticker,
  create: lazyCreate('sea-lift', () => import('./game')),
};
