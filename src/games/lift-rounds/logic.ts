import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';
import { STOPS, stopName } from '../sea-lift/logic';
import { LEVEL_3_POOL, LEVEL_5_POOL, LEVEL_6_POOL } from './pool';

// Lift Rounds' rules (docs/definitions/lift-rounds.md): riders waiting on Sea Lift's landings, a lift with a few seats,
// rides that count every stop travelled, the fewest stops by a shortest-path search, hints and the seeded generator.
// Levels 3, 5 and 6 draw from prebuilt cases; level 4 limits movement while riders are on board, level 5 lets a
// rider step off to wait, and level 6 shares the riders and meter between two lifts.

export const LEVELS: BandLevels = { grownup: { min: 1, max: 6 } };
const DESCRIPTIONS = [
  'Two at a time: three riders, two seats; take everyone to their stop in as few stops as you can.',
  'Who gets on first: four riders, three of them on one landing, and still only two seats.',
  'Three seats: plan a route for six riders and make room for all of them.',
  'Going my way: carry riders toward their stops and let off the nearest rider before going farther.',
  'Step off to wait: a rider may get off to wait so a seat can be lent for a short trip.',
  'Two lifts: two lifts share the riders and one trip meter; send each where it saves the most stops.',
];
export const describeLevel = (level: number) =>
  DESCRIPTIONS[Math.min(Math.max(level, 1), DESCRIPTIONS.length) - 1];

/** A rider waits at `from` and is going to `to`. */
export interface Rider {
  from: number;
  to: number;
}
export interface Case {
  riders: Rider[];
  seats: number;
  directional?: boolean;
  /** Level 5: a rider on board may step off at a landing to wait and get back on later. */
  stepOff?: boolean;
  starts?: readonly [left: number, right: number];
}
export const WAITING = 0;
export const RIDING = 1;
export const DELIVERED = 2;
export const RIGHT_RIDING = 3;
export type RiderState = typeof WAITING | typeof RIDING | typeof DELIVERED | typeof RIGHT_RIDING;
export type Lift = 'left' | 'right';
const LIFTS = ['left', 'right'] as const;
export const liftName = (lift: Lift) => `${lift} lift`;
const ridingIn = (lift: Lift) => (lift === 'left' ? RIDING : RIGHT_RIDING);
/** The lift's stop and each rider's state. */
export interface Position {
  lift: number;
  right?: number;
  riders: RiderState[];
  /** Only where riders may step off: the stop each rider waits at (their `from` until they step off). */
  at?: number[];
}
export type Action =
  | { kind: 'ride'; stop: number; lift?: Lift }
  | { kind: 'on'; rider: number; lift?: Lift }
  | { kind: 'wait'; rider: number };

export function start(c: Case): Position {
  const riders = c.riders.map((): RiderState => WAITING);
  if (c.starts) return { lift: c.starts[0], right: c.starts[1], riders };
  return c.stepOff ? { lift: 0, riders, at: c.riders.map((r) => r.from) } : { lift: 0, riders };
}
export const liftStop = (p: Position, lift: Lift = 'left') => (lift === 'left' ? p.lift : p.right!);
/** Where a waiting rider stands: their own landing, or where they stepped off to wait. */
export const waitingAt = (c: Case, p: Position, rider: number) => p.at?.[rider] ?? c.riders[rider].from;
export const onBoard = (p: Position, lift: Lift = 'left') =>
  p.riders.filter((s) => s === ridingIn(lift)).length;
export const finished = (p: Position) => p.riders.every((s) => s === DELIVERED);
export const crossesWater = (r: Rider) => Math.sign(r.from) * Math.sign(r.to) < 0;
export const positionKey = (p: Position) =>
  `${p.lift}${p.right === undefined ? '' : `,${p.right}`}:${p.riders.join('')}${p.at ? `:${p.at.join(',')}` : ''}`;

/** Whether a waiting rider is on the lift's landing and a seat is free. */
export function canGetOn(c: Case, p: Position, rider: number, lift: Lift = 'left'): boolean {
  if (lift === 'right' && p.right === undefined) return false;
  if (
    p.riders[rider] !== WAITING ||
    waitingAt(c, p, rider) !== liftStop(p, lift) ||
    onBoard(p, lift) >= c.seats
  )
    return false;
  if (!c.directional) return true;
  const direction = Math.sign(c.riders[rider].to - p.lift);
  return p.riders.every((s, i) => s !== RIDING || Math.sign(c.riders[i].to - p.lift) === direction);
}

