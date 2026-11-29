import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, PLACE_IDS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class TrailIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded place card pegged on a short line. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(
    rng.pick(PLACE_IDS),
    rng.int(0, 2),
    rng.pick(['teal', 'pink', 'blue', 'green', 'orange', 'purple'] as const),
  );
}

export const timelineTrail: GameModule = {
  id: 'timeline-trail',
  name: 'Timeline Trail',
  titleLine: 'game.timeline-trail',
  region: 'story-grove',
  challenge: 'logic',
  skills: ['sequencing', 'then-and-now', 'cause-and-effect'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'While {name} hangs a picture, ask what changed between this picture and that one.',
  offScreen:
    'Look at a baby photo and a recent photo of the same person, or plant a seed, and talk about what looks different, then and now.',
  hubIcon: () => new TrailIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('timeline-trail', () => import('./game')),
};
