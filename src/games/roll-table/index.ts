import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { bodyArt, tableArt } from './common';

// The listing the island needs at boot; the round itself is in game.ts.

/** A ball rolling at three pins on a wooden table. */
function iconPicture(): Container {
  const c = new Container();
  c.addChild(tableArt(170, 120, swatch.yellow.light));
  for (const [x, y] of [
    [40, -30],
    [62, -8],
    [18, -8],
  ]) {
    const pin = bodyArt('pin');
    pin.scale.set(1.2);
    pin.position.set(x, y);
    c.addChild(pin);
  }
  c.addChild(
    new Graphics()
      .moveTo(-62, 44)
      .lineTo(-30, 18)
      .stroke({ width: 4, color: swatch.purple.line, alpha: 0.35, cap: 'round' }),
  );
  const ball = bodyArt('ball');
  ball.position.set(-26, 14);
  c.addChild(ball);
  return c;
}

class RollTableIcon extends WigglyIcon {
  constructor() {
    const art = iconPicture();
    art.position.set(0, -70);
    super(art);
  }
}

/** A seeded skittle, stone or striped ball on a scrap of its table's felt. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const which = rng.int(0, 2);
  const c = new Container();
  const felt = [swatch.yellow.light, swatch.blue.light, swatch.green.light][which];
  c.addChild(new Graphics().circle(0, 0, 92).fill(felt).stroke({ width: 6, color: swatch.brown.line }));
  const art = bodyArt((['pin', 'stone', 'target'] as const)[which], rng.int(0, 2));
  art.scale.set(which === 0 ? 4.4 : 2.6);
  c.addChild(art);
  return c;
}

export const game: GameModule = {
  id: 'roll-table',
  name: 'Roll Table',
  titleLine: 'game.roll-table',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['forces', 'aiming', 'cause-and-effect'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.bubbles,
  upright: true,
  touchDemo: true,
  coplayHint: 'Take turns: one of you points where the ball should go, the other pulls.',
  offScreen: 'Roll a ball at a row of empty plastic bottles on the floor, then try from farther away.',
  hubIcon: () => new RollTableIcon(),
  sticker,
  create: lazyCreate('roll-table', () => import('./game')),
};
