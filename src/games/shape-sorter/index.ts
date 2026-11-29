import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { shapePath, SHAPES } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { SHAPE_COLOR, line, drawPiece } from './common';

/** The hub's toy box, with a triangle waiting on top and a star leaning on the side. */
class BoxIcon extends Container {
  private clock = 0;
  private readonly tri: Graphics;

  constructor() {
    super();
    const body = new Graphics()
      .roundRect(-110, -110, 220, 110, 16)
      .fill(wood.fill)
      .stroke(line(wood.line))
      .roundRect(-122, -190, 244, 86, 18)
      .fill(wood.light)
      .stroke(line(wood.line));
    const circle = shapePath(new Graphics(), 'circle', 26).fill(0x4a3424).stroke(line(swatch.red.fill, 6));
    circle.position.set(-60, -148);
    const square = shapePath(new Graphics(), 'square', 26).fill(0x4a3424).stroke(line(swatch.blue.fill, 6));
    square.position.set(10, -148);
    const face = new Graphics()
      .circle(-30, -64, 9)
      .circle(30, -64, 9)
      .fill(0xffffff)
      .circle(-28, -62, 5)
      .circle(32, -62, 5)
      .fill(ink)
      .moveTo(-14, -42)
      .quadraticCurveTo(0, -32, 14, -42)
      .stroke(line(ink, 4));
    this.tri = drawPiece('triangle', 'yellow');
    this.tri.scale.set(0.6);
    this.tri.position.set(76, -214);
    const star = drawPiece('star', 'orange');
    star.scale.set(0.7);
    star.position.set(-140, -36);
    star.rotation = -0.3;
    this.addChild(body, circle, square, face, this.tri, star);
  }

  update(dt: number) {
    this.clock += dt;
    this.tri.y = -214 - Math.abs(Math.sin(this.clock * 2.2)) * 16;
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const kinds = rng.shuffle([...SHAPES]).slice(0, 3);
  kinds.forEach((k, i) => {
    const p = drawPiece(k, SHAPE_COLOR[k]);
    p.position.set([-50, 50, 0][i], [30, 30, -50][i]);
    c.addChild(p);
  });
  return c;
}

export const shapeSorter: GameModule = {
  id: 'shape-sorter',
  name: 'Shape Sorter',
  titleLine: 'game.shape-sorter',
  region: 'rainbow-meadow',
  challenge: 'space',
  skills: ['shapes', 'fine-motor', 'spatial'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  entryLevels: [9],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    const n = p.deal?.count ?? p.holes.length;
    const shapes = `${n} shape${n === 1 ? '' : 's'}`;
    if (p.attribute === 'curves') return 'sort shapes into curves or corners';
    if (p.attribute === 'count') return 'count corners: 0, 3, 4, 5 or 6; different shapes share a hole';
    if (p.tapIn) return 'tap a shape and it hops in';
    if (p.turning) return 'tap to turn each shape, then carry it to its upright hole';
    if (p.sized) return 'one shape in three sizes: big, middle, little';
    if (p.coded) return `${shapes}, color-matched holes`;
    if (p.clue) return 'hear a shape clue, then find it';
    if (!p.sameColor) return `${shapes}, plain holes`;
    return `${shapes}, all one color${p.sizes ? ', big and little' : ''}${p.tilt ? ', tilted' : ''}`;
  },
  music: STYLES.stickers,
  coplayHint: 'Name each shape as {name} picks it up: "circle", "square".',
  offScreen: 'Go on a shape hunt: find something round, something square, a triangle.',
  hubIcon: () => new BoxIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('shape-sorter', () => import('./game')),
};
