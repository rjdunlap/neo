import type { BandLevels } from '../../progress/difficulty';

/**
 * The Water Commissioner (docs/definitions/water-commissioner.md): a spring at the top of a hillside town, fountains, a
 * bath and houses below, and marks where a stone channel could run. Lay the fewest falling channels so every outlet gets
 * water and every public fountain runs before any bath or house. Pure rules, no Pixi.
 */

export type Kind = 'spring' | 'basin' | 'fountain' | 'bath' | 'house';
/** Level 4's two quarters; points without one (levels 1–3, springs and basins) share no quarter. */
export type Quarter = 'west' | 'east';

export interface Point {
  id: string;
  kind: Kind;
  /** A whole-number height, shown on the stone. */
  h: number;
  /** Layout grid position (7 × 10, y down); topology and reading order only. */
  x: number;
  y: number;
  /** Which quarter a fountain, bath or house belongs to (level 4); undefined shares the one town-wide quarter. */
  quarter?: Quarter;
}

export interface Case {
  id: string;
  points: Point[];
  /** Unordered point pairs, by index into `points`. */
  slots: [number, number][];
  /** The authored least plan, in water order from the higher spring, then the lower (slot indices). */
  least: number[];
}

/** A plan: which slots are laid. */
export type Plan = ReadonlySet<number>;
/** Fountains marked as *left dry*. */
export type Signs = ReadonlySet<number>;

export const TOP = 4;
export const LEVELS: BandLevels = { grownup: { min: 1, max: TOP } };

const DESCRIPTIONS = [
  'Fountains first: lay the fewest falling channels so two fountains run before the bath and house',
  'Three fountains in a row: bridge a gap with a basin and avoid the shortcuts that skip a fountain',
  "One fountain too high: hang a dry sign on the fountain the spring can't reach, then lay the fewest channels",
  "Two springs: serve two quarters with the fewest channels, each quarter's fountains before its own baths and houses",
];
export const describeLevel = (level: number): string => DESCRIPTIONS[Math.min(TOP, Math.max(1, level)) - 1];

function build(
  id: string,
  rows: [string, Kind, number, number, number, Quarter?][],
  slots: string[],
  least: string[],
): Case {
  const points: Point[] = rows.map(([pid, kind, h, x, y, quarter]) =>
    quarter ? { id: pid, kind, h, x, y, quarter } : { id: pid, kind, h, x, y },
  );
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

/** Level 3, *One fountain too high*. */
export const KNOLL = build(
  'knoll',
  [
    ['FX', 'fountain', 9, 5.5, 0],
    ['S', 'spring', 8, 2.5, 0.8],
    ['A', 'basin', 7, 0.5, 2],
    ['F1', 'fountain', 6, 2.5, 3],
    ['C', 'basin', 5, 5.5, 3.5],
    ['F2', 'fountain', 4, 1.5, 5],
    ['D', 'basin', 3, 4, 6.5],
    ['B', 'bath', 2, 0, 7],
    ['H1', 'house', 1, 1.5, 8.5],
    ['H2', 'house', 1, 4.5, 9],
  ],
  [
    'S-FX',
    'FX-C',
    'S-A',
    'S-F1',
    'S-C',
    'A-F1',
    'A-B',
    'F1-F2',
    'F1-C',
    'C-F2',
    'C-D',
    'F2-B',
    'F2-D',
    'D-H1',
    'D-H2',
    'B-H1',
    'H1-H2',
  ],
  ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2'],
);

/** Level 4, *Two springs*: each quarter's fountains run before its own bath and houses. */
export const QUARTERS = build(
  'quarters',
  [
    ['S1', 'spring', 9, 2, 0],
    ['A', 'basin', 8, 4.5, 1],
    ['S2', 'spring', 7, 6.5, 2],
    ['F1', 'fountain', 7, 0.5, 2.5, 'west'],
    ['E', 'basin', 6, 4, 3.5],
    ['F2', 'fountain', 5, 1.5, 5, 'west'],
    ['F3', 'fountain', 5, 5.5, 4.5, 'east'],
    ['D', 'basin', 3, 3.5, 7],
    ['B', 'bath', 3, 0, 7.5, 'west'],
    ['H1', 'house', 2, 1.5, 9, 'west'],
    ['H2', 'house', 1, 5.5, 9.5, 'east'],
  ],
  [
    'S1-F1',
    'S1-A',
    'A-F1',
    'A-E',
    'S2-E',
    'S2-F3',
    'F1-F2',
    'E-F2',
    'E-F3',
    'F2-F3',
    'F2-B',
    'F2-D',
    'F3-D',
    'F3-H2',
    'D-H1',
    'D-H2',
    'B-H1',
  ],
  ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'S2-F3', 'F3-H2'],
);

