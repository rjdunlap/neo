import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS } from './logic';
import { planFor } from './logic';
import { lazyCreate } from '../lazy';
import { COLORS } from './common';

class GraphIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics()
      .roundRect(-100, -190, 200, 180, 18)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line });
    [3, 5, 2].forEach((n, i) => {
      for (let k = 0; k < n; k++)
        g.roundRect(-70 + i * 55, -40 - k * 26, 40, 22, 5).fill(swatch[COLORS[i]].fill);
    });
    c.addChild(g);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  for (let i = 0; i < 3; i++) {
    const n = rng.int(1, 5);
    for (let k = 0; k < n; k++)
      c.addChild(
        new Graphics()
          .roundRect(-90 + i * 64, 60 - k * 30, 52, 26, 6)
          .fill(swatch[COLORS[i]].fill)
          .stroke({ width: 3, color: swatch[COLORS[i]].line }),
      );
  }
  return c;
}

export const pictureGraph: GameModule = {
  id: 'picture-graph',
  name: 'Picture Graph',
  titleLine: 'game.picture-graph',
  region: 'counting-cove',
  upright: true,
  challenge: 'numbers',
  skills: ['counting', 'data', 'graphs', 'comparing'],
  bands: ['prek', 'school'],
  // Level 1 is where a bar starts to show how many: the pet builds one, a block for each critter (docs/definitions/pet-lessons.md).
  lessons: [1],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Point and count together, crossing off each critter in your head: "one duck, two ducks..." On the shore level, be the one who finds things: point, and let her line them up. On the last level, make up your own claims about the graph ("there are more cats than dogs", "the cats are the fastest") and let her stamp them.',
  offScreen:
    "Make a graph of the family's favorite fruits with sticky notes or blocks. Which is the most popular?",
  hubIcon: () => new GraphIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('picture-graph', () => import('./game')),
};
