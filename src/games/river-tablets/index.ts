import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class TabletIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded sticker: a tablet with a sheep row and a jar row filled. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(rng.int(1, 4), rng.int(1, 4), rng.pick(['white', 'brown', 'pink'] as const));
}

export const riverTablets: GameModule = {
  id: 'river-tablets',
  name: 'River Tablets',
  titleLine: 'game.river-tablets',
  region: 'story-grove',
  upright: true,
  challenge: 'numbers',
  skills: ['counting', 'one-to-one', 'symbols', 'checking'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  // Level 2 brings one mark for each token (the pet marks two, she presses the third); level 4 a different mark for ten: the pet marks a crate ten times, then one big mark (docs/definitions/pet-lessons.md).
  lessons: [2, 4],
  music: STYLES.paint,
  coplayHint:
    'Counter and scribe: one of you counts the goods aloud as they pass, the other presses the marks; swap after each tablet.',
  hubIcon: () => new TabletIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('river-tablets', () => import('./game')),
};
