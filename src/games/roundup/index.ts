import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Kind } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';

class RoundupIcon extends WigglyIcon {
  private readonly critters: Critter[];
  private t = 0;
  constructor() {
    const c = new Container();
    const fence = new Graphics();
    for (const x of [-120, -40, 40, 120])
      fence
        .roundRect(x - 8, -90, 16, 90, 5)
        .fill(wood.fill)
        .stroke({ width: 4, color: wood.line });
    fence
      .roundRect(-130, -76, 260, 14, 6)
      .roundRect(-130, -36, 260, 14, 6)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    const pig = new Critter(CRITTERS.pig);
    pig.scale.set(0.42);
    pig.position.set(-50, 10);
    const bunny = new Critter(CRITTERS.bunny);
    bunny.scale.set(0.38);
    bunny.position.set(60, 14);
    c.addChild(fence, pig, bunny);
    super(c);
    this.critters = [pig, bunny];
  }
  update(dt: number) {
    super.update(dt);
    this.t += dt;
    this.critters.forEach((x, i) => {
      x.update(dt);
      x.x = (i ? 60 : -50) + 10 * Math.sin(this.t * 1.4 + i * 2);
    });
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const fence = new Graphics();
  for (const x of [-100, 0, 100])
    fence
      .roundRect(x - 8, -80, 16, 80, 5)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
  fence
    .roundRect(-110, -66, 220, 14, 6)
    .roundRect(-110, -30, 220, 14, 6)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  c.addChild(fence);
  const kinds: Kind[] = rng.shuffle(['pig', 'bunny', 'cow']).slice(0, 2) as Kind[];
  kinds.forEach((k, i) => {
    const a = new Critter(CRITTERS[k]);
    a.alive = false;
    a.scale.set(0.36);
    a.position.set(i ? 50 : -50, 20);
    c.addChild(a);
  });
  return c;
}

export const roundup: GameModule = {
  id: 'roundup',
  name: 'Roundup',
  titleLine: 'game.roundup',
  region: 'barnyard',
  challenge: 'hands',
  skills: ['motor-planning', 'sorting', 'counting'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [10, 11],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    "Be the second shepherd: put your own finger on the grass beside {name}'s. Every finger counts, so stand on the far side and turn runaways back toward the gate, or lead some of the herd while {name} leads the rest.",
  offScreen: 'Herd stuffed animals into a laundry-basket "pen", counting each one in.',
  hubIcon: () => new RoundupIcon(),
  sticker,
  touchDemo: true,
  create: lazyCreate('roundup', () => import('./game')),
};