/** Who gets off on a ride from the lift's stop to `stop`: everyone on board whose stop is on the way or there. */
export function getsOff(c: Case, p: Position, stop: number, lift: Lift = 'left'): number[] {
  const lo = Math.min(liftStop(p, lift), stop);
  const hi = Math.max(liftStop(p, lift), stop);
  return p.riders.flatMap((s, i) =>
    s === ridingIn(lift) && c.riders[i].to >= lo && c.riders[i].to <= hi ? [i] : [],
  );
}

/** Stops an action adds to the meter. */
export const cost = (p: Position, a: Action) =>
  a.kind === 'ride' ? Math.abs(a.stop - liftStop(p, a.lift)) : 0;

/** A directional lift can only go toward, and at most as far as, every rider's stop. */
export function rideAllowed(c: Case, p: Position, stop: number, lift: Lift = 'left'): boolean {
  if (lift === 'right' && p.right === undefined) return false;
  if (stop === liftStop(p, lift) || !(STOPS as readonly number[]).includes(stop)) return false;
  if (!c.directional) return true;
  const delta = stop - p.lift;
  return p.riders.every((s, i) => {
    if (s !== RIDING) return true;
    const distance = c.riders[i].to - p.lift;
    return Math.sign(delta) === Math.sign(distance) && Math.abs(delta) <= Math.abs(distance);
  });
}

/** Most riders who wait on one landing, as the layout's slots allow. */
const MOST_WAITING = 3;

/**
 * Whether a rider on board may step off here to wait: only where the case allows it, never at the water (stop 0), and
 * only while the landing has room. With three riders and two seats the room check never refuses; it stays for safety.
 */
export function canWait(c: Case, p: Position, rider: number): boolean {
  if (!c.stepOff || p.riders[rider] !== RIDING || p.lift === 0) return false;
  return p.riders.filter((s, i) => s === WAITING && waitingAt(c, p, i) === p.lift).length < MOST_WAITING;
}

export function allowed(c: Case, p: Position, a: Action): boolean {
  if (a.kind === 'ride') return rideAllowed(c, p, a.stop, a.lift);
  return a.kind === 'on' ? canGetOn(c, p, a.rider, a.lift) : canWait(c, p, a.rider);
}

export function apply(c: Case, p: Position, a: Action): Position {
  if (a.kind !== 'ride') {
    const riders = [...p.riders];
    riders[a.rider] = a.kind === 'on' ? ridingIn(a.lift ?? 'left') : WAITING;
    if (!p.at) return { ...p, riders };
    // A waiting rider's stop is where they stand; on board it goes back to their own landing, so one position has one key.
    const at = [...p.at];
    at[a.rider] = a.kind === 'wait' ? p.lift : c.riders[a.rider].from;
    return { lift: p.lift, riders, at };
  }
  const off = getsOff(c, p, a.stop, a.lift);
  const riders = p.riders.map((s, i) => (off.includes(i) ? DELIVERED : s));
  return a.lift === 'right' ? { ...p, right: a.stop, riders } : { ...p, lift: a.stop, riders };
}

/**
 * The stops worth riding to, nearest first: where a rider waits or the stop of a rider on board. With stepping off this
 * is measured rather than proven (a rider could step off where nothing else happens); the rule tests compare it with
 * every-stop search on every pooled case.
 */
export function eventStops(c: Case, p: Position, lift: Lift = 'left', hasRoom = true): number[] {
  const stops = new Set<number>();
  p.riders.forEach((s, i) => {
    if (s === WAITING && hasRoom) stops.add(waitingAt(c, p, i));
    if (s === ridingIn(lift)) stops.add(c.riders[i].to);
  });
  const at = liftStop(p, lift);
  stops.delete(at);
  return [...stops].sort((a, b) => Math.abs(a - at) - Math.abs(b - at) || b - a);
}

/**
 * The actions the search tries: every possible get-on and step-off first (they are free), then rides to event stops,
 * nearest first.
 */
export function searchActions(c: Case, p: Position, everyStop = false): Action[] {
  if (p.right !== undefined) {
    const ons = LIFTS.flatMap((lift) => boardActions(c, p, lift));
    const rides = LIFTS.flatMap((lift) => rideActions(c, p, lift, everyStop));
    return [...ons, ...rides];
  }
  const ons = p.riders.flatMap((_, i): Action[] => (canGetOn(c, p, i) ? [{ kind: 'on', rider: i }] : []));
  const waits = p.riders.flatMap((_, i): Action[] => (canWait(c, p, i) ? [{ kind: 'wait', rider: i }] : []));
  const stops = (everyStop ? STOPS : eventStops(c, p)).filter((s) => rideAllowed(c, p, s));
  return [...ons, ...waits, ...stops.map((stop): Action => ({ kind: 'ride', stop }))];
}

