import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { hubIconArt, stickerArt } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'last-pebble',
  name: 'Last Pebble',
  titleLine: 'game.last-pebble',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['planning', 'logic', 'looking ahead'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    'About 10 and up. Ask before she taps: count backwards in threes from the far bank—which stone stops the pet from reaching it?',
  offScreen:
    'Line up ten or eleven spoons or pebbles on the table. Take turns picking up one or two; whoever takes the last one wins. Try changing the starting count!',
  hubIcon: () => new WigglyIcon(hubIconArt()),
  sticker: (seed) => stickerArt(seed),
  upright: true,
  create: lazyCreate('last-pebble', () => import('./game')),
};
