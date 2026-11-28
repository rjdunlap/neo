import type { ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Duckling Parade, after Neopets' Meerca Chase: walk Mama Duck around the meadow and her
 * ducklings fall in behind her. Nothing is ever lost; the ladder changes which ducklings
 * may join and how many belong in the pond.
 */
export type PatternUnit = 'ab' | 'aab' | 'abb';

export type ParadeMode = 'tap' | 'walk' | 'count' | 'color' | 'colorCount' | 'pattern';

export interface ParadePlan {
  mode: ParadeMode;
  /** Ducklings out on the meadow. */
  ducklings: number;
  /** How many duckling colors are mixed in. */
  colors: number;
  /** count/colorCount: the range of how many to bring home. */
  min?: number;
  max?: number;
  /** pattern: the repeating unit length (AB or ABC). */
  unit?: number;
  /** A three-long unit with a repeated color: AAB (the pair first) or ABB (the pair last). */
  repeatedPair?: 'aab' | 'abb';
  /** Add one duckling that does not fit the shown pattern. */
  oddDuckling?: boolean;
  /** Level 12, *Keep it going*: the card shows two units of `reference`; she brings the next `continuation` ducklings. */
  continuation?: number;
  /** The units a continuation round picks from. */
  units?: PatternUnit[];
  name: string;
}

export const PLANS: ParadePlan[] = [
  { mode: 'tap', ducklings: 3, colors: 1, name: 'Tap to walk Mama Duck; ducklings join her line' },
  {
    mode: 'walk',
    ducklings: 4,
    colors: 1,
    name: 'Tap the grass or lead with a finger; bring every duckling to the pond',
  },
  { mode: 'count', ducklings: 6, colors: 1, min: 2, max: 3, name: 'Bring 2 or 3 ducklings home' },
  { mode: 'color', ducklings: 6, colors: 2, name: 'Find the ducklings of one color' },
  { mode: 'count', ducklings: 7, colors: 1, min: 3, max: 5, name: 'Bring 3 to 5 ducklings home' },
  {
    mode: 'colorCount',
    ducklings: 8,
    colors: 3,
    min: 2,
    max: 3,
    name: 'Bring 2 or 3 ducklings of one color home',
  },
  {
    mode: 'pattern',
    ducklings: 6,
    colors: 2,
    unit: 2,
    name: 'Make a repeating pattern with two alternating colors',
  },
  { mode: 'pattern', ducklings: 6, colors: 3, unit: 3, name: 'Make a repeating pattern with three colors' },
  {
    mode: 'pattern',
    ducklings: 6,
    colors: 2,
    unit: 3,
    repeatedPair: 'aab',
    name: 'Make the pattern: two of one color, then one of another',
  },
  {
    mode: 'pattern',
    ducklings: 6,
    colors: 3,
    unit: 3,
    repeatedPair: 'aab',
    oddDuckling: true,
    name: 'Make the pattern, leaving out the duckling that does not fit',
  },
  {
    mode: 'pattern',
    ducklings: 6,
    colors: 2,
    unit: 3,
    repeatedPair: 'abb',
    name: 'Make the pattern: one of a color, then two of another',
  },
  {
    mode: 'pattern',
    ducklings: 6,
    colors: 2,
    continuation: 4,
    units: ['ab', 'aab', 'abb'],
    name: 'Keep the pattern going: bring the next four ducklings',
  },
];

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 1 },
  toddler: { min: 1, max: 3 },
  preschool: { min: 2, max: 6 },
  prek: { min: 4, max: 8 },
  school: { min: 9, max: 12 },
};

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** Duckling colors that read clearly against grass and water (not orange: it's the bill). */
export const DUCK_COLORS: ColorName[] = ['yellow', 'blue', 'pink', 'purple', 'red'];

export interface Round {
  /** Every duckling's color, in meadow order. */
  ducklings: ColorName[];
  /** color/colorCount: the color asked for. */
  want?: ColorName;
  /** count/colorCount: how many belong in the pond. */
  target?: number;
  /** pattern: the order the line should make. On a continuation round, only the ducklings she brings. */
  pattern?: ColorName[];
  /** Continuation: the two units the card shows at full color. Card art only, never meadow ducklings. */
  reference?: ColorName[];
}

export function makeRound(plan: ParadePlan, rng: Rng): Round {
  const palette =
    plan.colors === 1 ? ['yellow' as ColorName] : rng.shuffle([...DUCK_COLORS]).slice(0, plan.colors);
  const target = plan.min !== undefined ? rng.int(plan.min, plan.max ?? plan.min) : undefined;
  if (plan.mode === 'pattern' && plan.continuation) {
    const kind = rng.pick(plan.units ?? ['ab']);
    const [a, b] = palette;
    const unit = kind === 'aab' ? [a, a, b] : kind === 'abb' ? [a, b, b] : [a, b];
    const reference = [...unit, ...unit];
    const pattern = Array.from(
      { length: plan.continuation },
      (_, i) => unit[(reference.length + i) % unit.length],
    );
    // One spare of each color, so both are still waiting at every step and the last duckling is a real choice.
    return { ducklings: rng.shuffle([...pattern, a, b]), pattern, reference };
  }
  if (plan.mode === 'pattern') {
    const unit =
      plan.repeatedPair === 'aab'
        ? [palette[0], palette[0], palette[1]]
        : plan.repeatedPair === 'abb'
          ? [palette[0], palette[1], palette[1]]
          : palette.slice(0, plan.unit ?? 2);
    const pattern = Array.from({ length: plan.ducklings }, (_, i) => unit[i % unit.length]);
    const ducklings = [...pattern];
    if (plan.oddDuckling) ducklings.push(palette[2]);
    return { ducklings: rng.shuffle(ducklings), pattern };
  }
  if (plan.mode === 'color' || plan.mode === 'colorCount') {
    const want = palette[0];
    // Enough of the wanted color (always at least one spare for colorCount), the rest mixed.
    const wanted = plan.mode === 'color' ? Math.ceil(plan.ducklings / 2) : target! + 1;
    const others = palette.slice(1);
    const ducklings = [
      ...Array(wanted).fill(want),
      ...Array.from({ length: plan.ducklings - wanted }, (_, i) => others[i % others.length]),
    ];
    return { ducklings: rng.shuffle(ducklings), want, target };
  }
  return { ducklings: Array(plan.ducklings).fill('yellow'), target };
}

/**
 * What the card's pattern slots show: the reference (continuation rounds) at full color, then one slot per duckling of
 * `pattern`. On a continuation round a slot has a color only once filled, or the next slot while a hint reveals it; on the
 * other pattern levels every slot shows its color (faint until filled). Null is an empty, colorless ring.
 */
export interface CardSlot {
  color: ColorName | null;
  filled: boolean;
  next: boolean;
  reference: boolean;
}

export function cardSlots(round: Round, line: number, revealed: boolean): CardSlot[] {
  const ref = (round.reference ?? []).map((color) => ({ color, filled: true, next: false, reference: true }));
  const slots = (round.pattern ?? []).map((c, i) => {
    const filled = i < line;
    const next = i === line;
    const shown = !round.reference || filled || (next && revealed);
    return { color: shown ? c : null, filled, next, reference: false };
  });
  return [...ref, ...slots];
}

export type JoinResult = 'join' | 'wrong-color' | 'wrong-next';

/** May a duckling of `color` join a line that already holds `line`? */
export function canJoin(plan: ParadePlan, round: Round, line: ColorName[], color: ColorName): JoinResult {
  if ((plan.mode === 'color' || plan.mode === 'colorCount') && color !== round.want) return 'wrong-color';
  if (plan.mode === 'pattern' && round.pattern![line.length] !== color) return 'wrong-next';
  return 'join';
}

/** The color the pattern needs next, given how many have already joined. */
export const nextInPattern = (round: Round, joined: number) => round.pattern?.[joined];

/**
 * Arriving at the pond with `bringing` ducklings when `home` are already swimming.
 * Returns how many swim in and how many hop back out because there are too many.
 */
export function arrive(round: Round, home: number, bringing: number): { swimIn: number; extra: number } {
  if (round.target === undefined) return { swimIn: bringing, extra: 0 };
  const room = Math.max(0, round.target - home);
  return { swimIn: Math.min(room, bringing), extra: Math.max(0, bringing - room) };
}

/** How many ducklings must end up in the pond to finish. */
export function needed(plan: ParadePlan, round: Round): number {
  if (round.target !== undefined) return round.target;
  if (plan.mode === 'color') return round.ducklings.filter((c) => c === round.want).length;
  if (plan.mode === 'pattern') return round.pattern!.length;
  return round.ducklings.length;
}

/** Whether the pond takes ducklings now. A pattern only goes home once it's complete. */
export function readyForPond(plan: ParadePlan, round: Round, line: number): boolean {
  if (line === 0) return false;
  if (plan.mode === 'pattern') return line === round.pattern!.length;
  return true;
}

export interface DemoDuckling {
  color: ColorName;
  /** Still waiting on the meadow (not in the line or the pond). */
  loose: boolean;
  x: number;
  y: number;
}

/**
 * Where a capable player leads Mama next: a waiting duckling (by its place in the list) or the pond. `via` is a waypoint to
 * go to first when the straight way is blocked (the finger taps it, then the next call goes on from there); `drag` says
 * the way to `via` (or to the stop) is clear, so a dragged finger may lead her; otherwise the finger taps the spot instead.
 */
export type ParadeStop = ({ to: 'duckling'; index: number } | { to: 'pond' }) & {
  drag: boolean;
  via?: { x: number; y: number };
};

/** How close a finger may pass a duckling that must not join before the game takes it as aimed at that duckling, and how close Mama may pass one that would join. */
export const AIM_REACH = 108;
export const JOIN_REACH = 90;

type Pt = { x: number; y: number };

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/**
 * Where the how-to card's ghost finger leads Mama next: the nearest waiting duckling that may join the line (one with a
 * clear way first), and once the line is what the round asks for, the pond. A way is clear when it passes no duckling that
 * must not join (the game counts a finger resting near one as "not me") and, when the round asks for an exact number or the
 * line is full, no spare that would join as an extra; when the straight way is not clear, a waypoint on the meadow that
 * makes both halves clear is looked for. Null when the line is complete but the pond would not take it yet, or when no
 * waiting duckling may join.
 */
export function nextStop(
  plan: ParadePlan,
  round: Round,
  line: readonly ColorName[],
  homeCount: number,
  ducklings: readonly DemoDuckling[],
  mama: Pt,
  pond: Pt,
  field = { x0: 60, x1: 964, y0: 277, y1: 728 },
): ParadeStop | null {
  const done =
    plan.mode === 'pattern'
      ? line.length === round.pattern!.length
      : homeCount + line.length >= needed(plan, round);
  // When the round asks for a number, a spare duckling that joins on the way is one too many (it hops back out as a miss); in a
  // pattern, one that joins on the way changes which color comes next, so the one being led to may stop being the right one.
  const exact = round.target !== undefined || plan.mode === 'pattern';
  const clear = (from: Pt, to: Pt, except: number) =>
    ducklings.every((d, i) => {
      if (!d.loose || i === except) return true;
      const gap = distToSegment(d, from, to);
      const joins = canJoin(plan, round, [...line], d.color) === 'join';
      // A duckling that would not join must not be aimed at; one that would join must not be passed when the count is exact or the line is full.
      return joins ? !(done || exact) || gap > JOIN_REACH + 4 : gap > AIM_REACH + 4;
    });
  /** The way to `dest`: straight if clear, else by the cheapest waypoint that makes both halves clear, else straight anyway. */
  const wayTo = (dest: Pt, except: number): { drag: boolean; via?: Pt } => {
    if (clear(mama, dest, except)) return { drag: true };
    let best: Pt | undefined;
    let bestLen = Infinity;
    for (let x = field.x0; x <= field.x1; x += 60) {
      for (let y = field.y0; y <= field.y1; y += 50) {
        const w = { x, y };
        const len = Math.hypot(w.x - mama.x, w.y - mama.y) + Math.hypot(w.x - dest.x, w.y - dest.y);
        if (len < bestLen && clear(mama, w, except) && clear(w, dest, except)) [best, bestLen] = [w, len];
      }
    }
    return best ? { drag: false, via: best } : { drag: false };
  };
  if (done) return readyForPond(plan, round, line.length) ? { to: 'pond', ...wayTo(pond, -1) } : null;
  let best: ParadeStop | null = null;
  let bestKey = Infinity;
  ducklings.forEach((d, index) => {
    if (!d.loose || canJoin(plan, round, [...line], d.color) !== 'join') return;
    const way = wayTo(d, index);
    // A clear way beats a nearer one that is not; then the nearest.
    const key = Math.hypot(d.x - mama.x, d.y - mama.y) + (way.drag ? 0 : way.via ? 1000 : 100000);
    if (key < bestKey) [best, bestKey] = [{ to: 'duckling', index, ...way }, key];
  });
  return best;
}

/**
 * Two looks for the meadow, picked by the round's seed. Decoration only: the pond, Mama's start, the ducklings, their
 * waiting places and every rule stay the same. Dressing sits along the back of the meadow (above where any duckling
 * waits) and on the far side of the pond, under everything that moves, and never in a duckling color.
 */
export type MeadowId = 'flowers' | 'reeds';
export type DressingKind = 'daisy' | 'clover' | 'reed' | 'cattail';

export interface Dressing {
  kind: DressingKind;
  /** 'back': the strip between the hills and the meadow, `t` across it (0–1); 'rim': round the pond, `t` an angle in radians. */
  place: 'back' | 'rim';
  t: number;
  size: number;
}

export interface Meadow {
  id: MeadowId;
  /** Hill colors, back to front, the last one the meadow. */
  hills: number[];
  dressing: Dressing[];
}

/** The colors dressing is drawn in: none is a duckling color, so it never reads as a duckling to find. */
export const DRESSING_COLORS: Record<DressingKind, ColorName[]> = {
  daisy: ['white', 'orange'],
  clover: ['white', 'green'],
  reed: ['green'],
  cattail: ['green', 'brown'],
};

/** Rim dressing stands behind the pond (it is drawn under the water), clear of the screen's edge and the meadow side where Mama walks in. */
export const RIM_ARC = { from: -2.0, to: -0.5 };

export const MEADOWS: Record<MeadowId, { hills: number[]; back: DressingKind[]; rim: DressingKind[] }> = {
  flowers: { hills: [0xc8ecb0, 0xa6de8e, 0x9edb86], back: ['daisy', 'clover'], rim: ['daisy'] },
  reeds: { hills: [0xbfe6bd, 0x97d49c, 0x8ccf8c], back: ['reed'], rim: ['cattail', 'reed'] },
};

export function makeMeadow(rng: Rng): Meadow {
  const id = rng.pick(['flowers', 'reeds'] as MeadowId[]);
  const style = MEADOWS[id];
  const dressing: Dressing[] = [];
  const back = rng.int(7, 10);
  for (let i = 0; i < back; i++)
    dressing.push({
      kind: rng.pick(style.back),
      place: 'back',
      t: (i + rng.range(0.2, 0.8)) / back,
      size: rng.range(0.8, 1.2),
    });
  const rim = rng.int(3, 5);
  for (let i = 0; i < rim; i++)
    dressing.push({
      kind: rng.pick(style.rim),
      place: 'rim',
      t: RIM_ARC.from + ((RIM_ARC.to - RIM_ARC.from) * (i + rng.range(0.25, 0.75))) / rim,
      size: rng.range(0.85, 1.15),
    });
  return { id, hills: style.hills, dressing };
}

/** Where a piece of dressing stands, in stage units: `field` is the meadow, `horizon` where the hills meet it, `pond` the pond's ellipse. */
export function dressingAt(
  d: Dressing,
  field: { x0: number; x1: number; y0: number },
  horizon: number,
  pond: { x: number; y: number; rx: number; ry: number },
) {
  if (d.place === 'back')
    return { x: field.x0 + (field.x1 - field.x0) * d.t, y: horizon + (field.y0 - horizon) * 0.7 };
  return { x: pond.x + Math.cos(d.t) * (pond.rx + 34), y: pond.y + Math.sin(d.t) * (pond.ry + 26) };
}

/** At lap the ducklings come out one at a time: a new one does not appear closer to Mama than this, so she has a walk to make. */
export const SHOW_CLEAR = 2 * JOIN_REACH;

/**
 * Lap: which waiting duckling comes out next. The first waiting one (in meadow order) whose spot is more than `clear` from
 * Mama, so it does not join before she is led to it; when every waiting spot is that close, the one farthest from her.
 * Undefined when none is waiting.
 */
export function nextToShow(
  spots: readonly Pt[],
  waiting: readonly number[],
  mama: Pt,
  clear = SHOW_CLEAR,
): number | undefined {
  const far = (i: number) => Math.hypot(spots[i].x - mama.x, spots[i].y - mama.y);
  return waiting.find((i) => far(i) > clear) ?? [...waiting].sort((a, b) => far(b) - far(a))[0];
}

// Layout -------------------------------------------------------------------------------------------------------------

/** An upright phone: the view is much taller than wide. */
export const isTall = (v: Pick<View, 'w' | 'h'>) => v.h > v.w * 1.3;

/** The meadow under the sky, in stage units. */
export const paradeField = (v: Pick<View, 'w' | 'h'>) => ({
  x0: 60,
  x1: v.w - 60,
  y0: v.h * 0.36,
  y1: v.h - 40,
});

/**
 * The pond's ellipse. Sideways it sits at the meadow's right, beside the ducklings; upright it sits at the bottom right,
 * under them (clear of the corner guide at the bottom left), so the ducklings have the whole width above it.
 */
export function paradePond(v: Pick<View, 'w' | 'h'>) {
  const f = paradeField(v);
  const rx = 165;
  const ry = 95;
  return isTall(v)
    ? { x: v.w - 210, y: f.y1 - ry - 90, rx, ry }
    : { x: v.w - 210, y: f.y0 + (f.y1 - f.y0) * 0.55, rx, ry };
}

/**
 * A waiting duckling's place for its home (fractions drawn once per round: `fx` 0.06–0.54 across the meadow's left half,
 * `fy` 0.08–0.92 down it). Upright the same home is turned a quarter: `fy` runs across the full width and `fx` down the
 * meadow above the pond, so the ducklings spread over the tall screen and never stand in the water.
 */
export function homeSpot(v: Pick<View, 'w' | 'h'>, home: { fx: number; fy: number }) {
  const f = paradeField(v);
  if (!isTall(v)) return { x: f.x0 + (f.x1 - f.x0) * home.fx, y: f.y0 + (f.y1 - f.y0) * home.fy };
  const p = paradePond(v);
  const top = f.y0 + 40;
  const low = p.y - p.ry - 110;
  return { x: f.x0 + 40 + (f.x1 - f.x0 - 80) * home.fy, y: top + (low - top) * ((home.fx - 0.06) / 0.48) };
}

/** Where Mama stands at the start. */
export function mamaStart(v: Pick<View, 'w' | 'h'>) {
  const f = paradeField(v);
  return { x: f.x0 + 160, y: f.y0 + (f.y1 - f.y0) * 0.35 };
}

/** The card of colors to bring: at the top sideways; upright, below the Home and "?" column, which a long card would cover. */
export const cardSpot = (v: Pick<View, 'w' | 'h'>) => ({ x: v.w / 2, y: isTall(v) ? 260 : 60 });

/** Spread-out waiting spots (homes) on the meadow, clear of the pond and the corner guide; `homeSpot` places them. */
export function duckHomes(n: number, rng: Rng) {
  const out: { fx: number; fy: number }[] = [];
  for (let tries = 0; out.length < n && tries < 4000; tries++) {
    const p = { fx: rng.range(0.06, 0.54), fy: rng.range(0.08, 0.92) };
    if (p.fx < 0.2 && p.fy > 0.6) continue;
    const gap = tries < 3000 ? 0.15 : 0.09;
    if (out.every((q) => Math.hypot((q.fx - p.fx) * 1.4, q.fy - p.fy) > gap)) out.push(p);
  }
  return out;
}
