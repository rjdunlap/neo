import { STYLES, silenced } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerWord } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'rhyme-rally',
  name: 'Rhyme Rally',
  titleLine: 'rhyme-rally.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'hearing words that rhyme',
    'telling a rhyme from words that only start the same',
    'finishing a line of a song with a rhyme',
    'choosing a line that rhymes and keeps the beat',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: silenced(STYLES.paint),
  coplayHint:
    'One of you sings the first line, the other finds an ending that rhymes. Then swap, and try a sillier rhyme.',
  offScreen:
    'Sing a line that ends in a word like cat, and take turns finishing the next line with a rhyme: hat, bat, mat. Clap along.',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerWord(seed)),
  create: lazyCreate('rhyme-rally', () => import('./game')),
  touchDemo: true,
};
