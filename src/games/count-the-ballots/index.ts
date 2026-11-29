import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { ballotBox } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const g = new Graphics();
  ballotBox(g, 1.1);
  return new Container().addChild(g);
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const g = new Graphics();
  ballotBox(g, 1.3, true);
  g.position.set(0, 20);
  void seed;
  c.addChild(g);
  return c;
}

export const game: GameModule = {
  id: 'count-the-ballots',
  name: 'Count the Ballots',
  titleLine: 'ballots.title',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['counting', 'comparing', 'rules and fairness'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint: "One reads each ballot's first choice aloud and the other puts it in its pile.",
  offScreen:
    "Nine slips of paper, each ranking three favourite ice creams: sort them into piles, then move the smallest pile's slips to their next choice.",
  ownKeys: true,
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  upright: true,
  touchDemo: true,
  create: lazyCreate('count-the-ballots', () => import('./game')),
};
