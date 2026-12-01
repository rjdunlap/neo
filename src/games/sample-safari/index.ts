import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel, stickerMark } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const sampleSafari: GameModule = {
  id: 'sample-safari',
  name: 'Sample Safari',
  titleLine: 'game.sample-safari',
  region: 'rainbow-meadow',
  challenge: 'logic',
  skills: ['choosing where to look', 'claims and evidence', 'most, every and some'],
  bands: ['school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint: 'Take turns choosing where to look, and say what that look can tell, and what it can’t yet.',
  offScreen:
    'Lay twelve paper cards face down on a sunny towel and a shady towel. One of you peeks at one towel only and makes a claim; the other asks, “Where did you look?”',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => iconArt(stickerMark(seed)),
  create: lazyCreate('sample-safari', () => import('./game')),
  touchDemo: true,
};
