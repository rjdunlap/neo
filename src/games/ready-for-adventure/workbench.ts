import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { FLAG_SHAPES, RIBBON_PATTERNS, type Rect } from './logic';

/**
 * Ready for Adventure level 5, One workbench (docs/definitions/ready-for-adventure-5.md). The flag and the drum each need
 * two parts, and a part can only go on the prop standing on the single workbench. Ordering whole jobs that share one
 * resource: finish (or park) one before starting the other. Nothing removes a part or unpacks, so every reachable state
 * can still finish. Pretend parade gear only.
 */
export type BenchProp = 'flag' | 'drum';
export type BenchPart = 'ribbon' | 'star' | 'beater' | 'strap';
export type Place = 'shelf' | 'bench' | 'bag';

export const BENCH_PROPS: readonly BenchProp[] = ['flag', 'drum'];
/** Each prop's two parts, in hint order. */
export const PARTS_OF: Readonly<Record<BenchProp, readonly [BenchPart, BenchPart]>> = {
  flag: ['ribbon', 'star'],
  drum: ['beater', 'strap'],
};
export const OWNER: Readonly<Record<BenchPart, BenchProp>> = {
  ribbon: 'flag',
  star: 'flag',
  beater: 'drum',
  strap: 'drum',
};
export const BENCH_PARTS: readonly BenchPart[] = ['ribbon', 'star', 'beater', 'strap'];
export const other = (p: BenchProp): BenchProp => (p === 'flag' ? 'drum' : 'flag');

export interface BenchRound {
  /** The two shelf spots, left to right. */
  shelf: [BenchProp, BenchProp];
  /** The tray's 2×2 spots in reading order. */
  tray: BenchPart[];
  flagShape: number;
  ribbonPattern: number;
  drumPattern: number;
}

/** The authored first round, kept for tests (not forced on a first play). */
export function firstBenchRound(): BenchRound {
  return {
    shelf: ['flag', 'drum'],
    tray: ['ribbon', 'beater', 'star', 'strap'],
    flagShape: 0,
    ribbonPattern: 0,
    drumPattern: 1,
  };
}

export function pickBenchRound(rng: Rng): BenchRound {
  const flagShape = rng.int(0, FLAG_SHAPES - 1);
  const ribbonPattern = rng.int(0, RIBBON_PATTERNS - 1);
  const drumPattern = rng.int(0, RIBBON_PATTERNS - 1);
  const shelf: [BenchProp, BenchProp] = rng.chance(0.5) ? ['flag', 'drum'] : ['drum', 'flag'];
  return { shelf, tray: rng.shuffle([...BENCH_PARTS]), flagShape, ribbonPattern, drumPattern };
}

// ---- State ------------------------------------------------------------------------------------------------------------

export interface BenchState {
  round: BenchRound;
  where: Record<BenchProp, Place>;
  /** Parts already on their prop; the rest are in the tray. */
  on: Set<BenchPart>;
  misses: number;
  hints: number;
  /** Misses on each job since it last advanced or glowed. */
  jobMisses: Partial<Record<BenchProp, number>>;
  /** The job whose next action is glowing, if any. */
  glow: BenchProp | null;
}

export function benchState(round: BenchRound): BenchState {
  return {
    round,
    where: { flag: 'shelf', drum: 'shelf' },
    on: new Set(),
    misses: 0,
    hints: 0,
    jobMisses: {},
    glow: null,
  };
}

export const startBench = (rng: Rng): BenchState => benchState(pickBenchRound(rng));

export const isReady = (s: BenchState, p: BenchProp) => PARTS_OF[p].every((x) => s.on.has(x));
export const missing = (s: BenchState, p: BenchProp): BenchPart | null =>
  PARTS_OF[p].find((x) => !s.on.has(x)) ?? null;
export const holder = (s: BenchState): BenchProp | null =>
  BENCH_PROPS.find((p) => s.where[p] === 'bench') ?? null;
export const benchDone = (s: BenchState) => BENCH_PROPS.every((p) => s.where[p] === 'bag');

// ---- Actions ----------------------------------------------------------------------------------------------------------

export type BenchAction =
  { place: BenchProp } | { park: BenchProp } | { attach: BenchPart } | { pack: BenchProp };

export function legal(s: BenchState, a: BenchAction): boolean {
  if ('place' in a) return s.where[a.place] === 'shelf' && holder(s) === null;
  if ('park' in a) return s.where[a.park] === 'bench';
  if ('attach' in a) return !s.on.has(a.attach) && s.where[OWNER[a.attach]] === 'bench';
  return s.where[a.pack] !== 'bag' && isReady(s, a.pack);
}

