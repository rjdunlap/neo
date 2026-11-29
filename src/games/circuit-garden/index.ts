import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { lanternArt, stickerArt } from './art';
import { LEVELS, CIRCUIT_LESSONS, levelName } from './logic';
import { lazyCreate } from '../lazy';

export const circuitGarden: GameModule = {
  id: 'circuit-garden',
  name: 'Circuit Garden',
  titleLine: 'game.circuit-garden',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['complete-circuit', 'cause-and-effect', 'observation'],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: levelName,
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  // Level 1, the first for both bands, is where the loop idea starts: the pet runs a light round the real board.
  lessons: [...CIRCUIT_LESSONS],
  coplayHint:
    'Take turns: one of you joins a wire or flips the switch, the other watches the lantern (or presses Check), then swap. In the workshop, one builds and the other picks which test to try.',
  hubIcon: () => new WigglyIcon(lanternArt(true)),
  sticker: (seed) => stickerArt(seed),
  create: lazyCreate('circuit-garden', () => import('./game')),
};
