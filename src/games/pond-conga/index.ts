import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { WATER, WATER_LINE, ducklingArt } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 78).fill(WATER).stroke({ width: 6, color: WATER_LINE }));
  const d = ducklingArt(130, true);
  d.rotation = rng.range(-0.3, 0.3);
  d.position.set(0, 2);
  c.addChild(d);
  return c;
}

export const pondConga: GameModule = {
  id: 'pond-conga',
  liveController: true,
  name: 'Pond Conga',
  titleLine: 'game.pond-conga',
  region: 'puzzle-peaks',
  challenge: 'hands',
  skills: ['planning', 'steering', 'sequencing'],
  bands: ['school', 'grownup'],
  entryLevels: [8, 10, 11],
  inputs: ['touch', 'controller'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  upright: true,
  coplayHint: 'On the step-by-step ponds, take turns: one of you says which way, the other swipes or taps.',
  offScreen:
    'Walk a duckling line together: the leader picks the way, everyone follows, and nobody crosses the line.',
  touchDemo: true,
  hubIcon: () => lakePicture('pond-conga'),
  sticker,
  create: lazyCreate('pond-conga', () => import('./game')),
};
