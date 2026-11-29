import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Kind } from './logic';
import { lazyCreate } from '../lazy';
import { COLOR, halfArt } from './common';

class SliceIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    for (const side of [1, -1] as const) {
      const h = halfArt('apple', 0.9, side);
      h.position.set(side * 14, -60 + side * 8);
      h.rotation = side * 0.25;
      c.addChild(h);
    }
    const drops = new Graphics();
    for (const [x, y] of [
      [-46, -90],
      [44, -30],
      [-30, -20],
      [50, -104],
    ])
      drops.circle(x, y, 6).fill(swatch.red.light);
    c.addChild(drops);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const kind = rng.pick(['apple', 'orange', 'lemon', 'pear'] as Kind[]);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.yellow.light).stroke({ width: 6, color: swatch.yellow.line }),
  );
  const angle = rng.range(-0.6, 0.6);
  for (const side of [1, -1] as const) {
    const h = halfArt(kind, angle, side);
    h.scale.set(0.8);
    h.position.set(-Math.sin(angle) * side * 16, Math.cos(angle) * side * 16);
    c.addChild(h);
  }
  const drops = new Graphics();
  for (let i = 0; i < 5; i++)
    drops.circle(rng.range(-60, 60), rng.range(-60, 60), rng.range(4, 7)).fill(swatch[COLOR[kind]].light);
  c.addChild(drops);
  return c;
}

export const fruitSlice: GameModule = {
  id: 'fruit-slice',
  name: 'Fruit Slice',
  titleLine: 'game.fruit-slice',
  region: 'bubble-beach',
  upright: true,
  challenge: 'hands',
  skills: ['fine-motor', 'sorting', 'counting', 'spatial-reasoning'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  // Level 11 is an easy step placed early in preschool's and pre-K's order; carried to school it starts at school's easiest.
  entryLevels: [11],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'One of you names the fruit to slice; the other slices it.',
  offScreen:
    'At snack time, cut a banana or another soft fruit with a child-safe knife together and count the pieces.',
  hubIcon: () => new SliceIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('fruit-slice', () => import('./game')),
};
