import { Container, Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

function emblem() {
  const c = new Container();
  c.addChild(
    new Graphics()
      .poly([-75, 0, -75, -60, 75, -110, 75, 0])
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line }),
  );
  return c;
}
export const welcomeWays: GameModule = {
  id: 'welcome-ways',
  name: 'Welcome Ways',
  titleLine: 'ww.title',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['engineering design', 'testing and revision', 'considering different needs'],
  bands: ['toddler', 'preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) =>
    [
      'Place a ramp for Roly',
      'Try a step or a ramp',
      'One entrance for Bunny and Roly',
      'Two ramps and a wide door for Roly and Bear',
      'Turn at the pond: ramps and a big landing for Roly and Bear',
      'A rail and a perch: one entrance for Roly, Teeter and Duck',
      'Fix it for Roly: change a working entrance for a new friend',
      'Two doors, one pile: spend ramps where a friend needs them',
      'Plaza Cases: a guest list and a plank pile',
    ][planFor(level).level - 1],
  music: STYLES.quiet,
  touchDemo: true,
  upright: true,
  coplayHint: 'Voice a visitor’s pictured need while {name} builds, then swap.',
  offScreen:
    'For preschool and older: with large toy blocks, make an entrance for two toys that move differently. Let each toy try it.',
  hubIcon: () => new WigglyIcon(emblem()),
  sticker: () => emblem(),
  create: lazyCreate('welcome-ways', () => import('./game')),
};
