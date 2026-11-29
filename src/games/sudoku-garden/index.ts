import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { DIGIT_COLORS } from './common';

function miniBed(cell: number): Container {
  const c = new Container();
  const n = 3,
    w = n * cell;
  c.addChild(
    new Graphics()
      .roundRect(-w / 2 - 10, -w / 2 - 10, w + 20, w + 20, 18)
      .fill(wood.light)
      .stroke({ width: 6, color: wood.line }),
  );
  for (let r = 0; r < n; r++)
    for (let col = 0; col < n; col++) {
      const d = ((r + col) % n) + 1,
        sw = swatch[DIGIT_COLORS[d - 1]];
      const x = -w / 2 + col * cell + cell / 2,
        y = -w / 2 + r * cell + cell / 2;
      c.addChild(
        new Graphics()
          .roundRect(x - cell / 2 + 3, y - cell / 2 + 3, cell - 6, cell - 6, 10)
          .fill(swatch.brown.light)
          .circle(x, y, cell * 0.36)
          .fill(sw.light)
          .stroke({ width: 3, color: sw.line }),
      );
      const t = label(String(d), Math.round(cell * 0.5), ink);
      t.position.set(x, y + 1);
      c.addChild(t);
    }
  return c;
}

class SudokuIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const bed = miniBed(62);
    bed.position.set(0, -108);
    c.addChild(bed);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const d = rng.int(1, 9),
    sw = swatch[DIGIT_COLORS[d - 1]];
  c.addChild(
    new Graphics().circle(0, 0, 78).fill(swatch.green.light).stroke({ width: 6, color: swatch.green.line }),
  );
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    c.addChild(
      new Graphics()
        .circle(Math.cos(a) * 46, Math.sin(a) * 46, 22)
        .fill(sw.fill)
        .stroke({ width: 3, color: sw.line }),
    );
  }
  c.addChild(new Graphics().circle(0, 0, 38).fill(sw.light).stroke({ width: 4, color: sw.line }));
  c.addChild(label(String(d), 52, ink));
  return c;
}

export const sudokuGarden: GameModule = {
  id: 'sudoku-garden',
  liveController: true,
  name: 'Sudoku Garden',
  titleLine: 'game.sudoku-garden',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['logic', 'deduction', 'planning'],
  bands: ['grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  coplayHint:
    "Tap a square, then a number. Ask which number can only go in one place in a row, a column, a box or a patch, or which numbers can make a cage's sum.",
  offScreen: 'Draw a small grid on paper and fill it so no row or column repeats a shape or a number.',
  entryLevels: [7],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  upright: true,
  hubIcon: () => new SudokuIcon(),
  sticker,
  create: lazyCreate('sudoku-garden', () => import('./game')),
};
