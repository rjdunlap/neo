import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood, type Swatch } from './palette';

// Painted flat dinosaur cutouts on little wheeled stands, like a school play (never a living animal: they do not walk,
// blink or roar), shared by Size Parade level 18 (drawn to its length scale) and Timeline Trail level 8 (on its cards).
// Original code-drawn shapes facing left, each in a level posture with the tail
// held straight back, so the drawing runs from x = 0 (the nose) to x = len (the tail tip). The paper pass gives them their
// torn edge and crayon outline.

/** Every animal drawn: Size Parade's three packs (levels 18–20, level 20's living swan included) and Timeline Trail's Iguanodon. */
export type DinoArt =
  | 'pachycephalosaurus'
  | 'stegosaurus'
  | 'tyrannosaurus'
  | 'diplodocus'
  | 'velociraptor'
  | 'triceratops'
  | 'edmontosaurus'
  | 'brachiosaurus'
  | 'iguanodon'
  | 'archaeopteryx'
  | 'swan'
  | 'deinonychus';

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
  /** Extras painted in the light fill (the swan's far wing) instead of the darker shade. */
  extrasLight?: true;
  /** Pieces drawn over the body in their own colour (the swan's near wing, bill and tucked feet). */
  marks?: readonly { pts: readonly Pt[]; fill: number; line: number }[];
  /** A flying animal's stand post, in metres from the plank to its drawing (never part of its length). */
  post?: number;
}
const leg = (x: number, w: number, top: number): Pt[] => [
  [x, top],
  [x + w, top],
  [x + w * 0.95, 0],
  [x + w * 0.05, 0],
];
const SHAPES: Record<DinoArt, Shape> = {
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
  velociraptor: {
    // Low and feathered: a fringe on the folded arm and under and over the tail, all short of the tail tip.
    body: [
      [0, 0.62],
      [0.04, 0.74],
      [0.13, 0.8],
      [0.2, 0.72],
      [0.26, 0.62],
      [0.4, 0.66],
      [0.55, 0.64],
      [0.75, 0.58],
      [1, 0.56],
      [0.75, 0.5],
      [0.55, 0.44],
      [0.42, 0.36],
      [0.3, 0.42],
      [0.22, 0.52],
      [0.12, 0.58],
      [0.03, 0.57],
    ],
    legs: [leg(0.4, 0.08, 0.42), leg(0.48, 0.08, 0.4)],
    extras: [
      [
        [0.24, 0.54],
        [0.29, 0.36],
        [0.35, 0.5],
      ],
      [
        [0.58, 0.46],
        [0.65, 0.34],
        [0.7, 0.5],
      ],
      [
        [0.7, 0.5],
        [0.78, 0.38],
        [0.83, 0.52],
      ],
      [
        [0.83, 0.52],
        [0.9, 0.44],
        [0.94, 0.54],
      ],
      [
        [0.58, 0.62],
        [0.66, 0.74],
        [0.73, 0.6],
      ],
      [
        [0.73, 0.6],
        [0.8, 0.68],
        [0.86, 0.58],
      ],
    ],
    eye: [0.11, 0.72],
    m: 0.9,
  },
  triceratops: {
    // Three horns and a big frill, so it looks taller (not longer) than the Edmontosaurus.
    body: [
      [0, 0.42],
      [0.03, 0.5],
      [0.08, 0.54],
      [0.14, 0.6],
      [0.2, 0.62],
      [0.32, 0.62],
      [0.45, 0.66],
      [0.58, 0.62],
      [0.72, 0.52],
      [1, 0.38],
      [0.72, 0.38],
      [0.58, 0.28],
      [0.4, 0.26],
      [0.24, 0.3],
      [0.14, 0.36],
      [0.06, 0.38],
    ],
    legs: [leg(0.2, 0.07, 0.32), leg(0.28, 0.07, 0.3), leg(0.52, 0.08, 0.32), leg(0.6, 0.08, 0.32)],
    extras: [
      [
        [0.14, 0.55],
        [0.13, 0.85],
        [0.18, 1],
        [0.24, 0.95],
        [0.27, 0.75],
        [0.25, 0.55],
      ],
      [
        [0.09, 0.58],
        [0.03, 0.84],
        [0.13, 0.62],
      ],
      [
        [0.03, 0.48],
        [0.02, 0.62],
        [0.07, 0.52],
      ],
    ],
    eye: [0.11, 0.54],
    m: 3,
  },
  edmontosaurus: {
    // A long flat duck bill and a long low body: lower than the Triceratops, though longer.
    body: [
      [0, 0.5],
      [0.01, 0.58],
      [0.06, 0.6],
      [0.1, 0.66],
      [0.14, 0.64],
      [0.2, 0.56],
      [0.32, 0.62],
      [0.45, 0.7],
      [0.58, 0.64],
      [0.75, 0.54],
      [1, 0.46],
      [0.75, 0.44],
      [0.58, 0.4],
      [0.45, 0.34],
      [0.3, 0.34],
      [0.2, 0.44],
      [0.12, 0.5],
      [0.05, 0.5],
    ],
    legs: [leg(0.24, 0.04, 0.38), leg(0.42, 0.08, 0.36), leg(0.5, 0.08, 0.38)],
    eye: [0.1, 0.6],
    m: 2.6,
  },
  brachiosaurus: {
    // The neck held forward and raised only about 20°, so the nose leads and the drawing stays its scaled length.
    body: [
      [0, 0.9],
      [0.02, 0.98],
      [0.07, 0.99],
      [0.1, 0.94],
      [0.2, 0.78],
      [0.3, 0.64],
      [0.4, 0.6],
      [0.5, 0.56],
      [0.62, 0.48],
      [0.78, 0.38],
      [1, 0.3],
      [0.78, 0.32],
      [0.62, 0.34],
      [0.52, 0.3],
      [0.36, 0.3],
      [0.3, 0.44],
      [0.18, 0.66],
      [0.08, 0.86],
      [0.03, 0.86],
    ],
    legs: [leg(0.33, 0.045, 0.38), leg(0.39, 0.045, 0.38), leg(0.5, 0.045, 0.34), leg(0.56, 0.045, 0.34)],
    eye: [0.04, 0.93],
    m: 6,
  },
  archaeopteryx: {
    // Small and level, arms folded, a long straight bony tail with a feather vane above and below (Britannica Kids:
    // "completely feathered body"), all short of the tail tip.
    body: [
      [0, 0.6],
      [0.03, 0.72],
      [0.1, 0.78],
      [0.16, 0.7],
      [0.22, 0.62],
      [0.34, 0.68],
      [0.46, 0.66],
      [0.7, 0.6],
      [1, 0.58],
      [0.7, 0.54],
      [0.46, 0.46],
      [0.36, 0.38],
      [0.26, 0.44],
      [0.18, 0.52],
      [0.09, 0.56],
      [0.02, 0.55],
    ],
    legs: [leg(0.33, 0.07, 0.42), leg(0.4, 0.07, 0.4)],
    extras: [
      [
        [0.2, 0.58],
        [0.26, 0.36],
        [0.34, 0.52],
      ],
      [
        [0.48, 0.66],
        [0.72, 0.8],
        [0.95, 0.62],
      ],
      [
        [0.48, 0.48],
        [0.72, 0.36],
        [0.95, 0.54],
      ],
    ],
    eye: [0.09, 0.7],
    m: 0.3,
  },
  swan: {
    // In flight: bill leading, neck straight forward, wings raised over the back (an upstroke) so they add height, not
    // length, and black feet tucked under the tail, never past its tip. Held up on the stand's post.
    body: [
      [0.07, 0.3],
      [0.09, 0.38],
      [0.14, 0.4],
      [0.19, 0.36],
      [0.44, 0.36],
      [0.6, 0.42],
      [0.8, 0.4],
      [0.93, 0.34],
      [1, 0.28],
      [0.93, 0.22],
      [0.8, 0.12],
      [0.6, 0.08],
      [0.44, 0.17],
      [0.19, 0.29],
      [0.12, 0.28],
    ],
    legs: [],
    extras: [
      [
        [0.52, 0.38],
        [0.6, 0.84],
        [0.72, 0.94],
        [0.78, 0.72],
        [0.76, 0.4],
      ],
    ],
    extrasLight: true,
    marks: [
      {
        pts: [
          [0.84, 0.16],
          [0.95, 0.2],
          [0.96, 0.14],
          [0.86, 0.1],
        ],
        fill: ink,
        line: ink,
      },
      {
        pts: [
          [0.4, 0.34],
          [0.44, 0.78],
          [0.56, 1],
          [0.68, 0.8],
          [0.7, 0.38],
        ],
        fill: swatch.white.fill,
        line: swatch.white.line,
      },
      {
        pts: [
          [0, 0.33],
          [0.08, 0.38],
          [0.08, 0.28],
        ],
        fill: swatch.orange.fill,
        line: swatch.orange.line,
      },
    ],
    eye: [0.11, 0.35],
    m: 0.9,
    post: 0.3,
  },
  deinonychus: {
    // Level body, tail held straight back, a big curved claw on the foot. Plain: no page opened states feathers.
    body: [
      [0, 0.66],
      [0.03, 0.78],
      [0.11, 0.84],
      [0.18, 0.76],
      [0.24, 0.66],
      [0.38, 0.7],
      [0.52, 0.68],
      [0.74, 0.6],
      [1, 0.56],
      [0.74, 0.52],
      [0.52, 0.46],
      [0.4, 0.38],
      [0.28, 0.44],
      [0.2, 0.56],
      [0.1, 0.62],
      [0.02, 0.61],
    ],
    legs: [leg(0.38, 0.07, 0.44), leg(0.46, 0.07, 0.42)],
    extras: [
      [
        [0.22, 0.58],
        [0.27, 0.42],
        [0.31, 0.56],
      ],
      [
        [0.45, 0.1],
        [0.4, 0.2],
        [0.43, 0.04],
        [0.47, 0.02],
      ],
    ],
    eye: [0.1, 0.75],
    m: 1.5,
  },
  iguanodon: {
    body: [
      [0, 0.62],
      [0.03, 0.74],
      [0.1, 0.78],
      [0.16, 0.72],
      [0.24, 0.66],
      [0.38, 0.74],
      [0.52, 0.76],
      [0.68, 0.66],
      [1, 0.52],
      [0.7, 0.5],
      [0.55, 0.4],
      [0.4, 0.36],
      [0.27, 0.42],
      [0.2, 0.52],
      [0.1, 0.58],
      [0.03, 0.56],
    ],
    legs: [leg(0.26, 0.05, 0.44), leg(0.42, 0.09, 0.42), leg(0.5, 0.09, 0.44)],
    extras: [
      [
        [0.25, 0.5],
        [0.29, 0.5],
        [0.27, 0.6],
      ],
    ],
    eye: [0.07, 0.68],
    m: 4.5,
  },
};
/** Each animal's paint, from the friends' colours. */
export const DINO_PAINT: Record<DinoArt, Swatch> = {
  pachycephalosaurus: swatch.orange,
  stegosaurus: swatch.green,
  tyrannosaurus: swatch.purple,
  diplodocus: swatch.teal,
  velociraptor: swatch.brown,
  triceratops: swatch.red,
  edmontosaurus: swatch.yellow,
  brachiosaurus: swatch.green,
  iguanodon: swatch.blue,
  archaeopteryx: swatch.pink,
  swan: swatch.white,
  deinonychus: swatch.orange,
};
/** The stand under the cutout: a plank and two wheels, `STAND` units tall. */
export const STAND = 18;

