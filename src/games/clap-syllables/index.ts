import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES, silenced } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { Bead, fitTo, handsArt, wordPicture } from './art';
import { LEVELS, LESSONS, planFor, syllables, WORDS } from './logic';
import { lazyCreate } from '../lazy';
import { BEAT_COLORS } from './common';

function clapIcon(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-90, -150, 180, 150, 20)
      .fill(0xffffff)
      .stroke({ width: 7, color: swatch.purple.line }),
  );
  const hands = handsArt(120);
  hands.position.set(0, -92);
  c.addChild(hands);
  for (let i = 0; i < 3; i++) {
    const dot = new Bead(BEAT_COLORS[i], 12);
    dot.light(true);
    dot.position.set((i - 1) * 34, -22);
    c.addChild(dot);
  }
  return c;
}

/** A word's picture with a ball for each of its claps. */
function sticker(seed: number): Container {
  const word = new Rng(seed).pick(WORDS);
  const c = new Container();
  const art = fitTo(wordPicture(word.word), 110);
  art.y = -14;
  c.addChild(art);
  for (let i = 0; i < syllables(word); i++) {
    const dot = new Bead(BEAT_COLORS[i % BEAT_COLORS.length], 11);
    dot.light(true);
    dot.position.set((i - (syllables(word) - 1) / 2) * 30, 62);
    c.addChild(dot);
  }
  return c;
}

export const clapSyllables: GameModule = {
  id: 'clap-syllables',
  name: 'Clap the Syllables',
  titleLine: 'game.clap-syllables',
  region: 'story-grove',
  challenge: 'words',
  upright: true,
  skills: ['syllables', 'phonological-awareness', 'rhythm', 'counting'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9],
  describeLevel: (level) => planFor(level).name,
  touchDemo: true,
  // Level 2 (clapping a word by herself, where pre-K starts) and level 5 (long words, where school starts).
  lessons: LESSONS,
  music: silenced(STYLES.paint),
  coplayHint:
    'Clap along with {name} and say the word slowly: "but-ter-fly", one clap for each beat. Try the names of people in the family.',
  offScreen: 'Clap the beats in names, foods and animals at home: "ba-na-na" is three claps, "dog" is one.',
  hubIcon: () => new WigglyIcon(clapIcon()),
  sticker,
  create: lazyCreate('clap-syllables', () => import('./game')),
};
