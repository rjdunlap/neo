import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { joinLayout, type JoinBoxes, type Pair } from './join-rules';
import type { Point } from './logic';

/*
 * Level 11 *Who saw it?* (docs/definitions/relay-cases.md): the receiver holds a hello postcard that came along some
 * route from the pet that never visited a friend twice. She asks friends, one at a time, whether they carried it, until
 * one group of carriers is left. The route is settled only as answers force it: each answer keeps the larger group of
 * remaining candidates (a tie keeps "not me"), so the fewest asks is a true worst case that luck cannot beat.
 */
export type AskCaseId = '11a' | '11b';
export interface AskCase {
  id: AskCaseId;
  /** Six stumps on level 10's ellipse; the pet at 0. */
  n: number;
  paths: Pair[];
  receiver: number;
}
const POND: Pair[] = [
  [0, 1],
  [0, 4],
  [0, 5],
  [1, 2],
  [1, 4],
  [2, 3],
  [3, 4],
];
export const ASK_CASES: Record<AskCaseId, AskCase> = {
  '11a': { id: '11a', n: 6, paths: POND, receiver: 3 },
  '11b': { id: '11b', n: 6, paths: [...POND, [4, 5]], receiver: 3 },
};
export const ASK_CASE_IDS = Object.keys(ASK_CASES) as AskCaseId[];
/** A group of carriers: the friends on a route but the pet and the receiver, sorted. */
export type Carriers = number[];
const groupKey = (g: Carriers) => g.join(',');
/** Every simple route from the pet to the receiver, in depth-first order (smaller neighbours first). */
export function routes(c: AskCase): number[][] {
  const out: number[][] = [];
  const walk = (path: number[]) => {
    const at = path[path.length - 1];
    if (at === c.receiver) {
      out.push(path);
      return;
    }
    const next = c.paths
      .map(([a, b]) => (a === at ? b : b === at ? a : -1))
      .filter((o) => o >= 0 && !path.includes(o))
      .sort((a, b) => a - b);
    for (const o of next) walk([...path, o]);
  };
  walk([0]);
  return out;
}
/** The different groups of carriers over every simple route (two orders of the same friends are one candidate). */
export function candidates(c: AskCase): Carriers[] {
  const seen = new Map<string, Carriers>();
  for (const r of routes(c)) {
    const g = r.slice(1, -1).sort((a, b) => a - b);
    if (!seen.has(groupKey(g))) seen.set(groupKey(g), g);
  }
  return [...seen.values()];
}
/** The answer the woods give when `friend` is asked: true (carried it) when more candidates say yes; a tie says no. */
export function answer(cands: readonly Carriers[], friend: number): boolean {
  const yes = cands.filter((g) => g.includes(friend)).length;
  return yes > cands.length - yes;
}
/** The candidates left after asking `friend`. */
export function after(cands: readonly Carriers[], friend: number): Carriers[] {
  const yes = answer(cands, friend);
  return cands.filter((g) => g.includes(friend) === yes);
}
/** The friends she may ask: everyone but the pet and the receiver. */
export const askable = (c: AskCase): number[] =>
  [...Array(c.n).keys()].filter((s) => s !== 0 && s !== c.receiver);
