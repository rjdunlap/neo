/**
 * Water Road rules: one rule decides every level. A ring of stones stands when it is closed (no gap) and pushed back at
 * both ends (a low wall or a placed block on each side). Level 1 closes the ring stone by stone and pulls the frame;
 * level 2 pulls pairs of frames, one closed and one with a gap, and asks on the last pair which will stand; level 3 puts
 * a buttress block where the arch has nothing to push on, then pulls. No physics: every pull is decided here and shown
 * by a tumble. Definition: docs/definitions/water-road.md.
 */
import type { Rng } from '../../engine/random';
import type { Band } from '../../progress/bands';
import type { BandLevels } from '../../progress/difficulty';

export type Side = 'left' | 'right';
export type Block = 'tray' | Side;
export type GapPlace = 'top' | 'left' | 'right';

export interface Arch {
  /** Seeded odd count, so there is exactly one keystone. */
  stones: number;
  /** Null when the ring is closed; otherwise the index of the missing stone (0 is the left springer). */
  gap: number | null;
  left: { held: boolean };
  right: { held: boolean };
}

/** The one rule: a ring that is closed and pushed back at both ends stands. */
export function stands(arch: Arch): boolean {
  return arch.gap === null && arch.left.held && arch.right.held;
}

/** The keystone's index: the middle of an odd ring. */
export function keystone(count: number): number {
  return (count - 1) / 2;
}

/** The order stones take their places: left springer, right springer, then alternating inward, so the keystone is last. */
export function placeOrder(count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < keystone(count); i++) out.push(i, count - 1 - i);
  out.push(keystone(count));
  return out;
}

/** Where the gap is, in the words the pet uses; defined exactly when the ring is open. */
export function explain(arch: Arch): GapPlace | null {
  if (arch.gap === null) return null;
  const k = keystone(arch.stones);
  return arch.gap === k ? 'top' : arch.gap < k ? 'left' : 'right';
}

/** Which side has nothing pushing back, or null when both are held. */
export function hintFor(arch: Arch): Side | null {
  if (!arch.left.held) return 'left';
  if (!arch.right.held) return 'right';
  return null;
}

/** The arch as it is with the block in `block`'s place. */
export function withBlock(arch: Arch, block: Block): Arch {
  return {
    ...arch,
    left: { held: arch.left.held || block === 'left' },
    right: { held: arch.right.held || block === 'right' },
  };
}

const closedArch = (stones: number): Arch => ({
  stones,
  gap: null,
  left: { held: true },
  right: { held: true },
});

// ——— Level 1: Keystone ———

export interface KeystonePlan {
  level: 1;
  stones: number;
  /** Cosmetic tints per stone index (0..2 into the stone swatches); never a rule. */
  tints: number[];
}

export interface KeystoneState {
  /** How many stones have taken their places. */
  placed: number;
  pulled: boolean;
}

/** Three stones at toddler, five or seven from preschool on; both sides walled. */
export function keystonePlan(band: Band, rng: Rng): KeystonePlan {
  const stones = band === 'lap' || band === 'toddler' ? 3 : rng.pick([5, 7]);
  return { level: 1, stones, tints: Array.from({ length: stones }, () => rng.int(0, 2)) };
}

export const keystoneStart = (): KeystoneState => ({ placed: 0, pulled: false });

/** The arch at level 1 is always closed and held once every stone is placed. */
export function keystoneArch(plan: KeystonePlan): Arch {
  return closedArch(plan.stones);
}

/** Any tap on the stage lifts the next stone; the last one is the keystone. Nothing counts. */
export function tapPile(
  plan: KeystonePlan,
  s: KeystoneState,
): { state: KeystoneState; event: 'stone' | 'keystone' | 'full'; index: number | null } {
  if (s.pulled || s.placed >= plan.stones) return { state: s, event: 'full', index: null };
  const index = placeOrder(plan.stones)[s.placed];
  const placed = s.placed + 1;
  return { state: { ...s, placed }, event: placed === plan.stones ? 'keystone' : 'stone', index };
}

/** The pull: only a closed ring comes off its frame; before that the frame wobbles, free. */
export function pullKeystone(
  plan: KeystonePlan,
  s: KeystoneState,
): { state: KeystoneState; event: 'pulled' | 'wobble' | 'none' } {
  if (s.pulled) return { state: s, event: 'none' };
  if (s.placed < plan.stones) return { state: s, event: 'wobble' };
  return { state: { ...s, pulled: true }, event: 'pulled' };
}

// ——— Level 2: Which one stands? ———

export interface Pair {
  count: number;
  arches: [Arch, Arch];
  /** The side holding the closed ring. */
  closed: 0 | 1;
}

export interface PairsPlan {
  level: 2;
  pairs: Pair[];
  tints: number[][][];
}

export interface PairsState {
  pair: number;
  pulled: [boolean, boolean];
  /** The asked pair has been answered. */
  done: boolean;
}

/** Two free pairs and one asked pair. */
export const PAIRS = 3;

/** Five stones with the gap at the keystone at preschool; five or seven with the gap at the keystone or a shoulder at pre-K and up. */
export function pairsPlan(band: Band, rng: Rng): PairsPlan {
  const older = band === 'prek' || band === 'school' || band === 'grownup';
  const pairs: Pair[] = [];
  const tints: number[][][] = [];
  for (let p = 0; p < PAIRS; p++) {
    const count = older ? rng.pick([5, 7]) : 5;
    const k = keystone(count);
    // A shoulder: any stone but the keystone and the two springers.
    const shoulders = Array.from({ length: count }, (_, i) => i).filter(
      (i) => i !== k && i !== 0 && i !== count - 1,
    );
    const gap = older && rng.int(0, 1) === 1 ? rng.pick(shoulders) : k;
    const closed = rng.int(0, 1) as 0 | 1;
    const open: Arch = { ...closedArch(count), gap };
    pairs.push({
      count,
      arches: closed === 0 ? [closedArch(count), open] : [open, closedArch(count)],
      closed,
    });
    tints.push([0, 1].map(() => Array.from({ length: count }, () => rng.int(0, 2))));
  }
  return { level: 2, pairs, tints };
}

