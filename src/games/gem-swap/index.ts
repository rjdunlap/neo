import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { gem } from './common';

function sticker(seed: number) {
  const c = new Container(),
    rng = new Rng(seed),
    kinds = rng.shuffle([0, 1, 2, 3, 4, 5]);
  c.addChild(
    new Graphics()
      .roundRect(-90, -46, 180, 92, 18)
      .fill(cream)
      .stroke({ width: 5, color: swatch.purple.line }),
  );
  for (let i = 0; i < 3; i++) {
    const g = new Graphics();
    gem(g, kinds[0], 24);
    g.x = (i - 1) * 56;
    c.addChild(g);
  }
  return c;
}

export const gemSwap: GameModule = {
  id: 'gem-swap',
  upright: true,
  liveController: true,
  name: 'Gem Swap',
  titleLine: 'game.gem-swap',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-planning', 'cause-and-effect'],
  bands: ['school', 'grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint:
    'Predict which gems will fall after a line disappears. Compare two possible swaps before choosing.',
  offScreen:
    'Arrange colored counters in a grid. Exchange neighbours to make a line of three, then slide the counters above into the gaps.',
  hubIcon: () => {
    const c = sticker(235);
    c.y = -90;
    return new WigglyIcon(c);
  },
  sticker,
  create: lazyCreate('gem-swap', () => import('./game')),
};
