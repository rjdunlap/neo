import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { drawPail, sandPicture } from './art';
import { LEVELS, describeSand } from './logic';
import { lazyCreate } from '../lazy';

class SandIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const heap = sandPicture([0, 1, 2, 3, 4, 3, 2, 1, 0], false);
    heap.scale.set(0.7);
    heap.position.set(30, 20);
    const pail = new Graphics();
    drawPail(pail, 0);
    pail.scale.set(1.1);
    pail.position.set(-90, -10);
    c.addChild(heap, pail);
    super(c);
  }
}

/** A seeded little sand landscape with a shell on top. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const hs = Array.from({ length: 9 }, (_, i) =>
    Math.max(0, 1 + Math.round(rng.next() * 2) + (i > 2 && i < 6 ? 1 : 0)),
  );
  const c = sandPicture(hs, true);
  c.scale.set(0.6);
  c.position.y = 30;
  return c;
}

export const sandTable: GameModule = {
  id: 'sand-table',
  name: 'Sand Table',
  titleLine: 'game.sand-table',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['cause-and-effect', 'spatial', 'materials', 'making'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: describeSand,
  music: STYLES.paint,
  coplayHint: 'One taps a change in the sand; the other says (or points to) what changed. Then swap.',
  coplayHintLap: 'Let {name} tap a change in the sand, then say what changed and point to it together.',
  offScreen:
    'A tray of dry sand, rice or oats and a scoop: pour a heap, scoop some away, and watch the sides slide.',
  hubIcon: () => new SandIcon(),
  upright: true,
  touchDemo: true,
  sticker,
  create: lazyCreate('sand-table', () => import('./game')),
};
