import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { marbleArt, balloonArt, rampLine } from './common';

function picture(seed = 3): Container {
  const rng = new Rng(seed);
  const color = rng.pick<ColorName>(['red', 'blue', 'purple', 'orange']);
  const c = new Container();
  const g = new Graphics();
  rampLine(
    g,
    [
      { x: -70, y: 10 },
      { x: 40, y: 50 },
    ],
    'green',
  );
  rampLine(
    g,
    [
      { x: -70, y: -10 },
      { x: -20, y: -4 },
    ],
    'blue',
  );
  const m = marbleArt(color);
  m.scale.set(0.9);
  m.position.set(-62, -34);
  const b = balloonArt();
  b.scale.set(0.55);
  b.position.set(70, -10);
  c.addChild(g, m, b);
  c.addChild(new Graphics().roundRect(-90, 78, 180, 14, 7).fill(swatch.green.fill));
  c.scale.set(1);
  return c;
}

export const game: GameModule = {
  id: 'draw-a-ramp',
  name: 'Draw a Ramp',
  titleLine: 'game.draw-a-ramp',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['cause-and-effect', 'prediction', 'planning', 'revision'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  upright: true,
  touchDemo: true,
  coplayHint: 'Trace your finger through the air first to guess where the marble will roll before drawing.',
  offScreen:
    'Prop a cardboard tube or cereal box lid against books and roll a small ball into a paper cup. Try steeper and gentler slopes.',
  hubIcon: () => new WigglyIcon(picture()),
  sticker: (seed) => picture(seed),
  create: lazyCreate('draw-a-ramp', () => import('./game')),
};