function boardActions(c: Case, p: Position, lift: Lift): Action[] {
  return p.riders.flatMap((_, rider): Action[] =>
    canGetOn(c, p, rider, lift) ? [{ kind: 'on', rider, lift }] : [],
  );
}

function rideActions(c: Case, p: Position, lift: Lift, everyStop: boolean, needsEvent = false): Action[] {
  const hasRoom = !needsEvent || onBoard(p, lift) < c.seats;
  const stops = everyStop ? STOPS : eventStops(c, p, lift, hasRoom);
  return stops.filter((stop) => rideAllowed(c, p, stop, lift)).map((stop) => ({ kind: 'ride', stop, lift }));
}

export interface Solution {
  /** The fewest stops from the position to every rider delivered. */
  stops: number;
  /** The first action of a shortest finish, or null at a finish. */
  first: Action | null;
}

/**
 * The fewest stops from a position, by a bucket-queue shortest-path search over positions (every cost is a whole number
 * of stops). `everyStop` also tries rides to stops where nothing happens, only to show it changes no count.
 */
export function solve(c: Case, from: Position, everyStop = false): Solution {
  const dist = new Map<string, number>();
  const firsts = new Map<string, Action | null>();
  const buckets: Position[][] = [[from]];
  dist.set(positionKey(from), 0);
  firsts.set(positionKey(from), null);
  for (let d = 0; d < buckets.length; d++) {
    const bucket = buckets[d];
    if (!bucket) continue;
    for (let i = 0; i < bucket.length; i++) {
      const p = bucket[i];
      const key = positionKey(p);
      if (dist.get(key) !== d) continue;
      if (finished(p)) return { stops: d, first: firsts.get(key) ?? null };
      for (const a of searchActions(c, p, everyStop)) {
        const q = apply(c, p, a);
        const nd = d + cost(p, a);
        const qk = positionKey(q);
        if ((dist.get(qk) ?? Infinity) <= nd) continue;
        dist.set(qk, nd);
        firsts.set(qk, firsts.get(key) ?? a);
        (buckets[nd] ??= []).push(q);
      }
    }
  }
  throw new Error('Lift Rounds: a position with no finish');
}

export const fewest = (c: Case, p: Position = start(c)) => solve(c, p).stops;
/** The hint: the first action of a shortest finish from here. */
export const hintFor = (c: Case, p: Position) => solve(c, p).first;

/**
 * The plan a hasty player makes, a test of the case only: at each stop everyone who fits gets on in tag order, then the
 * lift rides to the nearest stop where someone would get off or, with a seat free, get on (upward on a tie).
 */
export function nearestFirst(c: Case): number {
  let p = start(c);
  let total = 0;
  for (let guard = 0; guard < 100 && !finished(p); guard++) {
    for (let i = 0; i < c.riders.length; i++)
      if (canGetOn(c, p, i)) p = apply(c, p, { kind: 'on', rider: i });
    const free = onBoard(p) < c.seats;
    const targets = new Set<number>();
    p.riders.forEach((s, i) => {
      if (s === RIDING) targets.add(c.riders[i].to);
      if (s === WAITING && free) targets.add(c.riders[i].from);
    });
    for (const stop of targets) if (!rideAllowed(c, p, stop)) targets.delete(stop);
    const lift = p.lift;
    const next = [...targets].sort((a, b) => Math.abs(a - lift) - Math.abs(b - lift) || b - a)[0];
    total += Math.abs(next - lift);
    p = apply(c, p, { kind: 'ride', stop: next });
  }
  return total;
}

/** Dispatch to the nearest useful stop, breaking ties by lift and then upward. */
export function nearestFirstTwo(c: Case): number {
  let p = start(c);
  let total = 0;
  while (!finished(p)) {
    for (const lift of LIFTS) {
      for (let rider = 0; rider < p.riders.length; rider++) {
        if (canGetOn(c, p, rider, lift)) p = apply(c, p, { kind: 'on', rider, lift });
      }
    }
    const rides = LIFTS.flatMap((lift) => rideActions(c, p, lift, false, true));
    const next = rides.sort((a, b) => cost(p, a) - cost(p, b))[0];
    total += cost(p, next);
    p = apply(c, p, next);
  }
  return total;
}

