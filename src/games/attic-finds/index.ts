import { Container, Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type ObjectId } from './logic';
import { lazyCreate } from '../lazy';
import { RISE, REST, TURN_TIME, type ObjectParts, buildObject } from './common';

/* Icon and sticker ------------------------------------------------------------------------------ */

class AtticIcon extends WigglyIcon {
  private readonly parts: ObjectParts;
  private t = 0;
  constructor() {
    const c = new Container();
    super(c);
    this.parts = buildObject('bird-box', 'front');
    this.parts.root.scale.set(0.62);
    this.parts.root.y = -0.62 * 145;
    c.addChild(this.parts.root);
  }
  update(dt: number) {
    super.update(dt);
    this.t += dt;
    const k = (this.t % 3) / TURN_TIME;
    if (k < 1) {
      this.parts.crank.rotation = 2 * Math.PI * k;
      this.parts.mover.y = REST['bird-box'] - RISE['bird-box'] * Math.sin(Math.PI * k);
    }
  }
}

function sticker(seed: number): Container {
  const c = new Container();
  const id: ObjectId = Math.abs(seed) % 2 === 0 ? 'bird-box' : 'fish-churn';
  c.addChild(
    new Graphics().roundRect(-130, 70, 260, 20, 6).fill(wood.fill).stroke({ width: 4, color: wood.line }),
  );
  const p = buildObject(id, 'front');
  p.mover.y = REST[id] - RISE[id];
  p.root.scale.set(0.45);
  p.root.y = 70 - 0.45 * 160;
  c.addChild(p.root);
  return c;
}

export const atticFinds: GameModule = {
  id: 'attic-finds',
  name: 'Attic Finds',
  titleLine: 'game.attic-finds',
  region: 'story-grove',
  challenge: 'noticing',
  skills: ['observation', 'cause-and-effect', 'evidence', 'prediction', 'comparing'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  entryLevels: [3, 4],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'Take turns: one tries a thing while the other watches what happens. Before Check, both say which ones you would pick. In the casebook, one reads a paper aloud and the other says which card it could show, before anyone taps Check.',
  coplayHintLap:
    'Try a thing and watch what happens with {name}. Before Check, point together at the ones you would pick.',
  offScreen:
    'With a grown-up, look at one ordinary thing at home that has a handle or a lid, and say what it is for. "I don\'t know" is a fine answer.',
  touchDemo: true,
  hubIcon: () => new AtticIcon(),
  sticker,
  create: lazyCreate('attic-finds', () => import('./game')),
};
