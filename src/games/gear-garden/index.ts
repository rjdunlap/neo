import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { gearPair } from './art';
import { LEVELS, FLOWER_COLORS, FLOWERS, GEAR_LESSONS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class GearIcon extends WigglyIcon {
  private readonly pair: Container;
  private t = 0;
  constructor() {
    const pair = gearPair(52);
    pair.position.set(0, -70);
    const c = new Container();
    c.addChild(pair);
    super(c);
    this.pair = pair;
  }

  update(dt: number) {
    super.update(dt);
    this.t += dt;
    const [a, b, h] = this.pair.children;
    a.rotation = this.t * 0.6;
    b.rotation = -this.t * 0.6 + Math.PI / 12;
    h.rotation = this.t * 0.6;
  }
}

/** A seeded flower blooming on a gear. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = gearPair(60, 4, rng.pick(FLOWER_COLORS), rng.pick(FLOWERS));
  c.scale.set(1.1);
  return c;
}

export const gearGarden: GameModule = {
  id: 'gear-garden',
  name: 'Gear Garden',
  titleLine: 'game.gear-garden',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['cause-and-effect', 'simple-machines', 'gears', 'direction'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.stickers,
  coplayHint:
    'Take turns guessing: say "same way" or "other way" before she turns the handle, and let her check; then swap.',
  coplayHintLap:
    'Say "same way" or "other way" before {name} turns the handle, then watch the gears together to check.',
  offScreen: 'Look for something at home that turns, and watch which way it goes.',
  hubIcon: () => new GearIcon(),
  touchDemo: true,
  // Level 3 is where the flower's way first depends on the gears: the pet shows touching gears turning opposite ways.
  lessons: [...GEAR_LESSONS],
  sticker,
  create: lazyCreate('gear-garden', () => import('./game')),
};
