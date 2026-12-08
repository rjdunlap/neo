import type { View } from '../../engine/view';
import { fountains, hasSigns, type Case } from './logic';

export interface Spot {
  x: number;
  y: number;
}

export interface CommissionerLayout {
  upright: boolean;
  /** Each point's center, in the case's order. */
  points: Spot[];
  /** A point's target edge: 100 on every view. */
  point: number;
  /** Each slot's lay/lift target, at its midpoint. */
  marks: Spot[];
  /** A mark's target edge: as large as fits without overlap, 100 at most and never under 64. */
  mark: number;
  /** Each fountain's dry-sign tag center (in `fountains(c)` order; used when `hasSigns(c)`). */
  tags: Spot[];
  /** A tag's target edge: 64. */
  tag: number;
  /** Open the spring, Show me, Clear. */
  buttons: Spot[];
  button: number;
  /** Where the channel counter is written. */
  counter: Spot;
  /**
   * The low wall between the quarters (the case's `wall`: level 4 and two-spring slopes), as polylines: drawing only, with
   * a gap wherever a stone or mark sits on its line (a gate for the channel crossing there). Empty without quarters.
   */
  wall: Spot[][];
}

const POINT = 100;
const BUTTON = 100;
const TAG = 64;
/** The grid is at least 6 wide; a case reaching further (level 4's east spring at 6.5) widens it. */
const GRID_W = 6;
/** The grown-up band's smallest target. */
export const MIN_MARK = 64;
/** The round's chrome to keep clear (as \`uprightProblems\` checks): Home and help top left, the guide bottom left. */
const HOME = { x: 115, y: 210 };
const GUIDE = { x: 150, y: 170 };
/** How far a mark may slide across its channel, tried in this order. */
const SLIDES = [0, 24, -24, 48, -48, 72, -72];
/** Offsets tried for a fountain's hanging dry-sign tag, preferring straight below the stone. */
const TAG_OFFSETS: Spot[] = [
  { x: 0, y: 84 },
  { x: 48, y: 72 },
  { x: -48, y: 72 },
  { x: 76, y: 38 },
  { x: -76, y: 38 },
  { x: 0, y: -84 },
];

/** Targets are round (`onTap`'s radius): two overlap when their centers are closer than the sum of their radii. */
export const overlaps = (a: Spot, sa: number, b: Spot, sb: number) =>
  Math.hypot(a.x - b.x, a.y - b.y) < (sa + sb) / 2 - 1e-6;

/**
 * Where The Water Commissioner puts things, pure so a test reads it at every view. Upright: the slope fills the screen
 * above a footer of three buttons, clear of the guide; the counter sits at the top right, clear of Home. Sideways: the
 * slope on the left, the buttons in a column on the right. The grid is stretched wider than tall where the view needs
 * it; `mirror` flips the slope left to right. Slot marks shrink together until no two targets overlap.
 */
