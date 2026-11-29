import { Circle, type Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, GLOW, BIG_LEVEL, look, planFor } from './logic';
import { lazyCreate } from '../lazy';

class FarIcon extends WigglyIcon {
  constructor() {
    const art = iconArt(200);
    art.y = -100;
    super(art);
    this.hitArea = new Circle(0, -100, 110);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const near = rng.pick([1, 2] as const);
  const far = rng.pick([3, 4] as const);
  return iconArt(150, look(GLOW, near), look(GLOW, far));
}

export const farLights: GameModule = {
  id: 'far-lights',
  name: 'Far Lights',
  titleLine: 'game.far-lights',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['observation', 'comparing', 'distance', 'brightness'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [BIG_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    'Hand over the lake: cover the top strip with your hand, let {name} pick the brighter light from the window, then lift your hand to see which is nearer.',
  offScreen: 'Tonight, look out of a window. Does a near light or a far light look brighter?',
  hubIcon: () => new FarIcon(),
  sticker,
  create: lazyCreate('far-lights', () => import('./game')),
};
