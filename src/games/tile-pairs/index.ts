import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { tileArt } from './common';

function sticker(seed: number) {
  const rng = new Rng(seed),
    c = new Container(),
    kind = rng.int(0, 5);
  for (const x of [-40, 40]) {
    const t = tileArt(kind);
    t.scale.set(0.75);
    t.position.set(x, x / 5);
    t.rotation = x / 400;
    c.addChild(t);
  }
  return c;
}

export const tilePairs: GameModule = {
  id: 'tile-pairs',
  upright: true,
  liveController: true,
  name: 'Tile Pairs',
  titleLine: 'game.tile-pairs',
  region: 'puzzle-peaks',
  challenge: 'noticing',
  skills: ['spatial-planning', 'matching'],
  bands: ['grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint:
    'Look together for a matching pair whose tops and one side are open. Notice what removing it uncovers.',
  offScreen:
    'Lay matching playing cards face up in short rows. Remove matching end cards and notice which choices open the middle.',
  hubIcon: () => {
    const c = sticker(5);
    c.position.y = -100;
    return new WigglyIcon(c);
  },
  sticker,
  create: lazyCreate('tile-pairs', () => import('./game')),
};
