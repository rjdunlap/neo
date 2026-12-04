import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerHelper } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'rainbreak',
  name: 'Rainbreak',
  titleLine: 'rainbreak.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'spelling three-letter words',
    'sharing one set of letters',
    'planning before the action starts',
    'seeing how one choice changes two routes',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you reads the lanes and says which helpers are needed; the other spells them. Then swap.',
  offScreen:
    'Write D, A, M, N, E, T and F on paper squares. Build a little river with a jug of water outside: which word would you need to stop it?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerHelper(seed)),
  create: lazyCreate('rainbreak', () => import('./game')),
  touchDemo: true,
};
