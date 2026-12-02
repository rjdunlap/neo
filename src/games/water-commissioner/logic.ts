import type { BandLevels } from '../../progress/difficulty';

/**
 * The Water Commissioner (docs/definitions/water-commissioner.md): a spring at the top of a hillside town, fountains, a
 * bath and houses below, and marks where a stone channel could run. Lay the fewest falling channels so every outlet gets
 * water and every public fountain runs before any bath or house. Pure rules, no Pixi.
 */

export type Kind = 'spring' | 'basin' | 'fountain' | 'bath' | 'house';

export interface Point {
  id: string;
  kind: Kind;
  /** A whole-number height, shown on the stone. */
  h: number;
  /** Layout grid position (7 × 10, y down); topology and reading order only. */
  x: number;
  y: number;
}

export interface Case {
  id: string;
  points: Point[];
  /** Unordered point pairs, by index into `points`. */
  slots: [number, number][];
  /** The authored least plan, in water order from the spring (slot indices). */
  least: number[];
}

/** A plan: which slots are laid. */
export type Plan = ReadonlySet<number>;

export const TOP = 2;
export const LEVELS: BandLevels = { grownup: { min: 1, max: TOP } };

const DESCRIPTIONS = [
  'Fountains first: lay the fewest falling channels so two fountains run before the bath and house',
  'Three fountains in a row: bridge a gap with a basin and avoid the shortcuts that skip a fountain',
];
export const describeLevel = (level: number): string => DESCRIPTIONS[Math.min(TOP, Math.max(1, level)) - 1];

function build(
  id: string,
  rows: [string, Kind, number, number, number][],
  slots: string[],
  least: string[],
): Case {
  const points = rows.map(([pid, kind, h, x, y]) => ({ id: pid, kind, h, x, y }));
  const at = (pid: string) => {
    const i = points.findIndex((p) => p.id === pid);
    if (i < 0) throw new Error(`no point ${pid}`);
    return i;
  };
  const pairs = slots.map((s) => s.split('-').map(at) as [number, number]);
  const slotOf = (s: string) => {
    const [a, b] = s.split('-').map(at);
    const i = pairs.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
    if (i < 0) throw new Error(`no slot ${s}`);
    return i;
  };
  return { id, points, slots: pairs, least: least.map(slotOf) };
}

/** Level 1, *Fountains first*. */
export const HILLSIDE = build(
  'hillside',
  [
    ['S', 'spring', 9, 0, 0.5],
    ['A', 'basin', 7, 3, 2],
    ['F1', 'fountain', 6, 1, 2.5],
    ['F2', 'fountain', 5, 2, 4],
    ['C', 'basin', 5, 5, 3],
    ['D', 'basin', 4, 2, 7],
    ['B', 'bath', 3, 0, 7.5],
    ['H', 'house', 2, 2, 9],
  ],
  ['S-A', 'S-F1', 'A-F1', 'A-C', 'F1-F2', 'F1-B', 'C-F2', 'F2-B', 'F2-D', 'C-D', 'D-H', 'B-H'],
  ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H'],
);

/** Level 2, *Three fountains in a row*. */
export const TERRACES = build(
  'terraces',
  [
    ['S', 'spring', 9, 2.5, 0],
    ['A', 'basin', 8, 5, 0.5],
    ['F1', 'fountain', 7, 0, 1.5],
    ['F2', 'fountain', 6, 2.5, 2.5],
    ['E', 'basin', 6, 0, 4],
    ['G', 'basin', 5, 6, 4.5],
    ['F3', 'fountain', 4, 3.5, 5.5],
    ['K', 'basin', 3, 5, 6.5],
    ['B', 'bath', 2, 0, 7.5],
    ['H1', 'house', 2, 2, 8],
    ['H2', 'house', 1, 3.5, 9],
  ],
  [
    'S-A',
    'S-F1',
    'A-F1',
    'A-F2',
    'F1-F2',
    'F1-E',
    'E-F2',
    'E-G',
    'E-F3',
    'F2-G',
    'G-F3',
    'G-K',
    'F3-K',
    'F3-B',
    'K-H1',
    'K-H2',
    'B-H1',
    'H1-H2',
  ],
  ['S-F1', 'F1-F2', 'F2-G', 'G-F3', 'F3-K', 'F3-B', 'K-H1', 'K-H2'],
);

export const CASES = [HILLSIDE, TERRACES];
export const caseFor = (level: number): Case => CASES[Math.min(TOP, Math.max(1, level)) - 1];

