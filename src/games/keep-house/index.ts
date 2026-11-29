import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class CastleIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded sticker: a small plan with the five rooms placed and the cook at the hearth. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const cells = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5);
  return stickerArt(cells, cells[1]);
}

export const keepHouse: GameModule = {
  id: 'keep-house',
  name: 'Keep House',
  titleLine: 'game.keep-house',
  region: 'cozy-village',
  challenge: 'space',
  skills: ['matching', 'spatial-reasoning', 'reasons', 'checking'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Steward and mason: one of you says who comes out of each door or reads the needs aloud, the other places; swap after each plan.',
  hubIcon: () => new CastleIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('keep-house', () => import('./game')),
};
