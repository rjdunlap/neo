import { Container, Graphics } from 'pixi.js';
import { cream, wood } from '../../art/palette';
import { silenced, STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { listenButtonArt, lookButtonArt, parcelArt, toyArt } from './art';
import { LEVELS, planFor, TOY_IDS } from './logic';
import { lazyCreate } from '../lazy';

class SenseIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(parcelArt());
    const eye = lookButtonArt();
    eye.scale.set(0.5);
    eye.position.set(-70, 20);
    const ear = listenButtonArt();
    ear.scale.set(0.5);
    ear.position.set(70, 20);
    c.scale.set(0.8);
    c.addChild(eye, ear);
    super(c);
  }
}

/** A seeded toy on a museum label. */
function sticker(seed: number): Container {
  const id = new Rng(seed).shuffle([...TOY_IDS])[0];
  const c = new Container();
  const label2 = new Graphics()
    .roundRect(-90, 20, 180, 56, 14)
    .fill(cream)
    .stroke({ width: 4, color: wood.line });
  const toy = toyArt(id, 150);
  toy.y = -20;
  c.addChild(label2, toy);
  return c;
}

export const senseDetective: GameModule = {
  id: 'sense-detective',
  name: 'Sense Detective',
  titleLine: 'game.sense-detective',
  upright: true,
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['observation', 'evidence', 'senses', 'comparing'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: silenced(STYLES.quiet),
  coplayHint:
    'Ask what could it be so far? before she presses the tick, or take the Look button while she takes Listen. With three toys, ask which toys could it still be, or hold up fingers for how many still fit.',
  offScreen: 'Put a toy in a bag and let her guess it by shaking, then by peeking.',
  hubIcon: () => new SenseIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('sense-detective', () => import('./game')),
};
