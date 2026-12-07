import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { caseLayout, type AskBoxes } from './ask-rules';
import type { Pair } from './join-rules';

/*
 * Level 13 *Two locks* (docs/definitions/relay-cases.md): the surprise starts at the pet in a box with two hasps. The
 * pet and each receiver own one padlock and its key; no open padlock waits at the post, and padlocks never travel open,
 * so only an owner holding the box can snap their padlock on or open it. A hop hands the box to a neighbour; a box with
 * no padlock handed to a carrier is seen (one miss) and the hop is undone. A receiver holding a box with no padlock opens
 * it. The fewest hops come from a search over (holder, padlocks on, receivers opened), never stored.
 */
export type LockCaseId = '13a' | '13b';
export interface LockCase {
  id: LockCaseId;
  /** Six stumps on level 10's ellipse; the pet at 0. */
  n: number;
  paths: Pair[];
  /** Who owns a padlock and its key: the pet (0) and every receiver. */
  owners: number[];
  /** The friends the surprise is for, in the order the request names them. */
  receivers: number[];
}
export const LOCK_CASES: Record<LockCaseId, LockCase> = {
  '13a': {
    id: '13a',
    n: 6,
    paths: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [0, 5],
      [1, 3],
    ],
    owners: [0, 3],
    receivers: [3],
  },
  '13b': {
    id: '13b',
    n: 6,
    paths: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [0, 5],
    ],
    owners: [0, 3, 5],
    receivers: [3, 5],
  },
};
export const LOCK_CASE_IDS = Object.keys(LOCK_CASES) as LockCaseId[];
/** Where the box is, whose padlocks are on it (sorted), and which receivers have opened it (sorted). */
export interface LockState {
  at: number;
  locks: number[];
  opened: number[];
}
export const lockStart = (): LockState => ({ at: 0, locks: [], opened: [] });
/** One move: a hop to a neighbour (one hop), or the holder's own padlock snapped on or opened (free). */
export type LockMove = { hop: number } | { own: number };
const stateKey = (s: LockState) => `${s.at}|${s.locks.join(',')}|${s.opened.join(',')}`;
const neighbours = (c: { paths: readonly Pair[] }, at: number) =>
  c.paths
    .map(([a, b]) => (a === at ? b : b === at ? a : -1))
    .filter((o) => o >= 0)
    .sort((a, b) => a - b);
/** A receiver holding a box with no padlock opens it (once). */
function settle(c: LockCase, s: LockState): LockState {
  if (!s.locks.length && c.receivers.includes(s.at) && !s.opened.includes(s.at))
    return { ...s, opened: [...s.opened, s.at].sort((a, b) => a - b) };
  return s;
}
/**
 * The legal moves from `s`, in the order the glow prefers them: the holder's own padlock first, then hops in stump
 * order. A hop of an open box to a carrier is not legal (it is seen and undone). `hasps` is the box's room for padlocks.
 */
