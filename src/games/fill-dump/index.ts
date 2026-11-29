import { Container } from 'pixi.js';
import { prop } from '../../art/props';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeFill } from './logic';
import { BASKET_SCALE, BODY_H, Basket, FRUITS } from './basket';
import { lazyCreate } from '../lazy';

/** The hub's basket, with three fruit peeking over the rim and a bob now and then. */
class BasketIcon extends Container {
  private clock = 0;
  private readonly basket = new Basket();

  constructor() {
    super();
    const fruit = [FRUITS[0], FRUITS[3], FRUITS[1]];
    const top = new Container();
    this.addChild(this.basket.back, top, this.basket.front);
    fruit.forEach((f, i) => {
      const v = prop(f.kind, f.color);
      v.scale.set(BASKET_SCALE * 1.2);
      v.position.set((i - 1) * 78, -BODY_H - 10 - (i === 1 ? 26 : 0));
      top.addChild(v);
    });
    this.scale.set(0.82);
  }

  update(dt: number) {
    this.clock += dt;
    if (Math.sin(this.clock * 1.4) > 0.97) this.basket.squish();
    this.basket.update(dt);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const basket = new Basket();
  const fruit = rng.shuffle([...FRUITS]).slice(0, 3);
  const mid = new Container();
  c.addChild(basket.back, mid, basket.front);
  fruit.forEach((f, i) => {
    const v = prop(f.kind, f.color);
    v.scale.set(0.9);
    v.position.set((i - 1) * 82, -BODY_H - 20 - (i === 1 ? 30 : 0));
    mid.addChild(v);
  });
  c.scale.set(0.55);
  c.position.y = 70;
  return c;
}

export const fillDump: GameModule = {
  id: 'fill-dump',
  name: 'Fill and Dump',
  titleLine: 'game.fill-dump',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['containment', 'counting', 'cause-effect', 'capacity'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: describeFill,
  music: STYLES.stickers,
  coplayHint:
    'Tip the container together and say "out they come!", then count aloud as {name} puts each piece back in: "one, two, three".',
  offScreen: {
    all: 'Give a big bowl and some soft toys, blocks or dry beans in a tub: filling, dumping and scooping is the same game.',
    // Under 3: no dry beans (small parts).
    lap: 'Give a big bowl and some soft toys or blocks in a tub: filling, dumping and scooping is the same game.',
    toddler:
      'Give a big bowl and some soft toys or blocks in a tub: filling, dumping and scooping is the same game.',
  },
  hubIcon: () => new BasketIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('fill-dump', () => import('./game')),
};
