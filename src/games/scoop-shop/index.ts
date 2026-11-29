import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, CONE_KINDS, FLAVORS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { scoopArt, coneArt, holderArt } from './common';

class ShopIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const cone = coneArt(1.1);
    cone.y = -110;
    c.addChild(cone);
    (['pink', 'green', 'yellow'] as ColorName[]).forEach((color, i) => {
      const s = scoopArt(color, 36);
      s.position.set(0, -124 - i * 46);
      c.addChild(s);
    });
    const cherry = new Graphics()
      .circle(6, -246, 14)
      .fill(swatch.red.fill)
      .moveTo(8, -258)
      .quadraticCurveTo(12, -276, 24, -280)
      .stroke({ width: 4, color: 0x4a9a35, cap: 'round' });
    c.addChild(cherry);
    super(c);
    this.hitArea = new Rectangle(-80, -290, 160, 290);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const cone = holderArt(rng.pick(CONE_KINDS), 1.2);
  cone.y = -20;
  c.addChild(cone);
  rng
    .shuffle([...FLAVORS])
    .slice(0, 3)
    .forEach((color, i) => {
      const s = scoopArt(color, 40);
      s.position.set(0, -36 - i * 52);
      c.addChild(s);
    });
  return c;
}

export const scoopShop: GameModule = {
  id: 'scoop-shop',
  name: 'Scoop Shop',
  titleLine: 'game.scoop-shop',
  region: 'cozy-village',
  challenge: 'noticing',
  upright: true,
  skills: ['colors', 'counting', 'sequencing', 'memory'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  entryLevels: [10],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Be the customer! Ask {name} for "pink, please!" and say thank you.',
  coplayHintLap:
    'Be the customer! Point at the scoop in the picture, name its color, and say thank you for whatever {name} serves.',
  offScreen: {
    all: 'Play ice cream shop with colored pom-poms or blocks stacked in a cup.',
    // Under 3: no pom-poms (small parts).
    lap: 'Play ice cream shop with blocks stacked in a cup.',
    toddler: 'Play ice cream shop with blocks stacked in a cup.',
  },
  hubIcon: () => new ShopIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('scoop-shop', () => import('./game')),
};
