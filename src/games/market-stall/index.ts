import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { prop } from '../../art/props';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, PLANS, ENTRY_LEVELS, stickerGood, LESSON_LEVELS } from './logic';
import { lazyCreate } from '../lazy';
import { GOODS, coinArt } from './common';

class StallIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    for (let i = 0; i < 4; i++) g.rect(-100 + i * 50, -200, 50, 34).fill(i % 2 ? 0xffffff : swatch.red.fill);
    g.rect(-96, -166, 10, 120).rect(86, -166, 10, 120).fill(wood.fill);
    g.roundRect(-110, -60, 220, 34, 10).fill(wood.fill).stroke({ width: 5, color: wood.line });
    c.addChild(g);
    const apple = prop('apple', 'red');
    apple.position.set(-40, -70);
    c.addChild(apple);
    const coin = coinArt(5);
    coin.position.set(50, -100);
    c.addChild(coin);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const good = GOODS[stickerGood(rng)];
  const art = prop(good.kind, good.color);
  art.scale.set(1.6);
  art.y = -20;
  c.addChild(art);
  [1, 2, 5].forEach((v, i) => {
    const coin = coinArt(v);
    coin.position.set(-70 + i * 70, 80);
    coin.scale.set(0.8);
    c.addChild(coin);
  });
  return c;
}

export const marketStall: GameModule = {
  id: 'market-stall',
  name: 'Market Stall',
  titleLine: 'game.market-stall',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['counting', 'money', 'adding', 'counting-on'],
  bands: ['preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => PLANS[level - 1]?.name,
  music: STYLES.stickers,
  coplayHint: 'Take turns being the shopkeeper: "That will be 4, please!" and count the coins together.',
  offScreen: 'Play shop with real coins or buttons: price a few toys and pay for them.',
  hubIcon: () => new StallIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  // Twos (2) and fives (3) open with the pet's lesson: paying by counting on (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  create: lazyCreate('market-stall', () => import('./game')),
};
