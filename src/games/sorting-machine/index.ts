import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { lanternArt } from './festival-art';
import { LEVELS, planFor, PROPS, SPECIES, COLORS } from './logic';
import { lazyCreate } from '../lazy';

class MachineIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded door with a critter in it, sometimes under a festival lantern. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const art = stickerArt(rng.pick(SPECIES), rng.pick(COLORS), rng.pick(PROPS));
  // Every other sticker hangs a lit festival lantern beside the door (levels 8–9).
  if (seed % 2 === 0) {
    const lantern = lanternArt(true, 54);
    lantern.position.set(40, -150);
    art.addChild(lantern);
  }
  return art;
}

export const sortingMachine: GameModule = {
  id: 'sorting-machine',
  upright: true,
  name: 'Sorting Machine',
  titleLine: 'game.sorting-machine',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['logic', 'rules', 'testing', 'systems'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  coplayHint:
    'One of you reads the sign and chooses the part; the other sends the friends and says what the door did.',
  offScreen:
    'Make a shoebox machine with a "hat" card slot and two paper doors, and send stuffed toys through: did the hat open it?',
  hubIcon: () => new MachineIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('sorting-machine', () => import('./game')),
};
