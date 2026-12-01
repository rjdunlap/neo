// Observatory Files' drawings, all Graphics from the shared palette: the invented sky chart and its three patterns, the
// land that hides part of it from each viewpoint, and the record cards' marks.
import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { MASKS, PATTERNS, START, type Fact, type Pattern, type Viewpoint } from './logic';

const NIGHT = 0x26305a;
const NIGHT_EDGE = 0x161c3a;
const STAR = swatch.yellow.fill;
const STAR_LINE = swatch.yellow.light;
const HILL = swatch.green.line;
const HILL_EDGE = 0x2f6a22;
const TREE = 0x3d7d2c;

/** A point at `deg` counterclockwise from straight up, `d` from the middle. */
export const polar = (deg: number, d: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: -d * Math.sin(a), y: -d * Math.cos(a) };
};

const POINTS: Record<Pattern, readonly [number, number][]> = {
  zigzag: [
    [-27, 9],
    [-9, -9],
    [9, 9],
    [27, -9],
  ],
  ring: Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return [Math.round(18 * Math.cos(a)), Math.round(18 * Math.sin(a))] as [number, number];
  }),
  ladder: [
    [-10, -20],
    [-10, 0],
    [-10, 20],
    [10, -20],
    [10, 0],
    [10, 20],
  ],
};
const LINES: Record<Pattern, readonly [number, number][]> = {
  zigzag: [
    [0, 1],
    [1, 2],
    [2, 3],
  ],
  ring: [0, 1, 2, 3, 4, 5].map((i) => [i, (i + 1) % 6] as [number, number]),
  ladder: [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
    [0, 3],
    [1, 4],
    [2, 5],
  ],
};

/** One pattern at (x, y), `s` times its chart size, turned `rot` radians. */
export function drawPattern(g: Graphics, p: Pattern, x: number, y: number, s = 1, rot = 0) {
  const pts = POINTS[p].map(([px, py]) => {
    const c = Math.cos(rot);
    const n = Math.sin(rot);
    return { x: x + s * (px * c - py * n), y: y + s * (px * n + py * c) };
  });
  for (const [a, b] of LINES[p])
    g.moveTo(pts[a].x, pts[a].y)
      .lineTo(pts[b].x, pts[b].y)
      .stroke({ width: Math.max(2, 3 * s), color: STAR_LINE, alpha: 0.8 });
  for (const q of pts) star(g, q.x, q.y, 6 * s);
}

function star(g: Graphics, x: number, y: number, r: number, color: number = STAR) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    pts.push(x + d * Math.cos(a), y + d * Math.sin(a));
  }
  g.poly(pts).fill(color);
}

/** The chart disk that turns: night sky, the three patterns at their starting places, the still star at its middle. */
export function chartArt(r: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, r).fill(NIGHT).stroke({ width: 6, color: NIGHT_EDGE });
  // A few faint background stars, fixed to the chart so its turning shows.
  for (let i = 0; i < 18; i++) {
    const p = polar((i * 137) % 360, r * (0.25 + ((i * 53) % 70) / 100));
    g.circle(p.x, p.y, 2).fill({ color: cream, alpha: 0.5 });
  }
  for (const p of PATTERNS) {
    const at = polar(START[p], r * 0.64);
    // Patterns sit upright at setting 0 and turn with the chart.
    drawPattern(g, p, at.x, at.y, r / 200, (-START[p] * Math.PI) / 180);
  }
  star(g, 0, 0, 14, cream);
  c.addChild(g);
  return c;
}

