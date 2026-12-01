import { Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { mosaic } from './art';
import { LEVELS, NAMES, picture } from './logic';
import { lazyCreate } from '../lazy';

class RelayIcon extends WigglyIcon {
  constructor() {
    const c = mosaic(picture('flower'), 76);
    c.addChild(
      new Graphics().moveTo(-60, 55).lineTo(55, 55).lineTo(40, 40).stroke({ width: 7, color: wood.line }),
    );
    super(c);
  }
}
export const relayWoods: GameModule = {
  id: 'relay-woods',
  name: 'Relay Woods',
  titleLine: 'relay-woods.title',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['connections', 'route-planning', 'comparing-hops'],
  bands: ['toddler', 'preschool', 'prek', 'school', 'grownup'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => NAMES[Math.max(0, Math.min(NAMES.length - 1, l - 1))],
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint: 'One person points out a path, the other taps. Swap roles.',
  offScreen: 'With a grown-up, pass a drawn picture along a row of toy friends.',
  hubIcon: () => new RelayIcon(),
  sticker: (seed) =>
    mosaic(picture(new Rng(seed).pick(['flower', 'cake', 'kite', 'portrait', 'tune'] as const)), 80),
  create: lazyCreate('relay-woods', () => import('./game')),
};
