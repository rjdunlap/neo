import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { blanket, walkSticker, wayPicture } from './art';
import { LEVELS, LANDMARKS, describeWalk } from './logic';
import { lazyCreate } from '../lazy';

class WalkIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const b = blanket(200);
    b.position.set(40, 60);
    const pic = wayPicture('brook.over');
    pic.scale.set(0.8);
    pic.position.set(-20, -10);
    c.addChild(b, pic);
    super(c);
  }
}

export const adventureWalk: GameModule = {
  id: 'adventure-walk',
  name: 'Adventure Walk',
  titleLine: 'game.adventure-walk',
  region: 'story-grove',
  challenge: 'words',
  skills: ['spatial-words', 'listening', 'following-directions', 'sequencing', 'map-reading'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: describeWalk,
  music: STYLES.paint,
  coplayHint:
    'One takes the friend’s part and calls the way aloud; the other taps it. At the picnic, ask "which way did we go at the brook?"',
  offScreen:
    'Make a little walk on the table with a book bridge and a cushion boulder, and let a toy go over, under and around.',
  hubIcon: () => new WalkIcon(),
  touchDemo: true,
  upright: true,
  sticker: (seed) => walkSticker(LANDMARKS[new Rng(seed).int(0, LANDMARKS.length - 1)].id),
  create: lazyCreate('adventure-walk', () => import('./game')),
};
