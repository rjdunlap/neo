import { silenced, STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { picture } from './art';
import { LEVELS, describeLevel } from './logic';

export const game: GameModule = {
  id: 'row-together',
  name: 'Row Together',
  titleLine: 'row-together.title',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: [
    'Notice how a tap moves the raft',
    'Row in time with a partner',
    'Choose left or right to steer',
    'Look ahead and steer around a lily pad',
    'Match a picture to a sign and steer to it',
    'Count on to find how many more, and steer to that crate',
    'Count on in equal steps and decide when to stop going round',
  ],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: silenced(STYLES.bubbles),
  touchDemo: true,
  upright: true,
  hubIcon: () => new WigglyIcon(picture()),
  sticker: () => picture(true),
  create: lazyCreate('row-together', () => import('./game')),
  coplayHint: 'Take the left oar while she rows on the right. Try patting both oars at the same time.',
  offScreen: {
    school:
      'Drop spoons into a cup two at a time. Before each pair, ask if one more spoon would reach the number.',
    all: 'Sit facing each other, hold hands and rock gently to a rowing song. Lean together to turn the pretend raft.',
  },
};
