import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import { fruitArt } from './art';
import type { GameModule } from '../types';
import { LEVELS, FRIENDS, planFor, type Kind } from './logic';
import { lazyCreate } from '../lazy';

class VineIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    g.roundRect(-80, -210, 160, 22, 11).fill(wood.fill).stroke({ width: 5, color: wood.line });
    g.moveTo(-10, -196).lineTo(-10, -150).stroke({ width: 7, color: swatch.green.line, cap: 'round' });
    g.moveTo(-10, -132).lineTo(-10, -120).stroke({ width: 7, color: swatch.green.line, cap: 'round' });
    g.moveTo(-26, -150).lineTo(8, -132).stroke({ width: 4, color: 0xffffff, cap: 'round' });
    c.addChild(g);
    const apple = fruitArt('apple');
    apple.scale.set(0.55);
    apple.position.set(-10, -88);
    c.addChild(apple);
    const mouth = new Graphics()
      .ellipse(-10, -10, 34, 20)
      .fill(0x7a2e3e)
      .stroke({ width: 5, color: 0x2b2b3a });
    c.addChild(mouth);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const kind = rng.pick(['apple', 'orange', 'lemon', 'pear'] as Kind[]);
  const fk = rng.pick(FRIENDS);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.green.light).stroke({ width: 6, color: swatch.green.line }),
  );
  const vine = new Graphics()
    .moveTo(rng.range(-30, 30), -78)
    .lineTo(0, -46)
    .stroke({ width: 6, color: swatch.green.line, cap: 'round' });
  c.addChild(vine);
  const friend = new Critter(CRITTERS[fk]);
  friend.alive = false;
  friend.scale.set(0.42);
  friend.position.set(0, 74);
  c.addChild(friend);
  const fruit = fruitArt(kind);
  fruit.scale.set(0.4);
  fruit.position.set(0, -26);
  c.addChild(fruit);
  return c;
}

export const vineSnip: GameModule = {
  id: 'vine-snip',
  name: 'Vine Snip',
  titleLine: 'game.vine-snip',
  region: 'tinker-lab',
  challenge: 'hands',
  skills: ['cause-and-effect', 'patterns-of-motion', 'prediction', 'planning'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.paint,
  coplayHint: 'One of you says "now!" when the fruit swings toward the friend; the other snips.',
  coplayHintLap: 'Say "now!" when the fruit swings toward the friend, and let {name} snip.',
  offScreen: {
    all: 'Hang a sock from a string, swing it, and let go at different moments over a laundry basket. Then hold it by two strings and let one go.',
    lap: 'Hold a soft toy up high, say "snip!" and let it drop into her lap or onto a cushion.',
    toddler:
      'Hold a soft toy by its arm over a laundry basket and let her say "snip!" for you to let go. Then swing it first and let go again.',
  },
  hubIcon: () => new VineIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('vine-snip', () => import('./game')),
};
