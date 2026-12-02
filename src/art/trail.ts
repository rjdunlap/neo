import { Graphics } from 'pixi.js';
import type { Box, Spot } from '../content/lands';
import type { Point } from '../content/trail';
import { toward } from './palette';

/** The points of a line rounded through its corners (each corner a curve between the middles of its two sides). */
export function smoothLine(pts: readonly Point[], step = 10): Point[] {
  if (pts.length < 3) return pts.slice();
  const out: Point[] = [pts[0]];
  const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let from = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i];
    const to = mid(c, pts[i + 1]);
    const n = Math.max(
      2,
      Math.ceil((Math.hypot(c.x - from.x, c.y - from.y) + Math.hypot(to.x - c.x, to.y - c.y)) / step),
    );
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      out.push({
        x: u * u * from.x + 2 * u * t * c.x + t * t * to.x,
        y: u * u * from.y + 2 * u * t * c.y + t * t * to.y,
      });
    }
    from = to;
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A ribbon `width` wide along a line, as one closed outline (left side out, right side back). */
function ribbon(pts: readonly Point[], width: number): number[] {
  const left: number[] = [];
  const right: number[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    // A little wobble, as if cut with scissors.
    const w = (width / 2) * (1 + Math.sin(i * 0.7) * 0.05);
    left.push(p.x + nx * w, p.y + ny * w);
    right.unshift(p.x - nx * w, p.y - ny * w);
  });
  return [...left, ...right];
}

/**
 * A place's trail ("Next door", 2026-12-02) in its own colour, `width` wide, with a few flat stones worn into it, and a
 * clearing of paler ground under each spot along it, so the games stand in the place rather than on a plain lawn.
 */
export function drawTrail(
  g: Graphics,
  lines: readonly (readonly Point[])[],
  spots: readonly Spot[],
  box: Box,
  look: { path: number; clearing: number },
  width: number,
) {
  for (const s of spots) g.ellipse(s.x, s.y + 4, box.w * 0.46, box.h * 0.13).fill(look.clearing);
  const curves = lines.map((l) => smoothLine(l));
  for (const c of curves) g.poly(ribbon(c, width)).fill(look.path);
  const stone = toward(look.path, 0xffffff, 0.3);
  const dent = toward(look.path, 0x000000, 0.08);
  for (const c of curves)
    for (let i = 8; i < c.length - 4; i += 23) {
      const p = c[i];
      const side = (i * 7) % 3 === 0 ? 1 : -1;
      g.ellipse(p.x + side * width * 0.2, p.y + side * 4, width * 0.11, width * 0.06).fill(
        i % 2 ? stone : dent,
      );
    }
}
