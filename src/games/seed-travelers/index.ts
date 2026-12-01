import { Circle, type Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class SeedIcon extends WigglyIcon {
  constructor() {
    const art = iconArt(200);
    art.y = -100;
    super(art);
    this.hitArea = new Circle(0, -100, 110);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return iconArt(150, rng.pick([0xbfe6ff, 0xffd9c2, 0xd9ccff, 0xc8f0e0]));
}

export const seedTravelers: GameModule = {
  id: 'seed-travelers',
  name: 'Seed Travelers',
  titleLine: 'game.seed-travelers',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'observation', 'cause and effect', 'living things'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    'Point to where you think the seed will end up, the hill or the tray, and let {name} tap the helper; then swap.',
  offScreen: {
    all: 'Draw a seed together and talk about how it might travel: on the wind, or caught in fur?',
    // Under 3: no small loose object; blowing like the bellows carries the same idea.
    toddler: 'Blow gently together like the wind, and say where the wind could carry something light.',
  },
  hubIcon: () => new SeedIcon(),
  sticker,
  create: lazyCreate('seed-travelers', () => import('./game')),
};