export const CASES = [HILLSIDE, TERRACES, KNOLL, QUARTERS];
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
/** Springs, higher first (ties in the case's order). */
export const springs = (c: Case): number[] =>
  c.points
    .flatMap((p, i) => (p.kind === 'spring' ? [i] : []))
    .sort((a, b) => c.points[b].h - c.points[a].h || a - b);
/** Whether two points share a quarter (always, below level 4). */
export const sameQuarter = (c: Case, a: number, b: number): boolean =>
  c.points[a].quarter === c.points[b].quarter;
/** Whether this case divides the town into quarters (level 4: pennants, a wall, quarter lines). */
export const hasQuarters = (c: Case): boolean => c.points.some((p) => p.quarter !== undefined);

/** Water carried along a laid slot: from its higher end to its lower end, or nowhere if flat. */
export function flowOf(c: Case, s: number): { from: number; to: number } | null {
  const [a, b] = c.slots[s];
  const ha = c.points[a].h;
  const hb = c.points[b].h;
  if (ha === hb) return null;
  return ha > hb ? { from: a, to: b } : { from: b, to: a };
}

/**
 * Points the water reaches from the springs (every spring, or only `from`), optionally with one point taken out of the
 * network. A spring passes water on like a basin; no channel carries water into a spring.
 */
export function wet(c: Case, plan: Plan, without = -1, from?: number): Set<number> {
  const start = from === undefined ? springs(c) : [from];
  const seen = new Set<number>(start);
  const queue = [...start];
  while (queue.length) {
    const u = queue.shift()!;
    if (!passes(c.points[u].kind)) continue;
    for (const s of plan) {
      const f = flowOf(c, s);
      if (!f || f.from !== u || f.to === without || seen.has(f.to)) continue;
      if (c.points[f.to].kind === 'spring') continue;
      seen.add(f.to);
      queue.push(f.to);
    }
  }
  return seen;
}

/** Points some plan could water from the spring. */
export const reachable = (c: Case): Set<number> => wet(c, new Set(c.slots.map((_, i) => i)));
/** Fountains the spring can never reach, which must carry a dry sign. */
export const expectedSigns = (c: Case): Set<number> => {
  const reach = reachable(c);
  return new Set(fountains(c).filter((f) => !reach.has(f)));
};
/** Whether this case has any unreachable fountain (so dry-sign tags appear in play). */
export const hasSigns = (c: Case): boolean => expectedSigns(c).size > 0;

export type Fault =
  | { kind: 'signed'; fountain: number }
  | { kind: 'unsaid'; fountain: number }
  | { kind: 'dry'; outlet: number; slot?: number; why?: 'flat' | 'uphill' | 'end' }
  | { kind: 'first'; fountain: number; outlet: number; outlets: number[]; spring: number };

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
export function fault(c: Case, plan: Plan, signs: Signs = new Set()): Fault | null {
  const reach = reachable(c);
  for (const f of fountains(c)) {
    if (signs.has(f) && reach.has(f)) return { kind: 'signed', fountain: f };
  }
  for (const f of fountains(c)) {
    if (!reach.has(f) && !signs.has(f)) return { kind: 'unsaid', fountain: f };
  }
  const w = wet(c, plan);
  for (const o of outlets(c)) {
    if (!reach.has(o) || w.has(o)) continue;
    for (const s of [...plan].sort((x, y) => x - y)) {
      const why = blocked(c, s, o);
      if (why) return { kind: 'dry', outlet: o, slot: s, why };
    }
    return { kind: 'dry', outlet: o };
  }
  // Fountains first, per quarter: from each spring (higher first), the first fountain some path skips on its way to a
  // bath or house of that fountain's own quarter.
  for (const sp of springs(c)) {
    for (const f of fountains(c)) {
      if (!reach.has(f)) continue;
      const skipped = wet(c, plan, f, sp);
      const ends = outlets(c).filter(
        (o) => isEnd(c.points[o].kind) && sameQuarter(c, o, f) && skipped.has(o),
      );
      if (ends.length) return { kind: 'first', fountain: f, outlet: ends[0], outlets: ends, spring: sp };
    }
  }
  return null;
}

export const works = (c: Case, plan: Plan, signs: Signs = expectedSigns(c)): boolean =>
  fault(c, plan, signs) === null;

/** Every subset of slots, as bit masks, turned into a plan. */
export const planOf = (mask: number, n: number): Set<number> => {
  const out = new Set<number>();
  for (let i = 0; i < n; i++) if (mask & (1 << i)) out.add(i);
  return out;
};

