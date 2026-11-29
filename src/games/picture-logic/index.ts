import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { LETTERS } from '../pixel-pictures/logic';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, makePuzzles, ENTRY_LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { PAPER, GRID_LINE, GUIDE_LINE, FILL } from './common';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** A little picture-logic puzzle: a 5 by 5 grid with clue numbers and a heart half filled in. */
function miniPuzzle(cell: number): Container {
  const c = new Container();
  const heart = ['.#.#.', '#####', '#####', '.###.', '..#..'];
  const w = 5 * cell,
    clues = [[1, 1], [5], [5], [3], [1]],
    cols = [[2], [4], [4], [4], [2]];
  const g = new Graphics()
    .roundRect(-w / 2 - 6, -w / 2 - 6, w + 12, w + 12, 12)
    .fill(PAPER)
    .stroke({ width: 4, color: GUIDE_LINE });
  heart.forEach((row, r) =>
    [...row].forEach((ch, k) => {
      const x = -w / 2 + k * cell,
        y = -w / 2 + r * cell;
      g.roundRect(x + 1, y + 1, cell - 2, cell - 2, 5)
        .fill(ch === '#' && r < 3 ? FILL : swatch.white.light)
        .stroke({ width: 1, color: GRID_LINE });
    }),
  );
  c.addChild(g);
  clues.forEach((cl, r) => {
    const t = label(cl.join(' '), Math.round(cell * 0.38), ink);
    t.position.set(-w / 2 - 22 - cl.length * 4, -w / 2 + r * cell + cell / 2);
    c.addChild(t);
  });
  cols.forEach((cl, k) => {
    const t = label(cl.join(' '), Math.round(cell * 0.38), ink);
    t.position.set(-w / 2 + k * cell + cell / 2, -w / 2 - 20);
    c.addChild(t);
  });
  return c;
}

class PictureIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const mini = miniPuzzle(34);
    mini.position.set(10, -100);
    c.addChild(mini);
    super(c);
  }
}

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
  hubIcon: () => new PictureIcon(),
  sticker,
  create: lazyCreate('picture-logic', () => import('./game')),
};
