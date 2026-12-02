import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { Bud } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  for (let i = 0; i < 4; i++) {
    const b = new Bud({ x: (i - 1.5) * 50, y: (i % 2) * 40 - 20, kind: 'plain' }, rng);
    b.bloom();
    b.scale.set(1.4);
    c.addChild(b);
  }
  c.addChild(new Graphics().circle(0, 40, 18).fill(0xfffaf0).stroke({ width: 3, color: 0xd9cbb0 }));
  return c;
}

export const pegGarden: GameModule = {
  id: 'peg-garden',
  liveController: true,
  name: 'Peg Garden',
  titleLine: 'game.peg-garden',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: ['cause-and-effect', 'tracking', 'counting', 'aiming'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Guess together where the pearl will land before {name} lets go.',
  coplayHintLap:
    'Point to where you think the pearl will land before {name} lets go, then watch it fall together.',
  offScreen: {
    all: 'Roll a marble down a tilted tray with toy blocks as bumpers.',
    // Under 3: a large soft ball instead of a marble (small parts).
    lap: 'Roll a large soft ball down a tilted tray with toy blocks as bumpers.',
    toddler: 'Roll a large soft ball down a tilted tray with toy blocks as bumpers.',
  },
  hubIcon: () => placePicture('peg-garden'),
  touchDemo: true,
  entryLevels: [8],
  sticker,
  create: lazyCreate('peg-garden', () => import('./game')),
};