/** The working plans of smallest size, by exhaustive search (with the right dry signs held fixed). */
export function least(c: Case): number[][] {
  const n = c.slots.length;
  const signs = expectedSigns(c);
  let best = Infinity;
  let found: number[][] = [];
  for (let m = 0; m < 1 << n; m++) {
    const plan = planOf(m, n);
    if (plan.size > best || !works(c, plan, signs)) continue;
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

export function verdict(c: Case, plan: Plan, signs: Signs = expectedSigns(c)): Verdict {
  if (!works(c, plan, signs)) return 'miss';
  if (plan.size <= c.least.length) return 'finish';
  for (const s of plan) {
    const fewer = new Set(plan);
    fewer.delete(s);
    if (works(c, fewer, signs)) return 'extra';
  }
  return 'other-way';
}

export type Hint =
  { kind: 'sign'; fountain: number; hang: boolean } | { kind: 'slot'; slot: number; lay: boolean };

/**
 * The hint rule (`channelHint`): fix dry signs first (hang on an unreachable fountain, then take down a wrongly hung
 * sign), then lay the first least-plan channel not laid in water order, or lift a spare channel (first one breaking
 * *fountains first*). Null when signs and channels match the least plan.
 */
export function channelHint(c: Case, plan: Plan, signs: Signs = expectedSigns(c)): Hint | null {
  const reach = reachable(c);
  for (const f of fountains(c)) {
    if (!reach.has(f) && !signs.has(f)) return { kind: 'sign', fountain: f, hang: true };
  }
  for (const f of fountains(c)) {
    if (reach.has(f) && signs.has(f)) return { kind: 'sign', fountain: f, hang: false };
  }
  for (const s of c.least) if (!plan.has(s)) return { kind: 'slot', slot: s, lay: true };
  const extra = [...plan].filter((s) => !c.least.includes(s)).sort((a, b) => a - b);
  if (!extra.length) return null;
  const goodSigns = expectedSigns(c);
  const breaks = extra.find((s) => fault(c, new Set([...c.least, s]), goodSigns)?.kind === 'first');
  return { kind: 'slot', slot: breaks ?? extra[0], lay: false };
}

/** The seed's choices: mirror the slope, each house's style, and the order the spring's drops sparkle. Counts never change. */
export interface Dressing {
  mirror: boolean;
  houseStyle: number[];
  dropOrder: number[];
}

export function dress(c: Case, rng: () => number): Dressing {
  const reach = reachable(c);
  const drops = fountains(c)
    .filter((f) => reach.has(f))
    .map((_, i) => i);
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
 * The dry day's drops, routed so what she sees matches the verdict: each drop is a list of points it passes. The springs
 * share one unit per reachable fountain. When *fountains first* fails, the first drop leaves the named spring down a path
 * that skips the named fountain to the named outlet; otherwise each drop leaves the higher spring that reaches the next
 * fountain not yet full and fills the reachable fountains in order, never entering a dead end. A drop with nowhere to go
 * stops at the first spring (`splash`).
 */
export function dryDay(
  c: Case,
  plan: Plan,
  signs: Signs = expectedSigns(c),
): { path: number[]; splash: boolean }[] {
  const from = springs(c);
  const reach = reachable(c);
  const reachFountains = fountains(c).filter((fo) => reach.has(fo));
  const full = new Set<number>();
  const out: { path: number[]; splash: boolean }[] = [];
  const f = fault(c, plan, signs);
  const routeTo = (spring: number, target: number, without = -1): number[] | null => {
    // Breadth-first from one spring along falling laid channels, through passing points, avoiding `without`.
    const prev = new Map<number, number>([[spring, -1]]);
    const queue = [spring];
    while (queue.length) {
      const u = queue.shift()!;
      if (u === target) break;
      if (!passes(c.points[u].kind)) continue;
      for (const s of plan) {
        const fl = flowOf(c, s);
        if (!fl || fl.from !== u || fl.to === without || prev.has(fl.to)) continue;
        if (c.points[fl.to].kind === 'spring') continue;
        prev.set(fl.to, u);
        queue.push(fl.to);
      }
    }
    if (!prev.has(target)) return null;
    const path: number[] = [];
    for (let v = target; v !== -1; v = prev.get(v)!) path.unshift(v);
    return path;
  };
  const routeAny = (target: number): number[] | null => {
    for (const sp of from) {
      const r = routeTo(sp, target);
      if (r) return r;
    }
    return null;
  };
  const drops = reachFountains.length;
  for (let d = 0; d < drops; d++) {
    if (d === 0 && f?.kind === 'first') {
      out.push({ path: routeTo(f.spring, f.outlet, f.fountain) ?? [f.spring], splash: false });
      continue;
    }
    // The next reachable fountain not yet full that the water reaches.
    const next = reachFountains.find((fo) => !full.has(fo) && routeAny(fo));
    if (next === undefined) {
      out.push({ path: [from[0]], splash: true });
      continue;
    }
    const path = routeAny(next)!;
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
