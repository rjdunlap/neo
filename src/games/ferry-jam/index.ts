import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { HULLS, boatArt } from './common';

class FerryIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const panel = new Graphics()
      .roundRect(-100, -210, 200, 200, 22)
      .fill(swatch.blue.light)
      .stroke({ width: 6, color: wood.line });
    c.addChild(panel);
    const ferry = boatArt(2, true, 'red');
    ferry.scale.set(0.6);
    ferry.position.set(-84, -132);
    const small = boatArt(2, false, 'green');
    small.scale.set(0.6);
    small.position.set(-6, -190);
    small.rotation = 0;
    const tall = boatArt(3, false, 'orange');
    tall.scale.set(0.6);
    tall.rotation = Math.PI / 2;
    tall.position.set(70, -188);
    const wide = boatArt(2, false, 'purple');
    wide.scale.set(0.6);
    wide.position.set(-90, -70);
    c.addChild(ferry, small, tall, wide);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.blue.light).stroke({ width: 6, color: swatch.blue.line }),
  );
  const ferry = rng.chance(0.5);
  const hull = rng.pick(HULLS);
  const boat = boatArt(2, ferry, ferry ? 'red' : hull);
  boat.scale.set(0.8);
  boat.position.set(-80, -42);
  c.addChild(boat);
  c.addChild(new Graphics().roundRect(-62, 38, 124, 10, 5).fill({ color: swatch.white.fill, alpha: 0.8 }));
  return c;
}

export const ferryJam: GameModule = {
  id: 'ferry-jam',
  liveController: true,
  name: 'Ferry Jam',
  titleLine: 'game.ferry-jam',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['planning', 'spatial-reasoning', 'problem-solving', 'sequencing'],
  bands: ['prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9, 10],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'Share the boats: one of you slides the ones lying sideways, the other the ones standing up. Talk about which has to go first.',
  offScreen:
    'Slide small boxes or toy cars on a tray with a few gaps so one of them can slide out of a notch in the edge.',
  hubIcon: () => new FerryIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('ferry-jam', () => import('./game')),
};
