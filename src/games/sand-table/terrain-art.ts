import type { Graphics, PointData } from 'pixi.js';
import { wood } from '../../art/palette';
import { MOVED, MOVED_LINE, SAND, SAND_LINE, drawDuneFlag, drawPathStones, drawSandFence } from './art';
import { COLS, duneMarks, pieceCols, type DuneSetup, type SandLayout, type Wind } from './logic';

/** Centre of a tray column, and the height of its sand in on-screen coordinates. */
export function columnX(layout: SandLayout, column: number): number {
  return layout.tray.x + (column + 0.5) * layout.colW;
}

export function surfaceY(layout: SandLayout, height: number): number {
  return layout.tray.y + layout.tray.h - height * layout.rowH;
}

export function drawSandSurface(
  g: Graphics,
  layout: SandLayout,
  heights: readonly number[],
  speckles: readonly PointData[],
) {
  const t = layout.tray;
  g.clear();
  const pts = heights.map((h, c) => ({ x: columnX(layout, c), y: surfaceY(layout, h) }));
  g.moveTo(t.x, t.y + t.h);
  g.lineTo(t.x, pts[0].y);
  g.lineTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    g.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  g.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  g.lineTo(t.x + t.w, pts[pts.length - 1].y);
  g.lineTo(t.x + t.w, t.y + t.h);
  g.closePath().fill(SAND).stroke({ width: 4, color: SAND_LINE, join: 'round' });
  for (const s of speckles) {
    const x = t.x + s.x * t.w;
    const col = Math.min(COLS - 1, Math.floor(s.x * COLS));
    const y = t.y + t.h - s.y * (heights[col] * layout.rowH);
    if (heights[col] * layout.rowH > 8) g.circle(x, y, 2.2).fill({ color: SAND_LINE, alpha: 0.55 });
  }
}

export function drawTrayRim(g: Graphics, layout: SandLayout) {
  const t = layout.tray;
  // The tray's front lip, so the sand sits inside it.
  g.clear()
    .roundRect(t.x - 4, t.y + t.h - 10, t.w + 8, 16, 6)
    .fill(wood.light)
    .stroke({ width: 4, color: wood.line });
  // Rim marks at the top of the tray: the line a column cannot pass.
  g.moveTo(t.x, t.y)
    .lineTo(t.x + t.w, t.y)
    .stroke({ width: 3, color: SAND_LINE, alpha: 0.35 });
}

export function drawLiftableGrains(
  g: Graphics,
  layout: SandLayout,
  heights: readonly number[],
  columns: readonly number[],
  alpha: number,
) {
  for (const c of columns) {
    const x = columnX(layout, c);
    const y = surfaceY(layout, heights[c]) + layout.rowH * 0.45;
    g.circle(x, y, 11).fill({ color: 0xfff3a0, alpha: alpha * 0.8 });
    g.circle(x, y, 7).fill(SAND).stroke({ width: 2, color: MOVED_LINE, alpha });
  }
}

export function drawBreezeTrace(
  g: Graphics,
  layout: SandLayout,
  heights: readonly number[],
  before: readonly number[],
  after: readonly number[],
  hintPath: readonly PointData[],
) {
  // where the sand grew keeps a different tint: one tinted grain per grain gained, just under the surface
  for (let c = 0; c < COLS; c++) {
    const grew = Math.round(Math.min(heights[c], after[c]) - before[c]);
    for (let k = 0; k < grew; k++)
      g.circle(
        columnX(layout, c),
        surfaceY(layout, heights[c]) + (k + 0.75) * layout.rowH,
        Math.min(16, layout.rowH * 0.32),
      )
        .fill(MOVED)
        .stroke({ width: 3, color: MOVED_LINE });
  }
  // the surface from before, dashed
  const pts = before.map((h, c) => ({ x: columnX(layout, c), y: surfaceY(layout, h) }));
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    for (let k = 0; k < 3; k++) {
      const t0 = k / 3;
      const t1 = t0 + 0.2;
      g.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0).lineTo(
        a.x + (b.x - a.x) * t1,
        a.y + (b.y - a.y) * t1,
      );
    }
  }
  g.stroke({ width: 4, color: wood.line, alpha: 0.8, cap: 'round' });
  for (const d of hintPath) g.circle(d.x, d.y, 5).fill(MOVED_LINE);
}

export function placedPieceColumns(
  setup: DuneSetup,
  placed: readonly number[],
  wind: Wind,
  kind: 'mat' | 'fence',
): number[] {
  return placed
    .filter((spot) => setup.spots[spot].kind === kind)
    .flatMap((spot) => pieceCols(setup.spots[spot], wind));
}

export function drawDuneMarks(
  g: Graphics,
  layout: SandLayout,
  heights: readonly number[],
  setup: DuneSetup,
  { placed, wind, start }: { placed: readonly number[]; wind: Wind; start: readonly number[] },
) {
  g.clear();
  const { path, flag } = duneMarks(setup, wind);
  for (const c of path)
    drawPathStones(
      g,
      columnX(layout, c) - layout.colW / 2 + 6,
      columnX(layout, c) + layout.colW / 2 - 6,
      surfaceY(layout, heights[c]),
      heights[c] > start[c] + 0.5,
    );
  // the flag stands beside the fence spot at its column, so both show
  const fx = columnX(layout, flag) + (wind === 'left' ? 1 : -1) * layout.colW * 0.3;
  drawDuneFlag(
    g,
    fx,
    surfaceY(layout, heights[flag]),
    surfaceY(layout, start[flag] + setup.gain),
    columnX(layout, flag) - layout.colW * 0.7,
    columnX(layout, flag) + layout.colW * 0.7,
    heights[flag] >= start[flag] + setup.gain - 0.05,
  );
  for (const c of placedPieceColumns(setup, placed, wind, 'fence'))
    drawSandFence(g, columnX(layout, c), surfaceY(layout, heights[c]) + 4, layout.rowH);
  const by = layout.tray.y + layout.tray.h + 8;
  setup.spots.forEach((piece, k) => {
    const cols = pieceCols(piece, wind);
    const cx = (columnX(layout, cols[0]) + columnX(layout, cols[cols.length - 1])) / 2;
    const on = placed.includes(k);
    g.poly([cx, by, cx - 13, by + 16, cx + 13, by + 16]).fill(on ? 0xffd54a : 0xffffff);
    if (!on)
      g.circle(cx, surfaceY(layout, Math.max(...cols.map((c) => heights[c]))) - 16, 10).stroke({
        width: 3,
        color: SAND_LINE,
        alpha: 0.8,
      });
  });
}
