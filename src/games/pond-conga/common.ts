import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import type { Food } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const WATER = 0x5fb3d9;
export const WATER_LINE = 0x4f9fbf;
export const PAD = 0x3fa05a;
export const PAD_LINE = 0x2c7a43;
/** The lily pad's veins, lighter than the pad (the paper look draws them as plain hairlines). */
export const PAD_VEIN = 0x7ccb7a;
/** The pool of shade under a pile of food, so a small warm pickup stands out on the water (the art test's corn fix). */
export const FOOD_SHADE = 0x2e6f99;
export const OATS = 0xf2e2bf;
export const OATS_LINE = 0xb89a62;

/** One duckling facing right, filling about `size` units around (0, 0). The leader has a bigger head and a red bow. */
export function ducklingArt(size: number, leader: boolean): Container {
  const c = new Container();
  const g = new Graphics(),
    s = size;
  g.ellipse(-0.06 * s, 0, 0.4 * s, 0.31 * s)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line });
  g.ellipse(-0.14 * s, 0.02 * s, 0.17 * s, 0.1 * s).fill(swatch.yellow.line);
  const head = leader ? 0.25 : 0.2;
  g.circle(0.27 * s, 0, head * s)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line });
  g.poly([
    0.27 * s + head * s * 0.8,
    -0.08 * s,
    0.27 * s + head * s * 0.8 + 0.17 * s,
    0,
    0.27 * s + head * s * 0.8,
    0.08 * s,
  ])
    .fill(swatch.orange.fill)
    .stroke({ width: 2, color: swatch.orange.line });
  g.circle(0.33 * s, -0.08 * s, 0.035 * s).fill(ink);
  g.circle(0.33 * s, 0.08 * s, 0.035 * s).fill(ink);
  if (leader) {
    g.poly([0.08 * s, 0, 0.0, -0.1 * s, 0.0, 0.1 * s])
      .fill(swatch.red.fill)
      .stroke({ width: 2, color: swatch.red.line });
    g.poly([0.08 * s, 0, 0.16 * s, -0.1 * s, 0.16 * s, 0.1 * s])
      .fill(swatch.red.fill)
      .stroke({ width: 2, color: swatch.red.line });
  }
  c.addChild(g);
  return c;
}

/** A little heap of duck-friendly food, about `size` across: three peas, four kernels of sweetcorn or a pile of oats. */
export function foodArt(kind: Food, size: number): Container {
  const c = new Container();
  const g = new Graphics(),
    s = size;
  g.ellipse(0, 0.12 * s, 0.42 * s, 0.22 * s).fill({ color: FOOD_SHADE, alpha: 0.35 });
  if (kind === 'peas') {
    for (const [x, y] of [
      [-0.15, 0.1],
      [0.15, 0.1],
      [0, -0.14],
    ]) {
      g.circle(x * s, y * s, 0.16 * s)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line });
      g.circle((x - 0.05) * s, (y - 0.05) * s, 0.045 * s).fill({ color: 0xffffff, alpha: 0.8 });
    }
  } else if (kind === 'sweetcorn') {
    for (const [x, y] of [
      [-0.14, -0.13],
      [0.14, -0.13],
      [-0.14, 0.13],
      [0.14, 0.13],
    ]) {
      g.roundRect((x - 0.14) * s, (y - 0.13) * s, 0.28 * s, 0.26 * s, 0.09 * s)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line });
      g.ellipse((x - 0.04) * s, (y - 0.04) * s, 0.05 * s, 0.03 * s).fill({ color: 0xffffff, alpha: 0.6 });
    }
  } else {
    // A small pile of flakes, each turned its own way, the bottom row first.
    for (const [x, y, t] of [
      [-0.18, 0.14, 0.4],
      [0.02, 0.17, -0.3],
      [0.2, 0.12, 0.6],
      [-0.1, -0.02, -0.5],
      [0.12, -0.03, 0.2],
      [0.0, -0.18, 0.9],
    ]) {
      const flake = new Graphics()
        .ellipse(0, 0, 0.13 * s, 0.075 * s)
        .fill(OATS)
        .stroke({ width: 2.5, color: OATS_LINE });
      flake.position.set(x * s, y * s);
      flake.rotation = t;
      c.addChild(flake);
    }
  }
  c.addChildAt(g, 0);
  return c;
}

/** A lily pad about `size` across, with its notch turned to `turn` and, now and then, a pink flower. */
export function padArt(size: number, turn: number, flower: boolean): Container {
  const c = new Container();
  const g = new Graphics(),
    r = size * 0.46;
  g.moveTo(0, 0)
    .arc(0, 0, r, turn + 0.35, turn + Math.PI * 2 - 0.35)
    .closePath()
    .fill(PAD)
    .stroke({ width: 4, color: PAD_LINE });
  g.moveTo(0, 0)
    .lineTo(Math.cos(turn + Math.PI) * r * 0.6, Math.sin(turn + Math.PI) * r * 0.6)
    .stroke({ width: 3, color: PAD_VEIN, cap: 'round' });
  if (flower) {
    for (let k = 0; k < 5; k++)
      g.circle(Math.cos(k * 1.2566) * size * 0.1, Math.sin(k * 1.2566) * size * 0.1, size * 0.07).fill(
        swatch.pink.fill,
      );
    g.circle(0, 0, size * 0.06).fill(swatch.yellow.fill);
  }
  c.addChild(g);
  return c;
}
