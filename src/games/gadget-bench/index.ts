import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, NEIGHBORS, planFor, type PartId } from './logic';
import { lazyCreate } from '../lazy';

class BenchIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded sticker: a cart with one working part in place and a tick. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(
    rng.pick(['wheels', 'float', 'umbrella', 'lantern'] as PartId[]),
    rng.pick(NEIGHBORS).cargo,
  );
}

export const gadgetBench: GameModule = {
  id: 'gadget-bench',
  name: 'Gadget Bench',
  titleLine: 'game.gadget-bench',
  region: 'tinker-lab',
  upright: true,
  challenge: 'space',
  skills: ['design', 'testing', 'problem-solving', 'cause-and-effect'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).describe,
  music: STYLES.stickers,
  coplayHint:
    'One of you is the neighbor and says what the cart must get through; the other builds it. Then swap.',
  offScreen: 'Find something with wheels at home and ask {name} what the wheels are for.',
  hubIcon: () => new BenchIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('gadget-bench', () => import('./game')),
};
