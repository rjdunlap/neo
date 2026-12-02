import type { Box, Spot } from './lands';

export type Point = { x: number; y: number };

/** How far in front of a row of games' feet the trail runs, as a share of the drawing box's height. */
const FRONT = 0.3;

/**
 * The trail through a place ("Next door", the scenery pass of 2026-12-02): in from the left edge (`from`), along the
 * front of each row of spots in turn, back and forth like a board game's path, and out at the right edge (`to`). Each
 * row is the spots sharing a y (`landLayout` lays them in rows). Where the last row runs right to left, the trail ends at
 * its left end and a branch leaves it part way along for the right edge, so it always reaches both. Returns one or two lines of points; the first is the main trail.
 */
export function trailLines(
  spots: readonly Spot[],
  box: Box,
  view: { w: number },
  from: Point,
  to: Point,
): Point[][] {
  const rows = [...new Set(spots.map((s) => Math.round(s.y)))]
    .sort((a, b) => a - b)
    .map((y) => spots.filter((s) => Math.round(s.y) === y).map((s) => s.x));
  if (!rows.length) return [[from, to]];
  const ys = [...new Set(spots.map((s) => Math.round(s.y)))].sort((a, b) => a - b);
  const reach = box.w * 0.5 + 12;
  const turn = box.w * 0.25;
  const lo = 30;
  const hi = view.w - 30;
  const main: Point[] = [from];
  const ends: { a: number; b: number; y: number; right: boolean }[] = [];
  rows.forEach((xs, r) => {
    const y = ys[r] + box.h * FRONT;
    const a = Math.max(lo, Math.min(...xs) - reach);
    const b = Math.min(hi, Math.max(...xs) + reach);
    const right = r % 2 === 0;
    const [x0, x1] = right ? [a, b] : [b, a];
    if (r > 0) {
      // Round the end of the row above, out past its last spot, then into this row.
      const prev = main[main.length - 1];
      const out = right
        ? Math.max(lo, Math.min(prev.x, x0) - turn)
        : Math.min(hi, Math.max(prev.x, x0) + turn);
      main.push({ x: out, y: (prev.y + y) / 2 });
    }
    main.push({ x: x0, y }, { x: x1, y });
    ends.push({ a, b, y, right });
  });
  const last = ends[ends.length - 1];
  if (last.right) {
    main.push(to);
    return [main];
  }
  // The last row runs back to the left, where the trail ends; a branch leaves it part way along and curls down to the
  // right edge.
  const x = last.a + (last.b - last.a) * 0.6;
  return [main, [{ x, y: last.y }, { x: last.b, y: (last.y + to.y) / 2 + 20 }, to]];
}
