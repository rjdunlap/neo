import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { levelName, LEVELS } from './logic';

/** A long line with a bracketed piece and that piece opened wide beneath it: the zoom. */
function zoomArt(seed = 0): Container {
  const c = new Container();
  const g = new Graphics();
  const lit = [swatch.yellow, swatch.teal, swatch.pink][Math.abs(seed) % 3];
  // The whole line, its marks, and the opened piece at its young end.
  g.moveTo(-110, -90).lineTo(110, -90).stroke({ width: 7, color: wood.line, cap: 'round' });
  for (const x of [-110, -61, -12, 37, 86]) g.moveTo(x, -102).lineTo(x, -78);
  g.stroke({ width: 3, color: wood.line });
  g.roundRect(64, -104, 46, 28, 6).stroke({ width: 5, color: lit.line });
  // Faint lines down to the opened view.
  g.moveTo(64, -76)
    .lineTo(-110, -30)
    .moveTo(110, -76)
    .lineTo(110, -30)
    .stroke({ width: 3, color: lit.line, alpha: 0.6 });
  g.moveTo(-110, -20).lineTo(110, -20).stroke({ width: 9, color: wood.line, cap: 'round' });
  for (let i = 0; i <= 5; i++) g.moveTo(-110 + i * 44, -36).lineTo(-110 + i * 44, -4);
  g.stroke({ width: 3, color: wood.line });
  // A dated card on its string.
  g.moveTo(40, -20).lineTo(40, 8).stroke({ width: 3, color: wood.line });
  g.roundRect(10, 8, 60, 60, 8).fill(swatch.white.fill).stroke({ width: 4, color: lit.line });
  g.circle(40, 38, 14).fill(lit.fill).stroke({ width: 3, color: lit.line });
  c.addChild(g);
  c.y = -70;
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const art = zoomArt(seed);
  art.scale.set(1.05);
  art.y = 60;
  c.addChild(art);
  return c;
}

export const timeZoom: GameModule = {
  id: 'time-zoom',
  name: 'Time Zoom',
  titleLine: 'timezoom.title',
  region: 'tinker-lab',
  upright: true,
  challenge: 'numbers',
  skills: ['scale', 'comparison', 'science'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => levelName(level),
  music: STYLES.quiet,
  coplayHint:
    'Before Zoom in, each say which piece you think holds the dates and why, then see who was right. A billion is a thousand millions.',
  offScreen:
    "Lay a long string across the floor as all of Earth's story and pin a paper card near the very end for the dinosaurs. Then cut that last bit off and lay it out long to see the dinosaurs spread out.",
  touchDemo: true,
  hubIcon: () => new WigglyIcon(zoomArt()),
  sticker,
  create: lazyCreate('time-zoom', () => import('./game')),
};
