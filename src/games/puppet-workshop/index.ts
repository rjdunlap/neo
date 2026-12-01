import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { miniShow } from './art';
import { BIRD_COLORS, FLOWER_COLORS, FLOWERS, LEVELS, describeLevel } from './logic';

/** A little show box with a handwheel and a bird on a rod. */
function icon(): Container {
  const c = new Container();
  const show = miniShow('blue', 'tulip', 'pink', false);
  show.scale.set(0.3);
  show.position.set(-12, -40);
  c.addChild(show);
  return c;
}

/** The songbird bowing to a seeded flower. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const show = miniShow(rng.pick(BIRD_COLORS), rng.pick([...FLOWERS]), rng.pick(FLOWER_COLORS), true);
  show.scale.set(0.36);
  show.position.set(-14, 20);
  c.addChild(show);
  return c;
}

export const puppetWorkshop: GameModule = {
  id: 'puppet-workshop',
  name: 'Puppet Workshop',
  titleLine: 'game.puppet-workshop',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['cause-and-effect', 'simple-machines', 'cams', 'timing'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  upright: true,
  music: STYLES.stickers,
  coplayHint:
    'Take turns: one turns the crank, the other fits the cam; with bow-or-stretch asks, one picks the ask and the other fits the cam.',
  offScreen: 'Look for something at home that goes up and down when something else goes round.',
  hubIcon: () => new WigglyIcon(icon()),
  touchDemo: true,
  sticker,
  create: lazyCreate('puppet-workshop', () => import('./game')),
};
