import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, madeArt } from './art';
import { LEVELS, BIG_LEVEL, COMPOUNDS, planFor } from './logic';
import { lazyCreate } from '../lazy';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const made = madeArt(rng.pick(COMPOUNDS).word);
  made.alive(3);
  made.node.scale.set(0.85);
  made.node.y = 50;
  const c = new Container();
  c.addChild(made.node);
  return c;
}

export const wordGlue: GameModule = {
  id: 'word-glue',
  name: 'Word Glue',
  titleLine: 'game.word-glue',
  region: 'story-grove',
  challenge: 'words',
  skills: ['compound-words', 'vocabulary', 'word-meaning'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [BIG_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  upright: true,
  coplayHint:
    'Take turns inventing names for things, like a spoon hat. Try swapping the parts. What would a hat spoon look like?',
  // At one year she points and pats while the grown-up does the naming (U5a's lap tip rule).
  coplayHintLap:
    'Silly Compounds: hold up two things from the room, like a spoon and a hat, and call them a spoon hat. She pats each one while you say the silly name.',
  offScreen: 'Find a toothbrush, a doorbell or a raincoat at home and say its two little words.',
  hubIcon: () => new WigglyIcon(iconArt()),
  touchDemo: true,
  sticker,
  create: lazyCreate('word-glue', () => import('./game')),
};
