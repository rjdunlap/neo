import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { ENTRY_LEVELS, LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { SOIL, STONE, seedSquare, flowerArt, PETALS } from './common';

class GardenIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    g.roundRect(-58, -126, 116, 116, 18).fill(SOIL.line);
    for (const [r, cc] of [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]) {
      g.roundRect(-52 + cc * 54, -120 + r * 54, 50, 50, 8).fill(SOIL.fill);
    }
    seedSquare(g, -52, -66, 50, 'domino');
    seedSquare(g, -2, -66, 50, 'domino');
    g.roundRect(-46, -114, 40, 38, 14).fill(STONE.fill).stroke({ width: 3, color: STONE.line });
    flowerArt(g, 25, -95, 24, swatch.pink.fill);
    c.addChild(g);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, 80).fill(swatch.green.light).stroke({ width: 6, color: swatch.green.line });
  g.roundRect(-46, 4, 92, 46, 14).fill(swatch.brown.fill).stroke({ width: 4, color: swatch.brown.line });
  g.moveTo(-38, 8).arc(0, 8, 38, Math.PI, 0).stroke({ width: 6, color: swatch.brown.line });
  const n = rng.int(3, 5);
  for (let i = 0; i < n; i++)
    flowerArt(g, -30 + (60 * i) / (n - 1), -2 - rng.int(0, 16), rng.int(16, 22), rng.pick(PETALS));
  c.addChild(g);
  return c;
}

export const blockGarden: GameModule = {
  id: 'block-garden',
  upright: true,
  name: 'Block Garden',
  titleLine: 'game.block-garden',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-planning', 'shape-composition', 'planning'],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'One of you points at a gap, and the other finds the shape that fills it. Say "row" and "column" out loud.',
  offScreen: 'Cut shapes from squared paper and fill a 5 × 5 grid drawn on paper, without turning them.',
  hubIcon: () => new GardenIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('block-garden', () => import('./game')),
};
