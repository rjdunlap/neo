import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { LESSON_LEVELS, LEVELS, planFor, stickerNumber } from './logic';
import { lazyCreate } from '../lazy';
import { FRUIT, fruit } from './common';

function icon(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-18, -110, 36, 110, 8)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line })
      .circle(0, -190, 92)
      .circle(-66, -148, 62)
      .circle(66, -148, 62)
      .fill(swatch.green.fill)
      .stroke({ width: 5, color: swatch.green.line })
      .circle(0, -190, 88)
      .circle(-66, -148, 58)
      .circle(66, -148, 58)
      .fill(swatch.green.fill),
  );
  [
    [-40, -195, 3],
    [34, -205, 5],
    [-82, -140, 7],
    [72, -138, 4],
  ].forEach(([x, y, n], i) => {
    const f = fruit(n, FRUIT[i]);
    f.scale.set(0.62);
    f.position.set(x, y);
    c.addChild(f);
  });
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const pair = stickerNumber(seed);
  const f = fruit(pair, FRUIT[Math.abs(Math.floor(seed)) % FRUIT.length]);
  f.scale.set(1.5);
  c.addChild(tile(260, 260, 'green'), f);
  return c;
}

export const fruitSums: GameModule = {
  id: 'fruit-sums',
  name: 'Fruit Sums',
  titleLine: 'game.fruit-sums',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['adding', 'taking-away', 'number-sense', 'operations'],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  // Level 1 brings making a number from two parts (start with one fruit, count on to fill the gap), level 4 that equals means
  // "the same as" (7 + 3 = 6 + 4), level 6 making ten first with three fruit (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  describeLevel: (l) => planFor(l).name,
  music: STYLES.stickers,
  coplayHint:
    'Ask {name} for a different way to make the same number, then take turns: one of you picks the first fruit and the other finds its partner.',
  offScreen:
    'Pick a number, then make it with two handfuls of pebbles or buttons in as many different ways as you can find.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('fruit-sums', () => import('./game')),
  touchDemo: true,
};
