import { rangeFor } from '../../progress/difficulty';
import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { stampArt } from './art';
import { LEVELS, planFor, stickerStamp } from './logic';
import { lazyCreate } from '../lazy';

export const stampStudio: GameModule = {
  id: 'stamp-studio',
  name: 'Stamp Studio',
  titleLine: 'game.stamp-studio',
  region: 'treehouse',
  challenge: 'space',
  skills: ['composition', 'creative-expression', 'spatial-reasoning'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [7, 8, 9, 10, 11],
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  touchDemo: true,
  coplayHint: 'Let {name} choose where the picture goes. Any picture is a finished picture.',
  offScreen: 'Stamp with a sponge or potato on scrap paper, then tell a story about the picture.',
  hubIcon: () => {
    const c = new Container();
    c.addChild(
      new Graphics()
        .roundRect(-90, -140, 180, 140, 15)
        .fill(cream)
        .stroke({ width: 7, color: swatch.brown.line }),
    );
    const a = stampArt('flower', 'pink');
    a.y = -70;
    c.addChild(a);
    return new WigglyIcon(c);
  },
  sticker: (seed) => {
    const { kind, color } = stickerStamp(seed);
    return stampArt(kind, color, 70);
  },
  create: lazyCreate('stamp-studio', () => import('./game')),
};
