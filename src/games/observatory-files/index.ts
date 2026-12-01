import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { iconArt } from './art';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
function sticker(_seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  c.addChild(iconArt(210));
  return c;
}

export const game: GameModule = {
  id: 'observatory-files',
  name: 'Observatory Files',
  titleLine: 'observatory.title',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['evidence', 'reference frames', 'models'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Take turns: one sets the sky to a lettered setting, the other says whether it fits every drawing.',
  offScreen:
    'On a clear night, find one bright pattern of stars and draw where it sits above a roof or tree. Look again an hour later.',
  hubIcon: () => {
    const c = new Container();
    c.addChild(iconArt(150)).position.set(0, -85);
    return new WigglyIcon(c);
  },
  sticker,
  touchDemo: true,
  upright: true,
  create: lazyCreate('observatory-files', () => import('./game')),
};
