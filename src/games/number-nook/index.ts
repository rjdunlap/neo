import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { numberArt } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

function iconArt(seed = 0) {
  const c = new Container();
  [1, 2, 3].forEach((v, i) => {
    const art = numberArt(v, 94, (seed + i) % 2 === 0);
    art.position.set((i % 2) * 100 - 50, Math.floor(i / 2) * 100 - 150);
    c.addChild(art);
  });
  c.addChild(
    new Graphics().roundRect(7, -93, 86, 86, 15).fill(cream).stroke({ width: 4, color: swatch.teal.line }),
  );
  return c;
}
export const numberNook: GameModule = {
  id: 'number-nook',
  name: 'Number Nook',
  titleLine: 'game.number-nook',
  region: 'puzzle-peaks',
  challenge: 'numbers',
  skills: ['spatial-reasoning', 'planning', 'number-order'],
  bands: ['grownup'],
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  upright: true,
  coplayHint: 'Plan together: which tile needs the empty space next? A green tile can still move.',
  offScreen:
    'Arrange numbered paper squares on a tray with one empty space. Slide one neighbour into the gap at a time.',
  hubIcon: () => lakePicture('number-nook'),
  sticker: (seed) => {
    const c = iconArt(seed);
    c.pivot.set(0, -100);
    c.scale.set(0.65);
    return c;
  },
  create: lazyCreate('number-nook', () => import('./game')),
};
