import { Container } from 'pixi.js';
import type { ColorName } from '../../art/palette';
import { prop } from '../../art/props';
import { carryArt } from './art';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, CARRY_NEEDS, planFor, type CarryKind } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { HELPER_COLORS, Helper } from './common';

class HelpersIcon extends WigglyIcon {
  private readonly crew: Helper[];
  constructor() {
    const c = new Container();
    const apple = prop('apple', 'red');
    apple.scale.set(1.3);
    apple.y = -110;
    c.addChild(apple);
    const crew = ['pink', 'blue', 'yellow'].map((color, i) => {
      const h = new Helper(color as ColorName);
      h.position.set((i - 1) * 56, -20);
      c.addChild(h);
      return h;
    });
    super(c);
    this.crew = crew;
  }
  update(dt: number) {
    super.update(dt);
    for (const h of this.crew) h.update(dt);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const fruit = carryArt(rng.pick(Object.keys(CARRY_NEEDS) as CarryKind[]));
  fruit.scale.set(1.1);
  fruit.y = -50;
  c.addChild(fruit);
  for (let i = 0; i < 2; i++) {
    const h = new Helper(rng.pick(HELPER_COLORS));
    h.position.set(i ? 40 : -40, 40);
    c.addChild(h);
  }
  return c;
}

export const littleHelpers: GameModule = {
  id: 'little-helpers',
  name: 'Little Helpers',
  titleLine: 'game.little-helpers',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['counting', 'one-to-one', 'number-sense', 'adding'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Count the helpers together as they line up: "one, two, three... heave ho!"',
  coplayHintLap: 'Count the helpers out loud as they line up: "one, two, three... heave ho!"',
  offScreen: 'Carry a big pillow together: how many hands does it take?',
  hubIcon: () => new HelpersIcon(),
  touchDemo: true,
  sticker,
  upright: true,
  // Level 5 brings counting on, 6 equal groups (count by the team size) and 8 a big helper that counts two
  // (docs/definitions/pet-lessons.md).
  lessons: [5, 6, 8],
  create: lazyCreate('little-helpers', () => import('./game')),
};
