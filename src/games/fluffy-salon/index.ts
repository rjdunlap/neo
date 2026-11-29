import { Circle, Container, Graphics } from 'pixi.js';
import { Critter } from '../../art/critter';
import { swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, anchors, HAIR_COLORS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { drawHair } from './common';

class SalonIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const chair = new Graphics()
      .roundRect(-80, -40, 160, 50, 18)
      .fill(swatch.red.fill)
      .stroke({ width: 6, color: swatch.red.line });
    const head = new Critter({ color: 'yellow', ears: 'round', belly: true });
    head.alive = false;
    head.scale.set(0.5);
    head.y = -20;
    const hair = new Graphics();
    const an = anchors();
    drawHair(
      hair,
      an,
      an.map((_, i) => ({ length: 70, curl: 0.8, color: HAIR_COLORS[i % 3] })),
    );
    head.attach(hair);
    c.addChild(chair, head);
    super(c);
    this.hitArea = new Circle(0, -90, 110);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const head = new Critter({
    color: rng.pick(['teal', 'yellow', 'blue'] as ColorName[]),
    ears: 'round',
    belly: true,
  });
  head.alive = false;
  head.scale.set(0.5);
  head.y = 70;
  const hair = new Graphics();
  const an = anchors();
  const color = rng.pick(HAIR_COLORS);
  drawHair(
    hair,
    an,
    an.map(() => ({ length: rng.range(40, 140), curl: rng.range(0.2, 0.9), color })),
  );
  head.attach(hair);
  c.addChild(head);
  return c;
}

export const fluffySalon: GameModule = {
  id: 'fluffy-salon',
  name: 'Fluffy Salon',
  titleLine: 'game.fluffy-salon',
  region: 'treehouse',
  challenge: 'hands',
  skills: ['creativity', 'pretend-play', 'vocabulary', 'fine-motor'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.paint,
  entryLevels: [6, 7],
  touchDemo: true,
  coplayHint: 'Be the customer! Ask {name} for "long and pink, please!" and say how you like it.',
  coplayHintLap:
    'Be the customer! Point at your own hair, say "long and pink, please!", and cheer whatever {name} makes.',
  offScreen: 'Play hair salon with a doll or stuffed animal: brushing, ribbons, and a mirror.',
  hubIcon: () => new SalonIcon(),
  sticker,
  create: lazyCreate('fluffy-salon', () => import('./game')),
};
