import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, BIG_LEVEL, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { NIGHT } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, 100)
      .fill(NIGHT)
      .circle(30, -30, 34)
      .fill(swatch.yellow.light)
      .circle(44, -40, 30)
      .fill(NIGHT),
  );
  for (let i = 0; i < 5; i++)
    c.addChild(new Graphics().poly(starPoints(10, 4)).fill(swatch.yellow.fill).moveTo(0, 0)).position.set(
      rng.int(-70, 20),
      rng.int(-60, 60),
    );
  return c;
}

export const goodnightRoom: GameModule = {
  id: 'goodnight-room',
  name: 'Goodnight Room',
  titleLine: 'game.goodnight-room',
  region: 'story-grove',
  challenge: 'words',
  skills: ['words', 'listening', 'routines', 'cause-and-effect'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  entryLevels: [BIG_LEVEL],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.lullaby,
  coplayHint: 'Whisper "goodnight" together as each one falls asleep. It makes a calm last game before bed.',
  offScreen:
    'At bedtime, say goodnight to the things in her room together: "Goodnight, lamp. Goodnight, teddy."',
  hubIcon: () => placePicture('goodnight-room'),
  touchDemo: true,
  // A calm wind-down before bed, not a challenge for the day: kept out of Today's six.
  daily: false,
  sticker,
  create: lazyCreate('goodnight-room', () => import('./game')),
};