export function fewestSingleFrom(c: Case, stop: number): number {
  const plain = { riders: c.riders, seats: c.riders.length };
  return fewest(plain, { ...start(plain), lift: stop });
}

/** The fewest with a seat for every rider: the seats matter when this is smaller. */
export const fewestRoomy = (c: Case) => fewest({ ...c, seats: c.riders.length });

/** Level 2's crowded landing: the stop where three riders wait. */
export function crowded(c: Case): number | null {
  for (const r of c.riders) if (c.riders.filter((o) => o.from === r.from).length >= 3) return r.from;
  return null;
}

/** At the crowded landing with the car empty, the fewest after each choice of two: the choice matters when they differ. */
export function choiceSpread(c: Case): { least: number; most: number } {
  const at = crowded(c)!;
  const there = c.riders.flatMap((r, i) => (r.from === at ? [i] : []));
  const counts: number[] = [];
  for (let a = 0; a < there.length; a++)
    for (let b = a + 1; b < there.length; b++) {
      const riders: RiderState[] = c.riders.map(() => WAITING);
      riders[there[a]] = RIDING;
      riders[there[b]] = RIDING;
      counts.push(fewest(c, { lift: at, riders }));
    }
  return { least: Math.min(...counts), most: Math.max(...counts) };
}

export interface Plan {
  riders: number;
  seats: number;
  min: number;
  max: number;
  /** Three of the riders wait on one landing, and which two get on there matters. */
  crowd: boolean;
  /** Nearest-first must be longer than the fewest. */
  planning: boolean;
}
export const PLANS: Record<number, Plan> = {
  1: { riders: 3, seats: 2, min: 8, max: 20, crowd: false, planning: false },
  2: { riders: 4, seats: 2, min: 12, max: 22, crowd: true, planning: true },
  3: { riders: 6, seats: 3, min: 16, max: 30, crowd: false, planning: true },
  4: { riders: 5, seats: 2, min: 14, max: 26, crowd: false, planning: true },
  5: { riders: 3, seats: 2, min: 11, max: 20, crowd: false, planning: false },
  6: { riders: 4, seats: 2, min: 11, max: 20, crowd: false, planning: true },
};
/** At level 5, stepping off must save at least this many stops. */
export const STEP_OFF_SAVES = 2;
export const planFor = (level: number): Plan => PLANS[level] ?? PLANS[1];

const LANDINGS = STOPS.filter((s) => s !== 0);

/** Whether a case meets its level's row. */
export function valid(level: number, c: Case): boolean {
  if (level === 5) {
    // Level 1's row without stepping off, then a fewest of 11–20 with it that saves at least two stops.
    if (!c.stepOff || c.starts) return false;
    const plain: Case = { riders: c.riders, seats: c.seats };
    if (!valid(1, plain)) return false;
    const best = fewest(c);
    const plan = planFor(5);
    return best >= plan.min && best <= plan.max && fewest(plain) - best >= STEP_OFF_SAVES;
  }
  const plan = planFor(level);
  if (c.riders.length !== plan.riders || c.seats !== plan.seats) return false;
  if (Boolean(c.directional) !== (level === 4) || c.stepOff) return false;
  if (level === 6) {
    if (
      !c.starts ||
      !LANDINGS.includes(c.starts[0] as (typeof LANDINGS)[number]) ||
      !LANDINGS.includes(c.starts[1] as (typeof LANDINGS)[number]) ||
      c.starts[0] <= 0 ||
      c.starts[1] >= 0 ||
      c.riders.some((r) => c.starts!.includes(r.from))
    )
      return false;
  } else if (c.starts) return false;
  const pairs = new Set(c.riders.map((r) => `${r.from}>${r.to}`));
  if (pairs.size !== c.riders.length) return false;
  if (
    c.riders.some(
      (r) =>
        !LANDINGS.some((stop) => stop === r.from) || !STOPS.some((stop) => stop === r.to) || r.from === r.to,
    )
  )
    return false;
  if (c.riders.some((r) => c.riders.filter((other) => other.from === r.from).length > 3)) return false;
  if (c.riders.filter(crossesWater).length < 2) return false;
  if (plan.crowd) {
    const at = crowded(c);
    if (at === null || c.riders.filter((r) => r.from === at).length !== 3) return false;
  }
  const best = fewest(c);
  if (best < plan.min || best > plan.max) return false;
  if (c.starts)
    return c.starts.every((stop) => fewestSingleFrom(c, stop) - best >= 2) && nearestFirstTwo(c) > best;
  if (fewestRoomy(c) >= best) return false;
  if (plan.planning && nearestFirst(c) <= best) return false;
  if (c.directional && fewest({ ...c, directional: false }) >= best) return false;
  if (plan.crowd) {
    const spread = choiceSpread(c);
    if (spread.most <= spread.least) return false;
  }
  return true;
}