/** Every legal action in the state, closer to done or not (for the reachability tests). */
export function legalActions(s: BenchState): BenchAction[] {
  const all: BenchAction[] = [
    ...BENCH_PROPS.map((p) => ({ place: p })),
    ...BENCH_PROPS.map((p) => ({ park: p })),
    ...BENCH_PARTS.map((x) => ({ attach: x })),
    ...BENCH_PROPS.map((p) => ({ pack: p })),
  ];
  return all.filter((a) => legal(s, a));
}

/** Perform a legal action (returns false and changes nothing if it is not legal). */
export function act(s: BenchState, a: BenchAction): boolean {
  if (!legal(s, a)) return false;
  if ('place' in a) s.where[a.place] = 'bench';
  else if ('park' in a) s.where[a.park] = 'shelf';
  else if ('attach' in a) s.on.add(a.attach);
  else s.where[a.pack] = 'bag';
  return true;
}

/** The job an action belongs to. */
export const jobOf = (a: BenchAction): BenchProp =>
  'place' in a ? a.place : 'park' in a ? a.park : 'attach' in a ? OWNER[a.attach] : a.pack;

/** Every legal action that brings the round closer to done (never a park). */
export function nextActions(s: BenchState): BenchAction[] {
  const out: BenchAction[] = [];
  for (const x of BENCH_PARTS) if (legal(s, { attach: x })) out.push({ attach: x });
  for (const p of BENCH_PROPS) if (legal(s, { pack: p })) out.push({ pack: p });
  if (holder(s) === null)
    for (const p of BENCH_PROPS) if (s.where[p] === 'shelf' && !isReady(s, p)) out.push({ place: p });
  return out;
}

const partsOn = (s: BenchState, p: BenchProp) => PARTS_OF[p].filter((x) => s.on.has(x)).length;

/** The one next action for the round (definition order 1–4); null only when both props are packed. */
export function hintFor(s: BenchState): BenchAction | null {
  const h = holder(s);
  if (h) {
    const m = missing(s, h);
    return m ? { attach: m } : { pack: h };
  }
  const readyOne = BENCH_PROPS.find((p) => s.where[p] === 'shelf' && isReady(s, p));
  if (readyOne) return { pack: readyOne };
  const open = BENCH_PROPS.filter((p) => s.where[p] === 'shelf');
  if (!open.length) return null;
  let best = open[0];
  for (const p of open) if (partsOn(s, p) > partsOn(s, best)) best = p;
  return { place: best };
}

/** One job's own next action: pack it if ready, attach its first missing part if it holds the bench, else place it. */
export function jobHint(s: BenchState, job: BenchProp): BenchAction | null {
  if (s.where[job] === 'bag') return null;
  if (isReady(s, job)) return { pack: job };
  if (s.where[job] === 'bench') return { attach: missing(s, job)! };
  return { place: job };
}

/** What the companion does for a lit job: a park of the other prop first when it holds the bench, then the job's step. */
export function assistSteps(s: BenchState, job: BenchProp): BenchAction[] {
  const a = jobHint(s, job);
  if (!a) return [];
  if ('place' in a && holder(s) === other(job)) return [{ park: other(job) }, a];
  return [a];
}

// ---- Gestures ---------------------------------------------------------------------------------------------------------

export type BenchDragged = { prop: BenchProp } | { part: BenchPart };
export type BenchTarget =
  { bench: true } | { shelf: true } | { bag: true } | { prop: BenchProp } | { part: BenchPart };
export type BenchRefusal = 'wrongPart' | 'notReady' | 'looseToBag';

export type BenchVerdict =
  | { kind: 'act'; action: BenchAction }
  /** The new rule shown, never counted: `busy` names the prop holding the bench; `first` the prop to put there. */
  | { kind: 'nudge'; why: 'busy' | 'first'; prop: BenchProp }
  | { kind: 'refuse'; reason: BenchRefusal; job: BenchProp; prop?: BenchProp; part: BenchPart }
  | { kind: 'free' };

/** What a deliberate gesture means. Pure: it changes nothing. */
export function judgeBench(s: BenchState, drag: BenchDragged, target: BenchTarget): BenchVerdict {
  if ('prop' in drag) {
    const p = drag.prop;
    if (s.where[p] === 'bag') return { kind: 'free' };
    if ('part' in target) return judgeBench(s, { part: target.part }, { prop: p });
    if ('bag' in target) {
      const m = missing(s, p);
      if (m) return { kind: 'refuse', reason: 'notReady', job: p, prop: p, part: m };
      return { kind: 'act', action: { pack: p } };
    }
    if ('bench' in target) {
      if (s.where[p] === 'bench') return { kind: 'free' };
      const h = holder(s);
      if (h) return { kind: 'nudge', why: 'busy', prop: h };
      return { kind: 'act', action: { place: p } };
    }
    if ('shelf' in target)
      return s.where[p] === 'bench' ? { kind: 'act', action: { park: p } } : { kind: 'free' };
    return { kind: 'free' };
  }
  const x = drag.part;
  if (s.on.has(x)) return { kind: 'free' };
  const job = OWNER[x];
  if ('bag' in target) return { kind: 'refuse', reason: 'looseToBag', job, part: x };
  let onto: BenchProp | null = null;
  if ('prop' in target) onto = target.prop;
  else if ('bench' in target) onto = holder(s);
  if (!onto || s.where[onto] === 'bag') return { kind: 'free' };
  if (onto !== job) return { kind: 'refuse', reason: 'wrongPart', job, part: x };
  if (s.where[onto] !== 'bench') return { kind: 'nudge', why: 'first', prop: onto };
  return { kind: 'act', action: { attach: x } };
}

