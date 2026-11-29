import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { shapeArt } from './art';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';

const picture = () => {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-8, -42, 10, 90, 4).fill(0x8f6142),
    new Graphics()
      .poly([2, -42, 46, -28, 2, -14])
      .fill(swatch.orange.fill)
      .stroke({ width: 4, color: swatch.orange.line }),
  );
  const s = shapeArt(1, 9, 0xffffff, swatch.orange.line);
  s.position.set(18, -28);
  c.addChild(s);
  return c;
};

export const game: GameModule = {
  id: 'market-days',
  name: 'Market Days',
  titleLine: 'market-days.title',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['constraint reasoning', 'planning'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint: 'Take turns: one gives a town its day, the other says whether any joined town clashes.',
  offScreen:
    'Draw six dots on a page, join the near ones with lines, and colour the dots with three pencils so no joined pair matches.',
  ownKeys: true,
  hubIcon: () => new WigglyIcon(picture()),
  touchDemo: true,
  upright: true,
  sticker: () => picture(),
  create: lazyCreate('market-days', () => import('./game')),
};