export function drawCase(level: number, rng: Rng): Case {
  const plan = planFor(level);
  const riders: Rider[] = [];
  const shared = plan.crowd ? rng.pick(LANDINGS) : null;
  for (let i = 0; i < plan.riders; i++) {
    const from = shared !== null && i < 3 ? shared : rng.pick(LANDINGS.filter((s) => s !== shared));
    const to = rng.pick(STOPS.filter((s) => s !== from));
    riders.push({ from, to });
  }
  if (level === 4) return { riders, seats: plan.seats, directional: true };
  if (level === 6)
    return { riders, seats: plan.seats, starts: [rng.pick([1, 2, 3, 4, 5]), rng.pick([-1, -2, -3, -4, -5])] };
  return level === 5 ? { riders, seats: plan.seats, stepOff: true } : { riders, seats: plan.seats };
}

/** A valid case for the level, drawn from the round's seed and redrawn until it meets the row. */
export function generate(level: number, rng: Rng): Case {
  if (level === 3) return rng.pick(LEVEL_3_POOL);
  if (level === 5) return LEVEL_5_POOL.length ? rng.pick(LEVEL_5_POOL) : AUTHORED[5];
  if (level === 6) return rng.pick(LEVEL_6_POOL);
  for (let tries = 0; tries < 2000; tries++) {
    const c = drawCase(level, rng);
    if (valid(level, c)) return c;
  }
  return AUTHORED[level] ?? AUTHORED[1];
}

/** The worked examples on the definition page; also a fallback that never shows in practice. */
export const AUTHORED: Record<number, Case> = {
  1: {
    seats: 2,
    riders: [
      { from: 4, to: -1 },
      { from: 4, to: 2 },
      { from: 3, to: -2 },
    ],
  },
  2: {
    seats: 2,
    riders: [
      { from: 3, to: 4 },
      { from: 3, to: -3 },
      { from: 3, to: -4 },
      { from: -1, to: -5 },
    ],
  },
  4: {
    seats: 2,
    directional: true,
    riders: [
      { from: -2, to: 2 },
      { from: -1, to: 4 },
      { from: 1, to: 5 },
      { from: 1, to: 0 },
      { from: 5, to: 3 },
    ],
  },
  5: {
    seats: 2,
    stepOff: true,
    riders: [
      { from: 1, to: 2 },
      { from: -3, to: 4 },
      { from: -3, to: 3 },
    ],
  },
  6: {
    seats: 2,
    starts: [4, -3],
    riders: [
      { from: -1, to: 4 },
      { from: -2, to: -5 },
      { from: -4, to: -5 },
      { from: 2, to: -1 },
    ],
  },
};

/* Words ---------------------------------------------------------------------------------------------- */

export type HintLine =
  | 'lift-rounds.hint.ride'
  | 'lift-rounds.hint.on'
  | 'lift-rounds.hint.wait'
  | 'lift-rounds.hint.send'
  | 'lift-rounds.hint.board';

/** A hint's spoken line, its slots and the note under the shaft. */
export function hintWords(
  c: Case,
  a: Action,
): { line: HintLine; slots: { stop: string; lift?: string }; text: string } {
  if (a.kind === 'ride') {
    const stop = stopName(a.stop);
    if (a.lift) {
      const lift = liftName(a.lift);
      return { line: 'lift-rounds.hint.send', slots: { stop, lift }, text: `Send the ${lift} to ${stop}.` };
    }
    return { line: 'lift-rounds.hint.ride', slots: { stop }, text: `Go to ${stop}.` };
  }
  const stop = stopName(c.riders[a.rider].to);
  if (a.kind === 'wait')
    return { line: 'lift-rounds.hint.wait', slots: { stop }, text: `Let the rider for ${stop} wait here.` };
  if (a.lift) {
    const lift = liftName(a.lift);
    return {
      line: 'lift-rounds.hint.board',
      slots: { stop, lift },
      text: `Let the rider for ${stop} into the ${lift}.`,
    };
  }
  return { line: 'lift-rounds.hint.on', slots: { stop }, text: `Let the rider for ${stop} on.` };
}

export const finishWords = (n: number, best: number) =>
  n <= best
    ? `Delivered in ${n} stops, the fewest there is.`
    : `Delivered in ${n} stops. It can be done in ${best}.`;
