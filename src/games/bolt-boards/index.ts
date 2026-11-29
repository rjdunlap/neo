import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, LAP_LEVEL, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { COLORS, boltArt, boardArt, fruitArt } from './common';

/* ---------------------------------------------------------------------------------------------- */

class BoltIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const plum = fruitArt('plum');
    plum.position.set(30, -70);
    plum.scale.set(0.8);
    const plank = boardArt(150, 70, 'orange');
    plank.position.set(0, -50);
    plank.rotation = -0.12;
    c.addChild(plum, plank);
    for (const x of [-48, 48]) {
      const b = boltArt();
      b.scale.set(0.6);
      b.position.set(x, -50 + x * -0.12);
      c.addChild(b);
    }
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const color = rng.pick(COLORS);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.yellow.light).stroke({ width: 6, color: swatch.yellow.line }),
  );
  const plank = boardArt(130, 64, color);
  plank.rotation = rng.range(-0.4, 0.4);
  c.addChild(plank);
  const b = boltArt();
  b.scale.set(0.9);
  b.position.set(rng.range(-30, 30), -40);
  c.addChild(b);
  return c;
}

export const boltBoards: GameModule = {
  id: 'bolt-boards',
  name: 'Bolt Boards',
  titleLine: 'game.bolt-boards',
  region: 'tinker-lab',
  challenge: 'space',
  upright: true,
  skills: ['cause-and-effect', 'planning', 'spatial-reasoning'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [LAP_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  coplayHint: 'Say which board is on top, and she takes its bolts out.',
  offScreen: 'Unscrew the big bolts on a toy tool bench, or stack books and take them off from the top down.',
  hubIcon: () => new BoltIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('bolt-boards', () => import('./game')),
};
