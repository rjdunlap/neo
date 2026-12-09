import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

export const game: GameModule = {
  id: 'down-we-go',
  name: 'Down We Go',
  titleLine: 'game.down-we-go',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['ocean', 'light', 'measuring', 'evidence'],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel,
  music: STYLES.bubbles,
  coplayHint:
    'One of you is the diver who moves the lantern and counts the petals aloud; the other says "deeper" or "stop" and plants. Swap each dive.',
  offScreen:
    'Shine a torch through one sheet of paper, then two, then three. How many sheets before you cannot see the light?',
  hubIcon: () => placePicture('down-we-go'),
  touchDemo: true,
  sticker: () => iconArt(),
  create: lazyCreate('down-we-go', () => import('./game')),
};
