import { rangeFor } from '../../progress/difficulty';
import { STYLES } from '../../audio/music';
import type { GameModule } from '../types';
import { pictureThumb } from './art';
import { LEVELS, puzzlePlan } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

export const puzzlePals: GameModule = {
  id: 'puzzle-pals',
  name: 'Puzzle Pals',
  titleLine: 'game.puzzle-pals',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-reasoning', 'part-whole', 'fine-motor'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  // Level 8, one big piece at a time, is lap's first; level 13, Which piece fits?, opens toddler and preschool. A band
  // that does not list one (a pin carried across a birthday) lands on its own easiest level.
  entryLevels: [8, 13],
  describeLevel: (l) => puzzlePlan(l).name,
  music: STYLES.paint,
  touchDemo: true,
  coplayHint:
    'Ask {name} what is in each piece: an ear, a sun, a flower? Say where it goes: top, bottom, corner, next to.',
  coplayHintLap: 'Say what is in each piece as {name} picks it up: "an ear, a sun!" Point to where it goes.',
  offScreen: {
    all: 'Cut an old card or a cereal box picture into two or three pieces and put it back together.',
    // School: a build or test with a result, predicting first.
    school:
      'Cut an old card into six pieces yourself, mix them up, then swap puzzles with someone and put theirs together.',
  },
  hubIcon: () => placePicture('puzzle-pals'),
  sticker: (seed) => pictureThumb(seed, 170),
  create: lazyCreate('puzzle-pals', () => import('./game')),
};
