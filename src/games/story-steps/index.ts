import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import type { GameModule } from '../types';
import { storySticker } from './art';
import {
  ARRANGE_LEVEL,
  GROW_LEVEL,
  LEVELS,
  NEIGHBOR_LEVEL,
  REPAIR_PLAN,
  stripPlan,
  UNTANGLE_PLAN,
  WATCH_LEVEL,
  WATCH_PLAN,
} from './logic';
import { PREDICTION_PLAN } from './predictions';
import { ARRANGE_NAME, NEIGHBOR_NAME, THEATER_PLANS, VIEWPOINTS_NAME } from './theater-logic';
import { placePicture } from '../../art/place-objects';

export const storySteps: GameModule = {
  id: 'story-steps',
  name: 'Story Steps',
  titleLine: 'game.story-steps',
  region: 'story-grove',
  challenge: 'words',
  skills: ['sequencing', 'cause-and-effect', 'storytelling', 'prediction'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [GROW_LEVEL, WATCH_LEVEL],
  describeLevel: (l) =>
    l === NEIGHBOR_LEVEL
      ? NEIGHBOR_NAME
      : l === ARRANGE_LEVEL
        ? ARRANGE_NAME
        : l === WATCH_LEVEL
          ? WATCH_PLAN.name
          : l === GROW_LEVEL
            ? stripPlan(l).name
            : l >= 14
              ? VIEWPOINTS_NAME
              : l >= 12
                ? THEATER_PLANS[l >= 13 ? 1 : 0].name
                : l >= 11
                  ? PREDICTION_PLAN.name
                  : l === 10
                    ? UNTANGLE_PLAN.name
                    : l === 9
                      ? REPAIR_PLAN.name
                      : stripPlan(l).name,
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint: 'Talk with {name} about the pictures: what happened first, and what changed?',
  coplayHintLap:
    'Tap each glowing picture together to watch the story, or help {name} slide a picture into the space and say what grew!',
  offScreen: {
    all: 'Talk through photos of a familiar activity, or draw the steps for planting a seed together.',
    // Under 3 (lap and toddler): no seed (small parts).
    lap: 'Stack two blocks together, or look at a photo of a plant growing.',
    toddler: 'Talk through photos of a familiar activity.',
  },
  hubIcon: () => placePicture('story-steps'),
  sticker: () => storySticker(),
  // Every story game is its own chunk (G3c pilot): they load when a round opens, not with the island.
  create: lazyCreate('story-steps', () => import('./game')),
};
