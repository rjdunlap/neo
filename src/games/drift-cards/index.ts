import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { BAND_LEVELS, dcPlan } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

export const driftCards: GameModule = {
  id: 'drift-cards',
  name: 'Drift Cards',
  titleLine: 'game.drift-cards',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['ocean', 'currents', 'maps', 'evidence'],
  bands: ['school', 'grownup'],
  levels: (b) => rangeFor(BAND_LEVELS, b),
  describeLevel: (l) => dcPlan(l).name,
  music: STYLES.quiet,
  upright: true,
  coplayHint:
    'One of you is the sea and traces the arrows aloud ("down, down, across"); the other predicts or picks the boat. Swap each card.',
  offScreen:
    'Draw a sea on paper with an arrow in every square. Put a button at the top and take turns moving it along the arrows. Where does it wash up?',
  hubIcon: () => placePicture('drift-cards'),
  touchDemo: true,
  sticker: (seed) => iconArt(seed),
  create: lazyCreate('drift-cards', () => import('./game')),
};
