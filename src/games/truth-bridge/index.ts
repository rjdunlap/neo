import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { lantern, drawScene } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

function icon() {
  const g = new Graphics();
  drawScene(g, { x: 0, y: 8, w: 108, h: 96 }, 0, 0);
  lantern(g, 0, -14, 1.05);
  return new Container().addChild(g);
}

export const game: GameModule = {
  id: 'truth-bridge',
  name: 'Truth Bridge',
  titleLine: 'game.truth-bridge',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['checking that statements are consistent', 'deduction from one settled fact to the next'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  hubIcon: () => lakePicture('truth-bridge'),
  sticker: icon,
  upright: true,
  touchDemo: true,
  coplayHint: 'One person reads the sentences aloud and the other moves the marks. Swap after a round.',
  offScreen:
    'Secretly write S or T for two family members. Each says one sentence that fits their letter, and the others work out who is who.',
  create: lazyCreate('truth-bridge', () => import('./game')),
};
