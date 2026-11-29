import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { thingArt } from './art';
import { BANDS, describeLevel, LEVELS } from './logic';

const icon = (seed: number) => thingArt('wingedPig', new Rng(seed), 130);

export const game: GameModule = {
  id: 'silly-scene',
  name: 'Silly Scene',
  titleLine: 'game.silly-scene',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: [
    'Finding an impossible part of a familiar scene',
    'Telling an unusual idea from an impossible one',
  ],
  bands: [...BANDS],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  upright: true,
  touchDemo: true,
  coplayHint: 'Ask what looks silly and why, then let her tap it.',
  offScreen: {
    all: 'Take turns saying a silly sentence, like “The cat says moo,” and let the other person fix it.',
  },
  hubIcon: () => new WigglyIcon(icon(1)),
  sticker: icon,
  // The scene itself is its own chunk (G3c pilot): it loads when a round opens, not with the island.
  create: lazyCreate('silly-scene', () => import('./game')),
};
