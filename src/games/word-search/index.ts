import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, PICTURE_GRID, planFor, SMALL_GRID } from './logic';
import { lazyCreate } from '../lazy';
import { PAPER } from './common';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** A little grid of letters with a word found across it. */
function miniGrid(cell: number): Container {
  const c = new Container();
  const rows = ['SFROG', 'WEATK', 'IPQLN', 'MNEWT', 'DUCKS'];
  const w = rows.length * cell;
  c.addChild(
    new Graphics()
      .roundRect(-w / 2 - 8, -w / 2 - 8, w + 16, w + 16, 14)
      .fill(PAPER)
      .stroke({ width: 5, color: 0x9c6b3c }),
  );
  const band = new Graphics()
    .moveTo(-w / 2 + cell * 1.5, -w / 2 + cell * 0.5)
    .lineTo(-w / 2 + cell * 4.5, -w / 2 + cell * 0.5)
    .stroke({ width: cell * 0.82, color: swatch.pink.fill, alpha: 0.55, cap: 'round' });
  c.addChild(band);
  rows.forEach((row, r) =>
    [...row].forEach((ch, k) => {
      const t = label(ch, Math.round(cell * 0.62), ink);
      t.position.set(-w / 2 + k * cell + cell / 2, -w / 2 + r * cell + cell / 2 + 1);
      c.addChild(t);
    }),
  );
  return c;
}

class WordIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const mini = miniGrid(34);
    mini.position.set(0, -100);
    c.addChild(mini);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 78).fill(swatch.pink.light).stroke({ width: 6, color: swatch.pink.line }),
  );
  const word = rng.pick(['FROG', 'DUCK', 'LILY', 'SWAN', 'ROSE', 'BLOOM']);
  const band = new Graphics()
    .moveTo(-46, 0)
    .lineTo(46, 0)
    .stroke({ width: 52, color: 0xffffff, alpha: 0.8, cap: 'round' });
  c.addChild(band);
  [...word].forEach((ch, k) => {
    const t = label(ch, 30, ink);
    t.position.set(-34 + k * 23, 1);
    c.addChild(t);
  });
  return c;
}

export const wordSearch: GameModule = {
  id: 'word-search',
  liveController: true,
  name: 'Word Search',
  titleLine: 'game.word-search',
  region: 'story-grove',
  challenge: 'words',
  skills: ['vocabulary', 'visual-scanning', 'spelling'],
  bands: ['school', 'grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  coplayHint:
    'Tap the first letter of a word, then its last letter. Ask which word to hunt for next, and where the tricky ones might hide: slanted, or backwards.',
  offScreen: 'Hide a few words in a grid of letters on paper for someone else to find.',
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [SMALL_GRID, PICTURE_GRID],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  upright: true,
  hubIcon: () => new WordIcon(),
  sticker,
  create: lazyCreate('word-search', () => import('./game')),
};
