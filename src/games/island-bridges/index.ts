import { Container, Graphics } from 'pixi.js';
import { ink, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { SEA, SEA_LINE, SAND, SAND_LINE } from './common';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** A little sea: three islands joined by planks. */
function miniSea(cell: number): Container {
  const c = new Container();
  const w = 4 * cell;
  c.addChild(
    new Graphics()
      .roundRect(-w / 2 - 10, -w / 2 - 10, w + 20, w + 20, 18)
      .fill(SEA)
      .stroke({ width: 5, color: SEA_LINE }),
  );
  const spots: [number, number, number][] = [
    [0, 0, 3],
    [3, 0, 2],
    [0, 3, 2],
    [3, 3, 3],
  ];
  const at = (r: number, k: number) => ({ x: -w / 2 + cell / 2 + k * cell, y: -w / 2 + cell / 2 + r * cell });
  const g = new Graphics();
  const line = (a: { x: number; y: number }, b: { x: number; y: number }, off: number, horizontal: boolean) =>
    g
      .moveTo(a.x + (horizontal ? 0 : off), a.y + (horizontal ? off : 0))
      .lineTo(b.x + (horizontal ? 0 : off), b.y + (horizontal ? off : 0))
      .stroke({ width: cell * 0.12, color: wood.line });
  line(at(0, 0), at(0, 3), -cell * 0.1, true);
  line(at(0, 0), at(0, 3), cell * 0.1, true);
  line(at(0, 0), at(3, 0), 0, false);
  line(at(0, 3), at(3, 3), 0, false);
  line(at(3, 0), at(3, 3), -cell * 0.1, true);
  line(at(3, 0), at(3, 3), cell * 0.1, true);
  c.addChild(g);
  for (const [r, k, n] of spots) {
    const p = at(r, k);
    c.addChild(
      new Graphics()
        .circle(p.x, p.y, cell * 0.4)
        .fill(SAND)
        .stroke({ width: 4, color: SAND_LINE }),
    );
    const t = label(String(n), Math.round(cell * 0.46), ink);
    t.position.set(p.x, p.y + 1);
    c.addChild(t);
  }
  return c;
}

class BridgeIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const sea = miniSea(46);
    sea.position.set(0, -110);
    c.addChild(sea);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 78).fill(SEA).stroke({ width: 6, color: SEA_LINE }));
  const g = new Graphics();
  g.moveTo(-42, 8)
    .lineTo(42, 8)
    .stroke({ width: 10, color: wood.line })
    .moveTo(-42, 8)
    .lineTo(42, 8)
    .stroke({ width: 5, color: wood.light });
  for (const x of [-42, 42]) g.circle(x, 8, 26).fill(SAND).stroke({ width: 4, color: SAND_LINE });
  c.addChild(g);
  const a = label(String(rng.int(1, 4)), 28, ink),
    b = label(String(rng.int(1, 4)), 28, ink);
  a.position.set(-42, 9);
  b.position.set(42, 9);
  c.addChild(a, b);
  return c;
}

export const islandBridges: GameModule = {
  id: 'island-bridges',
  liveController: true,
  name: 'Island Bridges',
  titleLine: 'game.island-bridges',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['logic', 'planning', 'deduction'],
  bands: ['school', 'grownup'],
  inputs: ['touch', 'controller'],
  touchDemo: true,
  coplayHint:
    'Tap the water between two islands to lay a plank, and again for a second. Ask which island has only one way to finish its number.',
  offScreen:
    'Draw dots on paper and join them with lines so each dot has as many lines as its number, and none cross.',
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [5],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  upright: true,
  hubIcon: () => new BridgeIcon(),
  sticker,
  create: lazyCreate('island-bridges', () => import('./game')),
};
