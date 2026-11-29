import { Container } from 'pixi.js';
import { STYLES, silenced } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { type Kind, art } from './common';

class GardenIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const bird = art('bird');
    bird.scale.set(0.6);
    bird.position.set(-50, -170);
    const frog = art('frog');
    frog.scale.set(0.6);
    frog.position.set(40, -60);
    const bell = art('bell');
    bell.scale.set(0.6);
    bell.position.set(60, -170);
    c.addChild(bell, bird, frog);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const kinds: Kind[] = rng.shuffle(['bird', 'frog', 'bell', 'turtle'] as Kind[]).slice(0, 2);
  kinds.forEach((k, i) => {
    const a = art(k);
    a.scale.set(0.7);
    a.position.set(i ? 55 : -55, i ? 10 : -20);
    c.addChild(a);
  });
  return c;
}

export const soundGarden: GameModule = {
  id: 'sound-garden',
  name: 'Sound Garden',
  titleLine: 'game.sound-garden',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['listening', 'pitch', 'tempo', 'rhythm'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8],
  describeLevel: (level) => planFor(level).name,
  // Quiet music, so the listening questions are easy to hear.
  music: silenced(STYLES.lullaby),
  touchDemo: true,
  coplayHint: 'Sing along: a high "tweet" with your hand up high, a low "ribbit" with your hand down low.',
  offScreen: "Play a pot-and-spoon drum: copy each other's taps, fast and slow.",
  hubIcon: () => new GardenIcon(),
  sticker,
  create: lazyCreate('sound-garden', () => import('./game')),
};
