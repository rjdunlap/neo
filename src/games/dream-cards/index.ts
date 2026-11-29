import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { pictureCard, pictureSticker } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

export const game: GameModule = {
  id: 'dream-cards',
  name: 'Dream Cards',
  titleLine: 'game.dream-cards',
  region: 'story-grove',
  challenge: 'words',
  skills: ['perspective', 'vocabulary', 'listening'],
  bands: ['school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  touchDemo: true,
  upright: true,
  coplayHint:
    'Give a clue about a picture in a real book (“quiet”, “cozy”, “tiny”) and let {name} point to what it makes them think of. Then swap.',
  offScreen: 'Describe a cloud with one word, then compare what each of you saw.',
  hubIcon: () => new WigglyIcon(pictureCard(2, 90)),
  sticker: (seed) => pictureSticker(seed),
  create: lazyCreate('dream-cards', () => import('./game')),
};
