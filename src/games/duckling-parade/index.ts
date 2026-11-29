import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import type { ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WATER, WATER_EDGE } from './common';

/** Mama and two ducklings waddling in place on the place map. */
class ParadeIcon extends WigglyIcon {
  private readonly ducks: Critter[] = [];
  private t = 0;

  constructor() {
    const c = new Container();
    super(c);
    const mama = new Critter({ ...CRITTERS.duck, color: 'white' });
    mama.scale.set(0.55);
    mama.x = 50;
    const kids = (['yellow', 'blue'] as ColorName[]).map((color, i) => {
      const d = new Critter({ ...CRITTERS.duck, color });
      d.scale.set(0.26);
      d.x = -30 - i * 62;
      return d;
    });
    this.ducks.push(mama, ...kids);
    c.addChild(...kids.reverse(), mama);
  }

  update(dt: number) {
    super.update(dt);
    this.t += dt;
    this.ducks.forEach((d, i) => {
      d.update(dt);
      d.rotation = 0.1 * Math.sin(this.t * 6 + i);
    });
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const water = new Graphics().ellipse(0, 10, 120, 34).fill(WATER).stroke({ width: 6, color: WATER_EDGE });
  c.addChild(water);
  const mama = new Critter({ ...CRITTERS.duck, color: 'white' });
  mama.alive = false;
  mama.scale.set(0.42);
  mama.position.set(50, 20);
  const colors = rng.shuffle(['yellow', 'blue', 'pink', 'purple'] as ColorName[]).slice(0, 3);
  colors.forEach((color, i) => {
    const d = new Critter({ ...CRITTERS.duck, color });
    d.alive = false;
    d.scale.set(0.2);
    d.position.set(-10 - i * 40, 22);
    c.addChild(d);
  });
  c.addChild(mama);
  return c;
}

export const ducklingParade: GameModule = {
  id: 'duckling-parade',
  name: 'Duckling Parade',
  titleLine: 'game.duckling-parade',
  region: 'barnyard',
  challenge: 'hands',
  skills: ['motor-planning', 'counting', 'colors', 'patterns'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.hub,
  coplayHint: 'Count the ducklings out loud as they line up behind Mama Duck.',
  offScreen: 'Play follow-the-leader around the room, then count everyone in the line.',
  touchDemo: true,
  hubIcon: () => new ParadeIcon(),
  sticker,
  create: lazyCreate('duckling-parade', () => import('./game')),
};
