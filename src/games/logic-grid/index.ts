import { Container, Graphics } from 'pixi.js';
import type { CritterName } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { pieArt, friendArt } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-80, -80, 160, 160, 24)
      .fill(0xffffff)
      .stroke({ width: 7, color: swatch.purple.line }),
  );
  const f = friendArt(rng.pick<CritterName>(['cat', 'duck', 'bear', 'dog', 'bunny', 'pig']), 0.48);
  f.alive = false;
  f.position.set(-10, 72);
  const pie = pieArt();
  pie.scale.set(0.7);
  pie.position.set(42, 40);
  c.addChild(f, pie);
  return c;
}

export const logicGrid: GameModule = {
  id: 'logic-grid',
  upright: true,
  name: 'Mystery Grid',
  titleLine: 'game.logic-grid',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['deduction', 'reasoning', 'using-evidence'],
  bands: ['preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint: 'Read a clue aloud together while {name} marks the grid, and ask why a square is a no.',
  offScreen: 'Hide a toy and give one clue at a time until someone finds it.',
  hubIcon: () => placePicture('logic-grid'),
  sticker,
  create: lazyCreate('logic-grid', () => import('./game')),
};
