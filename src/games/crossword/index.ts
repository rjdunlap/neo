import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { typingPicture } from '../../art/word-pictures';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, WORDS_1 } from './logic';
import { lazyCreate } from '../lazy';

/** Two crossing words of squares with a cat at one head. */
function miniGrid(): Container {
  const c = new Container();
  const g = new Graphics();
  const sq = (x: number, y: number, fill: number) =>
    g
      .roundRect(x - 34, y - 34, 68, 68, 12)
      .fill(fill)
      .stroke({ width: 4, color: swatch.purple.line });
  for (let i = 0; i < 3; i++) sq(-36 + i * 72, 0, 0xffffff);
  for (const y of [-72, 72]) sq(36, y, 0xffffff);
  g.roundRect(-142, -34, 68, 68, 12).fill(swatch.green.light).stroke({ width: 4, color: swatch.green.line });
  c.addChild(g);
  const cat = typingPicture('cat');
  cat.scale.set(0.24);
  cat.position.set(-108, -2);
  const a = label('A', 46, ink);
  a.position.set(36, 0);
  c.addChild(cat, a);
  c.y = -40;
  return c;
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-80, -80, 160, 160, 24)
      .fill(0xffffff)
      .stroke({ width: 7, color: swatch.purple.line }),
  );
  const pic = typingPicture(rng.pick([...WORDS_1]));
  pic.scale.set(0.55);
  c.addChild(pic);
  return c;
}

export const crossword: GameModule = {
  id: 'crossword',
  upright: true,
  name: 'Crossword',
  titleLine: 'game.crossword',
  region: 'story-grove',
  challenge: 'words',
  skills: ['spelling', 'letters', 'vocabulary'],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint: 'Say the word slowly together while {name} finds the letter that fits.',
  offScreen: 'Think of a word that starts with the last letter of mine.',
  ownKeys: true,
  hubIcon: () => new WigglyIcon(miniGrid()),
  sticker,
  create: lazyCreate('crossword', () => import('./game')),
};
