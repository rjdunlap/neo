import { Container, Graphics } from 'pixi.js';
import { penguinArt } from '../../art/animals';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { ICE, fishArt } from './common';

class SlideIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(new Graphics().ellipse(0, -30, 120, 40).fill(ICE).stroke({ width: 5, color: 0xc9d6e6 }));
    const fish = fishArt();
    fish.position.set(70, -40);
    const p = penguinArt();
    p.position.set(-40, -70);
    p.scale.set(1.2);
    c.addChild(fish, p);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const p = penguinArt();
  p.scale.set(1.5);
  const f = fishArt();
  f.position.set(rng.pick([-1, 1]) * 70, 50);
  f.scale.set(0.9);
  c.addChild(p, f);
  return c;
}

export const penguinSlide: GameModule = {
  id: 'penguin-slide',
  liveController: true,
  name: 'Penguin Slide',
  titleLine: 'game.penguin-slide',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['planning', 'spatial-reasoning', 'problem-solving'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Before each slide, guess together where the penguin will stop.',
  offScreen: 'Slide a toy car across the floor: where does it stop, and what stops it?',
  hubIcon: () => new SlideIcon(),
  entryLevels: [11],
  touchDemo: true,
  sticker,
  create: lazyCreate('penguin-slide', () => import('./game')),
};