/** True when asking `friend` cannot rule anything out: they are in every remaining candidate or in none. */
export const certain = (cands: readonly Carriers[], friend: number): boolean => {
  const yes = cands.filter((g) => g.includes(friend)).length;
  return yes === 0 || yes === cands.length;
};
/** The fewest asks that always leave one candidate, under the woods' answer rule (exhaustive). */
export function askPar(c: AskCase, cands: readonly Carriers[] = candidates(c)): number {
  if (cands.length <= 1) return 0;
  let best = Infinity;
  for (const f of askable(c)) {
    if (certain(cands, f)) continue;
    best = Math.min(best, 1 + askPar(c, after(cands, f)));
  }
  return best;
}
/** The friends whose ask is a best next ask, in clockwise (stump) order. */
export function bestAsks(c: AskCase, cands: readonly Carriers[]): number[] {
  if (cands.length <= 1) return [];
  const par = askPar(c, cands);
  return askable(c).filter((f) => !certain(cands, f) && 1 + askPar(c, after(cands, f)) === par);
}
export interface AskRound {
  case: AskCase;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
  /** For joinLayout: the board's stump count. */
  board: { n: number };
}
export function askFixture(id: AskCaseId = '11a', mirror = false): AskRound {
  const c = ASK_CASES[id];
  return { case: c, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'], board: { n: c.n } };
}
export function askRoundFor(rng: Rng): AskRound {
  const c = ASK_CASES[rng.pick(ASK_CASE_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { case: c, mirror: rng.chance(0.5), names: ['Your pet', ...names], board: { n: c.n } };
}
export type AskResult = 'yes' | 'no' | 'repeat' | 'ignored';
/**
 * Level 11's rules. Each ask of a new friend counts one ask; asking again repeats the answer for free. An ask whose
 * answer was already certain still counts and is `wasted`; two of them set the round's one hint. Nothing is a miss.
 */
export class Asker {
  candidates: Carriers[];
  readonly asked = new Map<number, boolean>();
  asks = 0;
  wasted = 0;
  hints = 0;
  readonly misses = 0;
  claimed = false;
  readonly par: number;
  constructor(readonly round: AskRound) {
    this.candidates = candidates(round.case);
    this.par = askPar(round.case, this.candidates);
  }
  get done() {
    return this.candidates.length === 1;
  }
  /** The carriers once one candidate is left, else null. */
  get carriers(): Carriers | null {
    return this.done ? this.candidates[0] : null;
  }
  ask(friend: number): { result: AskResult; certain: boolean } {
    const c = this.round.case;
    if (this.done || !askable(c).includes(friend)) return { result: 'ignored', certain: false };
    const had = this.asked.get(friend);
    if (had !== undefined) return { result: 'repeat', certain: true };
    const sure = certain(this.candidates, friend),
      yes = answer(this.candidates, friend);
    this.candidates = this.candidates.filter((g) => g.includes(friend) === yes);
    this.asked.set(friend, yes);
    this.asks++;
    if (sure) {
      this.wasted++;
      if (this.wasted >= 2) this.help();
    }
    return { result: yes ? 'yes' : 'no', certain: sure };
  }
  /** At most one hint a round (the shell's "this round was helped" flag). */
  help() {
    this.hints = 1;
  }
  /** The friend the help glow and the ghost finger point at: the first best next ask in clockwise order. */
  get glow(): number | null {
    return bestAsks(this.round.case, this.candidates)[0] ?? null;
  }
  /** Whether the round used the fewest asks possible (the closing line says so once). */
  get fewest() {
    return this.asks === this.par;
  }
  complete(): { misses: number; hints: number } | null {
    if (!this.done || this.claimed) return null;
    this.claimed = true;
    return { misses: 0, hints: this.hints };
  }
}
export interface AskBoxes extends JoinBoxes {
  /** The request sign over the board (400 × 66, no input). */
  request: Point;
  /** Each stump's answer bubble (90 × 70, no input); the pet's and the receiver's are unused. */
  bubbles: Point[];
}
type Box = { x0: number; y0: number; x1: number; y1: number };
const boxOf = (p: Point, w: number, h: number): Box => ({
  x0: p.x - w / 2,
  y0: p.y - h / 2,
  x1: p.x + w / 2,
  y1: p.y + h / 2,
});
const hits = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/**
 * Level 11's layout: level 10's ellipse, with Help moved to the right-hand slot and Start over gone (an answer cannot be
 * taken back), the request sign above, and one answer bubble per friend. Each bubble takes the first of beside-inward,
 * below/above-inward, outward-vertical and outward-beside that stays clear of every stump, button, sign, earlier bubble,
 * the view's edges and the shell's corners.
 */
export function askLayout(v: View, r: AskRound): AskBoxes {
  return caseLayout(v, r, [0, r.case.receiver], false);
}
/** Levels 11 and 13: the ellipse, the request sign and a bubble beside every stump not in `skip`; `reset` keeps Start over. */
export function caseLayout(
  v: View,
  r: { board: { n: number }; mirror: boolean },
  skip: number[],
  reset: boolean,
): AskBoxes {
  const b = joinLayout(v, r),
    cx = (b.reset.x + b.help.x) / 2,
    request = { x: cx, y: 127 },
    cy = b.stumps.reduce((s, p) => s + p.y, 0) / b.stumps.length;
  const taken: Box[] = [
    ...b.stumps.map((p) => boxOf(p, 120, 120)),
    boxOf(b.help, 130, 100),
    ...(reset ? [boxOf(b.reset, 130, 100)] : []),
    boxOf(request, 400, 66),
    { x0: 0, y0: 0, x1: 115, y1: 210 },
    { x0: 0, y0: v.h - 170, x1: 150, y1: v.h },
  ];
  const bubbles = b.stumps.map((p, i) => {
    if (skip.includes(i)) return { ...p };
    const sx = p.x < cx ? 1 : -1,
      sy = p.y < cy ? 1 : -1,
      tries: Point[] = [
        { x: p.x + sx * 108, y: p.y },
        { x: p.x, y: p.y + sy * 98 },
        { x: p.x, y: p.y - sy * 98 },
        { x: p.x - sx * 108, y: p.y },
        { x: p.x + sx * 80, y: p.y + sy * 98 },
        { x: p.x + sx * 80, y: p.y - sy * 98 },
      ];
    const fits = (q: Point) => {
      const bx = boxOf(q, 90, 70);
      return bx.x0 >= 0 && bx.y0 >= 0 && bx.x1 <= v.w && bx.y1 <= v.h && !taken.some((t) => hits(bx, t));
    };
    const pick = tries.find(fits) ?? tries[0];
    taken.push(boxOf(pick, 90, 70));
    return pick;
  });
  return { ...b, help: { ...b.help }, reset: { ...b.reset }, request, bubbles };
}
