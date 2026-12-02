import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { DIGIT_COLORS } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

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
  hubIcon: () => lakePicture('sudoku-garden'),
  sticker,
  create: lazyCreate('sudoku-garden', () => import('./game')),
};
