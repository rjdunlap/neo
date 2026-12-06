import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'zoom-walk',
  name: 'Zoom Walk',
  titleLine: 'zoom.title',
  region: 'tinker-lab',
  challenge: 'numbers',
  skills: ['scale', 'comparison', 'measurement', 'science'],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.hub,
  coplayHint:
    'Hand guess: before the things line up, you and she each hold up one to five fingers for a few, tens, hundreds, thousands or millions.',
  offScreen:
    "Find something small and something big at home. How many small ones would fit along the big one? On a clear night far from city lights, look for the Milky Way, a pale band across the sky. Look at a leaf or your skin with a magnifying glass, if you have one: what can you see that you couldn't before?",
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: () => stickerArt(),
  create: lazyCreate('zoom-walk', () => import('./game')),
  touchDemo: true,
};
