import { Container, Graphics } from 'pixi.js';
import type { ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { Bloom } from './bloom';
import { LEVELS, KINDS, planFor, type FlowerKind } from './logic';
import { lazyCreate } from '../lazy';

class GardenIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(new Graphics().ellipse(0, -16, 110, 26).fill(0x8a5a36));
    (['red', 'yellow', 'pink'] as ColorName[]).forEach((color, i) => {
      const b = new Bloom(color, (['daisy', 'blossom', 'tulip'] as FlowerKind[])[i]);
      b.scale.set(0.6);
      b.position.set(-60 + i * 60, -20);
      c.addChild(b);
    });
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const b = new Bloom(
    rng.pick(['red', 'yellow', 'pink', 'purple', 'orange', 'blue'] as ColorName[]),
    rng.pick(KINDS),
  );
  b.position.set(0, 90);
  c.addChild(b);
  return c;
}

export const gardenGrow: GameModule = {
  id: 'garden-grow',
  name: 'Garden Grow',
  titleLine: 'game.garden-grow',
  region: 'rainbow-meadow',
  challenge: 'noticing',
  skills: ['cause-and-effect', 'colors', 'counting', 'living-things'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'One of you plants, one is the weather: tap the cloud. Say "Rain, rain... it grows!"',
  offScreen: {
    // The daily-routine clause ("look at it each morning") is dropped: no line asks for a routine.
    all: 'Plant a bean in a cup and water it together.',
    // Two matching cups, one change: a toy-garden comparison carried into the room.
    school:
      'Plant two beans in matching cups, one in sun, one in shade, same water, and compare them together.',
    // Under 3: withheld (a bean and a water cup are the whole sentence) until a reviewed line exists.
    lap: null,
    toddler: null,
  },
  entryLevels: [8],
  hubIcon: () => new GardenIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('garden-grow', () => import('./game')),
};