export const pairsStart = (): PairsState => ({ pair: 0, pulled: [false, false], done: false });

export const isAsked = (plan: PairsPlan, s: PairsState) => s.pair === plan.pairs.length - 1;

/** A free pull: the frame comes away and the ring stands or falls; a pulled frame or the asked pair takes no free pull. */
export function pullFree(
  plan: PairsPlan,
  s: PairsState,
  side: 0 | 1,
): { state: PairsState; event: 'stands' | 'falls' | 'none' } {
  if (isAsked(plan, s) || s.pulled[side] || s.done) return { state: s, event: 'none' };
  const pulled: [boolean, boolean] = [s.pulled[0], s.pulled[1]];
  pulled[side] = true;
  const arch = plan.pairs[s.pair].arches[side];
  return { state: { ...s, pulled }, event: stands(arch) ? 'stands' : 'falls' };
}

/** After both frames of a free pair are pulled, the next pair. */
export function nextPair(s: PairsState): PairsState {
  return { pair: s.pair + 1, pulled: [false, false], done: false };
}

/** The asked pair: the closed ring finishes; the open one is a miss and both stay on their frames. */
export function predict(
  plan: PairsPlan,
  s: PairsState,
  side: 0 | 1,
): { state: PairsState; event: 'stands' | 'wrong' | 'none' } {
  if (!isAsked(plan, s) || s.done) return { state: s, event: 'none' };
  const pair = plan.pairs[s.pair];
  if (side === pair.closed) return { state: { ...s, pulled: [true, true], done: true }, event: 'stands' };
  return { state: s, event: 'wrong' };
}

// ——— Level 3: Hold it up ———

export interface ButtressPlan {
  level: 3;
  arches: Arch[];
  tints: number[][];
}

export interface ButtressState {
  arch: number;
  block: Block;
  /** The current arch has been pulled standing. */
  standing: boolean;
}

/** Two closed arches, five or seven stones; exactly one side walled at pre-K, and at school the second may be walled on both. */
export function buttressPlan(band: Band, rng: Rng): ButtressPlan {
  const arches: Arch[] = [];
  const tints: number[][] = [];
  for (let a = 0; a < 2; a++) {
    const count = rng.pick([5, 7]);
    const both = band === 'school' && a === 1 && rng.int(0, 1) === 1;
    const walled: Side = rng.int(0, 1) === 0 ? 'left' : 'right';
    arches.push({
      stones: count,
      gap: null,
      left: { held: both || walled === 'left' },
      right: { held: both || walled === 'right' },
    });
    tints.push(Array.from({ length: count }, () => rng.int(0, 2)));
  }
  return { level: 3, arches, tints };
}

export const buttressStart = (): ButtressState => ({ arch: 0, block: 'tray', standing: false });

/** The block goes to a slot or back to the tray, free. */
export function place(s: ButtressState, block: Block): ButtressState {
  return s.standing ? s : { ...s, block };
}

/** The pull, the one commit: the arch as held stands, or it spreads on the side with nothing pushing back (one miss). */
export function pull(
  plan: ButtressPlan,
  s: ButtressState,
): { state: ButtressState; stands: boolean; spread: Side | null } {
  if (s.standing) return { state: s, stands: true, spread: null };
  const arch = withBlock(plan.arches[s.arch], s.block);
  if (stands(arch)) return { state: { ...s, standing: true }, stands: true, spread: null };
  return { state: { ...s, block: 'tray' }, stands: false, spread: hintFor(arch) };
}

/** The next arch starts with the block in the tray. */
export function nextArch(s: ButtressState): ButtressState {
  return { arch: s.arch + 1, block: 'tray', standing: false };
}

// ——— Counting ———

/** Round totals; a glow lights after two misses in one part or on asked-for help, and counts one hint per part. */
export class Tally {
  misses = 0;
  hints = 0;
  here = 0;
  glowing = false;
  private counted = false;

  miss() {
    this.misses++;
    this.here++;
    if (this.here >= 2) this.light();
  }

  help() {
    this.light();
  }

  private light() {
    if (!this.counted) {
      this.counted = true;
      this.hints++;
    }
    this.glowing = true;
  }

  /** The next arch starts with its own glow and hint. */
  next() {
    this.here = 0;
    this.glowing = false;
    this.counted = false;
  }
}

// ——— The ghost finger ———

export type BotMove =
  { tap: 'pile' } | { tap: 'handle' } | { tap: 'frame'; side: 0 | 1 } | { drag: 'block'; to: Side };

/** What a capable child does next: never a wrong guess, never a pull with the block in the wrong place. */
export function botMove(
  plan: KeystonePlan | PairsPlan | ButtressPlan,
  state: KeystoneState | PairsState | ButtressState,
): BotMove | null {
  if (plan.level === 1) {
    const s = state as KeystoneState;
    if (s.pulled) return null;
    return s.placed < plan.stones ? { tap: 'pile' } : { tap: 'handle' };
  }
  if (plan.level === 2) {
    const s = state as PairsState;
    if (s.done || s.pair >= plan.pairs.length) return null;
    const pair = plan.pairs[s.pair];
    if (isAsked(plan, s)) return { tap: 'frame', side: pair.closed };
    if (!s.pulled[pair.closed]) return { tap: 'frame', side: pair.closed };
    const open = (1 - pair.closed) as 0 | 1;
    return s.pulled[open] ? null : { tap: 'frame', side: open };
  }
  const s = state as ButtressState;
  if (s.standing || s.arch >= plan.arches.length) return null;
  const need = hintFor(plan.arches[s.arch]);
  if (need && s.block !== need) return { drag: 'block', to: need };
  return { tap: 'handle' };
}

// ——— Plans for the grown-ups ———

