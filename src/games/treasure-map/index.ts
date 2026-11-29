import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, ONE_LINE, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { PARCHMENT, chestArt } from './common';

class MapIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics()
      .roundRect(-100, -200, 200, 180, 18)
      .fill(PARCHMENT)
      .stroke({ width: 5, color: wood.line });
    for (let i = 1; i < 4; i++)
      g.moveTo(-100 + i * 50, -200)
        .lineTo(-100 + i * 50, -20)
        .moveTo(-100, -200 + i * 45)
        .lineTo(100, -200 + i * 45)
        .stroke({ width: 3, color: wood.line, alpha: 0.4 });
    g.moveTo(10, -110)
      .lineTo(40, -80)
      .moveTo(40, -110)
      .lineTo(10, -80)
      .stroke({ width: 8, color: swatch.red.fill, cap: 'round' });
    c.addChild(g);
    super(c);
  }
}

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
  hubIcon: () => new MapIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('treasure-map', () => import('./game')),
};
