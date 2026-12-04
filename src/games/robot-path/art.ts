import { Graphics } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import type { View } from '../../engine/view';
import { arrowIcon } from '../../ui/icons';
import { DIRECTIONS, type Direction } from './logic';

/** A program arrow pointing the way `dir` goes. */
export function arrow(dir: Direction) {
  const g = arrowIcon(1);
  g.rotation = (DIRECTIONS.indexOf(dir) * Math.PI) / 2 - Math.PI / 2;
  return g;
}

/**
 * The call mark (level 15): three short bars, a little list of steps, in cream. The same mark sits in the palette, in the
 * Start here row and beside the Do this heading, so the purple tile always means "run that list".
 */
export function callMark(scale = 1): Graphics {
  const g = new Graphics();
  for (const dy of [-16, 0, 16]) g.roundRect(-22, dy - 4, dy === 0 ? 44 : 32, 8, 4).fill(cream);
  g.scale.set(scale);
  return g;
}

/** Pale floorboards: the wood swatch's light tone, softened toward the oatmeal paper. */
const FLOOR = 0xf4e0c2;

/**
 * The playroom the robot drives in: a floor of long boards (light wood, staggered seams) and a stitched rug under the
 * board, so the grid sits somewhere instead of on a bare sheet. `board` is the grid's outer edge in design units; the
 * rug's margin stays outside every tap target. Redraw on resize only.
 */
export function playroom(
  g: Graphics,
  v: View,
  board: { x: number; y: number; w: number; h: number },
): Graphics {
  g.clear().rect(0, 0, v.w, v.h).fill(FLOOR);
  const plank = 92;
  for (let row = 0, y = plank; y < v.h; row++, y += plank) {
    g.moveTo(0, y).lineTo(v.w, y);
    for (let x = ((row * 233) % 420) + 60; x < v.w; x += 420) g.moveTo(x, y - plank + 6).lineTo(x, y - 6);
  }
  g.stroke({ width: 2.5, color: wood.fill, alpha: 0.45, cap: 'round' });
  for (let row = 0, y = plank / 2; y < v.h; row++, y += plank)
    for (let x = ((row * 151) % 300) + 90; x < v.w; x += 300)
      g.moveTo(x, y - 3).quadraticCurveTo(x + 12, y + 3, x + 26, y - 1);
  g.stroke({ width: 1.5, color: wood.fill, alpha: 0.35, cap: 'round' });
  const m = 26;
  const r = { x: board.x - m, y: board.y - m, w: board.w + 2 * m, h: board.h + 2 * m };
  g.roundRect(r.x, r.y, r.w, r.h, 26).fill(swatch.blue.light).stroke({ width: 4, color: swatch.blue.fill });
  // Running stitches just inside the rug's edge, and a short fringe on its two ends.
  const s = 11;
  const dash = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d + 9 <= len; d += 18) {
      const a = d / len;
      const b = (d + 9) / len;
      g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a).lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
    }
  };
  dash(r.x + 26, r.y + s, r.x + r.w - 26, r.y + s);
  dash(r.x + 26, r.y + r.h - s, r.x + r.w - 26, r.y + r.h - s);
  dash(r.x + s, r.y + 26, r.x + s, r.y + r.h - 26);
  dash(r.x + r.w - s, r.y + 26, r.x + r.w - s, r.y + r.h - 26);
  g.stroke({ width: 2.5, color: swatch.blue.fill, cap: 'round' });
  for (let x = r.x + 30; x <= r.x + r.w - 30; x += 16)
    g.moveTo(x, r.y + 1)
      .lineTo(x, r.y - 9)
      .moveTo(x, r.y + r.h - 1)
      .lineTo(x, r.y + r.h + 9);
  g.stroke({ width: 3, color: swatch.blue.fill, cap: 'round' });
  return g;
}
