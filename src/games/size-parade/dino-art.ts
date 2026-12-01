import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood, type Swatch } from '../../art/palette';
import type { Dino } from './logic';

// Level 18 *Nose to tail*: painted flat dinosaur cutouts on little wheeled stands, like a school play (never a living
// animal: they do not walk, blink or roar). Original code-drawn shapes facing left, each in a level posture with the tail
// held straight back, so the drawing runs from x = 0 (the nose) to x = len (the tail tip). The paper pass gives them their
// torn edge and crayon outline.

type Pt = readonly [number, number];
/** A side view in a unit box: x from the nose (0) to the tail tip (1), y up from the stand (0) to the top (1). */
interface Shape {
  body: readonly Pt[];
  legs: readonly (readonly Pt[])[];
  /** Plates or a dome drawn behind the body in the darker shade. */
  extras?: readonly (readonly Pt[])[];
  eye: Pt;
  /** Height in metres at the top of the drawing (head, plates or raised neck), capped by the lane. */
  m: number;
}
const leg = (x: number, w: number, top: number): Pt[] => [
  [x, top],
  [x + w, top],
  [x + w * 0.95, 0],
  [x + w * 0.05, 0],
];
const SHAPES: Record<Dino, Shape> = {
  pachycephalosaurus: {
    body: [
      [0, 0.6],
      [0.04, 0.8],
      [0.12, 0.95],
      [0.21, 0.88],
      [0.27, 0.74],
      [0.45, 0.76],
      [0.65, 0.66],
      [1, 0.56],
      [0.66, 0.5],
      [0.47, 0.36],
      [0.32, 0.42],
      [0.2, 0.54],
      [0.08, 0.53],
    ],
    legs: [leg(0.36, 0.08, 0.45), leg(0.45, 0.08, 0.42)],
    eye: [0.1, 0.72],
    m: 1.6,
  },
  stegosaurus: {
    body: [
      [0, 0.3],
      [0.03, 0.39],
      [0.1, 0.42],
      [0.2, 0.5],
      [0.35, 0.68],
      [0.5, 0.72],
      [0.65, 0.64],
      [0.8, 0.52],
      [1, 0.44],
      [0.82, 0.4],
      [0.65, 0.36],
      [0.45, 0.3],
      [0.25, 0.32],
      [0.12, 0.3],
      [0.05, 0.26],
    ],
    legs: [leg(0.24, 0.06, 0.34), leg(0.33, 0.06, 0.32), leg(0.55, 0.07, 0.34), leg(0.64, 0.07, 0.36)],
    extras: [
      [
        [0.22, 0.5],
        [0.27, 0.72],
        [0.32, 0.6],
      ],
      [
        [0.31, 0.62],
        [0.38, 0.92],
        [0.45, 0.68],
      ],
      [
        [0.43, 0.68],
        [0.5, 0.98],
        [0.57, 0.68],
      ],
      [
        [0.55, 0.66],
        [0.62, 0.9],
        [0.68, 0.6],
      ],
      [
        [0.67, 0.58],
        [0.73, 0.76],
        [0.78, 0.53],
      ],
    ],
    eye: [0.06, 0.34],
    m: 4,
  },
  tyrannosaurus: {
    body: [
      [0, 0.78],
      [0.02, 0.9],
      [0.12, 0.98],
      [0.2, 0.93],
      [0.25, 0.84],
      [0.4, 0.8],
      [0.55, 0.72],
      [0.75, 0.6],
      [1, 0.52],
      [0.75, 0.5],
      [0.55, 0.44],
      [0.42, 0.38],
      [0.3, 0.46],
      [0.23, 0.62],
      [0.14, 0.67],
      [0.02, 0.71],
    ],
    legs: [leg(0.38, 0.1, 0.46), leg(0.47, 0.1, 0.48)],
    extras: [
      [
        [0.27, 0.6],
        [0.31, 0.6],
        [0.27, 0.5],
        [0.24, 0.52],
      ],
    ],
    eye: [0.13, 0.88],
    m: 4.5,
  },
  diplodocus: {
    body: [
      [0, 0.76],
      [0.02, 0.84],
      [0.07, 0.82],
      [0.18, 0.74],
      [0.3, 0.68],
      [0.4, 0.74],
      [0.5, 0.72],
      [0.66, 0.56],
      [0.84, 0.43],
      [1, 0.38],
      [0.84, 0.39],
      [0.66, 0.45],
      [0.54, 0.44],
      [0.42, 0.38],
      [0.32, 0.45],
      [0.2, 0.63],
      [0.07, 0.71],
      [0.02, 0.71],
    ],
    legs: [leg(0.33, 0.035, 0.46), leg(0.37, 0.035, 0.44), leg(0.48, 0.04, 0.44), leg(0.53, 0.04, 0.44)],
    eye: [0.03, 0.78],
    m: 4.5,
  },
};
/** Each animal's paint, from the friends' colours. */
export const DINO_PAINT: Record<Dino, Swatch> = {
  pachycephalosaurus: swatch.orange,
  stegosaurus: swatch.green,
  tyrannosaurus: swatch.purple,
  diplodocus: swatch.teal,
};
/** The stand under the cutout: a plank and two wheels, `STAND` units tall. */
export const STAND = 18;

