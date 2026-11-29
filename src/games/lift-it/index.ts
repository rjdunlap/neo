import { Container, Graphics } from 'pixi.js';
import { Critter } from '../../art/critter';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, CRATE_H, LIFT_LESSONS, planFor, PARCELS, type Friend, type Parcel } from './logic';
import { lazyCreate } from '../lazy';
import { SPECS, ROPE, wheelArt, crateArt, parcelArt } from './common';

/* Icon and sticker ------------------------------------------------------------------------------ */

function liftPicture(friend: Friend | null, rise: number, parcel: Parcel = 'apples'): Container {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-120, -250, 240, 24, 12).fill(wood.fill).stroke({ width: 4, color: wood.line }),
  );
  const wheel = wheelArt(36);
  wheel.position.set(-10, -200);
  const crate = new Container();
  crate.addChild(crateArt(2));
  crate.scale.set(0.7);
  crate.position.set(-10 - 36, -20 - rise);
  const rope = new Graphics()
    .moveTo(-46, -20 - rise - CRATE_H * 0.7)
    .lineTo(-46, -200)
    .arc(-10, -200, 36, Math.PI, 2 * Math.PI)
    .lineTo(26, -40)
    .stroke({ width: 5, color: ROPE });
  c.addChild(rope, crate, wheel);
  if (friend) {
    const k = new Critter(SPECS[friend]);
    k.alive = false;
    k.scale.set(0.34);
    k.position.set(80, -150);
    const p = parcelArt(parcel);
    p.scale.set(0.8);
    p.position.set(80, -170);
    c.addChild(
      new Graphics().roundRect(30, -150, 110, 16, 6).fill(wood.light).stroke({ width: 3, color: wood.line }),
      k,
      p,
    );
  }
  return c;
}

class LiftIcon extends WigglyIcon {
  private readonly art: Container;
  private t = 0;
  constructor() {
    const c = new Container();
    super(c);
    this.art = liftPicture(null, 0);
    c.addChild(this.art);
  }
  update(dt: number) {
    super.update(dt);
    this.t += dt;
    const crate = this.art.children[2] as Container;
    crate.y = -20 - 30 * (0.5 - 0.5 * Math.cos(this.t * 1.5));
  }
}

function sticker(seed: number): Container {
  const kinds: Friend[] = ['bunny', 'duck', 'mouse', 'bear', 'frog'];
  const c = liftPicture(
    kinds[Math.abs(seed) % kinds.length],
    80,
    PARCELS[Math.floor(Math.abs(seed) / kinds.length) % PARCELS.length],
  );
  c.scale.set(0.85);
  c.y = 90;
  return c;
}

export const liftIt: GameModule = {
  id: 'lift-it',
  name: 'Lift It',
  titleLine: 'game.lift-it',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['cause-and-effect', 'simple-machines', 'force-and-distance', 'prediction', 'numbers'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  entryLevels: [10],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'One of you hangs the wheels, the other pulls. On the knot levels, both say the count aloud before the haul.',
  offScreen:
    'Look for a pulley on a walk (a flagpole, a crane, window blinds, a well) and say which way the rope is pulled and which way the load goes.',
  touchDemo: true,
  // Level 3 is where a crate is first too heavy: the pet shows how a wheel on the crate shares the pull.
  lessons: [...LIFT_LESSONS],
  hubIcon: () => new LiftIcon(),
  sticker,
  create: lazyCreate('lift-it', () => import('./game')),
};
