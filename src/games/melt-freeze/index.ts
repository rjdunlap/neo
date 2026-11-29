import { rangeFor } from '../../progress/difficulty';
import { STYLES } from '../../audio/music';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LAP_LEVEL, LEVELS, MELT_LESSONS, meltPlan } from './logic';
import { lazyCreate } from '../lazy';

export const meltFreeze: GameModule = {
  id: 'melt-freeze',
  name: 'Melt and Freeze',
  titleLine: 'game.melt-freeze',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['states-of-matter', 'cause-and-effect', 'observation', 'prediction'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [LAP_LEVEL],
  describeLevel: (l) => meltPlan(l).name,
  upright: true,
  music: STYLES.bubbles,
  coplayHint: 'Ask {name} what the sun did, then what the snowflake did.',
  coplayHintLap: 'Tell {name} what happened: "The ice melted! The snowflake froze it again!"',
  offScreen: {
    all: 'Put an ice cube on a plate by a window and watch it with her. Say what is happening.',
    school: 'Tear a piece of paper together, then ask: can it go back?',
  },
  hubIcon: () => new WigglyIcon(iconArt()),
  touchDemo: true,
  // Level 3 is where she first picks the tool for a change, level 7 where she first asks if a change can go back.
  lessons: [...MELT_LESSONS],
  sticker: (seed) => iconArt(seed),
  create: lazyCreate('melt-freeze', () => import('./game')),
};