export interface BenchOutcome {
  verdict: BenchVerdict;
  /** A second miss on one job lit its next action (counts 1 hint). */
  glowed: BenchProp | null;
}

/** Apply a judged gesture: act (an attach or pack resets its job), or charge a miss; nudges count nothing. */
export function applyBench(s: BenchState, verdict: BenchVerdict): BenchOutcome {
  let glowed: BenchProp | null = null;
  if (verdict.kind === 'act') {
    act(s, verdict.action);
    const a = verdict.action;
    if ('attach' in a || 'pack' in a) {
      const job = jobOf(a);
      s.jobMisses[job] = 0;
      if (s.glow === job) s.glow = null;
    }
  } else if (verdict.kind === 'refuse') {
    s.misses++;
    const n = (s.jobMisses[verdict.job] ?? 0) + 1;
    s.jobMisses[verdict.job] = n;
    if (n >= 2) {
      s.jobMisses[verdict.job] = 0;
      s.hints++;
      s.glow = verdict.job;
      glowed = verdict.job;
    }
  }
  return { verdict, glowed };
}

/** The pause sheet's Show a hint: glow `hintFor`'s job and count 1 hint; asked while lit, it counts nothing. */
export function askBenchHint(s: BenchState): 'glow' | 'repeat' | null {
  if (benchDone(s)) return null;
  if (s.glow && s.where[s.glow] !== 'bag') return 'repeat';
  const a = hintFor(s);
  if (!a) return null;
  s.hints++;
  s.glow = jobOf(a);
  return 'glow';
}

/** Start again: both props to the shelf without parts, every part to the tray; misses and hints stay. */
export function restartBench(s: BenchState) {
  s.where = { flag: 'shelf', drum: 'shelf' };
  s.on = new Set();
  s.jobMisses = {};
  s.glow = null;
}

/** A strip picture's "waits" explanation: the prop holding the bench when it is the other one, else null. */
export function waitsFor(s: BenchState, x: BenchPart): BenchProp | null {
  if (s.on.has(x)) return null;
  const h = holder(s);
  return h && h !== OWNER[x] ? h : null;
}

// ---- Layout -----------------------------------------------------------------------------------------------------------

export interface BenchLayout {
  card: Rect;
  /** Four strip pictures' tap areas: ribbon, star | beater, strap. */
  strip: Rect[];
  /** The two shelf spots, left to right (`round.shelf` order). */
  shelf: Rect[];
  bench: Rect;
  /** The tray's four spots (`round.tray` order). */
  tray: Rect[];
  bag: Rect;
  companion: { x: number; y: number };
}

export const STRIP_ORDER: readonly BenchPart[] = ['ribbon', 'star', 'beater', 'strap'];
export const SHELF_SPOT = 150;
export const BENCH_W = 220;
export const BENCH_H = 200;
export const TRAY_SPOT = 120;
export const STRIP_PIC = 100;
export const BAG_W5 = 230;
export const BAG_H5 = 210;
const GAP5 = 40;
const CARD_W = 300;
const CARD_H = 160;
const TRAY_SIDE = TRAY_SPOT * 2 + GAP5;
const STRIP_W = STRIP_PIC * 4 + GAP5 * 3;

function trayAt(x: number, y: number): Rect[] {
  return [0, 1, 2, 3].map((i) => ({
    x: x + (i % 2) * (TRAY_SPOT + GAP5),
    y: y + Math.floor(i / 2) * (TRAY_SPOT + GAP5),
    w: TRAY_SPOT,
    h: TRAY_SPOT,
  }));
}

function stripAt(x: number, y: number): Rect[] {
  return [0, 1, 2, 3].map((i) => ({ x: x + i * (STRIP_PIC + GAP5), y, w: STRIP_PIC, h: STRIP_PIC }));
}

/**
 * Every rectangle at level 5, or null (never shrunk) when the targets cannot fit. Upright: card and strip on top, the
 * shelf row, the bench beside the tray, the bag lower right. Sideways: card and strip side by side on top, then left to
 * right the shelf as a column of two, the bench, the tray and the bag.
 */
