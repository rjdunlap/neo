import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, BALE_COLORS, LANDMARKS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class CamelIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded sticker: the camel with its bales at a landmark oasis. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(rng.pick(LANDMARKS), rng.shuffle(BALE_COLORS.slice()).slice(0, rng.int(2, 3)));
}

export const caravanDays: GameModule = {
  id: 'caravan-days',
  name: 'Caravan Days',
  titleLine: 'game.caravan-days',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['counting', 'comparing', 'planning', 'cause-and-effect'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  upright: true,
  coplayHint:
    "Crier and driver: one of you counts each road's suns aloud, the other taps the water or the stops; swap after each road.",
  offScreen:
    'Play "I packed my camel": take turns adding one thing to the load and saying the whole list from the start.',
  hubIcon: () => new CamelIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('caravan-days', () => import('./game')),
};