/**
 * A cutout `len` units nose to tail, its height on the same scale (`perM` units a metre) but never taller than `maxH`.
 * The returned node's origin is the nose at ground level (the wheels' bottom); `body` (its first child) lifts on a touch.
 */
export function dinoCutout(dino: DinoArt, len: number, perM: number, maxH: number): Container {
  const s = SHAPES[dino],
    paint = DINO_PAINT[dino],
    // A flying animal rides a post: up to a third of the room above the plank, and the drawing fills what is left.
    lift = s.post ? Math.min(s.post * perM, (maxH - STAND) / 3) : 0,
    h = Math.min(s.m * perM, maxH - STAND - lift),
    at = ([x, y]: Pt): [number, number] => [x * len, -STAND - lift - y * h],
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
  if (lift) {
    const px = len * 0.62,
      top = -STAND - lift - 0.12 * h;
    g.roundRect(px - 4, top, 8, -STAND + 4 - top, 3)
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line });
  }
  for (const e of s.extras ?? [])
    g.poly(poly(e))
      .fill(s.extrasLight ? paint.light : paint.line)
      .stroke({ width: 3, color: paint.line });
  for (const l of s.legs) g.poly(poly(l)).fill(paint.fill).stroke({ width: 3, color: paint.line });
  g.poly(poly(s.body)).fill(paint.fill).stroke({ width: 4, color: paint.line, join: 'round' });
  for (const k of s.marks ?? [])
    g.poly(poly(k.pts)).fill(k.fill).stroke({ width: 3, color: k.line, join: 'round' });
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
