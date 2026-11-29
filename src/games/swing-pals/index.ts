import { Container, Graphics } from 'pixi.js';
import { Critter } from '../../art/critter';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Friend } from './logic';
import { lazyCreate } from '../lazy';
import { SPECS, ROPE, bellArt } from './common';

/* Icon and sticker ------------------------------------------------------------------------------ */

function swingPicture(friend: Friend, angle: number): Container {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-110, -230, 220, 24, 12).fill(wood.fill).stroke({ width: 4, color: wood.line }),
  );
  const arm = new Container();
  arm.position.set(0, -215);
  arm.rotation = angle;
  const critter = new Critter(SPECS[friend]);
  critter.alive = false;
  critter.scale.set(0.42);
  critter.position.set(0, 160);
  arm.addChild(
    new Graphics()
      .moveTo(-40, 0)
      .lineTo(-40, 165)
      .moveTo(40, 0)
      .lineTo(40, 165)
      .stroke({ width: 5, color: ROPE }),
    new Graphics().roundRect(-50, 160, 100, 16, 6).fill(wood.fill).stroke({ width: 3, color: wood.line }),
    critter,
  );
  c.addChild(arm);
  const bell = bellArt();
  bell.scale.set(0.7);
  bell.position.set(95, -110);
  c.addChild(bell);
  return c;
}

/**
 * The journal card for "a longer rope swings slower": a short rope and a long rope on one bar, each friend at the far end
 * of a faint arc, with the short rope's arc drawn twice to say it comes back twice while the long one swings once.
 */
export function swingJournalPicture(): Container {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-170, -24, 340, 24, 12).fill(wood.fill).stroke({ width: 4, color: wood.line }),
  );
  const ropes: { x: number; len: number; friend: Friend; angle: number; arcs: number }[] = [
    { x: -85, len: 110, friend: 'mouse', angle: 0.45, arcs: 2 },
    { x: 85, len: 250, friend: 'frog', angle: -0.3, arcs: 1 },
  ];
  for (const r of ropes) {
    const arcs = new Graphics();
    for (let i = 0; i < r.arcs; i++) {
      const rad = r.len + 30 + i * 22;
      arcs.arc(r.x, 0, rad, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5);
    }
    arcs.stroke({ width: 6, color: ROPE, alpha: 0.35, cap: 'round' });
    c.addChild(arcs);
    const arm = new Container();
    arm.position.set(r.x, 0);
    arm.rotation = r.angle;
    const critter = new Critter(SPECS[r.friend]);
    critter.alive = false;
    critter.scale.set(0.34);
    critter.position.set(0, r.len - 5);
    arm.addChild(
      new Graphics()
        .moveTo(-32, 0)
        .lineTo(-32, r.len)
        .moveTo(32, 0)
        .lineTo(32, r.len)
        .stroke({ width: 5, color: ROPE }),
      new Graphics()
        .roundRect(-42, r.len - 5, 84, 14, 6)
        .fill(wood.fill)
        .stroke({ width: 3, color: wood.line }),
      critter,
    );
    c.addChild(arm);
  }
  return c;
}

class SwingIcon extends WigglyIcon {
  private readonly art: Container;
  private t = 0;
  constructor() {
    const c = new Container();
    super(c);
    this.art = swingPicture('bunny', 0.4);
    c.addChild(this.art);
  }
  update(dt: number) {
    super.update(dt);
    this.t += dt;
    const arm = this.art.children[1] as Container;
    arm.rotation = 0.4 * Math.sin(this.t * Math.PI);
  }
}

function sticker(seed: number): Container {
  const kinds: Friend[] = ['bunny', 'duck', 'mouse', 'bear', 'frog'];
  const c = swingPicture(kinds[Math.abs(seed) % kinds.length], 0.35);
  c.scale.set(0.8);
  c.y = 80;
  return c;
}

export const swingPals: GameModule = {
  id: 'swing-pals',
  name: 'Swing Pals',
  titleLine: 'game.swing-pals',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['cause-and-effect', 'patterns-of-motion', 'prediction', 'variables'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'One of you pushes; the other says "now!" when the friend comes back. On the rope levels, both guess the rope aloud before tapping.',
  coplayHintLap: 'Say "now!" when the friend swings back, and let {name} tap.',
  offScreen: {
    all: 'Tie a sock to a string and swing it short and long: count the swings together. At the playground, push in time and feel it go higher.',
    // Under 3: no string (a cord).
    lap: 'At the playground, push in time and feel it go higher.',
    toddler: 'At the playground, push in time and feel it go higher.',
  },
  touchDemo: true,
  upright: true,
  hubIcon: () => new SwingIcon(),
  sticker,
  create: lazyCreate('swing-pals', () => import('./game')),
};
