import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';

// The listing the island needs at boot; the round itself is in game.ts.
// Replace with prepared art or Graphics using the shared palette.
function picture() {
  return new Container().addChild(new Graphics().circle(0, 0, 45).fill(swatch.teal.fill));
}

export const game: GameModule = {
  id: 'sample-safari',
  name: 'Sample Safari',
  titleLine: 'game.sample-safari',
  region: 'rainbow-meadow',
  challenge: 'logic',
  skills: ['TODO: the learning purpose'],
  bands: ['school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  // Add touchDemo: true only after autotouch finishes every supported level.
  hubIcon: () => new WigglyIcon(picture()),
  sticker: (_seed) => picture(),
  create: lazyCreate('sample-safari', () => import('./game')),
};