/**
 * A cutout `len` units nose to tail, its height on the same scale (`perM` units a metre) but never taller than `maxH`.
 * The returned node's origin is the nose at ground level (the wheels' bottom); `body` (its first child) lifts on a touch.
 */
export function dinoCutout(dino: Dino, len: number, perM: number, maxH: number): Container {
  const s = SHAPES[dino],
    paint = DINO_PAINT[dino],
    h = Math.min(s.m * perM, maxH - STAND),
    at = ([x, y]: Pt): [number, number] => [x * len, -STAND - y * h],
    poly = (pts: readonly Pt[]) => pts.flatMap((p) => at(p));
  const node = new Container(),
    body = new Container(),
    g = new Graphics();
  // The stand: a wooden plank on two wheels, under the middle of the animal.
  const a = Math.max(8, len * 0.18),
    b = Math.min(len - 8, len * 0.82),
    r = Math.max(5, Math.min(9, len * 0.06));
  g.roundRect(a - 6, -STAND + 2, b - a + 12, 7, 3)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line });
  for (const x of [a, b]) g.circle(x, -r, r).fill(wood.light).stroke({ width: 3, color: wood.line });
  for (const e of s.extras ?? []) g.poly(poly(e)).fill(paint.line).stroke({ width: 3, color: paint.line });
  for (const l of s.legs) g.poly(poly(l)).fill(paint.fill).stroke({ width: 3, color: paint.line });
  g.poly(poly(s.body)).fill(paint.fill).stroke({ width: 4, color: paint.line, join: 'round' });
  const [ex, ey] = at(s.eye),
    er = Math.max(2.5, Math.min(5, h * 0.05));
  g.circle(ex, ey, er)
    .fill(cream)
    .circle(ex - er * 0.2, ey, er * 0.55)
    .fill(ink);
  body.addChild(g);
  node.addChild(body);
  return node;
}
/** The start post: a short striped pole, `h` tall, standing on the ground at (x, y). */
export function startPost(g: Graphics, x: number, y: number, h: number) {
  g.roundRect(x - 7, y - h, 14, h, 6)
    .fill(cream)
    .stroke({ width: 3, color: swatch.red.line });
  for (let k = 1; k < 4; k++)
    g.rect(x - 6, y - h + (k * h) / 4 - 5, 12, 9).fill({ color: swatch.red.fill, alpha: 0.6 });
}
/** The header's cue: a short and a long bar with an arrow from the first to the second (long first on line two). */
export function lengthCue(g: Graphics, cx: number, cy: number, longFirst: boolean) {
  const bar = (x: number, w: number) =>
    g
      .roundRect(x, cy - 12, w, 24, 10)
      .fill(swatch.teal.fill)
      .stroke({ width: 4, color: swatch.teal.line });
  if (longFirst) {
    bar(cx - 190, 130);
    bar(cx + 60, 50);
  } else {
    bar(cx - 110, 50);
    bar(cx + 40, 130);
  }
  g.moveTo(cx - 40, cy)
    .lineTo(cx + 22, cy)
    .moveTo(cx + 8, cy - 12)
    .lineTo(cx + 22, cy)
    .lineTo(cx + 8, cy + 12)
    .stroke({ width: 6, color: swatch.teal.line, cap: 'round' });
}
