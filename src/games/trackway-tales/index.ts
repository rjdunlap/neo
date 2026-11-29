import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, MOVEMENTS, planFor, stamp } from './logic';
import { lazyCreate } from '../lazy';
import { MUD, MUD_DARK, MUD_LINE, drawPad, drawWalker } from './common';

/* Icon and sticker ------------------------------------------------------------------------------- */

/** A zigzag of footprints in a strip of mud. */
function trackStrip(hop: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-110, -45, 220, 90, 18).fill(MUD).stroke({ width: 4, color: MUD_LINE });
  const marks = stamp(MOVEMENTS[hop ? 'hop' : 'walk'], 4);
  for (const m of marks) drawPad(g, -82 + m.col * 55, m.row === 0 ? -18 : 18, m.heading, MUD_DARK, 1, 0.6);
  c.addChild(g);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const strip = trackStrip(Math.abs(seed) % 2 === 1);
  strip.y = 40;
  const w = new Graphics();
  drawWalker(w, 1);
  w.scale.set(1.3);
  w.position.set(70, -10);
  w.rotation = 0.2;
  c.addChild(strip, w);
  return c;
}

export const trackwayTales: GameModule = {
  id: 'trackway-tales',
  name: 'Trackway Tales',
  titleLine: 'game.trackway-tales',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['evidence', 'inference', 'comparing', 'uncertainty'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint:
    'One of you replays and scrubs while the other chooses a card and taps Check, then swap. At the puddle, each say "can tell" or "can\'t tell" before Check.',
  offScreen:
    'On sand or snow, one of you walks or hops across while the other looks away; then the looker reads the marks and says how. Swap.',
  touchDemo: true,
  upright: true,
  hubIcon: () => new WigglyIcon(trackStrip(false)),
  sticker,
  create: lazyCreate('trackway-tales', () => import('./game')),
};
