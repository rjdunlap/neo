import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { bookArt, owlOnStump, tilePicture } from './art';
import { LEVELS, planFor, PROBLEM_IDS, WHO } from './logic';
import { lazyCreate } from '../lazy';

class WeaverIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const book = bookArt();
    book.position.set(-20, -60);
    const { root } = owlOnStump();
    root.scale.set(0.6);
    root.position.set(70, -30);
    c.addChild(book, root);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(bookArt());
  const pic = tilePicture('problem', rng.pick(PROBLEM_IDS));
  pic.scale.set(0.55);
  pic.position.set(-34, 8);
  const who = tilePicture('who', rng.pick(Object.keys(WHO)));
  who.scale.set(0.55 * who.scale.x);
  who.position.set(34, 8 + who.y * 0.5);
  c.addChild(pic, who);
  return c;
}

export const storyWeaver: GameModule = {
  id: 'story-weaver',
  name: 'Story Weaver',
  titleLine: 'game.story-weaver',
  region: 'story-grove',
  challenge: 'words',
  skills: ['story-structure', 'composition', 'sequencing', 'feelings', 'listening'],
  bands: ['school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'Be the owl: close your eyes while {name} reads you the story, then ask about the part you could not picture.',
  offScreen:
    'Tell a three-part story at bedtime (who and where, what went wrong, how it ended) and ask why the friend felt the way they did.',
  hubIcon: () => new WeaverIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('story-weaver', () => import('./game')),
};
