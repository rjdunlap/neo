import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { typingPicture } from '../../art/word-pictures';
import type { GameModule } from '../types';
import { LEVELS, planFor, WORDS_1 } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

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
  // Couch play hands it the A–Z keys, so a laptop just types; a controller uses the letter wheel.
  couchLetters: true,
  hubIcon: () => placePicture('crossword'),
  sticker,
  create: lazyCreate('crossword', () => import('./game')),
};
