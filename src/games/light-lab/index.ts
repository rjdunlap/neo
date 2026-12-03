import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { LightIcon, sticker } from './art';
import { lazyCreate } from '../lazy';

export const lightLab: GameModule = {
  id: 'light-lab',
  liveController: true,
  name: 'Light Lab',
  titleLine: 'game.light-lab',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['spatial-reasoning', 'planning', 'cause-and-effect', 'light'],
  bands: ['prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Before shining, trace the path with your finger together: "The light goes here, bumps the mirror, and turns..."',
  offScreen: {
    all: 'Use a hand mirror to bounce a sunbeam onto the wall, then onto a toy. Or shine a torch through a glass, baking paper, cardboard and a foil lid.',
    school:
      'Hold a toy under a ceiling light and lift it toward the light. Guess first: will its shadow on the table grow or shrink?',
  },
  hubIcon: () => new LightIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('light-lab', () => import('./game')),
};