export function planFor(level: number): {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  id: 'keystone' | 'pairs' | 'buttress' | 'downhill' | 'valley' | 'contour' | 'siphon' | 'fountains';
  name: string;
} {
  if (level >= 8)
    return {
      level: 8,
      id: 'fountains',
      name: 'The fountains first (school, about 10 and up): set fountain, bath and house outlets for dry and full days, then open the spring (two days)',
    };
  if (level === 7)
    return {
      level: 7,
      id: 'siphon',
      name: 'The siphon (school, about 10 and up): set the receiving tank lower than the header across a deep valley, then open the spring (two cases)',
    };
  if (level === 6)
    return {
      level: 6,
      id: 'contour',
      name: 'Round the hill or through it (school, about 9 and up): pick a contour road or tunnel, set its piers downhill, and open the spring (two cases)',
    };
  if (level === 5)
    return {
      level: 5,
      id: 'valley',
      name: 'Over the valley (school): arches across three or four spans and a block on each earth end, then open the spring (two valleys)',
    };
  if (level === 4)
    return {
      level: 4,
      id: 'downhill',
      name: 'Downhill all the way: pick the channel that goes down all the way (pre-K) or set two piers with arrows (school), then open the spring (two roads)',
    };
  if (level <= 1)
    return {
      level: 1,
      id: 'keystone',
      name: 'Keystone: tap and a stone flies onto the frame from each end in turn; the last one is the keystone; then pull the frame and the arch stands (3 stones at toddler, 5 or 7 from preschool)',
    };
  if (level === 2)
    return {
      level: 2,
      id: 'pairs',
      name: 'Which one stands? pull two frames and see which ring holds (two free pairs), then on the last pair tap the one that will stand before pulling',
    };
  return {
    level: 3,
    id: 'buttress',
    name: 'Hold it up: drag the block to the side with no wall and pull the frame; a pull with nothing pushing back spreads the ring (two arches)',
  };
}

export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 1 },
  preschool: { min: 1, max: 2 },
  prek: { min: 2, max: 4 },
  school: { min: 3, max: 8 },
};

// ——— Levels 4–5: the water road ———
//
// Heights are whole steps from 0 (the town's ground) to 6. A road runs spring → piers → fountain; water runs only where
// every stretch drops at least one step, and a flat stretch stands still. Level 5 carries the falling channel over a
// valley on a row of arches: each arch is held on a side by a placed neighbour, or at an end by rock or an abutment.

export const MAX_STEP = 6;

export interface Road {
  spring: number;
  fountain: number;
  /** The interior pier tops, spring side first. */
  piers: number[];
}

/** Every height along the road, spring first. */
export const heights = (r: Road): number[] => [r.spring, ...r.piers, r.fountain];

/** The first stretch (from the spring) that does not drop, or null when the water runs all the way. */
export function firstStuck(r: Road): number | null {
  const h = heights(r);
  for (let i = 0; i + 1 < h.length; i++) if (h[i + 1] >= h[i]) return i;
  return null;
}

/** The one rule at level 4: every stretch goes down. */
export const falls = (r: Road): boolean => firstStuck(r) === null;

/** Why the water stopped: the stuck stretch climbs, or lies flat. */
export function stuckKind(r: Road): 'up' | 'flat' | null {
  const i = firstStuck(r);
  if (i === null) return null;
  const h = heights(r);
  return h[i + 1] > h[i] ? 'up' : 'flat';
}

const distance = (a: number[], b: number[]) => a.reduce((d, x, i) => d + Math.abs(x - b[i]), 0);
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

/** Every setting of the piers within 0–6 under which the road falls. */
export function fallingSettings(r: Road): number[][] {
  const out: number[][] = [];
  const walk = (prefix: number[], above: number) => {
    if (prefix.length === r.piers.length) {
      if (above > r.fountain) out.push(prefix);
      return;
    }
    for (let h = Math.min(MAX_STEP, above - 1); h >= 0; h--) walk([...prefix, h], h);
  };
  walk([], r.spring);
  return out;
}

/** The falling setting fewest presses away; ties go to the lowest settings, then to the lower pier nearest the spring. */
export function nearestFalling(r: Road): number[] | null {
  const order = (a: number[], b: number[]) => {
    const d = distance(a, r.piers) - distance(b, r.piers);
    if (d !== 0) return d;
    const t = sum(a) - sum(b);
    if (t !== 0) return t;
    const i = a.findIndex((x, k) => x !== b[k]);
    return i < 0 ? 0 : a[i] - b[i];
  };
  const all = fallingSettings(r).sort(order);
  return all[0] ?? null;
}

/** Presses still needed to reach the nearest falling setting. */
export function pressesLeft(r: Road): number {
  const n = nearestFalling(r);
  return n ? distance(n, r.piers) : 0;
}

export interface PierHint {
  pier: number;
  dir: 1 | -1;
}

/** The pier and arrow the glow names: the first pier (from the spring) that differs from the nearest falling setting. */
export function pierHint(r: Road): PierHint | null {
  if (falls(r)) return null;
  const n = nearestFalling(r);
  if (!n) return null;
  const pier = n.findIndex((h, i) => h !== r.piers[i]);
  return pier < 0 ? null : { pier, dir: n[pier] > r.piers[pier] ? 1 : -1 };
}

/** An arrow press: the pier's top moves one step, or bumps softly at 0 or `max` (6; 7 at level 6) (free either way). */
export function pressPier(
  r: Road,
  pier: number,
  dir: 1 | -1,
  max = MAX_STEP,
): { road: Road; bumped: boolean } {
  const h = r.piers[pier] + dir;
  if (h < 0 || h > max) return { road: r, bumped: true };
  return { road: { ...r, piers: r.piers.map((x, i) => (i === pier ? h : x)) }, bumped: false };
}

export interface DownhillRoad {
  spring: number;
  fountain: number;
  /** School: where her piers start (a falling setting made wrong by one pier). Pre-K: unused. */
  start: number[];
  /** Pre-K: the two whole channels' pier tops; exactly one falls. Null at school. */
  cards: [number[], number[]] | null;
  /** Pre-K: the card that falls. */
  good: 0 | 1;
}

