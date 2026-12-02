import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
export const game: GameModule = {
  id: 'workshop-cases',
  name: 'Workshop Cases',
  titleLine: 'workshopcases.title',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['engineering design', 'reading a results table', 'criteria and constraints'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint: 'Take turns: one reads a prototype’s ticks aloud, the other says which part earned each one.',
  offScreen:
    'Test two paper boats in a sink: one with a sail, one with a roof. Write a tick for what each did well, then build one boat with both.',
  hubIcon: () => {
    const c = new Container();
    c.addChild(iconArt(150));
    return new WigglyIcon(c);
  },
  sticker: () => stickerArt(),
  touchDemo: true,
  upright: true,
  create: lazyCreate('workshop-cases', () => import('./game')),
};