/** The land over the chart from a viewpoint: hill wedges, and the dock's tree. Drawn into `g` (cleared first). */
export function drawLand(g: Graphics, view: Viewpoint, r: number) {
  g.clear();
  const inner = r * 0.33;
  const outer = r + 4;
  for (const [key, cover] of Object.entries(MASKS[view])) {
    const deg = Number(key);
    const pts: number[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const p = polar(deg - 22.5 + (45 * i) / steps, outer);
      pts.push(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = polar(deg - 22.5 + (45 * i) / steps, inner);
      pts.push(p.x, p.y);
    }
    if (cover === 'hill') g.poly(pts).fill(HILL).stroke({ width: 3, color: HILL_EDGE });
    else {
      g.poly(pts).fill({ color: NIGHT_EDGE, alpha: 0.85 });
      const mid = polar(deg, r * 0.68);
      const s = r / 200;
      g.rect(mid.x - 8 * s, mid.y + 10 * s, 16 * s, 64 * s).fill(swatch.brown.line);
      for (const [dx, dy, rr] of [
        [0, -18, 40],
        [-26, 8, 30],
        [26, 8, 30],
        [0, 22, 32],
      ])
        g.circle(mid.x + dx * s, mid.y + dy * s, rr * s)
          .fill(TREE)
          .stroke({ width: 3, color: HILL_EDGE });
    }
  }
}

/** A small picture of a viewpoint: the dock's planks by water, or a figure on top of a hill. */
export function viewArt(view: Viewpoint, s = 1): Graphics {
  const g = new Graphics();
  if (view === 'dock') {
    g.roundRect(-40 * s, 10 * s, 80 * s, 16 * s, 4 * s).fill(swatch.blue.light);
    g.rect(-30 * s, -2 * s, 52 * s, 10 * s)
      .fill(swatch.brown.fill)
      .stroke({ width: 2, color: swatch.brown.line });
    for (const x of [-26, -4, 18]) g.rect(x * s, 8 * s, 5 * s, 16 * s).fill(swatch.brown.line);
    g.circle(28 * s, -18 * s, 14 * s).fill(TREE);
    g.rect(26 * s, -6 * s, 5 * s, 16 * s).fill(swatch.brown.line);
  } else {
    g.moveTo(-42 * s, 26 * s)
      .quadraticCurveTo(0, -30 * s, 42 * s, 26 * s)
      .closePath()
      .fill(swatch.green.fill)
      .stroke({ width: 3, color: swatch.green.line });
  }
  // The watcher.
  const y = view === 'dock' ? -10 : -12;
  g.circle(-6 * s, (y - 12) * s, 6 * s).fill(ink);
  g.moveTo(-6 * s, (y - 6) * s)
    .lineTo(-6 * s, (y + 8) * s)
    .stroke({ width: 4 * s, color: ink, cap: 'round' });
  return g;
}

export function tickArt(g: Graphics, x: number, y: number, s = 1) {
  g.moveTo(x - 14 * s, y)
    .lineTo(x - 4 * s, y + 11 * s)
    .lineTo(x + 15 * s, y - 12 * s)
    .stroke({ width: 7 * s, color: swatch.green.line, cap: 'round', join: 'round' });
}
export function crossArt(g: Graphics, x: number, y: number, s = 1) {
  for (const d of [-1, 1])
    g.moveTo(x - 12 * s, y - 12 * d * s)
      .lineTo(x + 12 * s, y + 12 * d * s)
      .stroke({ width: 7 * s, color: swatch.red.fill, cap: 'round' });
}
export function arrowArt(dir: -1 | 1, s = 1): Graphics {
  const g = new Graphics();
  // A curved arrow: the chart turning back (-1) or on (1).
  g.arc(0, 6 * s, 24 * s, Math.PI * 1.1, Math.PI * 1.9).stroke({ width: 7 * s, color: ink, cap: 'round' });
  const end = dir === 1 ? -1 : 1;
  const tip = { x: -end * 24 * s * Math.cos(Math.PI * 0.1), y: 6 * s - 24 * s * Math.sin(Math.PI * 0.1) };
  g.poly([tip.x - 10 * s, tip.y - 2 * s, tip.x + 10 * s, tip.y - 2 * s, tip.x, tip.y + 14 * s]).fill(ink);
  return g;
}
export function questionMark(g: Graphics, x: number, y: number, s = 1) {
  g.moveTo(x - 10 * s, y - 8 * s)
    .arc(x, y - 8 * s, 10 * s, Math.PI, Math.PI * 2.4)
    .stroke({
      width: 6 * s,
      color: swatch.purple.line,
      cap: 'round',
    });
  g.moveTo(x + 3 * s, y + 2 * s)
    .lineTo(x, y + 7 * s)
    .stroke({ width: 6 * s, color: swatch.purple.line, cap: 'round' });
  g.circle(x, y + 16 * s, 4 * s).fill(swatch.purple.line);
}

/** One fact of a drawing in a row: the pattern on a scrap of night, then its mark (tick, cross, up arrow or tree). */
export function drawFact(g: Graphics, f: Fact, x: number, y: number, s: number, asking = false) {
  g.roundRect(x - 34 * s, y - 24 * s, 64 * s, 48 * s, 8 * s).fill(NIGHT);
  drawPattern(g, f.p, x - 2 * s, y, 0.75 * s);
  const mx = x + 52 * s;
  if (asking) questionMark(g, mx + 24 * s, y - 4 * s, s);
  if (f.cover === 'tree') {
    g.circle(mx, y - 6 * s, 14 * s).fill(TREE);
    g.rect(mx - 3 * s, y + 4 * s, 6 * s, 14 * s).fill(swatch.brown.line);
  } else if (f.at === 0) {
    g.moveTo(mx, y + 18 * s)
      .lineTo(mx, y - 14 * s)
      .stroke({ width: 6 * s, color: ink, cap: 'round' });
    g.poly([mx - 10 * s, y - 8 * s, mx + 10 * s, y - 8 * s, mx, y - 22 * s]).fill(ink);
    star(g, mx + 18 * s, y + 14 * s, 8 * s, swatch.yellow.line);
  } else if (!asking) (f.show ? tickArt : crossArt)(g, mx, y, s);
}

/** The hub icon and the sticker: the chart with a crescent of hill. */
export function iconArt(size = 200): Container {
  const c = new Container();
  const r = size / 2;
  c.addChild(chartArt(r));
  const land = new Graphics();
  drawLand(land, 'hilltop', r);
  c.addChild(land);
  return c;
}
