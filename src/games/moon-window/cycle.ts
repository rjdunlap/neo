// Eight samples of the lunar cycle and their shared geometry.

/** Eight samples of one smooth cycle, `k = 0..7`, about 3.7 days apart; not eight named phases and not eight nights. */
export const STOPS = 8;
export const ALL_STOPS = Array.from({ length: STOPS }, (_, k) => k);
/** The Moon's angle from the Sun direction at stop `k`. */
const theta = (k: number) => (k * Math.PI) / 4;
/** How much of the Moon's face is lit at stop `k`: 0 at k 0, half at k 2 and 6, all at k 4. */
export const lit = (k: number) => (1 - Math.cos(theta(k))) / 2;
/** The next view, some days later; time only moves forward and wraps around. */
export const later = (k: number) => (k + 1) % STOPS;

/** The five amounts the game names; the words are fixed and never a phase name. */
export type Amount = 'none' | 'slice' | 'half' | 'most' | 'full';
export const AMOUNT_WORDS: Record<Amount, string> = {
  none: 'no light',
  slice: 'a little light',
  half: 'half',
  most: 'most',
  full: 'all',
};
export function amountOf(k: number): Amount {
  const f = lit(k);
  return f < 0.01 ? 'none' : f < 0.3 ? 'slice' : f < 0.7 ? 'half' : f < 0.99 ? 'most' : 'full';
}
/** The spoken line for a view. */
export const viewLine = (k: number) => `moonwindow.view.${amountOf(k)}` as const;

export interface Point {
  x: number;
  y: number;
}

/**
 * The lit region of a Moon of radius `r` at stop `k`, as a closed polygon around (0, 0): the half disk on the lit side
 * joined to half an ellipse whose horizontal semi-axis is `r × |cos theta|` (the projected terminator of a lit sphere,
 * never a straight pie wedge). The lit side is the right for k 1–3 and the left for k 5–7, one fixed convention.
 * Empty at k 0; the whole disk at k 4.
 */
export function moonShape(k: number, r: number, steps = 48): Point[] {
  const c = Math.cos(theta(k));
  if (lit(k) < 1e-9) return [];
  if (lit(k) > 1 - 1e-9)
    return Array.from({ length: steps * 2 }, (_, i) => ({
      x: r * Math.cos((i / (steps * 2)) * Math.PI * 2),
      y: r * Math.sin((i / (steps * 2)) * Math.PI * 2),
    }));
  const side = k < 4 ? 1 : -1;
  // A crescent's terminator bulges toward the lit side; a mostly lit Moon's bulges into the dark side.
  const bulge = c > 0 ? side : -side;
  const a = r * Math.abs(c);
  const pts: Point[] = [];
  // Down the outer edge on the lit side, from the top to the bottom.
  for (let i = 0; i <= steps; i++) {
    const phi = (i / steps) * Math.PI;
    pts.push({ x: side * r * Math.sin(phi), y: -r * Math.cos(phi) });
  }
  // Back up along the terminator ellipse, from the bottom to the top.
  for (let i = 1; i < steps; i++) {
    const phi = (i / steps) * Math.PI;
    pts.push({ x: bulge * a * Math.sin(phi), y: r * Math.cos(phi) });
  }
  return pts;
}

/** The signed area of a closed polygon, for the tests (shoelace). */
export function polygonArea(pts: Point[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    s += p.x * q.y - q.x * p.y;
  }
  return Math.abs(s) / 2;
}

/** Two cards differ in how much is lit by at least this, so a board is never a mirrored twin or mostly lit against full. */
export const MIN_DIFFERENCE = 0.3;
export const differsEnough = (a: number, b: number) => Math.abs(lit(a) - lit(b)) >= MIN_DIFFERENCE - 1e-9;

/** The stop that lights the same amount on the other side: 1 and 7, 2 and 6, 3 and 5 (0 and 4 are their own). */
export const mirrorOf = (k: number) => (STOPS - k) % STOPS;

/**
 * Where stop `k` sits in the orbit picture, seen from above the Earth's north pole with the Sun's light from the right
 * (+x): `theta` counterclockwise from +x, in screen units (y down). Stop 0 is on the Sun's side, 2 above the Earth, 4 on
 * the far side, 6 below; going later is counterclockwise, as the real Moon goes seen from the north.
 */
export function orbitPoint(k: number, R: number): Point {
  return { x: R * Math.cos(theta(k)), y: -R * Math.sin(theta(k)) };
}

/** The stops the Moon passes going forward (counterclockwise) from `from` to `to`, `to` included. */
export function pathTo(from: number, to: number): number[] {
  const out: number[] = [];
  for (let k = later(from); out.length < STOPS; k = later(k)) {
    out.push(k);
    if (k === to) break;
  }
  return out;
}
