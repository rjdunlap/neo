import type { Container } from 'pixi.js';
import type { ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, levelName, PETAL_COLORS } from './logic';
import { lazyCreate } from '../lazy';

class SproutIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(rng.chance(0.5) ? 'spotted' : 'plain', rng.pick([...PETAL_COLORS]) as ColorName);
}

export const sproutShuffle: GameModule = {
  id: 'sprout-shuffle',
  name: 'Sprout Shuffle',
  titleLine: 'game.sprout-shuffle',
  region: 'rainbow-meadow',
  challenge: 'logic',
  skills: ['inheritance', 'modeling', 'possible outcomes'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: levelName,
  music: STYLES.paint,
  coplayHint:
    'Before the buds open, one of you says which sprouts the two plants could make; the other opens the buds to check.',
  offScreen:
    'Draw two plants and four arrows between them on paper, and talk about which sprout each arrow would make.',
  hubIcon: () => new SproutIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('sprout-shuffle', () => import('./game')),
};
