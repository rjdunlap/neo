import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { paw, toy } from './art';
import { LEVELS, NAMES } from './logic';
import { lazyCreate } from '../lazy';

class VoteIcon extends WigglyIcon {
  constructor() {
    const c = toy('slide'),
      p = paw();
    p.position.set(45, -65);
    c.addChild(p);
    super(c);
  }
}
export const villageVote: GameModule = {
  id: 'village-vote',
  name: 'Village Vote',
  titleLine: 'village-vote.title',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['counting', 'comparing', 'group-decisions'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  // Level 1 brings tallying: a mark for each paw, then compare the marks (docs/definitions/pet-lessons.md).
  lessons: [1],
  describeLevel: (l) => NAMES[Math.max(0, Math.min(NAMES.length - 1, l - 1))],
  music: STYLES.paint,
  upright: true,
  touchDemo: true,
  coplayHint:
    'Count aloud while she taps the paws, then swap roles. Choose freely for the pet. After a tie, be a latecomer she asks for a next choice. At the tall slide, ask her who can reach the first step. At the jar, name a purse for her to tap.',
  offScreen: 'With a grown-up, let toy friends choose between two toys and count their preferences.',
  hubIcon: () => new VoteIcon(),
  sticker: (seed) => toy(new Rng(seed).pick(['slide', 'swing', 'sandpit'] as const)),
  create: lazyCreate('village-vote', () => import('./game')),
};
