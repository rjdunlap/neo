import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { HouseView } from './common';

class MailIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const h = new HouseView(
      { number: 3, door: 'red' },
      'cat',
      { numeral: true, dots: false, tool: false },
      { roof: 'peak', chimney: true, windowBox: true },
      'blue',
    );
    h.scale.set(0.85);
    h.y = -40;
    const env = new Graphics()
      .roundRect(40, -230, 90, 60, 8)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0xb9c6d1 })
      .moveTo(40, -230)
      .lineTo(85, -198)
      .lineTo(130, -230)
      .stroke({ width: 3, color: 0xd6dde4 });
    c.addChild(h, env);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const color = rng.pick(['red', 'blue', 'green', 'purple'] as ColorName[]);
  const env = new Graphics()
    .roundRect(-100, -64, 200, 128, 12)
    .fill(0xffffff)
    .stroke({ width: 6, color: 0xb9c6d1 })
    .moveTo(-100, -64)
    .lineTo(0, 10)
    .lineTo(100, -64)
    .stroke({ width: 5, color: 0xd6dde4 });
  env.roundRect(52, -50, 34, 40, 4).fill(swatch[color].fill).stroke({ width: 3, color: swatch[color].line });
  c.addChild(env);
  return c;
}

export const mailCarrier: GameModule = {
  id: 'mail-carrier',
  name: 'Mail Carrier',
  titleLine: 'game.mail-carrier',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['numerals', 'counting', 'colors', 'community', 'map reading', 'planning'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  entryLevels: [10],
  // Level 11 brings odd and even sides of a street, counting by twos (docs/definitions/pet-lessons.md).
  lessons: [11],
  coplayHint: 'Read the house numbers together as you pass them: "two, four, five..."',
  coplayHintLap: 'Read the house numbers out loud as you pass them: "two, four, five..."',
  offScreen: {
    all: 'Find the number on your own front door, then spot numbers on a walk.',
    // School: a build or test with a result, predicting first.
    school:
      'Draw a map of your rooms with a number on each door, hide a note behind one and give directions to find it.',
  },
  hubIcon: () => new MailIcon(),
  sticker,
  upright: true,
  create: lazyCreate('mail-carrier', () => import('./game')),
};