/** Slot index by its name ("F1-F2", either order). */
export function slotNamed(c: Case, name: string): number {
  const [a, b] = name.split('-').map((pid) => c.points.findIndex((p) => p.id === pid));
  return c.slots.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
}
export const slotName = (c: Case, s: number): string =>
  `${c.points[c.slots[s][0]].id}-${c.points[c.slots[s][1]].id}`;

export const isOutlet = (k: Kind) => k === 'fountain' || k === 'bath' || k === 'house';
/** Baths and houses: they drink and pass nothing on. */
export const isEnd = (k: Kind) => k === 'bath' || k === 'house';
export const passes = (k: Kind) => !isEnd(k);

/** Outlets in the case's order (points are authored from the top of the slope down). */
export const outlets = (c: Case): number[] => c.points.flatMap((p, i) => (isOutlet(p.kind) ? [i] : []));
export const fountains = (c: Case): number[] =>
  c.points.flatMap((p, i) => (p.kind === 'fountain' ? [i] : []));

/** Water carried along a laid slot: from its higher end to its lower end, or nowhere if flat. */
export function flowOf(c: Case, s: number): { from: number; to: number } | null {
  const [a, b] = c.slots[s];
  const ha = c.points[a].h;
  const hb = c.points[b].h;
  if (ha === hb) return null;
  return ha > hb ? { from: a, to: b } : { from: b, to: a };
}

/** Points the water reaches from the spring, optionally with one point taken out of the network. */
export function wet(c: Case, plan: Plan, without = -1): Set<number> {
  const spring = c.points.findIndex((p) => p.kind === 'spring');
  const seen = new Set<number>([spring]);
  const queue = [spring];
  while (queue.length) {
    const u = queue.shift()!;
    if (!passes(c.points[u].kind)) continue;
    for (const s of plan) {
      const f = flowOf(c, s);
      if (!f || f.from !== u || f.to === without || seen.has(f.to)) continue;
      seen.add(f.to);
      queue.push(f.to);
    }
  }
  return seen;
}

export type Fault =
  | { kind: 'dry'; outlet: number; slot?: number; why?: 'flat' | 'uphill' | 'end' }
  | { kind: 'first'; fountain: number; outlet: number; outlets: number[] };

/** Why a slot touching `outlet` cannot carry water into it, if it cannot. */
function blocked(c: Case, s: number, outlet: number): 'flat' | 'uphill' | 'end' | null {
  const [a, b] = c.slots[s];
  if (a !== outlet && b !== outlet) return null;
  const other = a === outlet ? b : a;
  const f = flowOf(c, s);
  if (!f) return 'flat';
  if (f.to !== outlet) return 'uphill';
  if (isEnd(c.points[other].kind)) return 'end';
  return null;
}

/** The first problem with a plan, or null when it works (docs/definitions/water-commissioner.md, `fault`). */
export function fault(c: Case, plan: Plan): Fault | null {
  const w = wet(c, plan);
  for (const o of outlets(c)) {
    if (w.has(o)) continue;
    for (const s of [...plan].sort((x, y) => x - y)) {
      const why = blocked(c, s, o);
      if (why) return { kind: 'dry', outlet: o, slot: s, why };
    }
    return { kind: 'dry', outlet: o };
  }
  for (const f of fountains(c)) {
    const skipped = wet(c, plan, f);
    const ends = outlets(c).filter((o) => isEnd(c.points[o].kind) && skipped.has(o));
    if (ends.length) return { kind: 'first', fountain: f, outlet: ends[0], outlets: ends };
  }
  return null;
}

export const works = (c: Case, plan: Plan): boolean => fault(c, plan) === null;

/** Every subset of slots, as bit masks, turned into a plan. */
export const planOf = (mask: number, n: number): Set<number> => {
  const out = new Set<number>();
  for (let i = 0; i < n; i++) if (mask & (1 << i)) out.add(i);
  return out;
};

/** The working plans of smallest size, by exhaustive search. */
export function least(c: Case): number[][] {
  const n = c.slots.length;
  let best = Infinity;
  let found: number[][] = [];
  for (let m = 0; m < 1 << n; m++) {
    const plan = planOf(m, n);
    if (plan.size > best || !works(c, plan)) continue;
    if (plan.size < best) {
      best = plan.size;
      found = [];
    }
    found.push([...plan]);
  }
  return found;
}

