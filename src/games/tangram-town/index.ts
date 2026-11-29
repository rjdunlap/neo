import { rangeFor } from '../../progress/difficulty';
import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { ENTRY_LEVELS, LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { shape } from './common';

export const tangramTown: GameModule = {
  id: 'tangram-town',
  name: 'Tangram Town',
  titleLine: 'game.tangram-town',
  region: 'rainbow-meadow',
  challenge: 'space',
  skills: ['shape-composition', 'rotation', 'spatial-reasoning'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  touchDemo: true,
  upright: true,
  coplayHint: 'Move the big shapes together. Let {name} try turning a roof before helping.',
  offScreen: 'Cut a paper square diagonally. Turn the two triangles into different pictures.',
  hubIcon: () => {
    const c = new Container(),
      a = shape('square', 'teal'),
      b = shape('roof', 'pink');
    a.scale.set(0.6);
    a.y = -42;
    b.scale.set(0.6);
    b.y = -120;
    c.addChild(a, b);
    return new WigglyIcon(c);
  },
  sticker: (seed) => {
    const g = shape(new Rng(seed).pick(['square', 'roof', 'triangle'] as const), 'purple');
    g.scale.set(0.8);
    return g;
  },
  create: lazyCreate('tangram-town', () => import('./game')),
};
