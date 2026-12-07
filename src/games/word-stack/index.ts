import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerWord } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'word-stack',
  name: 'Word Stack',
  titleLine: 'word-stack.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'spelling words from a set of letters',
    'comparing word lengths to a space',
    'balancing a block on its supports',
    'planning letters across two bridges, so the first word leaves enough for the second',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you names a gap, like four letters; the other thinks of a word just that long. Can you find one that fits exactly, and one long enough to span it?',
  offScreen:
    'Write a few words on strips of paper, one letter per square, and lay them across a gap between two books. Which strip is long enough to rest on both?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerWord(seed)),
  create: lazyCreate('word-stack', () => import('./game')),
  touchDemo: true,
};
