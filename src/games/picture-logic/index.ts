import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { LETTERS } from '../pixel-pictures/logic';
import type { GameModule } from '../types';
import { LEVELS, makePuzzles, ENTRY_LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { lakePicture } from '../../art/place-objects/lantern-lake';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const pool = makePuzzles(2, new Rng(seed)).concat(makePuzzles(3, new Rng(seed)));
  const pic = rng.pick(pool),
    cell = 11,
    w = pic.size * cell;
  c.addChild(
    new Graphics().circle(0, 0, 78).fill(swatch.blue.light).stroke({ width: 6, color: swatch.blue.line }),
  );
  const g = new Graphics();
  for (let r = 0; r < pic.size; r++)
    for (let k = 0; k < pic.size; k++) {
      const ch = pic.rows[r][k];
      if (ch !== '.')
        g.rect(-w / 2 + k * cell, -w / 2 + r * cell, cell, cell).fill(swatch[LETTERS[ch] ?? 'blue'].fill);
    }
  g.scale.set(0.9);
  c.addChild(g);
  return c;
}

export const pictureLogic: GameModule = {
  id: 'picture-logic',
  upright: true,
  liveController: true,
  name: 'Picture Logic',
  titleLine: 'game.picture-logic',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['logic', 'deduction', 'patterns'],
  bands: ['grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  coplayHint:
    'Fill the squares a number allows, and cross out the ones it rules out. Ask which row or column has a clue that leaves only one way to fit.',
  offScreen:
    'Draw a grid on squared paper, write numbers beside the rows and columns, and shade the runs they ask for.',
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  hubIcon: () => lakePicture('picture-logic'),
  sticker,
  create: lazyCreate('picture-logic', () => import('./game')),
};
