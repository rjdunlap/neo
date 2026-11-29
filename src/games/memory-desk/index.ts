import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { describeLevel, LEVELS, TOKENS } from './logic';
import { lazyCreate } from '../lazy';

/** A seeded token in the drawer. */
function sticker(seed: number): Container {
  return stickerArt(new Rng(seed).pick(TOKENS));
}

export const game: GameModule = {
  id: 'memory-desk',
  upright: true,
  name: 'Memory Desk',
  titleLine: 'game.memory-desk',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['systems', 'logic', 'testing'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.lullaby,
  coplayHint: 'One of you changes the tray; the other says what the window will show before pressing Show.',
  offScreen:
    'Put a toy in a box and close the lid, hold up a different toy, and ask "what is in the box?" before opening it.',
  hubIcon: () => new WigglyIcon(iconArt()),
  touchDemo: true,
  sticker,
  create: lazyCreate('memory-desk', () => import('./game')),
};
