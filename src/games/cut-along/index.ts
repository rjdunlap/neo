import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, OUTLINES, planFor, stickerShape } from './logic';
import { lazyCreate } from '../lazy';
import { PAPERS, Scissors } from './common';

function icon(): Container {
  const c = new Container();
  const g = new Graphics()
    .rect(-110, -200, 220, 150)
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.yellow.line });
  for (let x = -100; x < 100; x += 26) g.moveTo(x, -125).lineTo(x + 14, -125);
  g.stroke({ width: 7, color: ink, alpha: 0.7, cap: 'round' });
  const sc = new Scissors();
  sc.opening = 0.8;
  sc.scale.set(1.1);
  sc.position.set(-40, -125);
  c.addChild(g, sc);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const shape = stickerShape(seed),
    color = swatch[PAPERS[Math.floor(Math.abs(seed)) % PAPERS.length]];
  const pts = OUTLINES[shape].loop.flatMap(([x, y]) => [x * 95, y * 95]);
  c.addChild(
    tile(260, 260, 'white'),
    new Graphics().poly(pts).fill(color.fill).stroke({ width: 6, color: color.line, join: 'round' }),
  );
  return c;
}

export const cutAlong: GameModule = {
  id: 'cut-along',
  name: 'Cut Along',
  titleLine: 'game.cut-along',
  region: 'treehouse',
  challenge: 'hands',
  skills: ['fine-motor', 'shapes', 'spatial-reasoning'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  coplayHint: 'Name the place in the picture the next piece is for, and let {name} cut it out.',
  offScreen:
    'With child-safe scissors and a grown-up beside her, snip a fringe along a paper strip, then cut along a fat straight line.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('cut-along', () => import('./game')),
  touchDemo: true,
  upright: true,
};
