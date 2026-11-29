import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Picture } from './logic';
import { lazyCreate } from '../lazy';
import { MUD, MUD_LINE, SEA, ROCK, drawPicture, wavy } from './common';

/* Icon and sticker ------------------------------------------------------------------------------- */

/** Two striped cliffs, one with a wavy bite out of it. */
function cliffPair(p: Picture): Container {
  const c = new Container();
  const g = new Graphics();
  const h = 34;
  const colsA: (Picture | null)[] = [p, null, 'fan', null];
  colsA.forEach((pic, i) =>
    g
      .rect(-95, -h * (i + 1), 80, h)
      .fill(pic ? ROCK[pic] : MUD)
      .stroke({ width: 3, color: MUD_LINE }),
  );
  [0, 2, 3].forEach((i) =>
    g
      .rect(15, -h * (i + 1), 80, h)
      .fill(i === 0 ? ROCK[p] : i === 3 ? MUD : ROCK.fan)
      .stroke({ width: 3, color: MUD_LINE }),
  );
  g.rect(15, -h * 2, 80, h).fill({ color: SEA, alpha: 0.6 });
  wavy(g, 15, 95, -h * 2 + 2, 4, 0x3d6f8f, 4);
  wavy(g, 15, 95, -h, 4, 0x3d6f8f, 4);
  g.moveTo(-15, -h / 2)
    .lineTo(15, -h / 2)
    .stroke({ width: 5, color: swatch.green.line, cap: 'round' });
  drawPicture(g, p, -55, -h / 2, 0.42);
  drawPicture(g, p, 55, -h / 2, 0.42);
  c.addChild(g);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const p = (['curl', 'fan', 'ribbon', 'dot'] as const)[Math.abs(seed) % 4];
  const art = cliffPair(p === 'fan' ? 'dot' : p);
  art.scale.set(1.1);
  art.y = 70;
  c.addChild(
    new Graphics().roundRect(-130, 70, 260, 20, 8).fill(0xf6e3b4).stroke({ width: 4, color: wood.line }),
    art,
  );
  return c;
}

export const lostLayers: GameModule = {
  id: 'lost-layers',
  name: 'Lost Layers',
  titleLine: 'game.lost-layers',
  region: 'tinker-lab',
  upright: true,
  challenge: 'logic',
  skills: ['evidence', 'relative order', 'uncertainty', 'reasoning'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint:
    'One of you slides a piece while the other says "fits" or "doesn\'t" before It fits, then swap. At the look, each say which look you would choose before either drags one.',
  offScreen:
    'Draw two paper cliffs with the same three pictures, cut one and cover a strip of it, then ask what the covered cliff can still show.',
  touchDemo: true,
  hubIcon: () => new WigglyIcon(cliffPair('curl')),
  sticker,
  create: lazyCreate('lost-layers', () => import('./game')),
};
