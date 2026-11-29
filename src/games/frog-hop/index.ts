import { Container } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, PLANS, stickerNumber, ENTRY_LEVELS, LESSON_LEVELS } from './logic';
import { Pad } from './pad-art';
import { lazyCreate } from '../lazy';

class HopIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    for (let i = 0; i < 3; i++) {
      const p = new Pad();
      p.set(i + 1);
      p.position.set(-90 + i * 90, -40);
      p.scale.set(0.8);
      c.addChild(p);
    }
    const f = frogArt();
    f.position.set(0, -48);
    c.addChild(f);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const p = new Pad();
  p.set(stickerNumber(rng));
  p.scale.set(1.4);
  p.y = 40;
  const f = frogArt();
  f.scale.set(1.5);
  f.y = 30;
  c.addChild(p, f);
  return c;
}

export const frogHop: GameModule = {
  id: 'frog-hop',
  liveController: true,
  name: 'Frog Hop',
  titleLine: 'game.frog-hop',
  region: 'counting-cove',
  challenge: 'numbers',
  upright: true,
  skills: ['number-line', 'adding', 'taking-away', 'counting-on', 'fractions'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school', 'grownup'],
  entryLevels: ENTRY_LEVELS,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => PLANS[level - 1]?.name,
  music: STYLES.bubbles,
  coplayHint: 'Count the hops out loud together, tapping the table for each one.',
  offScreen: 'Make a number line with chalk or tape on the floor and hop along it: "Start at 2, hop 3 more!"',
  hubIcon: () => new HopIcon(),
  touchDemo: true,
  sticker,
  // Hop along (16) and the first adding level (3) open with the pet's lesson (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  create: lazyCreate('frog-hop', () => import('./game')),
};
