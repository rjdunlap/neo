import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { logArt } from './common';
import { placePicture } from '../../art/place-objects';

function iconArt(seed = 0) {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-105, -195, 210, 180, 24)
      .fill(swatch.teal.light)
      .stroke({ width: 4, color: swatch.teal.line }),
  );
  const log = logArt(148, 70, false);
  log.position.set(-10, -125);
  log.rotation = ((seed % 3) - 1) * 0.08;
  c.addChild(log);
  c.addChild(new Graphics().circle(60, -50, 24).fill(ink).stroke({ width: 5, color: swatch.yellow.fill }));
  return c;
}
export const logRoll: GameModule = {
  id: 'log-roll',
  name: 'Log Roll',
  titleLine: 'game.log-roll',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-reasoning', 'planning', 'mental-rotation'],
  bands: ['grownup'],
  upright: true,
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint: 'Predict which stones the log will cover before each roll. Take turns planning and tipping.',
  offScreen: 'Tip a small rectangular box across a paper grid. Mark a space where it should finish standing.',
  hubIcon: () => placePicture('log-roll'),
  sticker: (seed) => {
    const c = iconArt(seed);
    c.pivot.set(0, -100);
    c.scale.set(0.65);
    return c;
  },
  create: lazyCreate('log-roll', () => import('./game')),
};
