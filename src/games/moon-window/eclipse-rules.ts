import type { Rng } from '../../engine/random';
import { ALL_STOPS, amountOf, pathTo, STOPS, type Amount } from './cycle';

// Levels 9–10, Eclipses ------------------------------------------------------------------------------------------------

/** The stop where Earth's shadow falls (opposite the Sun) and the one between the Sun and Earth. */
export const SHADOW_STOP = 4;
export const SOLAR_STOP = 0;

/** What a level-9 record card asks for: an amount lit outside Earth's shadow, the eclipsed full Moon, or the solar line-up. */
export type EclipseTarget =
  { kind: 'phase'; amount: 'slice' | 'half' | 'most' } | { kind: 'lunar' } | { kind: 'solar' };
/** What the window shows from stop `k`: no Moon, the darkened copper full Moon in Earth's shadow, or an amount lit. */
export type EclipseView = 'none' | 'lunar' | Amount;
export function eclipseView(k: number): EclipseView {
  if (k === SOLAR_STOP) return 'none';
  if (k === SHADOW_STOP) return 'lunar';
  return amountOf(k);
}
/** Every stop whose arrangement fits the card: both mirror stops for an amount, stop 4 alone for the shadow, 0 alone for the Sun. */
export function matchingStops(t: EclipseTarget): number[] {
  if (t.kind === 'lunar') return [SHADOW_STOP];
  if (t.kind === 'solar') return [SOLAR_STOP];
  return ALL_STOPS.filter((k) => eclipseView(k) === t.amount);
}
export interface EclipseBoard {
  target: EclipseTarget;
  start: number;
}
export const ECLIPSE_BOARDS = 3;
export const AUTHORED_ECLIPSE: EclipseBoard[] = [
  { target: { kind: 'phase', amount: 'slice' }, start: 3 },
  { target: { kind: 'lunar' }, start: 2 },
  { target: { kind: 'solar' }, start: 6 },
];
const OUTSIDE = [1, 2, 3, 5, 6, 7];
export function eclipseBoards(rng: Rng, authored: boolean): EclipseBoard[] {
  if (authored) return AUTHORED_ECLIPSE.map((b) => ({ ...b, target: { ...b.target } }));
  const amount = rng.pick(['slice', 'half', 'most'] as const);
  const phase: EclipseTarget = { kind: 'phase', amount };
  const fits = matchingStops(phase);
  return [
    { target: phase, start: rng.pick(ALL_STOPS.filter((k) => !fits.includes(k) && k !== SHADOW_STOP)) },
    { target: { kind: 'lunar' }, start: rng.pick(OUTSIDE) },
    { target: { kind: 'solar' }, start: rng.pick(OUTSIDE) },
  ];
}
/** The matching stop the Moon reaches soonest going forward (lowest stop on a tie); where it is, if that fits. */
export function eclipseHint(b: EclipseBoard, pos: number): number {
  const fits = matchingStops(b.target);
  if (fits.includes(pos)) return pos;
  return [...fits].sort((a, c) => pathTo(pos, a).length - pathTo(pos, c).length || a - c)[0];
}

/** `again`: a wrong Check already counted on this board, said again without counting. */
export type EclipseCheck = 'right' | 'wrong' | 'again' | 'ignore';

/**
 * Level 9's round: the Moon moves freely to any stop; Check at a stop that does not fit is one miss per distinct stop per
 * board. Two misses (or Show a hint) glow the nearest fitting stop, which counts one hint, at most one per board.
 */
