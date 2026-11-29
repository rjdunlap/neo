import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { flowerArt } from './common';

/** A little bed of nine flowers, no kind repeated in any row or column. */
function miniBed(size: number, cell: number): Container {
  const c = new Container();
  const n = 3;
  const w = n * cell;
  c.addChild(
    new Graphics()
      .roundRect(-w / 2 - 10, -w / 2 - 10, w + 20, w + 20, 18)
      .fill(wood.light)
      .stroke({ width: 6, color: wood.line }),
  );
  for (let r = 0; r < n; r++)
    for (let col = 0; col < n; col++) {
      c.addChild(
        new Graphics()
          .roundRect(-w / 2 + col * cell + 3, -w / 2 + r * cell + 3, cell - 6, cell - 6, 10)
          .fill(swatch.brown.light),
      );
      const f = flowerArt((r + col) % n, size);
      f.position.set(-w / 2 + col * cell + cell / 2, -w / 2 + r * cell + cell / 2);
      c.addChild(f);
    }
  return c;
}

class RowsIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const bed = miniBed(48, 62);
    bed.position.set(0, -108);
    c.addChild(bed);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const kind = rng.int(0, 4);
  c.addChild(
    new Graphics().circle(0, 0, 78).fill(swatch.green.light).stroke({ width: 6, color: swatch.green.line }),
  );
  c.addChild(flowerArt(kind, 120));
  return c;
}

export const gardenRows: GameModule = {
  id: 'garden-rows',
  name: 'Garden Rows',
  titleLine: 'game.garden-rows',
  region: 'puzzle-peaks',
  challenge: 'logic',
  upright: true,
  skills: ['logic', 'deduction', 'patterns', 'spatial-reasoning'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'Point at a row and ask together: which flower is missing here?',
  offScreen: {
    all: 'Lay out three or four different toys in a grid so no kind repeats in any row or column, then take a few away for her to put back.',
    school:
      'Make a line of three block towers at different heights. Look along the line from each end and compare how many tops you can see.',
  },
  hubIcon: () => new RowsIcon(),
  touchDemo: true,
  sticker,
  entryLevels: [10],
  create: lazyCreate('garden-rows', () => import('./game')),
};
