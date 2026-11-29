import { Container, Graphics } from 'pixi.js';
import { prop, FRUIT_FOR } from '../../art/props';
import { RAINBOW, type ColorName } from '../../art/palette';
import { puffs } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, BIG_LEVEL, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { Basket } from './common';

/** The hub's little fruit tree with a basket underneath. */
class TreeIcon extends Container {
  private readonly fruit: Container[] = [];
  private clock = 0;

  constructor() {
    super();
    const tree = new Graphics()
      .roundRect(-18, -150, 36, 150, 10)
      .fill(0x9c6b3c)
      .stroke({ width: 5, color: 0x7a5230 });
    puffs(
      tree,
      [
        [-70, -180, 62],
        [0, -215, 70],
        [70, -180, 62],
      ],
      0x7cc463,
      0x4e9e3a,
      5,
    );
    this.addChild(tree);
    (['red', 'yellow', 'purple'] as ColorName[]).forEach((c, i) => {
      const f = prop(FRUIT_FOR[c]!, c);
      f.scale.set(0.45);
      f.position.set([-70, 4, 70][i], [-176, -220, -170][i]);
      this.fruit.push(f);
      this.addChild(f);
    });
    const basket = new Basket('green', 110);
    basket.position.set(96, 4);
    basket.scale.set(0.7);
    this.addChild(basket);
  }

  update(dt: number) {
    this.clock += dt;
    this.fruit.forEach((f, i) => (f.rotation = 0.12 * Math.sin(this.clock * 2 + i * 1.7)));
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const basket = new Basket(rng.pick(RAINBOW), 170);
  basket.update(0);
  const colors = rng.shuffle([...RAINBOW]).slice(0, 3);
  colors.forEach((col, i) => {
    const f = prop(FRUIT_FOR[col]!, col);
    f.scale.set(0.6);
    f.position.set((i - 1) * 46, -10);
    basket.inside.addChild(f);
  });
  c.addChild(basket);
  return c;
}

export const colorGarden: GameModule = {
  id: 'color-garden',
  name: 'Color Garden',
  titleLine: 'game.color-garden',
  region: 'rainbow-meadow',
  challenge: 'noticing',
  skills: ['colors', 'sorting', 'fine-motor'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  entryLevels: [9, BIG_LEVEL],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.big) return 'One big fruit: a touch anywhere hops it to its color basket, and the next one grows';
    if (p.tap) return 'Tap four fruits: each hops to its own color basket';
    if (p.colors === 1) return 'One basket: practice dragging';
    if (p.both)
      return `Sort ${p.items} fruits and balloons into a 2×2 grid of baskets by color and kind at once`;
    if (p.rule) return `Sort ${p.items} fruits and balloons by color or by kind, as the sign says`;
    if (p.tones) return `Sort ${p.items} balloons and flowers into light, middle and dark of one color`;
    if (p.shades) return `Sort ${p.items} balloons and flowers into light blue and dark blue`;
    return `Sort ${p.items} ${p.fruit ? 'fruits' : p.mixed ? 'fruits, balloons and flowers' : 'balloons and flowers'} into ${p.colors} colors`;
  },
  music: STYLES.paint,
  touchDemo: true,
  coplayHint: 'Say each color with {name}: "red apple, red basket!"',
  coplayHintLap: 'Say each color as {name} matches it: "red apple, red basket!"',
  offScreen: 'Sort socks or blocks into piles by color together.',
  hubIcon: () => new TreeIcon(),
  sticker,
  create: lazyCreate('color-garden', () => import('./game')),
};