/** What the pet says after a working opening: finished, or which of the two "it works" lines. */
export type Verdict = 'finish' | 'extra' | 'other-way' | 'miss';

export function verdict(c: Case, plan: Plan): Verdict {
  if (!works(c, plan)) return 'miss';
  if (plan.size <= c.least.length) return 'finish';
  for (const s of plan) {
    const fewer = new Set(plan);
    fewer.delete(s);
    if (works(c, fewer)) return 'extra';
  }
  return 'other-way';
}

export interface Hint {
  slot: number;
  lay: boolean;
}

/**
 * The hint rule (`channelHint`): lay the first least-plan channel not laid, in water order from the spring; otherwise
 * lift a laid channel outside the least plan, first one that breaks *fountains first*, then the others in slot order.
 * Null when the plan is the least plan.
 */
export function channelHint(c: Case, plan: Plan): Hint | null {
  for (const s of c.least) if (!plan.has(s)) return { slot: s, lay: true };
  const extra = [...plan].filter((s) => !c.least.includes(s)).sort((a, b) => a - b);
  if (!extra.length) return null;
  const breaks = extra.find((s) => fault(c, new Set([...c.least, s]))?.kind === 'first');
  return { slot: breaks ?? extra[0], lay: false };
}

/** The seed's choices: mirror the slope, each house's style, and the order the spring's drops sparkle. Counts never change. */
export interface Dressing {
  mirror: boolean;
  houseStyle: number[];
  dropOrder: number[];
}

export function dress(c: Case, rng: () => number): Dressing {
  const drops = fountains(c).map((_, i) => i);
  for (let i = drops.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [drops[i], drops[j]] = [drops[j], drops[i]];
  }
  return {
    mirror: rng() < 0.5,
    houseStyle: c.points.map(() => (rng() < 0.5 ? 0 : 1)),
    dropOrder: drops,
  };
}

/**
 * The dry day's drops, routed so what she sees matches the verdict: each drop is a list of points it passes. When
 * *fountains first* fails, the first drop goes down a path that skips the named fountain to the named outlet; otherwise
 * drops fill the fountain chain in flow order and never enter a dead end. A drop stops at a flat or uphill end (`splash`).
 */
export function dryDay(c: Case, plan: Plan): { path: number[]; splash: boolean }[] {
  const spring = c.points.findIndex((p) => p.kind === 'spring');
  const full = new Set<number>();
  const out: { path: number[]; splash: boolean }[] = [];
  const f = fault(c, plan);
  const routeTo = (target: number, without = -1): number[] | null => {
    // Breadth-first along falling laid channels, through passing points, avoiding `without`.
    const prev = new Map<number, number>([[spring, -1]]);
    const queue = [spring];
    while (queue.length) {
      const u = queue.shift()!;
      if (u === target) break;
      if (!passes(c.points[u].kind)) continue;
      for (const s of plan) {
        const fl = flowOf(c, s);
        if (!fl || fl.from !== u || fl.to === without || prev.has(fl.to)) continue;
        prev.set(fl.to, u);
        queue.push(fl.to);
      }
    }
    if (!prev.has(target)) return null;
    const path: number[] = [];
    for (let v = target; v !== -1; v = prev.get(v)!) path.unshift(v);
    return path;
  };
  const drops = fountains(c).length;
  for (let d = 0; d < drops; d++) {
    if (d === 0 && f?.kind === 'first') {
      out.push({ path: routeTo(f.outlet, f.fountain) ?? [spring], splash: false });
      continue;
    }
    // The next fountain not yet full that the water reaches, through full fountains only.
    const next = fountains(c).find((fo) => !full.has(fo) && routeTo(fo));
    if (next === undefined) {
      out.push({ path: [spring], splash: true });
      continue;
    }
    const path = routeTo(next)!;
    full.add(next);
    out.push({ path, splash: false });
  }
  return out;
}

/** The full day: every laid channel that carries water, in the order water reaches it (for the animation). */
export function fullDay(c: Case, plan: Plan): { slot: number; from: number; to: number }[] {
  const w = wet(c, plan);
  const order = [...w];
  const rank = new Map(order.map((p, i) => [p, i]));
  return [...plan]
    .map((s) => ({ s, fl: flowOf(c, s) }))
    .filter(({ fl }) => fl && w.has(fl.from) && passes(c.points[fl.from].kind))
    .map(({ s, fl }) => ({ slot: s, from: fl!.from, to: fl!.to }))
    .sort((a, b) => rank.get(a.from)! - rank.get(b.from)!);
}