export function lockMoves(c: LockCase, s: LockState, hasps = 2): { move: LockMove; to: LockState }[] {
  const out: { move: LockMove; to: LockState }[] = [];
  if (c.owners.includes(s.at)) {
    if (s.locks.includes(s.at))
      out.push({ move: { own: s.at }, to: settle(c, { ...s, locks: s.locks.filter((o) => o !== s.at) }) });
    else if (s.locks.length < hasps)
      out.push({
        move: { own: s.at },
        to: { ...s, locks: [...s.locks, s.at].sort((a, b) => a - b) },
      });
  }
  for (const o of neighbours(c, s.at)) {
    if (!s.locks.length && o !== 0 && !c.receivers.includes(o)) continue;
    out.push({ move: { hop: o }, to: settle(c, { ...s, at: o }) });
  }
  return out;
}
const isGoal = (c: LockCase, s: LockState) => s.opened.length === c.receivers.length;
/** A hop costs this much; a free padlock tap costs 1, so best plans also use the fewest taps and never loop. */
const HOP = 1000;
/** The cheapest cost from every reachable state to a finish (Dijkstra backwards over the forward graph), by state key. */
function costsToGoal(c: LockCase, hasps: number): Map<string, number> {
  const states = new Map<string, LockState>(),
    edges: [string, string, number][] = [],
    todo = [lockStart()];
  states.set(stateKey(todo[0]), todo[0]);
  while (todo.length) {
    const s = todo.pop()!;
    for (const { move, to } of lockMoves(c, s, hasps)) {
      const k = stateKey(to);
      edges.push([stateKey(s), k, 'hop' in move ? HOP : 1]);
      if (!states.has(k)) {
        states.set(k, to);
        todo.push(to);
      }
    }
  }
  const cost = new Map<string, number>();
  for (const [k, s] of states) if (isGoal(c, s)) cost.set(k, 0);
  const done = new Set<string>();
  for (;;) {
    let best: string | null = null;
    for (const [k, v] of cost) if (!done.has(k) && (best === null || v < cost.get(best)!)) best = k;
    if (best === null) break;
    done.add(best);
    const v = cost.get(best)!;
    for (const [from, to, w] of edges)
      if (to === best && (!cost.has(from) || cost.get(from)! > v + w)) cost.set(from, v + w);
  }
  return cost;
}
const COSTS = new Map<string, Map<string, number>>();
function costs(c: LockCase, hasps = 2) {
  const k = `${c.id}:${hasps}`;
  if (!COSTS.has(k)) COSTS.set(k, costsToGoal(c, hasps));
  return COSTS.get(k)!;
}
/** The fewest hops that get the surprise opened by every receiver, or null when no plan exists (as with one hasp). */
export function hopsPar(c: LockCase, hasps = 2): number | null {
  const v = costs(c, hasps).get(stateKey(lockStart()));
  return v === undefined ? null : Math.floor(v / HOP);
}
/** The fewest hops still needed from `s`, or null when no plan finishes from it. */
export function hopsLeft(c: LockCase, s: LockState): number | null {
  const v = costs(c).get(stateKey(s));
  return v === undefined ? null : Math.floor(v / HOP);
}
/** The next move of a best plan from `s` (fewest hops, then fewest taps), or null once finished. */
export function nextMove(c: LockCase, s: LockState): LockMove | null {
  const table = costs(c),
    here = table.get(stateKey(s));
  if (here === undefined || here === 0) return null;
  for (const { move, to } of lockMoves(c, s)) {
    const v = table.get(stateKey(to));
    if (v !== undefined && v + ('hop' in move ? HOP : 1) === here) return move;
  }
  return null;
}
export interface LockRound {
  case: LockCase;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
  /** For joinLayout: the board's stump count. */
  board: { n: number };
}
export function lockFixture(id: LockCaseId = '13a', mirror = false): LockRound {
  const c = LOCK_CASES[id];
  return { case: c, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'], board: { n: c.n } };
}
export function lockRoundFor(rng: Rng): LockRound {
  const c = LOCK_CASES[rng.pick(LOCK_CASE_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { case: c, mirror: rng.chance(0.5), names: ['Your pet', ...names], board: { n: c.n } };
}
export type LockResult = 'hop' | 'locked' | 'opened-own' | 'opened' | 'seen' | 'full' | 'far' | 'ignored';
/**
 * Level 13's rules. A tap on the holder snaps their own padlock on or opens it (free); a tap on a neighbour hops the
 * box (one hop). A box with no padlock handed to a carrier is `seen`: one miss, and the hop is undone. A third padlock is
 * refused (`full`), a tap on a friend with no path from the holder is `far`, and both count nothing. Two misses set the
 * round's one hint. Start over puts the box back at the pet, open, and resets the hop count.
 */
export class Lockbox {
  state: LockState = lockStart();
  hops = 0;
  misses = 0;
  hints = 0;
  claimed = false;
  readonly par: number;
  constructor(readonly round: LockRound) {
    const par = hopsPar(round.case);
    if (par === null) throw new Error(`No plan for ${round.case.id}`);
    this.par = par;
  }
  get case() {
    return this.round.case;
  }
  get done() {
    return isGoal(this.case, this.state);
  }
  tap(i: number): LockResult {
    const c = this.case,
      s = this.state;
    if (this.done || !Number.isInteger(i) || i < 0 || i >= c.n) return 'ignored';
    if (i === s.at) {
      if (!c.owners.includes(i)) return 'ignored';
      if (!s.locks.includes(i) && s.locks.length >= 2) return 'full';
      const was = s.opened.length,
        move = lockMoves(c, s).find((m) => 'own' in m.move)!;
      this.state = move.to;
      if (this.state.locks.includes(i)) return 'locked';
      return this.state.opened.length > was ? 'opened' : 'opened-own';
    }
    if (!neighbours(c, s.at).includes(i)) return 'far';
    if (!s.locks.length && i !== 0 && !c.receivers.includes(i)) {
      this.misses++;
      if (this.misses >= 2) this.help();
      return 'seen';
    }
    const was = s.opened.length;
    this.state = settle(c, { ...s, at: i });
    this.hops++;
    return this.state.opened.length > was ? 'opened' : 'hop';
  }
  /** Start over: the box back at the pet, open, nobody's padlock on it, and the hop count reset. Misses and help stay. */
  reset(): boolean {
    if (this.done) return false;
    this.state = lockStart();
    this.hops = 0;
    return true;
  }
  /** At most one hint a round (the shell's "this round was helped" flag). */
  help() {
    this.hints = 1;
  }
  /** The help glow's and the ghost finger's next move: a stump to hop to, or the holder to tap. */
  get next(): LockMove | null {
    return nextMove(this.case, this.state);
  }
  /** Whether the round used the fewest hops possible (the closing line says so once). */
  get fewest() {
    return this.hops === this.par;
  }
  complete(): { misses: number; hints: number } | null {
    if (!this.done || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints };
  }
}
/** Level 13's layout: level 11's, with Start over kept and a bubble beside every carrier (not the pet or a receiver). */
export function lockLayout(v: View, r: LockRound): AskBoxes {
  return caseLayout(v, r, [0, ...r.case.receivers], true);
}
