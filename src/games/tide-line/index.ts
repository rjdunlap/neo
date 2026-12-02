import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { BAND_LEVELS, tidePlan } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

export const tideLine: GameModule = {
  id: 'tide-line',
  name: 'Tide Line',
  titleLine: 'game.tide-line',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'patterns', 'prediction'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(BAND_LEVELS, b),
  describeLevel: (l) => tidePlan(l).name,
  upright: true,
  music: STYLES.bubbles,
  coplayHint: 'One of you is the sea and pulls the wave; the other says "in!" and "out!" before it turns.',
  coplayHintLap: 'Say "in!" and "out!" as the wave turns, and let {name} tap to send it.',
  hubIcon: () => placePicture('tide-line'),
  touchDemo: true,
  sticker: (seed) => iconArt(seed),
  create: lazyCreate('tide-line', () => import('./game')),
};
