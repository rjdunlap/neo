import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerGoods } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'pack-unpack',
  name: 'Pack & Unpack',
  titleLine: 'pack-unpack.title',
  region: 'story-grove',
  challenge: 'words',
  skills: [
    'adding the word parts UN (the opposite) and RE (again) to PACK',
    'planning a delivery in order, one action at each stop',
    'changing the plan after watching what each card does',
    'planning the order of the stops when only the top of the crate comes out (grown-up)',
  ],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Pack a real bag together: one of you says pack, unpack or repack and the other does it. Then find other un- and re- words around the house (unlock, retie, unzip, refill).',
  offScreen:
    'Write PACK, LOCK, TIE and ZIP on paper, with UN and RE on small scraps. Put a scrap in front of each word and act it out.',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerGoods(seed)),
  create: lazyCreate('pack-unpack', () => import('./game')),
  touchDemo: true,
};
