import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { robotArt, WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, DRIVE_LEVEL, ONE_STEP_LEVEL, ROBOT_PLANS } from './logic';
import { lazyCreate } from '../lazy';

const planFor = (level: number) => ROBOT_PLANS[Math.max(0, Math.min(ROBOT_PLANS.length - 1, level - 1))];

export const robotPath: GameModule = {
  id: 'robot-path',
  liveController: true,
  name: 'Robot Path',
  titleLine: 'game.robot-path',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['planning', 'sequencing', 'spatial-reasoning', 'loops'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [DRIVE_LEVEL, ONE_STEP_LEVEL],
  describeLevel: (l) =>
    l === DRIVE_LEVEL
      ? 'Drive the robot: each arrow moves it one step'
      : l === ONE_STEP_LEVEL
        ? 'One step, then play: one arrow in the program'
        : l === 11
          ? 'Where will it stop?'
          : l === 12
            ? 'Fix the program'
            : l === 13
              ? 'Pick up the apple on the way'
              : l === 14
                ? 'Mend the loop'
                : l === 15
                  ? 'A routine: use the same steps twice'
                  : l === 1
                    ? 'One or two steps straight to the star'
                    : l === 2
                      ? 'A short program with a turn'
                      : l === 3
                        ? 'Plan across a bigger grid'
                        : planFor(l).name,
  music: STYLES.jelly,
  offScreen:
    'Lay out a few cushions and give a toy one-step directions to reach a favorite object. Then try "three steps forward" and "do it again".',
  hubIcon: () => new WigglyIcon(robotArt(160)),
  touchDemo: true,
  upright: true,
  sticker: () => robotArt(150),
  create: lazyCreate('robot-path', () => import('./game')),
};