export function commissionerLayout(
  v: Pick<View, 'w' | 'h' | 'upright'>,
  c: Case,
  mirror = false,
): CommissionerLayout {
  const upright = !!v.upright;
  const maxY = Math.max(...c.points.map((p) => p.y));
  const gridW = Math.max(GRID_W, ...c.points.map((p) => p.x));
  let left: number, right: number, top: number, bottom: number;
  let buttons: Spot[];
  let counter: Spot;
  if (upright) {
    left = 56;
    right = v.w - 56;
    const bY = v.h - 94;
    buttons = [0, 1, 2].map((i) => ({ x: 380 + i * 140, y: bY }));
    counter = { x: v.w / 2 + 40, y: 64 };
    top = 170;
    bottom = bY - BUTTON - 8;
  } else {
    const panel = v.w - 100;
    buttons = [0, 1, 2].map((i) => ({ x: panel, y: 300 + i * 130 }));
    counter = { x: panel, y: 150 };
    left = 215;
    right = Math.min(panel - 125, left + 6 * 140);
    top = 56;
    bottom = v.h - 56;
  }
  // A tall view does not stretch the slope past about 115 a row: it is centered instead.
  const uy = Math.min(115, (bottom - top) / maxY);
  const y0 = top + (bottom - top - uy * maxY) / 2;
  const ux = (right - left) / gridW;
  const grid = (p: Spot): Spot => ({ x: left + (mirror ? gridW - p.x : p.x) * ux, y: y0 + p.y * uy });
  // The wall never runs below the lowest row drawn (a slope whose lowest point is above row 9.8 keeps it on screen).
  const fullWall = (c.wall ?? []).map((p) => grid({ x: p.x, y: Math.min(p.y, maxY + 0.3) }));
  const points = c.points.map((p) => {
    const at = grid(p);
    // The home corner: a stone that would sit under Home and help moves right, clear of it.
    if (at.x - POINT / 2 < HOME.x && at.y - POINT / 2 < HOME.y) at.x = HOME.x + POINT / 2;
    // Likewise a stone over the guide's corner, bottom left, moves right (level 4's east house, mirrored, on a short view).
    if (at.x - POINT / 2 < GUIDE.x && at.y + POINT / 2 > v.h - GUIDE.y) at.x = GUIDE.x + POINT / 2;
    return at;
  });
  const inside = (m: Spot, size: number) =>
    m.x - size / 2 >= 0 &&
    m.x + size / 2 <= v.w &&
    m.y - size / 2 >= 0 &&
    m.y + size / 2 <= v.h &&
    !(m.x - size / 2 < HOME.x && m.y - size / 2 < HOME.y) &&
    !(m.x - size / 2 < GUIDE.x && m.y + size / 2 > v.h - GUIDE.y);
  const tags: Spot[] = [];
  if (hasSigns(c)) {
    for (const fi of fountains(c)) {
      const p = points[fi];
      const spot = TAG_OFFSETS.map((d) => ({ x: p.x + d.x, y: p.y + d.y })).find(
        (t) =>
          inside(t, TAG) &&
          !points.some((q) => overlaps(t, TAG, q, POINT)) &&
          !buttons.some((q) => overlaps(t, TAG, q, BUTTON)) &&
          !tags.some((q) => overlaps(t, TAG, q, TAG)),
      ) ?? { x: p.x, y: p.y + 84 };
      tags.push(spot);
    }
  }
  // Each mark sits at its channel's midpoint, or slides a little across the channel when the midpoint is too near a
  // stone; all marks share one size, the largest (up to 100, never under 64) at which every mark finds a place.
  const place = (size: number): Spot[] | null => {
    const placed: Spot[] = [];
    for (const [a, b] of c.slots) {
      const pa = points[a];
      const pb = points[b];
      const len = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      const nx = -(pb.y - pa.y) / len;
      const ny = (pb.x - pa.x) / len;
      const mid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
      const spot = SLIDES.map((k) => ({ x: mid.x + nx * k, y: mid.y + ny * k })).find(
        (m) =>
          inside(m, size) &&
          !points.some((p) => overlaps(m, size, p, POINT)) &&
          !tags.some((t) => overlaps(m, size, t, TAG)) &&
          !buttons.some((q) => overlaps(m, size, q, BUTTON)) &&
          !placed.some((q) => overlaps(m, size, q, size)),
      );
      if (!spot) return null;
      placed.push(spot);
    }
    return placed;
  };
  let mark = 100;
  let marks = place(mark);
  while (!marks && mark > MIN_MARK) marks = place((mark -= 2));
  if (!marks)
    marks = c.slots.map(([a, b]) => ({
      x: (points[a].x + points[b].x) / 2,
      y: (points[a].y + points[b].y) / 2,
    }));
  const wall = clearWall(fullWall, points, POINT, marks, mark);
  return {
    upright,
    points,
    point: POINT,
    marks,
    mark,
    tags,
    tag: TAG,
    buttons,
    button: BUTTON,
    counter,
    wall,
  };
}

/**
 * The drawn wall: the case's wall split into the runs that stay clear of every stone and mark on this view, so a gap
 * opens where a mark sits on the line (a gate for the channel crossing there). Level 4's wall is one clear run. Runs
 * are sampled every 2 units; a run shorter than 16 is left out.
 */
function clearWall(wall: Spot[], points: Spot[], point: number, marks: Spot[], mark: number): Spot[][] {
  const clear = (p: Spot) =>
    points.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= point / 2 + 6) &&
    marks.every((m) => Math.hypot(p.x - m.x, p.y - m.y) >= mark / 2 + 6);
  const runs: Spot[][] = [];
  let run: Spot[] = [];
  const close = () => {
    const len = run.slice(1).reduce((t, p, i) => t + Math.hypot(p.x - run[i].x, p.y - run[i].y), 0);
    if (len >= 16) runs.push(run);
    run = [];
  };
  for (let k = 0; k < wall.length - 1; k++) {
    const a = wall[k];
    const b = wall[k + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
    for (let i = k === 0 ? 0 : 1; i <= steps; i++) {
      const p = { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps };
      if (clear(p)) run.push(p);
      else close();
    }
  }
  close();
  return runs;
}
