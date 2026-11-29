import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { drawSketch } from './art';
import { LEVELS, LOOKS, NAMES, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { stampMark } from './common';

/** The hub icon: an open guide with a branching line ending at a small creature. */
function icon(): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-92, -190, 88, 120, 10).fill(cream).stroke({ width: 5, color: wood.line });
  g.roundRect(4, -190, 88, 120, 10).fill(cream).stroke({ width: 5, color: wood.line });
  g.moveTo(-70, -170).lineTo(-48, -150).lineTo(-70, -130).stroke({ width: 5, color: ink, cap: 'round' });
  g.moveTo(-48, -150).lineTo(-20, -150).stroke({ width: 5, color: ink, cap: 'round' });
  g.circle(-70, -170, 6).fill(swatch.teal.fill);
  g.circle(-70, -130, 6).fill(swatch.teal.fill);
  drawSketch(g, LOOKS[1 * 27 + 1 * 9 + 0 * 3 + 0], [], 0, 48, -130, 0.3, true);
  c.addChild(g);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const g = new Graphics();
  const look = LOOKS[(seed * 7 + 13) % 81];
  drawSketch(g, look, [], seed % NAMES.length, -8, 0, 0.85, true);
  stampMark(g, 82, -82, 30);
  c.addChild(g);
  return c;
}

export const game: GameModule = {
  id: 'key-it-out',
  name: 'Key It Out',
  titleLine: 'game.key-it-out',
  region: 'story-grove',
  challenge: 'logic',
  skills: ['following a key', 'reading a reference page', 'ruling things out'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'One of you describes the chosen sketch aloud; the other reads the key and asks its questions. Swap after a stamping.',
  offScreen:
    'Write a yes-or-no key for five spoons, buttons or leaves, hand it to someone with one of the five, and see whether your questions bring them to it.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  upright: true,
  touchDemo: true,
  create: lazyCreate('key-it-out', () => import('./game')),
};
