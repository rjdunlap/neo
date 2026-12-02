import { Container, Graphics } from 'pixi.js';
import { cream, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { picture } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number) {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-95, -70, 190, 140, 20).fill(cream).stroke({ width: 6, color: wood.line }),
    picture(
      new Rng(seed).pick([
        { kind: 'action', animal: 'duck', action: 'jump' },
        { kind: 'action', animal: 'cat', action: 'sleep' },
      ] as const),
    ),
  );
  return c;
}
export const readDo: GameModule = {
  id: 'read-do',
  upright: true,
  name: 'Read & Do',
  titleLine: 'game.read-do',
  region: 'story-grove',
  challenge: 'words',
  skills: ['reading', 'word meaning', 'sentences'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.quiet,
  touchDemo: true,
  coplayHint: 'Read the sign together, then let your child choose. Hearing a word is free support.',
  offScreen: 'Write big pig or green hat on a card and find a matching toy or drawing together.',
  hubIcon: () => placePicture('read-do'),
  sticker,
  create: lazyCreate('read-do', () => import('./game')),
};
