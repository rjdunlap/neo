import { Container, Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS } from './logic';
import { planFor } from './logic';
import { lazyCreate } from '../lazy';
import { ROW_COLORS } from './common';

class BeatIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics()
      .roundRect(-110, -170, 220, 150, 20)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line });
    const on = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
    ];
    on.forEach((row, r) =>
      row.forEach((v, s) =>
        g.roundRect(-98 + s * 52, -158 + r * 64, 44, 56, 10).fill(v ? ROW_COLORS[r].fill : 0xf2f2f6),
      ),
    );
    c.addChild(g);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  for (let r = 0; r < 3; r++)
    for (let s = 0; s < 4; s++) {
      const on = rng.chance(0.45);
      c.addChild(
        new Graphics()
          .roundRect(-100 + s * 52, -70 + r * 50, 44, 42, 10)
          .fill(on ? ROW_COLORS[r].fill : 0xffffff)
          .stroke({ width: 3, color: ROW_COLORS[r].line }),
      );
    }
  return c;
}

export const beatBuilder: GameModule = {
  id: 'beat-builder',
  name: 'Beat Builder',
  titleLine: 'game.beat-builder',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['rhythm', 'patterns', 'listening', 'music'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.quiet,
  upright: true,
  coplayHint: 'Clap and stomp the beat together as the playhead goes round.',
  offScreen:
    'Make a beat on pots and a wooden spoon: boom, clap, boom, clap. Then take turns copying each other.',
  hubIcon: () => new BeatIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('beat-builder', () => import('./game')),
};
