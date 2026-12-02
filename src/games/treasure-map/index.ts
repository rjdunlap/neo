import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, ONE_LINE, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { chestArt } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const chest = chestArt();
  chest.scale.set(2.4);
  c.addChild(chest);
  if (rng.chance(0.5))
    c.addChild(
      new Graphics().poly(starPoints(20, 8).map((n, i) => n + (i % 2 ? -90 : 60))).fill(swatch.yellow.fill),
    );
  return c;
}

export const treasureMap: GameModule = {
  id: 'treasure-map',
  name: 'Treasure Map',
  titleLine: 'game.treasure-map',
  region: 'rainbow-meadow',
  challenge: 'space',
  skills: ['coordinates', 'spatial-reasoning', 'directions', 'maps'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  entryLevels: [ONE_LINE],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Trace the row and column with two fingers until they meet: "Across here, up there... dig!"',
  offScreen: 'Hide a toy in a muffin tin or egg carton and give clues: "third row, second cup".',
  hubIcon: () => placePicture('treasure-map'),
  touchDemo: true,
  sticker,
  create: lazyCreate('treasure-map', () => import('./game')),
};
