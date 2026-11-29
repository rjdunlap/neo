import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { ENTRY_LEVELS, LEVELS, planFor, stickerDigit } from './logic';
import { lazyCreate } from '../lazy';
import { numeralArt } from './common';

function icon(): Container {
  const c = new Container();
  const three = numeralArt(3, 120, swatch.purple.fill);
  three.position.set(-60, -170);
  c.addChild(
    three,
    new Graphics()
      .circle(62, -150, 18)
      .fill(swatch.yellow.fill)
      .ellipse(44, -164, 14, 9)
      .ellipse(80, -164, 14, 9)
      .fill(swatch.teal.light),
  );
  return c;
}

function sticker(seed: number): Container {
  const c = new Container(),
    d = stickerDigit(seed);
  const board = tile(260, 260, 'yellow');
  const digit = numeralArt(d, 120, swatch.purple.fill);
  digit.position.set(-60, -85);
  c.addChild(board, digit);
  return c;
}

export const numberTrails: GameModule = {
  id: 'number-trails',
  name: 'Number Trails',
  titleLine: 'game.number-trails',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['numerals', 'counting', 'fine-motor', 'writing'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  upright: true,
  entryLevels: ENTRY_LEVELS,
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  coplayHint:
    'Say each number aloud with {name} as the things appear, and trace the same numeral in the air together.',
  offScreen:
    'Draw big numerals in sand, flour or on a foggy window, then line up that many pebbles beside each one.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('number-trails', () => import('./game')),
  touchDemo: true,
};
