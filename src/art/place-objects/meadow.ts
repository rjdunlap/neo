import { Container, Graphics } from 'pixi.js';
import { cream, swatch, wood } from '../palette';
import { block, bloom, dim, onTop, PlaceIcon, post, stone, tuft } from './kit';

/**
 * Rainbow Meadow's games drawn as things in the meadow ("Next door", the picture redraw of 2026-12-02): coloured
 * stepping stones with a ribbon between a pair, a dig with its X and spade, a little fenced garden of blocks, a dandelion
 * letting its seeds go, a milkweed with a chrysalis and a butterfly. Feet on y = 0, about 170 across.
 */

const meadow = 0xa8dc84;
const soil = 0x9a6a46;

/** A patch of ground seen a little from above: `at(u, v)` gives a point `u` across and `v` back. */
const patch =
  (x0: number, w: number, back: number, lean = 36) =>
  (u: number, v: number) => ({
    x: x0 + w * u + lean * v,
    y: -2 - back * v,
  });

/** Dot Link: coloured stepping stones in the grass, a ribbon run between the two red ones. */
function steppingStones(): PlaceIcon {
  const g = new Graphics();
  const at = patch(-84, 150, 70);
  g.ellipse(0, -36, 92, 38).fill(meadow);
  const colors = [
    [swatch.yellow.fill, swatch.red.fill, swatch.blue.fill],
    [swatch.red.fill, swatch.yellow.fill, swatch.blue.fill],
    [swatch.green.fill, swatch.blue.fill, swatch.green.fill],
  ];
  const where = (r: number, c: number) => at(0.15 + c * 0.35, 0.85 - r * 0.35);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const p = where(r, c);
      g.ellipse(p.x, p.y + 3, 19, 8).fill(dim(colors[r][c], 0.25));
      g.ellipse(p.x, p.y, 19, 8).fill(colors[r][c]);
    }
  const a = where(0, 1);
  const b = where(1, 0);
  g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 7, color: swatch.red.line, cap: 'round' });
  tuft(g, -90, 2, 0.9);
  tuft(g, 92, -8, 0.8);
  return new PlaceIcon(g);
}

/** Treasure Map: a dig in the meadow, its ground pegged out in squares with string, an X on one and a spade stuck in. */
function dig(): PlaceIcon {
  const g = new Graphics();
  const at = patch(-80, 144, 72);
  const n = 3;
  const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  g.poly(corners.flatMap((p) => [p.x, p.y])).fill(0xe6cf98);
  for (let i = 0; i <= n; i++) {
    const a = at(i / n, 0);
    const b = at(i / n, 1);
    const c = at(0, i / n);
    const d = at(1, i / n);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).moveTo(c.x, c.y).lineTo(d.x, d.y);
  }
  g.stroke({ width: 2, color: cream });
  const x = at(2.5 / n, 1.5 / n);
  g.moveTo(x.x - 10, x.y - 5)
    .lineTo(x.x + 10, x.y + 5)
    .moveTo(x.x + 10, x.y - 5)
    .lineTo(x.x - 10, x.y + 5)
    .stroke({ width: 5, color: swatch.red.fill, cap: 'round' });
  for (let j = n; j >= 0; j--)
    for (const i of [0, n]) {
      const p = at(i / n, j / n);
      post(g, p.x, p.y, 18, 6);
    }
  // The spade, stuck in the near square.
  const s = at(0.5 / n, 0.5 / n);
  g.moveTo(s.x + 4, s.y - 2)
    .lineTo(s.x + 12, s.y - 70)
    .stroke({ width: 6, color: wood.line, cap: 'round' });
  g.rect(s.x + 2, s.y - 78, 22, 7).fill(wood.line);
  g.poly([s.x - 8, s.y + 2, s.x + 14, s.y + 4, s.x + 12, s.y - 18, s.x - 6, s.y - 20]).fill(0x9fa3a8);
  g.ellipse(at(0.8, 0.2).x, at(0.8, 0.2).y, 14, 6).fill(soil);
  return new PlaceIcon(g);
}

/** Block Garden: a wooden-edged plot being filled with blocks: a hedge bent like an L, a row of flowers, a stone. */
function blockPlot(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-80, 144, 14, 84];
  const cols = 4;
  const rows = 3;
  block(g, x, 0, w, h, d, wood.fill);
  const at = (u: number, v: number) => onTop(x, 0, w, h, d, u, v);
  const q = [at(0.03, 0.05), at(0.97, 0.05), at(0.97, 0.95), at(0.03, 0.95)];
  g.poly(q.flatMap((p) => [p.x, p.y])).fill(soil);
  // Which block fills each cell, back row first: hedge, flowers, stone or nothing.
  const plan = ['hh..', 'h.ss', 'fff.'];
  const cw = (w * 0.94) / cols;
  const cd = (d * 0.9) / rows;
  const look = { h: swatch.green.fill, f: swatch.green.light, s: stone } as Record<string, number>;
  const tall = { h: 26, f: 10, s: 18 } as Record<string, number>;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const k = plan[r][c];
      if (k === '.') continue;
      const p = at(0.03 + (c / cols) * 0.94, 0.95 - ((r + 1) / rows) * 0.9);
      block(g, p.x, p.y, cw - 2, tall[k], cd - 2, look[k]);
      if (k === 'f')
        bloom(
          g,
          p.x + cw * 0.45,
          p.y - 10,
          [swatch.pink.fill, swatch.yellow.fill, swatch.purple.fill][c],
          0.9,
        );
    }
  tuft(g, -88, 2, 0.9);
  tuft(g, 92, -8, 0.8);
  return new PlaceIcon(g);
}

