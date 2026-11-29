import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { snowball } from './common';

function sticker(seed: number) {
  const c = new Container(),
    rng = new Rng(seed);
  const value = rng.pick([16, 32, 64]);
  c.addChild(snowball(value, 68));
  const sparkles = new Graphics();
  for (let i = 0; i < 7; i++) {
    const angle = rng.range(0, Math.PI * 2),
      r = rng.range(80, 100),
      x = Math.cos(angle) * r,
      y = Math.sin(angle) * r;
    sparkles
      .moveTo(x - 5, y)
      .lineTo(x + 5, y)
      .moveTo(x, y - 5)
      .lineTo(x, y + 5)
      .stroke({ width: 3, color: swatch.blue.line });
  }
  c.addChild(sparkles);
  return c;
}
export const snowballMerge: GameModule = {
  id: 'snowball-merge',
  name: 'Snowball Merge',
  titleLine: 'game.snowball-merge',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-planning', 'doubling', 'revision'],
  bands: ['grownup'],
  upright: true,
  inputs: ['touch'],
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint: 'Predict which pair will join before pressing an arrow. Compare two possible slide orders.',
  offScreen:
    'Put numbered counters in a three-by-three grid (four-by-four for a longer plan). Slide a row toward an edge and replace equal neighbours with their doubled number.',
  hubIcon: () => {
    const c = sticker(143);
    c.y = -90;
    return new WigglyIcon(c);
  },
  sticker,
  create: lazyCreate('snowball-merge', () => import('./game')),
};
