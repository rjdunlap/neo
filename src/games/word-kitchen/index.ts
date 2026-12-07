import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerFood } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'word-kitchen',
  name: 'Word Kitchen',
  titleLine: 'word-kitchen.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'spelling food words from a shared rack of letters',
    'putting the same letters in a new order to make a new word (MILE, LIME)',
    'choosing the order the letters can make by counting what both foods need',
    'planning two orders from one rack, choosing swaps so the first order leaves the letters the second needs',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Play café: one of you orders two foods out loud, the other writes them down. Then swap, and try to order something with the same letters (lime and mile, pear and reap).',
  offScreen:
    'Write the letters of LIME on four scraps of paper. How many real words can you make by moving them around? Try PEAR and TEA too.',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerFood(seed)),
  create: lazyCreate('word-kitchen', () => import('./game')),
  touchDemo: true,
};
