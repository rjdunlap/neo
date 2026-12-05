import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { PAR_BUBBLE_W } from './layout';
import { lazyCreate } from '../lazy';
import { bunnyShape } from './common';
import { placePicture } from '../../art/place-objects';

function picture() {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-45, -45, 90, 90, 16).fill(swatch.green.light).stroke({ width: 4, color: ink }),
  );
  const b = bunnyShape(80, false);
  b.y = 8;
  c.addChild(b);
  return c;
}

export const game: GameModule = {
  id: 'bunny-patches',
  name: 'Bunny Patches',
  titleLine: 'game.bunny-patches',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: [
    'Ruling squares out: a bunny covers its row, column, patch and neighbours, so what is left shows where the next one goes',
  ],
  bands: ['prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  upright: true,
  demoNarration: (level) => (level === 5 ? 'bunny.meadow-demo' : undefined),
  captionBubbleWidth: (level) => (level === 5 ? PAR_BUBBLE_W : undefined),
  coplayHint: 'One of you names a patch by its colour or pattern and the other finds where its bunny can go.',
  offScreen:
    'Draw a four-by-four grid on paper and colour in four patches; place one counter in every row, column and patch with none touching.',
  music: STYLES.quiet,
  touchDemo: true,
  hubIcon: () => placePicture('bunny-patches'),
  sticker: (_seed) => picture(),
  create: lazyCreate('bunny-patches', () => import('./game')),
};
