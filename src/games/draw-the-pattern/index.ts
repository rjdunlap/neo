import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, stickerKind, stickerPath } from './logic';
import { lazyCreate } from '../lazy';
import { CRAYONS, Crayon } from './common';

function icon(): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-130, -190, 260, 130, 12)
    .fill(swatch.yellow.light)
    .stroke({ width: 5, color: swatch.yellow.line });
  g.moveTo(-110, -125);
  for (let i = 1; i <= 6; i++) g.lineTo(-110 + i * 36, i % 2 ? -160 : -95);
  g.stroke({ width: 10, color: swatch.purple.fill, cap: 'round', join: 'round' });
  const cr = new Crayon('red');
  cr.position.set(106, -95);
  cr.rotation = -2.3;
  cr.scale.set(0.9);
  c.addChild(g, cr);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const kind = stickerKind(seed),
    color = swatch[CRAYONS[Math.floor(Math.abs(seed)) % CRAYONS.length]];
  const pts = stickerPath(kind);
  const g = new Graphics()
    .roundRect(-115, -60, 230, 120, 14)
    .fill(swatch.yellow.light)
    .stroke({ width: 5, color: swatch.yellow.line });
  g.moveTo(-100 + pts[0][0] * 200, -50 + pts[0][1] * 100);
  for (const p of pts.slice(1)) g.lineTo(-100 + p[0] * 200, -50 + p[1] * 100);
  g.stroke({ width: 10, color: color.fill, cap: 'round', join: 'round' });
  c.addChild(tile(260, 260, 'white'), g);
  return c;
}

export const drawThePattern: GameModule = {
  id: 'draw-the-pattern',
  name: 'Draw the Pattern',
  titleLine: 'game.draw-the-pattern',
  region: 'treehouse',
  challenge: 'hands',
  skills: ['fine-motor', 'writing', 'patterns'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [10],
  describeLevel: (l) => planFor(l).name,
  music: STYLES.paint,
  coplayHint: 'Draw the first part of a line with your finger and let {name} carry it on, then swap.',
  offScreen:
    'On a long strip of paper, draw big zigzags, waves and loops together with fat crayons, or with a finger in sand.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('draw-the-pattern', () => import('./game')),
  touchDemo: true,
};