export interface DownhillPlan {
  level: 4;
  kind: 'cards' | 'piers';
  roads: DownhillRoad[];
}

export interface DownhillState {
  road: number;
  /** The piers on the road now: hers at school; the chosen channel's at pre-K, or null before one is chosen. */
  piers: number[] | null;
  chosen: 0 | 1 | null;
  /** The current road has run to the fountain. */
  done: boolean;
}

export const ROADS = 2;

/** Pre-K picks one of two whole channels; school sets two piers with arrows. */
export const downhillKind = (band: Band): 'cards' | 'piers' =>
  band === 'school' || band === 'grownup' ? 'piers' : 'cards';

const decreasing = (rng: Rng, from: number, to: number, n: number): number[] | null => {
  // n heights strictly between `from` and `to`, strictly decreasing, chosen evenly from the gaps.
  const pool = Array.from({ length: from - to - 1 }, (_, i) => from - 1 - i);
  if (pool.length < n) return null;
  return rng
    .shuffle([...pool])
    .slice(0, n)
    .sort((a, b) => b - a);
};

function schoolRoad(rng: Rng, shape: 'hump' | 'dip'): DownhillRoad {
  for (let tries = 0; tries < 200; tries++) {
    const spring = rng.pick([5, 6]);
    const fountain = rng.pick([0, 1]);
    const good = decreasing(rng, spring, fountain, 2)!;
    const pier = rng.int(0, 1);
    const start = [...good];
    if (shape === 'hump') {
      const before = pier === 0 ? spring : good[0];
      start[pier] = Math.min(MAX_STEP, before + rng.int(0, 1));
    } else {
      start[pier] = Math.max(0, fountain - rng.int(0, 1));
    }
    const road: Road = { spring, fountain, piers: start };
    const hint = pierHint(road);
    if (falls(road) || !hint) continue;
    if (shape === 'hump' && (hint.dir !== -1 || start[pier] < (pier === 0 ? spring : start[0]))) continue;
    if (shape === 'dip' && hint.dir !== 1) continue;
    return { spring, fountain, start, cards: null, good: 0 };
  }
  return shape === 'hump'
    ? { spring: 6, fountain: 0, start: [6, 2], cards: null, good: 0 }
    : { spring: 6, fountain: 0, start: [3, 0], cards: null, good: 0 };
}

function cardRoad(rng: Rng): DownhillRoad {
  for (let tries = 0; tries < 400; tries++) {
    const climb = rng.int(0, 2);
    const spring = rng.int(3, 6);
    const fountain = rng.int(0, 2);
    if (spring - fountain < 3) continue;
    const fallsCard = decreasing(rng, spring, fountain, 2)!;
    const bad = [rng.int(0, MAX_STEP), rng.int(0, MAX_STEP)];
    const h = [spring, ...bad, fountain];
    let ok = true;
    for (let i = 0; i < 3; i++) {
      const rise = h[i + 1] - h[i];
      if (i === climb ? rise < 2 : rise >= 0) ok = false;
    }
    if (!ok) continue;
    const good = rng.int(0, 1) as 0 | 1;
    const cards: [number[], number[]] = good === 0 ? [fallsCard, bad] : [bad, fallsCard];
    return { spring, fountain, start: [], cards, good };
  }
  return {
    spring: 5,
    fountain: 0,
    start: [],
    cards: [
      [3, 1],
      [1, 4],
    ],
    good: 0,
  };
}

/** Two roads, one at a time: road 1 starts with a hump (the first useful move is down), road 2 with a dip. */
export function downhillPlan(band: Band, rng: Rng): DownhillPlan {
  const kind = downhillKind(band);
  const roads =
    kind === 'cards' ? [cardRoad(rng), cardRoad(rng)] : [schoolRoad(rng, 'hump'), schoolRoad(rng, 'dip')];
  return { level: 4, kind, roads };
}

export function downhillStart(plan: DownhillPlan, road = 0): DownhillState {
  const r = plan.roads[road];
  return { road, piers: plan.kind === 'piers' ? [...r.start] : null, chosen: null, done: false };
}

/** The road as it stands now, or null at pre-K before a channel is chosen. */
export function roadNow(plan: DownhillPlan, s: DownhillState): Road | null {
  const r = plan.roads[s.road];
  return s.piers ? { spring: r.spring, fountain: r.fountain, piers: s.piers } : null;
}

/** Pre-K: lift a channel into the road (free; tapping the other swaps it). */
export function chooseChannel(plan: DownhillPlan, s: DownhillState, card: 0 | 1): DownhillState {
  const cards = plan.roads[s.road].cards;
  if (s.done || !cards) return s;
  return { ...s, chosen: card, piers: [...cards[card]] };
}

/** School: an arrow press under a pier (free). */
export function pressArrow(
  plan: DownhillPlan,
  s: DownhillState,
  pier: number,
  dir: 1 | -1,
): { state: DownhillState; bumped: boolean } {
  const road = roadNow(plan, s);
  if (s.done || !road || plan.kind !== 'piers') return { state: s, bumped: false };
  const r = pressPier(road, pier, dir);
  return { state: { ...s, piers: r.road.piers }, bumped: r.bumped };
}

/** Open the spring, the one commit: the water runs all the way, pools at the first stretch that does not drop (one miss), or (no channel yet) nothing happens. */
export function openSpring(
  plan: DownhillPlan,
  s: DownhillState,
): { state: DownhillState; event: 'falls' | 'stuck' | 'none'; at: number | null; why: 'up' | 'flat' | null } {
  const road = roadNow(plan, s);
  if (s.done || !road) return { state: s, event: 'none', at: null, why: null };
  if (falls(road)) return { state: { ...s, done: true }, event: 'falls', at: null, why: null };
  return { state: s, event: 'stuck', at: firstStuck(road), why: stuckKind(road) };
}

