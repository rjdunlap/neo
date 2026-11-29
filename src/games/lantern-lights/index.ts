import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { WATER, WATER_LINE, lanternArt } from './common';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

class LanternIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics().roundRect(-130, -190, 260, 170, 26).fill(WATER).stroke({ width: 6, color: WATER_LINE }),
    );
    [
      [-80, true],
      [0, false],
      [80, true],
    ].forEach(([x, on], k) => {
      const l = lanternArt(on as boolean, 96);
      l.position.set(x as number, -108 + (k === 1 ? 6 : 0));
      c.addChild(l);
    });
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 78).fill(WATER).stroke({ width: 6, color: WATER_LINE }));
  const l = lanternArt(true, 150);
  l.rotation = rng.range(-0.15, 0.15);
  l.position.set(0, 4);
  c.addChild(l);
  return c;
}

export const lanternLights: GameModule = {
  id: 'lantern-lights',
  upright: true,
  liveController: true,
  name: 'Lantern Lights',
  titleLine: 'game.lantern-lights',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['logic', 'planning', 'pattern-finding'],
  bands: ['school', 'grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  coplayHint: 'Tap a lantern to flip it and the ones beside it. Talk about which press would light the most.',
  offScreen:
    'Lay out coins or buttons in a grid, all heads up, and flip a coin with its four neighbors to turn them all over.',
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  hubIcon: () => new LanternIcon(),
  sticker,
  create: lazyCreate('lantern-lights', () => import('./game')),
};
