import { Container, Graphics } from 'pixi.js';
import { grass, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, RAILS, describeLevel, railPosts, type Pools } from './logic';
import pools from './pools.json';
import { lazyCreate } from '../lazy';
import { lantern, paw } from './common';

/** A little field: posts, the given rails and one mark, for the hub icon and the sticker. */
function miniField(s: number, mask: number, mark: 'lantern' | 'paw'): Container {
  const g = new Graphics();
  g.roundRect(-1.5 * s - 14, -1.5 * s - 14, 3 * s + 28, 3 * s + 28, 18).fill(grass);
  for (let e = 0; e < RAILS; e++) {
    if (!(mask & (1 << e))) continue;
    const [a, b] = railPosts(e);
    g.moveTo((a[0] - 1.5) * s, (a[1] - 1.5) * s)
      .lineTo((b[0] - 1.5) * s, (b[1] - 1.5) * s)
      .stroke({ width: s * 0.14, color: wood.fill, cap: 'round' });
  }
  for (let i = 0; i < 16; i++)
    g.circle(((i % 4) - 1.5) * s, (Math.floor(i / 4) - 1.5) * s, s * 0.11).fill(wood.line);
  if (mark === 'lantern') lantern(g, -s, -s, s / 110);
  else paw(g, -s, -s, s / 110);
  return new Container().addChild(g);
}

/** Two sides of a plot fenced, with a lantern in it. */
const ICON_MASK = (1 << 0) | (1 << 12) | (1 << 3) | (1 << 13) | (1 << 1);

function icon(): Container {
  const c = new Container();
  const m = miniField(44, ICON_MASK, 'lantern');
  m.position.set(0, -95);
  c.addChild(m);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const all = (pools as Pools)['1'];
  c.addChild(miniField(60, all[seed % all.length] | ICON_MASK, seed % 2 ? 'paw' : 'lantern'));
  return c;
}

export const game: GameModule = {
  id: 'fence-the-field',
  name: 'Fence the Field',
  titleLine: 'game.fence-the-field',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['looking ahead', 'counting what a move gives away', 'strategy'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Talk through the rail together before it is laid: what does it hand the pet? Swap the phone after a round.',
  offScreen:
    'Dots and boxes on squared paper: a three by three field of dots for a quick game, or five by five for a long one.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  upright: true,
  touchDemo: true,
  create: lazyCreate('fence-the-field', () => import('./game')),
};
