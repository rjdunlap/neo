import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { shapePath } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { tile } from '../shared';
import type { GameModule } from '../types';
import { FACE_UP_LEVEL, LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

function memoryArt(): Container {
  const c = new Container();
  const back = tile(110, 140, 'purple');
  back.rotation = -0.2;
  back.position.set(-35, -90);
  const front = new Container();
  front.addChild(tile(110, 140, 'white'), shapePath(new Graphics(), 'heart', 34).fill(swatch.pink.fill));
  front.rotation = 0.2;
  front.position.set(40, -80);
  c.addChild(back, front);
  return c;
}
export const memoryMatch: GameModule = {
  id: 'memory-match',
  liveController: true,
  name: 'Memory Match',
  titleLine: 'game.memory-match',
  region: 'puzzle-peaks',
  challenge: 'noticing',
  skills: ['memory', 'matching', 'number-sense', 'letters', 'telling-time'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [FACE_UP_LEVEL],
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  offScreen: 'Hide two pairs of familiar objects under cups and take turns finding their partners.',
  hubIcon: () => placePicture('memory-match'),
  touchDemo: true,
  sticker: () => memoryArt(),
  create: lazyCreate('memory-match', () => import('./game')),
};
