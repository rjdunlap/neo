import { rangeFor } from '../../progress/difficulty';
import { STYLES } from '../../audio/music';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { bugSticker } from './art';
import { LEVELS, BUG_PLANS } from './logic';
import { lazyCreate } from '../lazy';

export const bugBuilder: GameModule = {
  id: 'bug-builder',
  name: 'Bug Builder',
  titleLine: 'game.bug-builder',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['spatial-reasoning', 'symmetry', 'visual-matching', 'counting'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (l) => BUG_PLANS[Math.max(0, Math.min(BUG_PLANS.length - 1, l - 1))].name,
  music: STYLES.paint,
  touchDemo: true,
  coplayHint: 'Help {name} move a shape to a matching spot on the bug.',
  offScreen:
    'Fold paper in half, dab paint on one side, and press it closed to make matching butterfly wings.',
  hubIcon: () => new WigglyIcon(bugSticker()),
  sticker: (seed) => bugSticker(seed),
  create: lazyCreate('bug-builder', () => import('./game')),
};
