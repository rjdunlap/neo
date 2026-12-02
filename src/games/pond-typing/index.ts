import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeTypingLevel } from './logic';
import { lazyCreate } from '../lazy';
import { bubbleArt, keyCap } from './common';
import { placePicture } from '../../art/place-objects';

function pondTypingArt(): Container {
  const c = new Container();
  const b = bubbleArt(70);
  b.position.set(-20, -40);
  const k = keyCap('A', 80, 80, false);
  k.position.set(40, 40);
  c.addChild(b, k);
  return c;
}

export const pondTyping: GameModule = {
  id: 'pond-typing',
  name: 'Pond Typing',
  titleLine: 'game.pond-typing',
  region: 'story-grove',
  skills: ['letters'],
  bands: ['school'],
  levels: (b) => rangeFor(LEVELS, b),
  upright: true,
  describeLevel: describeTypingLevel,
  inputs: ['controller'],
  typing: true,
  music: STYLES.quiet,
  offScreen: 'On a real keyboard, take turns: one says a letter, the other finds the key and presses it.',
  hubIcon: () => placePicture('pond-typing'),
  sticker: () => pondTypingArt(),
  create: lazyCreate('pond-typing', () => import('./game')),
};
