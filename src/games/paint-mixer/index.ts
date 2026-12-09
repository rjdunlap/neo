import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { bucket as bucketArt, drop as dropArt, fillInside, jar as jarArt, pot as potArt } from './art';
import { LEVELS, countsOf, mix, planFor, rowOf, stickerSample } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const c = new Container();
  const b = bucketArt();
  fillInside(b.inside, mix({ red: 1, yellow: 2, blue: 0, white: 0 }));
  b.node.scale.set(0.5);
  b.node.position.set(0, -110);
  const r = potArt('red'),
    y = potArt('yellow');
  r.scale.set(0.5);
  y.scale.set(0.5);
  r.position.set(-92, 0);
  y.position.set(92, 0);
  c.addChild(b.node, r, y);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const s = stickerSample(seed);
  const counts = countsOf(rowOf(s));
  const color = mix(counts)!;
  c.addChild(tile(260, 260, 'white'));
  const b = bucketArt();
  fillInside(b.inside, color);
  b.node.scale.set(0.5);
  b.node.position.set(20, 0);
  const j = jarArt(color);
  j.scale.set(0.6);
  j.position.set(-80, -20);
  c.addChild(b.node, j);
  const row = rowOf(s);
  row.forEach((pot, i) => {
    const d = dropArt(pot);
    d.scale.set(0.9);
    d.position.set(-80 + (i - 1) * 34, 92);
    c.addChild(d);
  });
  return c;
}

export const paintMixer: GameModule = {
  id: 'paint-mixer',
  name: 'Paint Mixer',
  titleLine: 'game.paint-mixer',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['counting', 'comparing', 'number-sense', 'operations'],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  // Level 2 brings twice as much (the row again) and level 3 filling to a line by a "for every" rule (docs/definitions/pet-lessons.md).
  lessons: [2, 3],
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  coplayHint:
    'Take turns: one of you reads the sample\'s row aloud ("one red, two yellow") while the other pours; swap after each bucket.',
  offScreen:
    'Mix a drink or a paint colour together, then ask: if we made twice as much, what would we need of each?',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('paint-mixer', () => import('./game')),
  touchDemo: true,
};