export function benchLayout(view: View): BenchLayout | null {
  if (view.h > view.w) {
    const card: Rect = { x: view.w / 2 - CARD_W / 2, y: 20, w: CARD_W, h: CARD_H };
    const strip = stripAt((view.w - STRIP_W) / 2, card.y + card.h + 16);
    // A tall phone spreads the rows below the strip rather than leaving the bottom half empty.
    const drop = Math.max(0, Math.min(220, (view.h - 1100) / 2));
    const shelfY = strip[0].y + STRIP_PIC + GAP5 + drop;
    const shelfX = (view.w - (SHELF_SPOT * 2 + GAP5)) / 2;
    const shelf = [0, 1].map((i) => ({
      x: shelfX + i * (SHELF_SPOT + GAP5),
      y: shelfY,
      w: SHELF_SPOT,
      h: SHELF_SPOT,
    }));
    const rowY = shelfY + SHELF_SPOT + GAP5;
    const rowX = (view.w - (BENCH_W + GAP5 + TRAY_SIDE)) / 2;
    const bench: Rect = { x: rowX, y: rowY + (TRAY_SIDE - BENCH_H) / 2, w: BENCH_W, h: BENCH_H };
    const tray = trayAt(rowX + BENCH_W + GAP5, rowY);
    const bag: Rect = { x: view.w - 40 - BAG_W5, y: rowY + TRAY_SIDE + GAP5, w: BAG_W5, h: BAG_H5 };
    const companion = { x: Math.max(200, bag.x - 170), y: bag.y + bag.h - 20 };
    return benchFits({ card, strip, shelf, bench, tray, bag, companion }, view);
  }
  const topW = CARD_W + GAP5 + STRIP_W;
  const topX = Math.max(130, (view.w - topW) / 2);
  const card: Rect = { x: topX, y: 20, w: CARD_W, h: CARD_H };
  const strip = stripAt(topX + CARD_W + GAP5, card.y + (CARD_H - STRIP_PIC) / 2);
  const rowW = SHELF_SPOT + BENCH_W + TRAY_SIDE + BAG_W5 + GAP5 * 3;
  const rowX = Math.max(12, (view.w - rowW) / 2);
  const rowH = SHELF_SPOT * 2 + GAP5;
  const rowY = Math.max(card.y + CARD_H + 50, (view.h - rowH) / 2 + 40);
  const mid = rowY + rowH / 2;
  const shelf = [0, 1].map((i) => ({
    x: rowX,
    y: rowY + i * (SHELF_SPOT + GAP5),
    w: SHELF_SPOT,
    h: SHELF_SPOT,
  }));
  const bx = rowX + SHELF_SPOT + GAP5;
  const bench: Rect = { x: bx, y: mid - BENCH_H / 2, w: BENCH_W, h: BENCH_H };
  const tx = bx + BENCH_W + GAP5;
  const tray = trayAt(tx, mid - TRAY_SIDE / 2);
  const bag: Rect = { x: tx + TRAY_SIDE + GAP5, y: mid - BAG_H5 / 2, w: BAG_W5, h: BAG_H5 };
  const companion = { x: bench.x + bench.w / 2, y: bench.y - 16 };
  return benchFits({ card, strip, shelf, bench, tray, bag, companion }, view);
}

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const grow = (r: Rect, m: number): Rect => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m });

/** Every target of a layout, named (the strip pictures, shelf spots, bench, tray spots and bag). */
export function benchTargets(l: BenchLayout): { what: string; r: Rect }[] {
  return [
    ...l.strip.map((r, i) => ({ what: `strip ${i + 1}`, r })),
    ...l.shelf.map((r, i) => ({ what: `shelf ${i + 1}`, r })),
    { what: 'bench', r: l.bench },
    ...l.tray.map((r, i) => ({ what: `tray ${i + 1}`, r })),
    { what: 'bag', r: l.bag },
  ];
}

function benchFits(l: BenchLayout, view: View): BenchLayout | null {
  const targets = benchTargets(l).map((t) => t.r);
  for (const t of targets) if (t.x < 0 || t.y < 0 || t.x + t.w > view.w || t.y + t.h > view.h) return null;
  // Neighbouring targets stay at least 40 apart (each grown by half the gap must not touch).
  for (let i = 0; i < targets.length; i++)
    for (let j = i + 1; j < targets.length; j++)
      if (overlap(grow(targets[i], GAP5 / 2 - 0.01), grow(targets[j], GAP5 / 2 - 0.01))) return null;
  for (const t of targets) if (overlap(t, l.card)) return null;
  // Home and help (top left) and the guide's bottom-left corner.
  for (const t of targets) if (t.x < 115 && t.y < 210) return null;
  for (const t of targets) if (t.x < 150 && t.y + t.h > view.h - 170) return null;
  return l;
}