/** One seed with its little umbrella of fluff, its seed at (0, 0). */
function floatingSeed(): Container {
  const g = new Graphics();
  g.moveTo(0, 0).lineTo(0, -14).stroke({ width: 1.5, color: 0x9a9a88 });
  for (let k = -3; k <= 3; k++) g.moveTo(0, -14).lineTo(k * 3.5, -22 + Math.abs(k) * 1.2);
  g.stroke({ width: 1.5, color: 0xffffff });
  g.ellipse(0, 1, 2.5, 4).fill(wood.line);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** Seed Travelers: a dandelion clock in the grass, its seeds drifting away on the wind. */
function dandelion(): PlaceIcon {
  const g = new Graphics();
  // Leaves sit in the wrapping container: a Graphics cannot hold children in Pixi v8.
  const leaves: Graphics[] = [];
  g.ellipse(-10, -4, 70, 12).fill(meadow);
  g.moveTo(-30, -2).quadraticCurveTo(-36, -60, -26, -100).stroke({ width: 4, color: swatch.green.line });
  for (const [x, y, r] of [
    [-50, -10, -0.5],
    [-12, -8, 0.5],
  ] as const) {
    const leaf = new Graphics().ellipse(0, -14, 7, 18).fill(swatch.green.fill);
    leaf.position.set(x, y);
    leaf.rotation = r;
    leaves.push(leaf);
  }
  // The clock: a round head of seeds, each on its own spoke.
  g.circle(-26, -112, 26).fill({ color: 0xffffff, alpha: 0.55 });
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    g.moveTo(-26, -112).lineTo(-26 + Math.cos(a) * 26, -112 + Math.sin(a) * 26);
  }
  g.stroke({ width: 1.5, color: 0xffffff });
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    g.circle(-26 + Math.cos(a) * 27, -112 + Math.sin(a) * 27, 3).fill(0xffffff);
  }
  g.circle(-26, -112, 5).fill(0xc9b98a);
  const c = new Container();
  c.addChild(g, ...leaves);
  const seeds = [
    [24, -116],
    [50, -86],
    [74, -124],
  ].map(([x, y]) => {
    const s = floatingSeed();
    s.position.set(x, y);
    c.addChild(s);
    return s;
  });
  tuft(g, 30, 0, 1);
  return new PlaceIcon(c, seeds, 0.25);
}

/** Life Story Lab: a milkweed stalk with a green chrysalis hanging from a leaf and a monarch on the bloom. */
function milkweed(): PlaceIcon {
  const g = new Graphics();
  const leaves: Graphics[] = [];
  g.ellipse(0, -4, 70, 12).fill(meadow);
  g.moveTo(-6, -2).quadraticCurveTo(-12, -60, -2, -122).stroke({ width: 5, color: swatch.green.line });
  for (const [x, y, r] of [
    [-34, -54, -1.2],
    [22, -84, 1.1],
  ] as const) {
    const leaf = new Graphics().ellipse(0, -20, 10, 26).fill(swatch.green.fill);
    leaf.position.set(x, y);
    leaf.rotation = r;
    leaves.push(leaf);
  }
  // The chrysalis under the right leaf.
  g.moveTo(40, -80).lineTo(40, -74).stroke({ width: 2, color: 0x2b2b3a });
  g.ellipse(40, -58, 9, 16).fill(0x8fd18a);
  // The bloom.
  g.circle(-2, -128, 15).fill(0xd77ba0);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    g.circle(-2 + Math.cos(a) * 11, -128 + Math.sin(a) * 9, 6).fill(0xf2a7c3);
  }
  const c = new Container();
  c.addChild(g, ...leaves);
  // The butterfly, its wings gently opening and closing on the bloom.
  const b = new Graphics();
  for (const side of [-1, 1]) {
    b.poly([0, -2, side * 26, -26, side * 46, -20, side * 40, -2, side * 4, 2]).fill(0xf39a2b);
    b.poly([0, 2, side * 34, 2, side * 30, 20, side * 8, 22]).fill(0xf39a2b);
  }
  b.ellipse(0, 2, 3, 14).fill(0x2b2b3a);
  b.position.set(30, -140);
  c.addChild(b);
  tuft(g, -50, 0, 0.9);
  tuft(g, 44, -2, 0.8);
  return new PlaceIcon(c, [b], 0.12);
}

export const MEADOW_PICTURES = {
  'dot-link': steppingStones,
  'treasure-map': dig,
  'block-garden': blockPlot,
  'seed-travelers': dandelion,
  'life-story-lab': milkweed,
} as const;