export const nextRoad = (plan: DownhillPlan, s: DownhillState): DownhillState =>
  downhillStart(plan, s.road + 1);

// ——— Level 5: Over the valley ———

export type End = 'near' | 'far';
export const ENDS: End[] = ['near', 'far'];

export interface Valley {
  spans: number;
  ends: Record<End, 'rock' | 'earth'>;
}

export interface ValleyPlan {
  level: 5;
  valleys: Valley[];
}

export interface Arcade {
  /** An arch stands on each span place that is true. */
  arches: boolean[];
  /** An abutment sits on each end slot that is true. */
  abut: Record<End, boolean>;
}

export interface ValleyState {
  valley: number;
  arcade: Arcade;
  done: boolean;
}

export const VALLEYS = 2;

/** The first valley has three spans, one end rock and one earth; the second three or four, and may have both ends earth. */
export function valleyPlan(rng: Rng): ValleyPlan {
  const valleys: Valley[] = [];
  for (let v = 0; v < VALLEYS; v++) {
    const spans = v === 0 ? 3 : rng.pick([3, 4]);
    const bothEarth = v === 1 && rng.int(0, 2) === 0;
    const rock: End = rng.int(0, 1) === 0 ? 'near' : 'far';
    const ends: Record<End, 'rock' | 'earth'> = bothEarth
      ? { near: 'earth', far: 'earth' }
      : { near: rock === 'near' ? 'rock' : 'earth', far: rock === 'far' ? 'rock' : 'earth' };
    valleys.push({ spans, ends });
  }
  return { level: 5, valleys };
}

export const abutmentsFor = (v: Valley) => ENDS.filter((e) => v.ends[e] === 'earth').length;
export const emptyArcade = (v: Valley): Arcade => ({
  arches: Array.from({ length: v.spans }, () => false),
  abut: { near: false, far: false },
});
export const valleyStart = (valley = 0, v?: Valley): ValleyState => ({
  valley,
  arcade: emptyArcade(v ?? { spans: 3, ends: { near: 'rock', far: 'earth' } }),
  done: false,
});
export const archesInTray = (v: Valley, a: Arcade) => v.spans - a.arches.filter(Boolean).length;
export const abutmentsInTray = (v: Valley, a: Arcade) =>
  abutmentsFor(v) - ENDS.filter((e) => a.abut[e]).length;

/** Is the end held: rock needs nothing, earth needs an abutment. */
const endHeld = (v: Valley, a: Arcade, e: End) => v.ends[e] === 'rock' || a.abut[e];

/** Which sides of the arch on span `i` push back: a placed neighbour, or at an end the rock or an abutment. */
export function heldSides(v: Valley, a: Arcade, i: number): Record<End, boolean> {
  return {
    near: i > 0 ? a.arches[i - 1] : endHeld(v, a, 'near'),
    far: i < v.spans - 1 ? a.arches[i + 1] : endHeld(v, a, 'far'),
  };
}

/** The level-5 rule: every span holds an arch, and every arch is pushed back on both sides. */
export function standsArcade(v: Valley, a: Arcade): boolean {
  return a.arches.every((on, i) => on && heldSides(v, a, i).near && heldSides(v, a, i).far);
}

export type Problem = { kind: 'end'; end: End } | { kind: 'gap'; span: number };

/** The first problem from the spring end: an end arch with nothing at its end, or an empty span; null when it stands. */
export function firstUnsupported(v: Valley, a: Arcade): Problem | null {
  if (a.arches[0] && !endHeld(v, a, 'near')) return { kind: 'end', end: 'near' };
  for (let i = 0; i < v.spans; i++) if (!a.arches[i]) return { kind: 'gap', span: i };
  if (!endHeld(v, a, 'far')) return { kind: 'end', end: 'far' };
  return null;
}

/** Open the spring over the valley: it stands, or (one miss) every placed arch unheld on a side slides back to the tray. */
export function openValley(
  v: Valley,
  a: Arcade,
): { stands: boolean; problem: Problem | null; slid: number[]; arcade: Arcade } {
  const problem = firstUnsupported(v, a);
  if (!problem) return { stands: true, problem: null, slid: [], arcade: a };
  const slid = a.arches
    .map((on, i) => (on && !(heldSides(v, a, i).near && heldSides(v, a, i).far) ? i : -1))
    .filter((i) => i >= 0);
  return {
    stands: false,
    problem,
    slid,
    arcade: { arches: a.arches.map((on, i) => on && !slid.includes(i)), abut: { ...a.abut } },
  };
}

export type Place = { kind: 'span'; span: number } | { kind: 'end'; end: End } | { kind: 'tray' };

/** Move an arch (from a span or the tray) to a span or the tray; null when refused (a taken span, or nothing to move). */
export function moveArch(v: Valley, a: Arcade, from: number | 'tray', to: number | 'tray'): Arcade | null {
  if (from === to) return a;
  if (from === 'tray' ? archesInTray(v, a) <= 0 : !a.arches[from]) return null;
  if (to !== 'tray' && (to < 0 || to >= v.spans || a.arches[to])) return null;
  const arches = [...a.arches];
  if (from !== 'tray') arches[from] = false;
  if (to !== 'tray') arches[to] = true;
  return { ...a, arches };
}

/** Move an abutment (from an end or the tray) to an end slot or the tray; legal on rock too; null when refused. */
export function moveAbutment(v: Valley, a: Arcade, from: End | 'tray', to: End | 'tray'): Arcade | null {
  if (from === to) return a;
  if (from === 'tray' ? abutmentsInTray(v, a) <= 0 : !a.abut[from]) return null;
  if (to !== 'tray' && a.abut[to]) return null;
  const abut = { ...a.abut };
  if (from !== 'tray') abut[from] = false;
  if (to !== 'tray') abut[to] = true;
  return { ...a, abut };
}

export type ValleyHint =
  { kind: 'span'; span: number } | { kind: 'end'; end: End } | { kind: 'move'; from: End; to: End };

