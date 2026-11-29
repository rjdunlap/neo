import { Container } from 'pixi.js';
import { prop } from '../../art/props';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { cupArt, miniStand, pitcherArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class StandIcon extends WigglyIcon {
  constructor() {
    super(miniStand());
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const pitcher = pitcherArt();
  pitcher.scale.set(1.2);
  pitcher.position.set(-14, 96);
  c.addChild(pitcher);
  // A little pile of lemons by its foot.
  for (let i = 0; i < 2 + rng.int(0, 1); i++) {
    const lemon = prop('lemon', 'yellow');
    lemon.scale.set(0.5);
    lemon.position.set(-100 + i * 30 + rng.int(-4, 4), 96 - (i % 2) * 22);
    lemon.rotation = rng.range(-0.4, 0.4);
    c.addChild(lemon);
  }
  const cup = cupArt();
  cup.scale.set(1.5);
  cup.position.set(84, 62);
  c.addChild(cup);
  return c;
}

export const lemonadeStand: GameModule = {
  id: 'lemonade-stand',
  name: 'Lemonade Stand',
  titleLine: 'game.lemonade-stand',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['forecasting', 'comparing', 'money', 'data'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  touchDemo: true,
  upright: true,
  coplayHint:
    'A grown-up reads the forecast aloud like a weather reporter and plays the first friend in line; she decides the cups. On level 8, one person picks the batch and the other prices both boats aloud.',
  offScreen:
    'Run a real juice stand at a picnic: guess how many cups to pour from the weather, then count what is left and write it in a table.',
  hubIcon: () => new StandIcon(),
  sticker,
  create: lazyCreate('lemonade-stand', () => import('./game')),
};
