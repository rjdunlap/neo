import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { bubbleArt, thingArt } from './art';
import { LEVELS, planFor, type Thing } from './logic';
import { lazyCreate } from '../lazy';

class ThoughtIcon extends WigglyIcon {
  constructor() {
    super(bubblePicture(null));
  }
}

/** A friend with a thought bubble, empty (the hub icon) or holding the apple (the sticker). */
function bubblePicture(thing: Thing | null): Container {
  const c = new Container();
  const bunny = new Critter(CRITTERS.bunny);
  bunny.alive = false;
  bunny.scale.set(0.5);
  c.addChild(bunny);
  const cloud = bubbleArt(new Graphics(), false);
  cloud.scale.set(0.5);
  cloud.position.set(70, -170);
  const dots = new Graphics()
    .circle(30, -118, 7)
    .circle(18, -100, 5)
    .fill(0xffffff)
    .stroke({ width: 3, color: swatch.white.line });
  c.addChild(dots, cloud);
  if (thing) {
    const inBubble = thingArt(thing);
    inBubble.position.set(70, -172);
    inBubble.scale.set(0.7);
    const held = thingArt(thing);
    held.position.set(30, -70);
    held.scale.set(0.7);
    c.addChild(inBubble, held);
  }
  return c;
}

export const thoughtBubbles: GameModule = {
  id: 'thought-bubbles',
  name: 'Thought Bubbles',
  titleLine: 'game.thought-bubbles',
  region: 'story-grove',
  challenge: 'words',
  skills: ['characters', 'perspective', 'inference', 'listening'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'Play the hider: while the friend is out of the room, say where the thing goes, then ask where the friend will look. Swap turns.',
  offScreen: 'Hide a toy while teddy is "asleep", then ask: where will teddy look for it? How do you know?',
  hubIcon: () => new ThoughtIcon(),
  touchDemo: true,
  upright: true,
  sticker: () => bubblePicture('apple'),
  create: lazyCreate('thought-bubbles', () => import('./game')),
};
