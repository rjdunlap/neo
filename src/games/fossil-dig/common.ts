import { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { FLAGS, leafOf, leafOutline, STONE_H, STONE_W, type FlagId, type LeafId, type Pt } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const STONE = { fill: 0xb9ab98, line: 0x8c7d6a, print: 0x857766, printLine: 0x5e5246 };
export const DUST = { fill: 0xe6d3a8, line: 0xc4ab7a };
export const LEAF = { fill: swatch.green.fill, line: swatch.green.line, vein: swatch.green.light };
export const FLAG_COLOR: Record<FlagId, { fill: number; line: number }> = {
  red: swatch.red,
  blue: swatch.blue,
  yellow: swatch.yellow,
};

/* Art -------------------------------------------------------------------------------------------- */

export function polyOf(pts: Pt[]): number[] {
  return pts.flatMap((p) => [p.x, p.y]);
}

/** The leaf's centre and the ends of its veins, in stone units. */
export function veins(id: LeafId): { stem: [Pt, Pt]; lines: [Pt, Pt][] } {
  if (leafOf(id).outline === 'lobed') {
    const c = { x: 0, y: 15 };
    const lines: [Pt, Pt][] = [0, 1, 2, 3, 4].map((k) => {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
      return [c, { x: c.x + Math.cos(a) * 128 * 0.85 * 1.25, y: c.y + Math.sin(a) * 128 * 0.85 }];
    });
    return {
      stem: [
        { x: 0, y: 55 },
        { x: 0, y: 120 },
      ],
      lines,
    };
  }
  const tilt = -0.32,
    at = (t: number): Pt => ({ x: 175 * t * Math.cos(tilt), y: 175 * t * Math.sin(tilt) });
  return {
    stem: [at(-0.95), at(-1.18)],
    lines: [
      [at(-0.95), at(0.92)],
      ...[-0.5, 0, 0.5].flatMap((t): [Pt, Pt][] => [
        [at(t), { x: at(t + 0.25).x + 30, y: at(t + 0.25).y - 40 }],
        [at(t), { x: at(t + 0.25).x - 20, y: at(t + 0.25).y + 45 }],
      ]),
    ],
  };
}

/** A leaf as a green pinned leaf (a reference) or as a print pressed into the stone. */
export function leafArt(id: LeafId, kind: 'leaf' | 'print'): Graphics {
  const g = new Graphics();
  const pts = leafOutline(id);
  const v = veins(id);
  const fill = kind === 'leaf' ? LEAF.fill : STONE.print,
    line = kind === 'leaf' ? LEAF.line : STONE.printLine;
  const vein = kind === 'leaf' ? LEAF.vein : STONE.printLine;
  g.moveTo(v.stem[0].x, v.stem[0].y)
    .lineTo(v.stem[1].x, v.stem[1].y)
    .stroke({ width: 10, color: line, cap: 'round' });
  g.poly(polyOf(pts))
    .fill(fill)
    .stroke({ width: kind === 'leaf' ? 7 : 6, color: line, join: 'round' });
  for (const [a, b] of v.lines) g.moveTo(a.x, a.y).lineTo(b.x, b.y);
  g.stroke({ width: 5, color: vein, cap: 'round', alpha: kind === 'leaf' ? 1 : 0.7 });
  return g;
}

export function flagArt(id: FlagId, size = 1): Graphics {
  const f = FLAGS.find((x) => x.id === id)!,
    c = FLAG_COLOR[id];
  const g = new Graphics()
    .moveTo(-30 * size, 48 * size)
    .lineTo(-30 * size, -46 * size)
    .stroke({ width: 7 * size, color: wood.line, cap: 'round' });
  const cx = 8 * size,
    cy = -20 * size,
    r = 26 * size;
  if (f.shape === 'circle') g.circle(cx, cy, r);
  else if (f.shape === 'triangle') g.poly([cx - r, cy + r * 0.85, cx, cy - r, cx + r, cy + r * 0.85]);
  else g.rect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8);
  return g.fill(c.fill).stroke({ width: 5 * size, color: c.line, join: 'round' });
}

export function stoneBase(): Graphics {
  const g = new Graphics()
    .roundRect(-STONE_W / 2, -STONE_H / 2, STONE_W, STONE_H, 36)
    .fill(STONE.fill)
    .stroke({ width: 8, color: STONE.line });
  for (const [x, y, r] of [
    [-150, -110, 6],
    [130, -100, 5],
    [160, 95, 7],
    [-170, 100, 5],
    [40, 120, 4],
    [-60, -125, 4],
  ])
    g.circle(x, y, r);
  return g.fill({ color: STONE.line, alpha: 0.5 });
}
