import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class ArchIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded sticker: a standing arch of five or seven stones with the frame leaning beside it. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const count = rng.pick([5, 7]);
  return stickerArt(
    count,
    Array.from({ length: count }, () => rng.int(0, 2)),
  );
}

export const waterRoad: GameModule = {
  id: 'water-road',
  name: 'Water Road',
  titleLine: 'game.water-road',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['cause-and-effect', 'prediction', 'spatial-reasoning', 'reasons'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  coplayHint:
    'Frame-puller and stone counter: one of you counts the stones aloud (or says which ring has the gap), the other taps and pulls; swap after each arch. On the water roads, a spring-keeper says "open!" only when both agree every stretch goes down.',
  hubIcon: () => new ArchIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('water-road', () => import('./game')),
};
