import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerFlock } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'word-herd',
  name: 'Word Herd',
  titleLine: 'word-herd.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'spelling the words CALL and WAIT from a rack of letters',
    'reading which call does what',
    'planning a path around rocks before calling',
    'moving two herds at once, holding one with a WAIT while the other crosses',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you is the sheep and one the shepherd. The shepherd calls "come!" and points, or "wait!", and the sheep walks or stops. Then swap.',
  offScreen:
    'Draw a pen with a few rocks and a barn on paper and use a coin as the sheep. Say CALL and point to a side: slide the coin until a rock or the edge stops it. Can you reach the barn?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerFlock(seed)),
  create: lazyCreate('word-herd', () => import('./game')),
  touchDemo: true,
};
