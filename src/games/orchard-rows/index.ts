import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { tree } from './baskets';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

function orchardArt(seed: number): Container {
  const rng = new Rng(seed);
  const art = new Container();
  art.addChild(
    new Graphics()
      .roundRect(-105, -105, 210, 175, 20)
      .fill(swatch.green.light)
      .stroke({ width: 4, color: wood.line }),
  );
  const fruit = rng.pick([swatch.red.fill, swatch.orange.fill]);
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 3; col++) {
      const t = tree(fruit);
      t.scale.set(0.8);
      t.position.set((col - 1) * 65, -65 + row * 75);
      art.addChild(t);
    }
  return art;
}

export const orchardRows: GameModule = {
  id: 'orchard-rows',
  name: 'Orchard Rows',
  titleLine: 'game.orchard-rows',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: [
    'equal groups',
    'arrays',
    'skip counting',
    'multiplication',
    'division',
    'factors',
    'distributive property',
  ],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  upright: true,
  touchDemo: true,
  coplayHint:
    'Count one row together, then add that same number for each new row. Ask what changes when the orchard turns. At the new levels, guess before pressing the arrow: will any be left over? At the path levels, count the part you know first, then add the other. Side by side, ask which row counts fit each basket before looking for one that fits both.',
  offScreen:
    'Arrange blocks in three rows of four. Count by rows, then look from the side and count by columns. Did any blocks appear?',
  hubIcon: () => placePicture('orchard-rows'),
  sticker: orchardArt,
  create: lazyCreate('orchard-rows', () => import('./game')),
};