/** What the glow names: the empty span, the end slot for an abutment in the tray, or the abutment on the rock end to move. */
export function valleyHint(v: Valley, a: Arcade): ValleyHint | null {
  const p = firstUnsupported(v, a);
  if (!p) return null;
  if (p.kind === 'gap') return { kind: 'span', span: p.span };
  if (abutmentsInTray(v, a) > 0) return { kind: 'end', end: p.end };
  const from = ENDS.find((e) => e !== p.end && a.abut[e]);
  return from ? { kind: 'move', from, to: p.end } : null;
}

/** Follow a hint one step: the move a capable child makes for it. */
export function followHint(v: Valley, a: Arcade, h: ValleyHint): Arcade {
  if (h.kind === 'span') return moveArch(v, a, 'tray', h.span) ?? a;
  if (h.kind === 'end') return moveAbutment(v, a, 'tray', h.end) ?? a;
  return moveAbutment(v, a, h.from, h.to) ?? a;
}

// ——— The ghost finger at levels 4–5 ———

// ——— Level 6: Round the hill or through it ———
//
// A hill stands between the spring and the town. Two roads share the spring and the fountain: round the hill, five
// stretches on four piers; or through it, two stretches on one pier down to the tunnel's sill, then a fixed cascade step
// down to the fountain. Either road that falls all the way is accepted. Heights run 0–7. Definition:
// docs/definitions/water-road-6-8.md (level 6).

export const MAX_CONTOUR_STEP = 7;
export const CONTOUR_CASES = 2;
export type Route = 'round' | 'tunnel';
export const ROUTES: Route[] = ['round', 'tunnel'];

export interface ContourCase {
  spring: number;
  fountain: number;
  /** The tunnel's sill: the tunnel road ends here and cascades down to the fountain. */
  sill: number;
  /** Where each road's piers start: a falling setting made wrong by one pier. */
  start: Record<Route, number[]>;
}

/** A case's fixed heights. */
export type ContourShape = Pick<ContourCase, 'spring' | 'fountain' | 'sill'>;

export interface ContourPlan {
  level: 6;
  cases: ContourCase[];
}

export interface ContourState {
  case: number;
  route: Route;
  /** Each road keeps its own piers while she switches between them. */
  piers: Record<Route, number[]>;
  done: boolean;
}

/** The stretches she sets on each road (the tunnel's cascade is fixed and not counted). */
export const stretchesOf = (route: Route): number => (route === 'round' ? 5 : 2);

/** The least fall each road needs: a step per stretch, and the tunnel's cascade on top. */
export const fallNeeded = (c: ContourShape, route: Route): number =>
  route === 'round' ? 5 : 2 + (c.sill - c.fountain);

/** A road as the fall rule sees it: the tunnel's road ends at its sill (the cascade below always falls). */
export function contourRoad(c: ContourShape, route: Route, piers: number[]): Road {
  return { spring: c.spring, fountain: route === 'round' ? c.fountain : c.sill, piers };
}

/** A falling setting made wrong by one pier: humped up to (or above) the height before it, or dipped to the one after. */
function brokenStart(rng: Rng, c: ContourShape, route: Route): number[] {
  const all = fallingSettings(contourRoad(c, route, route === 'round' ? [0, 0, 0, 0] : [0]));
  for (let tries = 0; tries < 100; tries++) {
    const p = [...rng.pick(all)];
    const i = rng.int(0, p.length - 1);
    const road = contourRoad(c, route, p);
    const h = heights(road);
    if (rng.int(0, 1) === 0) p[i] = Math.min(MAX_CONTOUR_STEP, h[i] + rng.int(0, 1));
    else p[i] = Math.max(0, h[i + 2] - rng.int(0, 1));
    if (!falls(contourRoad(c, route, p))) return p;
  }
  return route === 'round' ? [c.spring, c.spring - 2, c.spring - 3, c.spring - 4] : [c.spring];
}

/**
 * Two authored cases in a seeded order: in one the tunnel also needs less fall (6 → 1 with its sill at 3, or the same
 * shifted up a step), in the other the round road does (7 → 1, sill at 5). The tunnel always has fewer stretches.
 */
export function contourPlan(rng: Rng): ContourPlan {
  const shift = rng.int(0, 1);
  const shapes = [
    { spring: 6 + shift, fountain: 1 + shift, sill: 3 + shift },
    { spring: 7, fountain: 1, sill: 5 },
  ];
  if (rng.int(0, 1) === 1) shapes.reverse();
  const cases = shapes.map((c) => ({
    ...c,
    start: { round: brokenStart(rng, c, 'round'), tunnel: brokenStart(rng, c, 'tunnel') },
  }));
  return { level: 6, cases };
}

export function contourStart(plan: ContourPlan, i = 0): ContourState {
  const c = plan.cases[i];
  return {
    case: i,
    route: 'round',
    piers: { round: [...c.start.round], tunnel: [...c.start.tunnel] },
    done: false,
  };
}

/** The road on the active route as it stands now. */
export function activeRoad(plan: ContourPlan, s: ContourState): Road {
  return contourRoad(plan.cases[s.case], s.route, s.piers[s.route]);
}

/** Switching roads is free and keeps each road's piers. */
export function chooseRoute(s: ContourState, route: Route): ContourState {
  return s.done ? s : { ...s, route };
}

/** An arrow under a pier of the active road (free); 0–7. */
export function pressContour(
  plan: ContourPlan,
  s: ContourState,
  pier: number,
  dir: 1 | -1,
): { state: ContourState; bumped: boolean } {
  if (s.done) return { state: s, bumped: false };
  const r = pressPier(activeRoad(plan, s), pier, dir, MAX_CONTOUR_STEP);
  return { state: { ...s, piers: { ...s.piers, [s.route]: r.road.piers } }, bumped: r.bumped };
}

