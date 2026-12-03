import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerWord } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'word-trails',
  name: 'Word Trails',
  titleLine: 'word-trails.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'spelling three-letter words',
    'finding a word that shares a letter',
    'planning a route before walking it',
    'saving a letter for the next crossing',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you points to where the trail should go; the other finds a word that crosses there. Then swap.',
  offScreen:
    'Write a word big on paper, like SAND. Take turns writing a word down through one of its letters, then another across that one. Whose word reaches the edge?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerWord(seed)),
  create: lazyCreate('word-trails', () => import('./game')),
  touchDemo: true,
};
