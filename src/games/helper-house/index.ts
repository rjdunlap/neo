import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, HOUSE_COLORS, planFor, SPECIES } from './logic';
import { lazyCreate } from '../lazy';

class HouseIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded house with its lamp lit and a friend under it. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(
    rng.pick(HOUSE_COLORS),
    rng.pick(SPECIES),
    rng.pick(['teal', 'brown', 'orange', 'pink', 'blue', 'purple'] as const),
  );
}

export const helperHouse: GameModule = {
  id: 'helper-house',
  name: 'Helper House',
  titleLine: 'game.helper-house',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['systems', 'logic', 'cause-effect', 'testing'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'One of you picks the sensor and the rule; the other says what the helper did at each step of the day.',
  offScreen:
    'Be the Helper: one of you is the "sensor" who calls "someone\'s here!" or "it\'s dark!", and the other is the door or the lamp who answers only when the rule says so.',
  hubIcon: () => new HouseIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('helper-house', () => import('./game')),
};
