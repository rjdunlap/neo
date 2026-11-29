import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule, HubIcon } from '../types';
import { foodArt, Monster, monsterSticker } from './art';
import { LEVELS, munchPlan } from './logic';
import { lazyCreate } from '../lazy';

/** The map icon: a small hungry monster beside a cookie. */
class MunchIcon extends Container implements HubIcon {
  private readonly monster = new Monster('green');
  constructor() {
    super();
    this.monster.showTummy = false;
    this.monster.refresh();
    this.monster.gape(true);
    this.monster.scale.set(0.45);
    const cookie = foodArt('cookie');
    cookie.scale.set(0.6);
    cookie.position.set(85, -30);
    this.addChild(this.monster, cookie);
  }
  update(dt: number) {
    this.monster.update(dt);
  }
}

export const monsterMunch: GameModule = {
  id: 'monster-munch',
  name: 'Monster Munch',
  titleLine: 'game.monster-munch',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['counting', 'one-to-one', 'sharing'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [9, 10],
  // Level 3 is the first one each (toddler), level 7 the first fair share (pre-K, school): the pet shows how
  // (docs/definitions/pet-lessons.md).
  lessons: [3, 7],
  describeLevel: (l) => munchPlan(l).name,
  music: STYLES.bubbles,
  coplayHint: 'Count each bite out loud with {name} as the monster munches.',
  coplayHintLap: 'Count each bite out loud as the monster munches, and munch along with {name}.',
  offScreen:
    'At snack time, share crackers between two plates so each has the same, and count them together.',
  hubIcon: () => new MunchIcon(),
  touchDemo: true,
  sticker: (seed) => monsterSticker(seed),
  create: lazyCreate('monster-munch', () => import('./game')),
  upright: true,
};