export class EclipseRound {
  index = 0;
  misses = 0;
  hints = 0;
  at: number;
  readonly checked = new Set<number>();
  hinted = false;
  constructor(readonly boards: EclipseBoard[]) {
    this.at = boards[0].start;
  }
  get board(): EclipseBoard {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  hintFor(): number {
    return eclipseHint(this.board, this.at);
  }
  move(k: number): boolean {
    if (this.finished || k === this.at || k < 0 || k >= STOPS) return false;
    this.at = k;
    return true;
  }
  check(): EclipseCheck {
    if (this.finished) return 'ignore';
    if (matchingStops(this.board.target).includes(this.at)) {
      this.index++;
      this.checked.clear();
      this.hinted = false;
      if (!this.finished) this.at = this.board.start;
      return 'right';
    }
    if (this.checked.has(this.at)) return 'again';
    this.checked.add(this.at);
    this.misses++;
    if (this.checked.size >= 2) this.glow();
    return 'wrong';
  }
  ask() {
    if (!this.finished) this.glow();
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  restart() {
    this.index = 0;
    this.checked.clear();
    this.hinted = false;
    this.at = this.board.start;
  }
}

/** Level 10: the four season stops around the Sun (0 right, 1 top, 2 left, 3 bottom). */
export const YEAR_STOPS = 4;
/** Which way the Moon path's tilt line (its nodes) points, fixed in space all year. */
export type TiltNodes = 'horizontal' | 'vertical';
/** The full Moon's height above (+) or below (−) the Sun–Earth plane at year stop `y`, in units of the tilt. */
export function fullMoonZ(y: number, nodes: TiltNodes): number {
  const phi = (y * Math.PI) / 2;
  const z = nodes === 'horizontal' ? Math.sin(phi) : -Math.cos(phi);
  return Math.abs(z) < 1e-6 ? 0 : z;
}
export const linesUp = (y: number, nodes: TiltNodes) => fullMoonZ(y, nodes) === 0;
export const matchingYearStops = (nodes: TiltNodes) =>
  Array.from({ length: YEAR_STOPS }, (_, y) => y).filter((y) => linesUp(y, nodes));
export interface TiltBoard {
  nodes: TiltNodes;
  start: number;
}
export const TILT_BOARDS = 2;
export const AUTHORED_TILT: TiltBoard[] = [
  { nodes: 'horizontal', start: 1 },
  { nodes: 'vertical', start: 0 },
];
export function tiltBoards(rng: Rng, authored: boolean): TiltBoard[] {
  if (authored) return AUTHORED_TILT.map((b) => ({ ...b }));
  const first: TiltNodes = rng.pick(['horizontal', 'vertical'] as const);
  const order: TiltNodes[] = [first, first === 'horizontal' ? 'vertical' : 'horizontal'];
  return order.map((nodes) => ({
    nodes,
    start: rng.pick([0, 1, 2, 3].filter((y) => !linesUp(y, nodes))),
  }));
}
export type TiltStep = { kind: 'visit'; y: number } | { kind: 'toggle' } | { kind: 'check' };
/** The next step toward the right marks: unmark a wrong stop, else mark a missing one (visiting it first), else Check. */
export function tiltHint(b: TiltBoard, cur: number, marked: ReadonlySet<number>): TiltStep {
  const fits = matchingYearStops(b.nodes);
  const extra = [...marked].sort((a, c) => a - c).find((y) => !fits.includes(y));
  const missing = fits.find((y) => !marked.has(y));
  const y = extra ?? missing;
  if (y === undefined) return { kind: 'check' };
  return y === cur ? { kind: 'toggle' } : { kind: 'visit', y };
}
export interface TiltCheck {
  out: 'right' | 'wrong' | 'again' | 'ignore';
  /** On a miss: a marked stop where the full Moon misses the shadow (Earth goes there), or none if too few are marked. */
  wrongStop?: number;
}

/** Level 10's round: visiting and marking are free; Check with the wrong marks is one miss per distinct mark set. */
export class TiltRound {
  index = 0;
  misses = 0;
  hints = 0;
  cur: number;
  readonly marked = new Set<number>();
  readonly checked = new Set<string>();
  hinted = false;
  constructor(readonly boards: TiltBoard[]) {
    this.cur = boards[0].start;
  }
  get board(): TiltBoard {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  hintFor(): TiltStep {
    return tiltHint(this.board, this.cur, this.marked);
  }
  visit(y: number): boolean {
    if (this.finished || y === this.cur || y < 0 || y >= YEAR_STOPS) return false;
    this.cur = y;
    return true;
  }
  toggle() {
    if (this.finished) return;
    if (this.marked.has(this.cur)) this.marked.delete(this.cur);
    else this.marked.add(this.cur);
  }
  check(): TiltCheck {
    if (this.finished) return { out: 'ignore' };
    const fits = matchingYearStops(this.board.nodes);
    const key = [...this.marked].sort((a, c) => a - c).join(',');
    if (key === fits.join(',')) {
      this.index++;
      this.marked.clear();
      this.checked.clear();
      this.hinted = false;
      if (!this.finished) this.cur = this.board.start;
      return { out: 'right' };
    }
    const wrongStop = [...this.marked].sort((a, c) => a - c).find((y) => !fits.includes(y));
    if (this.checked.has(key)) return { out: 'again', wrongStop };
    this.checked.add(key);
    this.misses++;
    if (this.checked.size >= 2) this.glow();
    if (wrongStop !== undefined) this.cur = wrongStop;
    return { out: 'wrong', wrongStop };
  }
  ask() {
    if (!this.finished) this.glow();
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  restart() {
    this.index = 0;
    this.marked.clear();
    this.checked.clear();
    this.hinted = false;
    this.cur = this.board.start;
  }
}
