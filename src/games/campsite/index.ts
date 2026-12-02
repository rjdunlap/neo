import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { tentShape, treeShape } from './common';
import { placePicture } from '../../art/place-objects';

function picture() {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-45, -45, 90, 90, 16).fill(swatch.green.light).stroke({ width: 4, color: ink }),
  );
  const tree = treeShape(54);
  tree.position.set(-20, 0);
  const tent = tentShape(56, true);
  tent.position.set(20, 14);
  c.addChild(tree, tent);
  return c;
}

export const game: GameModule = {
  id: 'campsite',
  name: 'Campsite',
  titleLine: 'game.campsite',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: [
    'Reasoning from constraints: row and column counts and the no-touching rule rule squares out until each tree has one place left for its tent',
  ],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  upright: true,
  coplayHint: 'One of you reads out a count sign and the other pitches the tent it allows.',
  offScreen:
    'Draw a four-by-four grid with three trees, write the counts beside it, and use buttons for tents.',
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => placePicture('campsite'),
  sticker: (_seed) => picture(),
  create: lazyCreate('campsite', () => import('./game')),
};
