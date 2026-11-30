import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { icon } from './art';
import { FLOWER_KINDS, LEVELS, describeLevel } from './logic';

export const game: GameModule = {
  id: 'pollinator-post',
  name: 'Pollinator Post',
  titleLine: 'game.pollinator-post',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'living things', 'cause and effect', 'observation'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.hub,
  upright: true,
  touchDemo: true,
  coplayHint:
    'Take turns being the bee. One person says what pollen it carries and the other picks a flower.',
  offScreen:
    'Draw two flowers of one shape and one of another. Dot pretend pollen from one flower to its twin.',
  hubIcon: () => new WigglyIcon(icon('star')),
  sticker: (seed) => icon(new Rng(seed).pick(FLOWER_KINDS), true),
  create: lazyCreate('pollinator-post', () => import('./game')),
};
