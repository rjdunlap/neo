import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { clampLevel, LEVEL_NAMES, LEVELS, THINGS, type Form } from './logic';
import { lazyCreate } from '../lazy';

function stickerPicture(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(rng.shuffle(THINGS.map((t) => t as Form)));
}

export const makerLane: GameModule = {
  id: 'maker-lane',
  name: 'Maker Lane',
  titleLine: 'game.maker-lane',
  region: 'cozy-village',
  challenge: 'noticing',
  skills: ['where things come from', 'how things are made', 'plant or animal', 'cause and effect'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => LEVEL_NAMES[clampLevel(level)],
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    'Be the maker and the carrier: one of you moves the bundle, the other says what the maker will do to it. Swap at the next stall.',
  offScreen:
    'Pick up a sock, a box or some bread together and ask: what did it look like before? Look at a striped sock or towel: was the yarn coloured before it was made?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => stickerPicture(seed),
  create: lazyCreate('maker-lane', () => import('./game')),
};
