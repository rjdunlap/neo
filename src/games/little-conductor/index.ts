import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS, FIRST_CAST } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { musicNote } from '../../art/shapes';
import { silenced, STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { line, paceArt, VOICES, prop } from './common';

class ConductorIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics()
      .rect(-100, -190, 14, 120)
      .fill(wood.fill)
      .stroke(line(wood.line, 4))
      .rect(86, -190, 14, 120)
      .fill(wood.fill)
      .stroke(line(wood.line, 4))
      .poly([-120, -180, 0, -230, 120, -180])
      .fill(swatch.red.fill)
      .stroke(line(swatch.red.line, 5))
      .roundRect(-115, -80, 230, 30, 10)
      .fill(wood.light)
      .stroke(line(wood.line, 5));
    c.addChild(g);
    const note = musicNote(new Graphics(), 46, ink);
    note.position.set(0, -140);
    c.addChild(note);
    const turtle = paceArt('turtle');
    turtle.scale.set(0.42);
    turtle.position.set(-56, -24);
    const rabbit = paceArt('rabbit');
    rabbit.scale.set(0.42);
    rabbit.position.set(56, -24);
    c.addChild(turtle, rabbit);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const names = FIRST_CAST.filter((n) => n !== 'bear' && n !== 'pip');
  const friend = new Critter(CRITTERS[rng.pick(names)]);
  friend.scale.set(0.5);
  friend.position.set(-20, 70);
  const held = prop(rng.pick(VOICES));
  held.scale.set(0.7);
  held.position.set(-20, 40);
  const pace = paceArt(rng.chance(0.5) ? 'turtle' : 'rabbit');
  pace.scale.set(0.42);
  pace.position.set(70, 50);
  c.addChild(friend, held, pace);
  return c;
}

export const littleConductor: GameModule = {
  id: 'little-conductor',
  name: 'Little Conductor',
  titleLine: 'game.little-conductor',
  region: 'music-mountain',
  upright: true,
  challenge: 'music',
  skills: ['listening', 'tempo', 'cause and effect', 'following a picture'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  // The band is the music; the island's loop stays silent so it never competes.
  music: silenced(STYLES.jelly),
  coplayHint:
    'One of you is the conductor and the other asks for "slow" or "fast"; then swap. With the sign, the grown-up can be the listener and say what it shows.',
  offScreen:
    'Hum a family song together: one of you holds up a hand for turtle or rabbit, and the other hums it slow or fast. Then swap.',
  hubIcon: () => new ConductorIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('little-conductor', () => import('./game')),
};
