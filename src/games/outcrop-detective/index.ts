import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { type Look, drawSection } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

function icon() {
  const g = new Graphics();
  const look: Look = {
    pattern: { A: 'dotted', B: 'striped', C: 'pebbled' },
    colour: { A: 0, B: 1, C: 2 },
    side: 'left',
  };
  drawSection(g, 110, 110, look, { layers: ['A', 'B', 'C'], dark: 2, sand: false, pulse: null });
  g.circle(36, -30, 16).fill({ color: swatch.white.fill, alpha: 0.6 }).stroke({ color: ink, width: 4 });
  g.moveTo(47, -19).lineTo(60, -6).stroke({ color: ink, width: 6, cap: 'round' });
  const c = new Container().addChild(g);
  g.position.set(0, -60);
  return c;
}

export const game: GameModule = {
  id: 'outcrop-detective',
  name: 'Outcrop Detective',
  titleLine: 'game.outcrop-detective',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: [
    'reading a cliff as a record of events',
    'ordering events by what lies lower and what cuts what',
    'telling missing evidence from contradicting evidence',
    'choosing the look that would decide',
  ],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.paint,
  hubIcon: () => lakePicture('outcrop-detective'),
  sticker: icon,
  upright: true,
  touchDemo: true,
  create: lazyCreate('outcrop-detective', () => import('./game')),
};
