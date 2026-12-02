import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { tile } from '../shared';
import type { GameModule } from '../types';
import { drawSketch } from './art';
import { LEVELS, LOOKS, NAMES, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { stampMark } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const g = new Graphics();
  const look = LOOKS[(seed * 7 + 13) % 81];
  drawSketch(g, look, [], seed % NAMES.length, -8, 0, 0.85, true);
  stampMark(g, 82, -82, 30);
  c.addChild(g);
  return c;
}

export const game: GameModule = {
  id: 'key-it-out',
  name: 'Key It Out',
  titleLine: 'game.key-it-out',
  region: 'story-grove',
  challenge: 'logic',
  skills: ['following a key', 'reading a reference page', 'ruling things out'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you describes the chosen sketch aloud; the other reads the key and asks its questions. Swap after a stamping.',
  offScreen:
    'Write a yes-or-no key for five spoons, buttons or leaves, hand it to someone with one of the five, and see whether your questions bring them to it.',
  hubIcon: () => lakePicture('key-it-out'),
  sticker,
  upright: true,
  touchDemo: true,
  create: lazyCreate('key-it-out', () => import('./game')),
};
