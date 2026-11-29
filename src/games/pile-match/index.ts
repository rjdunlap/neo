import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, ENTRY_LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { Piece, basketArt } from './common';

/** Stickers roll among the first eight kinds, so a saved sticker's seed keeps drawing the same kind. */
const STICKER_KINDS = 8;

class PileIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const at: [number, number, number][] = [
      [-34, 18, 4],
      [34, 18, 2],
      [0, 22, 1],
      [-18, -8, 0],
      [18, -8, 0],
      [0, -30, 0],
    ];
    for (const [x, y, k] of at) {
      const p = new Piece(k);
      p.shade.visible = false;
      p.scale.set(0.42);
      p.position.set(x, y);
      c.addChild(p);
    }
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const kind = rng.int(0, STICKER_KINDS - 1);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.yellow.light).stroke({ width: 6, color: swatch.yellow.line }),
  );
  const b = basketArt(120, 90);
  b.position.set(0, 22);
  for (let n = 0; n < 3; n++) {
    const p = new Piece(kind);
    p.shade.visible = false;
    p.scale.set(0.38);
    p.position.set(-30 + n * 30, -14 + (n === 1 ? -12 : 0));
    c.addChild(p);
  }
  c.addChild(b);
  return c;
}

export const pileMatch: GameModule = {
  id: 'pile-match',
  name: 'Pile Match',
  titleLine: 'game.pile-match',
  region: 'counting-cove',
  challenge: 'noticing',
  skills: ['matching', 'visual-search', 'counting', 'planning'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  coplayHint: 'One of you names a kind, and the other finds three.',
  offScreen:
    'Tip a box of mixed toys onto the floor and gather them back in threes, saying "one, two, three" for each set.',
  hubIcon: () => new PileIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('pile-match', () => import('./game')),
};
