import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { jobArt } from '../tide-line/art';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { lakePicture } from '../../art/place-objects/lantern-lake';

function icon() {
  const g = new Graphics()
    .roundRect(-52, -49, 104, 98, 18)
    .fill(cream)
    .stroke({ color: swatch.teal.line, width: 4 })
    .roundRect(-31, -33, 62, 8, 4)
    .fill(swatch.teal.fill);
  for (const y of [-12, 3, 18]) g.roundRect(-31, y, 34, 4, 2).fill(swatch.teal.line);
  jobArt(g, 'boat', 20, 22, 0.61);
  return new Container().addChild(g);
}

export const game: GameModule = {
  id: 'tide-tables',
  name: 'Tide Tables',
  titleLine: 'game.tide-tables',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['reading a table', 'comparing measurements', 'planning with constraints'],
  bands: ['grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  hubIcon: () => lakePicture('tide-tables'),
  sticker: icon,
  upright: true,
  touchDemo: true,
  coplayHint:
    'One person reads the tide height and suggests a time. The other places the job. Trade roles after a round.',
  offScreen:
    'Write four times on paper and fit three household jobs into the day. Make one job come after another.',
  create: lazyCreate('tide-tables', () => import('./game')),
};
