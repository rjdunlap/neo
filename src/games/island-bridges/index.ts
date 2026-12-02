import { Container, Graphics } from 'pixi.js';
import { ink, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { SEA, SEA_LINE, SAND, SAND_LINE } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 78).fill(SEA).stroke({ width: 6, color: SEA_LINE }));
  const g = new Graphics();
  g.moveTo(-42, 8)
    .lineTo(42, 8)
    .stroke({ width: 10, color: wood.line })
    .moveTo(-42, 8)
    .lineTo(42, 8)
    .stroke({ width: 5, color: wood.light });
  for (const x of [-42, 42]) g.circle(x, 8, 26).fill(SAND).stroke({ width: 4, color: SAND_LINE });
  c.addChild(g);
  const a = label(String(rng.int(1, 4)), 28, ink),
    b = label(String(rng.int(1, 4)), 28, ink);
  a.position.set(-42, 9);
  b.position.set(42, 9);
  c.addChild(a, b);
  return c;
}

export const islandBridges: GameModule = {
  id: 'island-bridges',
  liveController: true,
  name: 'Island Bridges',
  titleLine: 'game.island-bridges',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['logic', 'planning', 'deduction'],
  bands: ['school', 'grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  coplayHint:
    'Tap the water between two islands to lay a plank, and again for a second. Ask which island has only one way to finish its number.',
  offScreen:
    'Draw dots on paper and join them with lines so each dot has as many lines as its number, and none cross.',
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [5],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  upright: true,
  hubIcon: () => lakePicture('island-bridges'),
  sticker,
  create: lazyCreate('island-bridges', () => import('./game')),
};
