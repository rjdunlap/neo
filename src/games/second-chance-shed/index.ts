import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { madeArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class ShedIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    g.poly([-90, -20, 0, -90, 90, -20])
      .fill(swatch.red.fill)
      .stroke({ width: 6, color: swatch.red.line, join: 'round' });
    g.rect(-74, -20, 148, 110).fill(wood.light).stroke({ width: 6, color: wood.line });
    g.roundRect(-30, 10, 60, 80, 8)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line })
      .circle(18, 52, 5)
      .fill(wood.line);
    c.addChild(g);
    const sprout = madeArt('planter', 'tub');
    sprout.scale.set(0.5);
    sprout.position.set(-70, 70);
    const medal = madeArt('medal', 'can');
    medal.scale.set(0.6);
    medal.position.set(76, 60);
    c.addChild(sprout, medal);
    c.scale.set(0.85);
    super(c);
  }
}

/** A seeded consequence: a sprout pot, Bunny in the box, the mended cart or the can-lid medal. */
function sticker(seed: number): Container {
  const [made, from] = new Rng(seed).pick([
    ['planter', 'tub'],
    ['nap', 'box'],
    ['roll', 'cart'],
    ['medal', 'can'],
  ] as const);
  const c = madeArt(made, from);
  c.scale.set(1.4);
  return c;
}

export const secondChanceShed: GameModule = {
  id: 'second-chance-shed',
  name: 'Second Chance Shed',
  titleLine: 'game.second-chance-shed',
  region: 'cozy-village',
  challenge: 'noticing',
  skills: ['sorting', 'materials', 'cause-and-effect', 'reuse', 'planning'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  upright: true,
  coplayHint:
    'Be the shed keeper: say where you think a thing goes ("I think the worms want this one"), let her check the pictures and carry it, then swap.',
  offScreen: 'Find something at home that could be used again, and use it together.',
  hubIcon: () => new ShedIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('second-chance-shed', () => import('./game')),
};
