import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { SHADE, CLOTH, lamp } from './common';
import { placePicture } from '../../art/place-objects';

/** The hub icon and sticker: a lamp throwing a tent's shadow on a screen. */
function icon() {
  const g = new Graphics();
  g.roundRect(-54, -50, 108, 100, 20).fill(swatch.lavender.light);
  g.roundRect(8, -40, 40, 72, 6).fill(CLOTH).stroke({ color: wood.line, width: 3 });
  g.poly([12, 28, 28, -30, 44, 28]).fill(SHADE);
  g.poly([-20, 28, -12, 2, -4, 28]).fill(swatch.coral.line);
  g.rect(-13, 28, 2, 10).fill(wood.line);
  g.rect(-50, 36, 100, 6).fill(wood.fill);
  lamp(g, -40, 26, 0.9, true);
  return new Container().addChild(g);
}

export const game: GameModule = {
  id: 'shadow-play',
  name: 'Shadow Play',
  titleLine: 'game.shadow-play',
  region: 'tinker-lab',
  challenge: 'space',
  skills: [
    'how a point of light scales a shadow with distance',
    'reading a joined outline back into its parts',
    'how turning a cut-out changes its shadow’s width',
  ],
  bands: ['school', 'grownup'],
  // Levels 6, 7 and 10 are the school rung; one carried into grown-up starts that band at level 1.
  entryLevels: [6, 7, 10],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  hubIcon: () => placePicture('shadow-play'),
  sticker: icon,
  upright: true,
  touchDemo: true,
  coplayHint:
    'One person reads the outline’s sizes aloud from the grid and the other sets the rails. Swap after a round.',
  offScreen:
    'Hold a paper shape between a torch and a wall. Find where its shadow is twice as tall, then measure how far the shape is from the torch and from the wall.',
  create: lazyCreate('shadow-play', () => import('./game')),
};
