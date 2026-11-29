import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { beadTrio } from './art';
import { LEVELS, planFor, type Kind } from './logic';
import { lazyCreate } from '../lazy';

class BeadIcon extends WigglyIcon {
  constructor() {
    const trio = beadTrio(30);
    trio.position.set(0, -70);
    const c = new Container();
    c.addChild(trio);
    super(c);
  }
}

/** A seeded little shape of linked beads. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const kinds = rng.pick<Kind[]>([
    ['H', 'O', 'H'],
    ['O', 'O', 'O'],
    ['H', 'C', 'H'],
    ['O', 'C', 'O'],
  ]);
  const c = beadTrio(34, kinds, rng.range(0.2, 0.5));
  return c;
}

export const bondBeads: GameModule = {
  id: 'bond-beads',
  name: 'Bond Beads',
  titleLine: 'game.bond-beads',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['composition', 'conservation', 'rearrangement', 'spatial'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  coplayHint:
    "What's the same? Look at a shape together, break it, build another and say what stayed the same.",
  offScreen:
    'Take a set of snap-together blocks, build something, take it apart and build something different. Count the blocks each time.',
  hubIcon: () => new BeadIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('bond-beads', () => import('./game')),
};
