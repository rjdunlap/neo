import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { puffs } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, FLAGS, planFor, type LeafId } from './logic';
import { lazyCreate } from '../lazy';
import { DUST, leafArt, flagArt, stoneBase } from './common';

/* Icon and sticker ------------------------------------------------------------------------------ */

function stoneWithPrint(leaf: LeafId, dusty: boolean): Container {
  const c = new Container();
  c.addChild(stoneBase(), leafArt(leaf, 'print'));
  if (dusty) {
    const d = new Graphics();
    puffs(
      d,
      [
        [-150, -100, 40],
        [-110, -125, 34],
        [150, 100, 44],
        [110, 125, 30],
        [175, 60, 30],
      ],
      DUST.fill,
      DUST.line,
      5,
    );
    c.addChild(d);
  }
  return c;
}

class FossilIcon extends WigglyIcon {
  private readonly brush: Graphics;
  private t = 0;
  constructor() {
    const c = new Container();
    super(c);
    const s = stoneWithPrint('star', true);
    s.scale.set(0.42);
    s.y = -70;
    this.brush = new Graphics()
      .roundRect(-10, -70, 20, 70, 8)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line })
      .roundRect(-22, 0, 44, 30, 6)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: swatch.yellow.line });
    this.brush.position.set(60, -80);
    this.brush.rotation = 0.5;
    c.addChild(s, this.brush);
  }
  update(dt: number) {
    super.update(dt);
    this.t += dt;
    this.brush.x = 60 + Math.sin(this.t * 3) * 18;
  }
}

function sticker(seed: number): Container {
  const c = new Container();
  const leaf: LeafId = Math.abs(seed) % 2 === 0 ? 'star' : 'ribbon';
  const s = stoneWithPrint(leaf, false);
  s.scale.set(0.5);
  const f = flagArt(FLAGS[Math.abs(seed) % 3].id, 0.9);
  f.position.set(95, -60);
  c.addChild(s, f);
  return c;
}

export const fossilDig: GameModule = {
  id: 'fossil-dig',
  name: 'Fossil Dig',
  titleLine: 'game.fossil-dig',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['observation', 'comparing', 'evidence', 'recording'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint:
    'One of you brushes, the other picks the flag and the leaf, then swap. When the leaves look alike, both say which edge, or which layer, before Check.',
  offScreen:
    'With a grown-up, pick up one fallen leaf outside, look at its edge and say "smooth" or "teeth". Then put it back where it was.',
  touchDemo: true,
  hubIcon: () => new FossilIcon(),
  sticker,
  create: lazyCreate('fossil-dig', () => import('./game')),
};
