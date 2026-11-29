import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { Bud } from './common';

class PegIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const rng = new Rng(5);
    const frame = new Graphics()
      .roundRect(-110, -230, 220, 220, 26)
      .fill({ color: 0x7cc4f2, alpha: 0.9 })
      .stroke({ width: 6, color: 0xffffff });
    c.addChild(frame);
    [
      [-60, -180],
      [0, -180],
      [60, -180],
      [-30, -120],
      [30, -120],
      [-60, -60],
      [0, -60],
      [60, -60],
    ].forEach(([x, y], i) => {
      const b = new Bud({ x, y, kind: i % 3 === 0 ? 'special' : 'plain' }, rng);
      if (i % 2 === 0) b.bloom();
      b.scale.set(0.9);
      c.addChild(b);
    });
    const pearl = new Graphics().circle(-12, -150, 13).fill(0xfffaf0).stroke({ width: 3, color: 0xd9cbb0 });
    c.addChild(pearl);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  for (let i = 0; i < 4; i++) {
    const b = new Bud({ x: (i - 1.5) * 50, y: (i % 2) * 40 - 20, kind: 'plain' }, rng);
    b.bloom();
    b.scale.set(1.4);
    c.addChild(b);
  }
  c.addChild(new Graphics().circle(0, 40, 18).fill(0xfffaf0).stroke({ width: 3, color: 0xd9cbb0 }));
  return c;
}

export const pegGarden: GameModule = {
  id: 'peg-garden',
  liveController: true,
  name: 'Peg Garden',
  titleLine: 'game.peg-garden',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: ['cause-and-effect', 'tracking', 'counting', 'aiming'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Guess together where the pearl will land before {name} lets go.',
  coplayHintLap:
    'Point to where you think the pearl will land before {name} lets go, then watch it fall together.',
  offScreen: {
    all: 'Roll a marble down a tilted tray with toy blocks as bumpers.',
    // Under 3: a large soft ball instead of a marble (small parts).
    lap: 'Roll a large soft ball down a tilted tray with toy blocks as bumpers.',
    toddler: 'Roll a large soft ball down a tilted tray with toy blocks as bumpers.',
  },
  hubIcon: () => new PegIcon(),
  touchDemo: true,
  entryLevels: [8],
  sticker,
  create: lazyCreate('peg-garden', () => import('./game')),
};
