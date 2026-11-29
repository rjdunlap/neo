import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { itemArt } from './art';
import { LEVELS, NAMES } from './logic';
import { lazyCreate } from '../lazy';

class SwapIcon extends WigglyIcon {
  constructor() {
    const c = new Container(),
      a = itemArt('leaf'),
      b = itemArt('shell');
    a.position.set(-48, -24);
    b.position.set(48, 24);
    c.addChild(
      a,
      b,
      new Graphics()
        .moveTo(-35, 55)
        .lineTo(38, 55)
        .lineTo(22, 43)
        .moveTo(38, -60)
        .lineTo(-35, -60)
        .lineTo(-19, -48)
        .stroke({ width: 8, color: swatch.blue.line, cap: 'round', join: 'round' }),
    );
    super(c);
  }
}
export const swapMeet: GameModule = {
  id: 'swap-meet',
  name: 'Swap Meet',
  titleLine: 'swap-meet.title',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['matching', 'reciprocal-exchange', 'sequencing'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => NAMES[Math.max(0, Math.min(NAMES.length - 1, l - 1))],
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint: 'Voice one friend’s pictured request while she chooses an offer, then exchange roles.',
  offScreen: {
    all: 'With a grown-up, each hold a toy and say which toy you would like to swap.',
    // School: levels 5–6's stall, with pretend shells and no real coins.
    school:
      'Play a pretend stall with a grown-up: a few toys, two buttons for shells. Count the trades with friends and at the stall, then switch.',
  },
  hubIcon: () => new SwapIcon(),
  sticker: (seed) => itemArt(new Rng(seed).pick(['leaf', 'shell', 'kite', 'flower'] as const)),
  create: lazyCreate('swap-meet', () => import('./game')),
};
