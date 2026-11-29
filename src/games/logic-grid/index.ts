import { Container, Graphics } from 'pixi.js';
import type { CritterName } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { pieArt, friendArt } from './common';

/** A 2 by 3 grid of checks and crosses with a pie at the corner. */
function miniGrid(): Container {
  const c = new Container();
  const g = new Graphics();
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 3; col++) {
      const x = -96 + col * 68,
        y = -96 + r * 68;
      g.roundRect(x, y, 60, 60, 10)
        .fill(r === 0 && col === 0 ? 0xfffbe6 : 0xffffff)
        .stroke({ width: 4, color: swatch.purple.line });
      if (r === 0 || col === 0) continue;
      if ((r + col) % 3 === 0) g.circle(x + 30, y + 30, 16).fill(swatch.green.fill);
      else
        g.moveTo(x + 18, y + 18)
          .lineTo(x + 42, y + 42)
          .moveTo(x + 42, y + 18)
          .lineTo(x + 18, y + 42)
          .stroke({ width: 7, color: swatch.red.line, cap: 'round' });
    }
  }
  c.addChild(g);
  const pie = pieArt();
  pie.scale.set(0.6);
  pie.position.set(-66, -62);
  c.addChild(pie);
  return c;
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-80, -80, 160, 160, 24)
      .fill(0xffffff)
      .stroke({ width: 7, color: swatch.purple.line }),
  );
  const f = friendArt(rng.pick<CritterName>(['cat', 'duck', 'bear', 'dog', 'bunny', 'pig']), 0.48);
  f.alive = false;
  f.position.set(-10, 72);
  const pie = pieArt();
  pie.scale.set(0.7);
  pie.position.set(42, 40);
  c.addChild(f, pie);
  return c;
}

export const logicGrid: GameModule = {
  id: 'logic-grid',
  upright: true,
  name: 'Mystery Grid',
  titleLine: 'game.logic-grid',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['deduction', 'reasoning', 'using-evidence'],
  bands: ['preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint: 'Read a clue aloud together while {name} marks the grid, and ask why a square is a no.',
  offScreen: 'Hide a toy and give one clue at a time until someone finds it.',
  hubIcon: () => new WigglyIcon(miniGrid()),
  sticker,
  create: lazyCreate('logic-grid', () => import('./game')),
};
