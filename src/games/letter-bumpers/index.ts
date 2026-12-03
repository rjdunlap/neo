import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerWord } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'letter-bumpers',
  name: 'Letter Bumpers',
  titleLine: 'letter-bumpers.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'spelling three-letter words',
    'finding words that share an ending',
    'aiming a bank shot for a letter you need',
    'choosing which of two words to finish',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Take turns choosing the shot: one of you says which letter you need, the other picks the pad and the tilt that should bump it.',
  offScreen:
    'Write a few letters on paper cups, stand them up, and roll a ball at them. Can you knock over the letters that spell SUN?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerWord(seed)),
  create: lazyCreate('letter-bumpers', () => import('./game')),
  touchDemo: true,
};
