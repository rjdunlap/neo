import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerLadder } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'word-hop',
  name: 'Word Hop',
  titleLine: 'word-hop.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'reading three-letter words',
    'changing one letter to make a new word',
    'planning a route before hopping it',
    'comparing routes to find the shortest',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you says a word like CAT; the other changes one letter to make a new word. Can you get from CAT to DOG together?',
  offScreen:
    'Write CAT at the bottom of a page and DOG at the top. Take turns writing a word in between that changes one letter. How few steps can you do it in?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerLadder(seed)),
  create: lazyCreate('word-hop', () => import('./game')),
  touchDemo: true,
};
