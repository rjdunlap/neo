import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { ENTRY_LEVELS, LEVELS, describeLevel, type Mark } from './logic';
import { lazyCreate } from '../lazy';
import { tileArt } from './common';
import { placePicture } from '../../art/place-objects';

/** A hub icon and sticker: three marked tiles. */
function marksArt(): Container {
  const c = new Container();
  (['green', 'yellow', 'gray'] as Mark[]).forEach((m, i) => {
    const t = tileArt(46, 'WCD'[i], m);
    t.x = (i - 1) * 54;
    c.addChild(t);
  });
  return c;
}

export const game: GameModule = {
  id: 'word-code',
  name: 'Word Code',
  titleLine: 'game.word-code',
  region: 'story-grove',
  challenge: 'logic',
  skills: ['deduction', 'using-evidence', 'short words', 'spelling'],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'After each try, say what the marks tell you: "The C is a cross, so it is not in the word. Which letters could still fit?"',
  offScreen:
    'Pick a short word in your head and let her guess it, telling her for each letter whether it is in the word and in the right place.',
  ownKeys: true,
  hubIcon: () => placePicture('word-code'),
  touchDemo: true,
  upright: true,
  typing: true,
  sticker: () => marksArt(),
  create: lazyCreate('word-code', () => import('./game')),
};
