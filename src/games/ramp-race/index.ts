import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { carArt } from './common';

class RampIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .poly([-110, -20, 30, -20, -110, -140])
        .fill(wood.light)
        .stroke({ width: 5, color: wood.line, join: 'round' })
        .roundRect(30, -20, 90, 16, 6)
        .fill(0xbfe6fb),
    );
    const car = carArt(swatch.blue.fill);
    car.position.set(70, -20);
    c.addChild(car);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .poly([-90, 60, 40, 60, -90, -60])
      .fill(wood.light)
      .stroke({ width: 6, color: wood.line, join: 'round' }),
  );
  const car = carArt(rng.pick([swatch.blue.fill, swatch.orange.fill, swatch.pink.fill]));
  car.scale.set(1.4);
  car.position.set(80, 60);
  c.addChild(car);
  return c;
}

export const rampRace: GameModule = {
  id: 'ramp-race',
  name: 'Ramp Race',
  titleLine: 'game.ramp-race',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'fair-tests', 'predicting', 'measuring'],
  bands: ['prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Guess together before each roll: how far will the car go, and why?',
  offScreen:
    'Roll a toy car down a book propped up at different heights. Does a carpet or the kitchen floor let it roll farther?',
  hubIcon: () => new RampIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('ramp-race', () => import('./game')),
};