/** Open the spring on the active road: it falls all the way, or pools at the first stretch that does not drop (one miss). */
export function openContour(
  plan: ContourPlan,
  s: ContourState,
): { state: ContourState; event: 'falls' | 'stuck'; at: number | null; why: 'up' | 'flat' | null } {
  const road = activeRoad(plan, s);
  if (falls(road)) return { state: { ...s, done: true }, event: 'falls', at: null, why: null };
  return { state: s, event: 'stuck', at: firstStuck(road), why: stuckKind(road) };
}

/** The glow on the active road: never a switch, since both roads always have a falling setting. */
export const contourHint = (plan: ContourPlan, s: ContourState): PierHint | null =>
  pierHint(activeRoad(plan, s));

export const nextCase = (plan: ContourPlan, s: ContourState): ContourState => contourStart(plan, s.case + 1);

// ——— Level 7: The siphon ———
//
// A valley too deep and wide for arches. Water drops from a fixed header tank down a sealed pipe to the valley floor
// (height 0) and climbs the far side toward a receiving tank she raises or lowers (0–8). It arrives only when the
// receiving tank is lower than the header tank; far lower still arrives but wastes fall (a tip, never a miss).
// Definition: docs/definitions/water-road-6-8.md (level 7).

export const MAX_SIPHON_STEP = 8;
export const SIPHON_CASES = 2;

export interface SiphonCase {
  /** The header tank's height (fixed). */
  header: number;
  /** Where the receiving tank starts: above the header in the first case, level with it in the second. */
  start: number;
}

export interface SiphonPlan {
  level: 7;
  cases: SiphonCase[];
}

export interface SiphonState {
  case: number;
  receiving: number;
  done: boolean;
}

/** The one rule: water in a sealed pipe can only arrive somewhere lower than where it started. */
export const reachesSiphon = (header: number, receiving: number): boolean => receiving < header;

/** Arrives, but more than two steps below the header: fall the town could have used (a tip, never a miss). */
export const wastedFall = (header: number, receiving: number): boolean => receiving < header - 2;

/** Case 1: header 5 or 6, the receiving tank one or two above it. Case 2: header 4–7, the receiving tank level with it. */
export function siphonPlan(rng: Rng): SiphonPlan {
  const h1 = rng.int(5, 6);
  const h2 = rng.int(4, 7);
  return {
    level: 7,
    cases: [
      { header: h1, start: h1 + rng.int(1, 2) },
      { header: h2, start: h2 },
    ],
  };
}

export const siphonStart = (plan: SiphonPlan, i = 0): SiphonState => ({
  case: i,
  receiving: plan.cases[i].start,
  done: false,
});

/** An arrow on the receiving tank (free): one step up or down, or a soft bump at 0 or 8. */
export function pressSiphon(s: SiphonState, dir: 1 | -1): { state: SiphonState; bumped: boolean } {
  if (s.done) return { state: s, bumped: false };
  const h = s.receiving + dir;
  if (h < 0 || h > MAX_SIPHON_STEP) return { state: s, bumped: true };
  return { state: { ...s, receiving: h }, bumped: false };
}

/**
 * Open the spring: the water arrives (done; `wasted` when it is far lower than needed), or it climbs the far pipe only
 * as high as the header and stops short of the tank (one miss; nothing she set moves).
 */
export function openSiphon(
  plan: SiphonPlan,
  s: SiphonState,
): { state: SiphonState; event: 'arrives' | 'short'; wasted: boolean } {
  const header = plan.cases[s.case].header;
  if (!reachesSiphon(header, s.receiving)) return { state: s, event: 'short', wasted: false };
  return { state: { ...s, done: true }, event: 'arrives', wasted: wastedFall(header, s.receiving) };
}

/** The glow: the down arrow while the receiving tank is not below the header, then nothing (Open glows). */
export function siphonHint(plan: SiphonPlan, s: SiphonState): { dir: -1 } | null {
  return s.done || reachesSiphon(plan.cases[s.case].header, s.receiving) ? null : { dir: -1 };
}

export const nextSiphonCase = (plan: SiphonPlan, s: SiphonState): SiphonState =>
  siphonStart(plan, s.case + 1);

// ——— Level 8: The fountains first ———
//
// Inside the town's distribution tank, three outlets (fountains, baths, houses) sit at heights 1–5 she raises or
// lowers. Each day has two water marks: a dry day's low supply and a full day's high one. An outlet runs when the water
// reaches it (supply >= height). Set them so on a dry day only the public fountains run, and on a full day every outlet
// runs. Any order of baths and houses that does this is right. Definition: docs/definitions/water-road-6-8.md (level 8).

export const MIN_OUTLET = 1;
export const MAX_OUTLET = 5;
export const FOUNTAIN_DAYS = 2;
export const OUTLETS = ['fountains', 'baths', 'houses'] as const;
export type Outlet = (typeof OUTLETS)[number];
export type Outlets = Record<Outlet, number>;

export interface FountainDay {
  /** The water mark on a dry day, and on a full day (dry < full). */
  dry: number;
  full: number;
  /** The outlets as the day starts: always wrong in at least one way. */
  start: Outlets;
}

export interface FountainPlan {
  level: 8;
  days: FountainDay[];
}

export interface FountainState {
  day: number;
  outlets: Outlets;
  done: boolean;
}

/** The two days: marks 2 and 4 with baths and houses stealing dry-day water; marks 1 and 3 with all three wrong. */
export const FOUNTAIN_DAY_SET: readonly FountainDay[] = [
  { dry: 2, full: 4, start: { fountains: 2, baths: 1, houses: 2 } },
  { dry: 1, full: 3, start: { fountains: 3, baths: 1, houses: 4 } },
];

/** An outlet runs when the water reaches it. */
export const runsAt = (height: number, supply: number): boolean => supply >= height;

/** The rule: on a dry day only the fountains run; on a full day all three run. */
export function fountainsFirst(day: Pick<FountainDay, 'dry' | 'full'>, o: Outlets): boolean {
  return (
    runsAt(o.fountains, day.dry) &&
    !runsAt(o.baths, day.dry) &&
    !runsAt(o.houses, day.dry) &&
    runsAt(o.fountains, day.full) &&
    runsAt(o.baths, day.full) &&
    runsAt(o.houses, day.full)
  );
}

