import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import type { GameModule } from '../types';
import { LEVELS, PICTURE_GRID, planFor, SMALL_GRID } from './logic';
import { lazyCreate } from '../lazy';
import { lakePicture } from '../../art/place-objects/lantern-lake';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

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
  hubIcon: () => lakePicture('word-search'),
  sticker,
  create: lazyCreate('word-search', () => import('./game')),
};
