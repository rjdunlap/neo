import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { BIG_LEVEL, GOLD_LEVEL, LEVELS, STAR_LEVEL, marblesFor } from './logic';
import { lazyCreate } from '../lazy';
import { marbleArt } from './common';

export const marbleJump: GameModule = {
  id: 'marble-jump',
  name: 'Marble Jump',
  titleLine: 'game.marble-jump',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial planning', 'revising a route'],
  bands: ['grownup'],
  upright: true,
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) =>
    level === BIG_LEVEL
      ? `${marblesFor(level)} marbles on a bigger, 21-hole triangle; leave one`
      : level === GOLD_LEVEL
        ? `${marblesFor(level)} marbles, one gold; the gold one must be the last left`
        : level === STAR_LEVEL
          ? `${marblesFor(level)} marbles; the last one must finish in the star hole`
          : `${marblesFor(level)} marbles on a triangular board; leave one`,
  music: STYLES.lullaby,
  coplayHint: 'Plan the next two jumps together before trying them.',
  offScreen: 'Make a triangle of fifteen circles on paper and use counters to try the same jumps.',
  hubIcon: () => new WigglyIcon(marbleArt()),
  sticker: (seed) => marbleArt(seed),
  create: lazyCreate('marble-jump', () => import('./game')),
};