/** The seeded plan: the two days, in either order. */
export function fountainPlan(rng: Rng): FountainPlan {
  const days = FOUNTAIN_DAY_SET.map((d) => ({ ...d, start: { ...d.start } }));
  return { level: 8, days: rng.int(0, 1) === 0 ? days : days.reverse() };
}

export const fountainStart = (plan: FountainPlan, i = 0): FountainState => ({
  day: i,
  outlets: { ...plan.days[i].start },
  done: false,
});

/** An outlet's arrow (free): one step up or down, or a soft bump at 1 or 5. */
export function pressOutlet(
  s: FountainState,
  outlet: Outlet,
  dir: 1 | -1,
): { state: FountainState; bumped: boolean } {
  if (s.done) return { state: s, bumped: false };
  const h = s.outlets[outlet] + dir;
  if (h < MIN_OUTLET || h > MAX_OUTLET) return { state: s, bumped: true };
  return { state: { ...s, outlets: { ...s.outlets, [outlet]: h } }, bumped: false };
}

/** The first thing wrong, in the order the water shows it: dry-day thieves, dry fountains, then outlets above the top. */
export type FountainMiss = 'bath' | 'fountain' | 'full';

export function fountainProblem(day: Pick<FountainDay, 'dry' | 'full'>, o: Outlets): FountainMiss | null {
  if (runsAt(o.baths, day.dry) || runsAt(o.houses, day.dry)) return 'bath';
  if (!runsAt(o.fountains, day.dry)) return 'fountain';
  if (!runsAt(o.baths, day.full) || !runsAt(o.houses, day.full)) return 'full';
  return null;
}

/**
 * Open the spring: the water rises to the dry mark, then the full mark. Fountains first is done; anything else is one
 * miss, named by the first problem (nothing she set moves).
 */
export function openFountains(
  plan: FountainPlan,
  s: FountainState,
): { state: FountainState; event: 'pass' | 'miss'; problem: FountainMiss | null } {
  const problem = fountainProblem(plan.days[s.day], s.outlets);
  if (problem) return { state: s, event: 'miss', problem };
  return { state: { ...s, done: true }, event: 'pass', problem: null };
}

export interface OutletHint {
  outlet: Outlet;
  dir: 1 | -1;
}

/** The glow: raise a bath or house that runs on a dry day, lower dry fountains, then lower anything above the top. */
export function fountainsHint(plan: FountainPlan, s: FountainState): OutletHint | null {
  if (s.done) return null;
  const { dry, full } = plan.days[s.day];
  const o = s.outlets;
  if (o.baths <= dry) return { outlet: 'baths', dir: 1 };
  if (o.houses <= dry) return { outlet: 'houses', dir: 1 };
  if (o.fountains > dry) return { outlet: 'fountains', dir: -1 };
  if (o.baths > full) return { outlet: 'baths', dir: -1 };
  if (o.houses > full) return { outlet: 'houses', dir: -1 };
  return null;
}

export const nextFountainDay = (plan: FountainPlan, s: FountainState): FountainState =>
  fountainStart(plan, s.day + 1);

export type WaterBotMove =
  | { tap: 'card'; card: 0 | 1 }
  | { tap: 'arrow'; pier: number; dir: 1 | -1 }
  | { tap: 'outlet'; outlet: Outlet; dir: 1 | -1 }
  | { tap: 'open' }
  | { drag: 'arch'; from: 'tray'; to: number }
  | { drag: 'abutment'; from: End | 'tray'; to: End };

/** Never an opening that pools or slides: the falling card, the arrows along the hint, the arches from the spring side, then each earth end. */
export function waterBotMove(
  plan: DownhillPlan | ValleyPlan | ContourPlan | SiphonPlan | FountainPlan,
  state: DownhillState | ValleyState | ContourState | SiphonState | FountainState,
): WaterBotMove | null {
  if (plan.level === 8) {
    const s = state as FountainState;
    if (s.done || s.day >= plan.days.length) return null;
    const hint = fountainsHint(plan, s);
    return hint ? { tap: 'outlet', outlet: hint.outlet, dir: hint.dir } : { tap: 'open' };
  }
  if (plan.level === 7) {
    const s = state as SiphonState;
    if (s.done || s.case >= plan.cases.length) return null;
    return siphonHint(plan, s) ? { tap: 'arrow', pier: 0, dir: -1 } : { tap: 'open' };
  }
  if (plan.level === 6) {
    const s = state as ContourState;
    if (s.done || s.case >= plan.cases.length) return null;
    const hint = contourHint(plan, s);
    return hint ? { tap: 'arrow', pier: hint.pier, dir: hint.dir } : { tap: 'open' };
  }
  if (plan.level === 4) {
    const s = state as DownhillState;
    if (s.done || s.road >= plan.roads.length) return null;
    if (plan.kind === 'cards') {
      const good = plan.roads[s.road].good;
      return s.chosen === good ? { tap: 'open' } : { tap: 'card', card: good };
    }
    const hint = pierHint(roadNow(plan, s)!);
    return hint ? { tap: 'arrow', pier: hint.pier, dir: hint.dir } : { tap: 'open' };
  }
  const s = state as ValleyState;
  if (s.done || s.valley >= plan.valleys.length) return null;
  const v = plan.valleys[s.valley];
  const a = s.arcade;
  const empty = a.arches.findIndex((on) => !on);
  if (empty >= 0) return { drag: 'arch', from: 'tray', to: empty };
  for (const e of ENDS) {
    if (v.ends[e] !== 'earth' || a.abut[e]) continue;
    if (abutmentsInTray(v, a) > 0) return { drag: 'abutment', from: 'tray', to: e };
    const from = ENDS.find((o) => o !== e && a.abut[o]);
    if (from) return { drag: 'abutment', from, to: e };
  }
  return { tap: 'open' };
}
