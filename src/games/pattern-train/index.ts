import { STYLES } from '../../audio/music';
import { trainArt, WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, LESSONS, patternPlan } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';

export const patternTrain: GameModule = {
  id: 'pattern-train',
  liveController: true,
  name: 'Pattern Train',
  titleLine: 'game.pattern-train',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['patterns', 'sequencing', 'listening'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => patternPlan(l).name,
  music: STYLES.jelly,
  upright: true,
  offScreen: 'Make a clap–tap pattern together, then leave a beat for your child to fill.',
  hubIcon: () => new WigglyIcon(trainArt()),
  touchDemo: true,
  // Where preschool (1) and pre-K (3) start, the pet reads the train aloud and she reads it with the pet.
  lessons: LESSONS,
  sticker: () => trainArt(),
  create: lazyCreate('pattern-train', () => import('./game')),
};
