import { Rng } from '../../engine/random';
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
  /** The low wall between two quarters, a polyline in grid units (unmirrored); drawing only. */
  wall?: { x: number; y: number }[];
  /** A generated slope's seed and shape (level 5), shown small in the footer. */
  slope?: { seed: number; shape: Shape };
}

/** Level 5–6's slope shapes: one spring (like levels 1–2), two springs (like level 4), or a knoll above the spring (level 6). */
export type Shape = 'one' | 'two' | 'knoll';

/** A plan: which slots are laid. */
export type Plan = ReadonlySet<number>;
/** Fountains marked as *left dry*. */
export type Signs = ReadonlySet<number>;

export const TOP = 6;
export const LEVELS: BandLevels = { grownup: { min: 1, max: TOP } };

const DESCRIPTIONS = [
  'Fountains first: lay the fewest falling channels so two fountains run before the bath and house',
  'Three fountains in a row: bridge a gap with a basin and avoid the shortcuts that skip a fountain',
  "One fountain too high: hang a dry sign on the fountain the spring can't reach, then lay the fewest channels",
  "Two springs: serve two quarters with the fewest channels, each quarter's fountains before its own baths and houses",
  'A new slope: a seeded town with one spring or two, fountains first with the fewest channels',
  'A knoll on the new slope: a seeded town where one fountain stands above the spring; hang its sign, then the fewest channels',
];
export const describeLevel = (level: number): string => DESCRIPTIONS[Math.min(TOP, Math.max(1, level)) - 1];

function build(
  id: string,
  rows: [string, Kind, number, number, number, Quarter?][],
  slots: string[],
  least: string[],
  wall?: { x: number; y: number }[],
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
  const c: Case = { id, points, slots: pairs, least: least.map(slotOf) };
  if (wall) c.wall = wall;
  return c;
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
  // Down the lower slope from just below basin D, where the shared water turns west or east, between the two houses.
  [
    { x: 3.5, y: 8.3 },
    { x: 3.45, y: 9.1 },
    { x: 3.5, y: 9.8 },
  ],
);

/** The authored cases, levels 1–4. Levels 5–6 play a generated slope from the bank (`bankCase`). */
export const CASES = [HILLSIDE, TERRACES, KNOLL, QUARTERS];
/** The level's authored case; levels 5–6 fall back to replay slopes 379 and 197 (a round plays `bankCase`). */
export const caseFor = (level: number): Case =>
  level >= 6
    ? bankCase('knoll', 197)
    : level === 5
      ? bankCase('one', 379)
      : CASES[Math.min(CASES.length, Math.max(1, level)) - 1];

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

// ---- Levels 5–6, seeded slopes (docs/definitions/water-commissioner.md#level-5-a-new-slope-seeded-slopes) ----

type Draft = { kind: Kind; x: number; y: number; quarter?: Quarter; knoll?: boolean };

const segDist = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};
const orient = (p: Draft, q: Draft, r: Draft) =>
  Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
const crosses = (a: Draft, b: Draft, c: Draft, d: Draft) =>
  orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;

/** Points in water order from the higher spring, then the lower: the order `channelHint` lays a least plan in. */
export function waterOrder(c: Case, plan: readonly number[]): number[] {
  const inPlan = [...plan].sort((a, b) => a - b);
  const out: number[] = [];
  const seen = new Set<number>();
  for (const sp of springs(c)) {
    seen.add(sp);
    const queue = [sp];
    while (queue.length) {
      const u = queue.shift()!;
      if (!passes(c.points[u].kind)) continue;
      for (const s of inPlan) {
        const f = flowOf(c, s);
        if (!f || f.from !== u || out.includes(s) || seen.has(f.to)) continue;
        out.push(s);
        seen.add(f.to);
        queue.push(f.to);
      }
    }
  }
  // Anything the water never reaches keeps slot order at the end (never so in a least plan).
  return [...out, ...inPlan.filter((s) => !out.includes(s))];
}

/**
 * The generator, `slope(seed, shape)`: a slope laid out from the seed in the definition's draw order, with its single
 * least plan in water order and, at two springs, its wall. Null when a point cannot be placed or the plan is not one
 * least plan (the bank only holds seeds `proveSlope` accepts).
 */
export function slope(seed: number, shape: Shape): Case | null {
  const rng = new Rng(seed);
  const drafts: Draft[] = [];
  const place = (
    kind: Kind,
    [r0, r1]: [number, number],
    [x0, x1]: [number, number],
    quarter?: Quarter,
    knoll?: boolean,
  ): boolean => {
    for (let t = 0; t < 60; t++) {
      const y = rng.int(r0, r1);
      const x = rng.int(2 * x0, 2 * x1) / 2;
      if (drafts.every((d) => Math.hypot(d.x - x, d.y - y) >= 1.3)) {
        const d: Draft = { kind, x, y };
        if (quarter) d.quarter = quarter;
        if (knoll) d.knoll = true;
        drafts.push(d);
        return true;
      }
    }
    return false;
  };
  let ok = true;
  const put = (...a: Parameters<typeof place>) => (ok = ok && place(...a));
  if (shape === 'one') {
    const nf = rng.int(2, 3);
    const nh = rng.int(1, 2);
    const nb = rng.int(2, 4);
    put('spring', [0, 0], [1, 5]);
    for (let i = 0; i < nf; i++) put('fountain', [1, 6], [0, 6]);
    put('bath', [5, 9], [0, 6]);
    for (let i = 0; i < nh; i++) put('house', [6, 9], [0, 6]);
    for (let i = 0; i < nb; i++) put('basin', [1, 8], [0, 6]);
  } else if (shape === 'knoll') {
    const nf = rng.int(2, 3);
    const nh = rng.int(1, 2);
    const nb = rng.int(2, 4);
    put('fountain', [0, 0], [0, 6], undefined, true);
    put('spring', [1, 1], [1, 5]);
    for (let i = 0; i < nf; i++) put('fountain', [2, 6], [0, 6]);
    put('bath', [5, 9], [0, 6]);
    for (let i = 0; i < nh; i++) put('house', [6, 9], [0, 6]);
    for (let i = 0; i < nb; i++) put('basin', [2, 8], [0, 6]);
  } else {
    const nfw = rng.int(1, 2);
    put('spring', [0, 0], [0.5, 3]);
    put('spring', [1, 2], [4, 6.5]);
    for (let i = 0; i < nfw; i++) put('fountain', [1, 6], [0, 3], 'west');
    put('fountain', [2, 6], [4, 6.5], 'east');
    put('bath', [5, 9], [0, 3], 'west');
    put('house', [6, 9], [0, 3], 'west');
    put('house', [6, 9], [4, 6.5], 'east');
    const nb = rng.int(2, 3);
    for (let i = 0; i < nb; i++) put('basin', [1, 8], [0, 6.5]);
  }
  if (!ok) return null;
  drafts.sort((a, b) => a.y - b.y || a.x - b.x);
  // Names in reading order (FX is named separately and does not count among F1, F2, ...).
  const count = (k: Kind) => drafts.filter((d) => d.kind === k && !d.knoll).length;
  const seen: Record<Kind, number> = { spring: 0, basin: 0, fountain: 0, bath: 0, house: 0 };
  const BASINS = ['A', 'C', 'D', 'E', 'G'];
  const points: Point[] = drafts.map((d) => {
    const id = d.knoll
      ? 'FX'
      : (() => {
          const k = seen[d.kind]++;
          return d.kind === 'fountain'
            ? `F${k + 1}`
            : d.kind === 'basin'
              ? BASINS[k]
              : d.kind === 'bath'
                ? 'B'
                : count(d.kind) === 1
                  ? d.kind === 'house'
                    ? 'H'
                    : 'S'
                  : `${d.kind === 'house' ? 'H' : 'S'}${k + 1}`;
        })();
    const p: Point = { id, kind: d.kind, h: 10 - d.y, x: d.x, y: d.y };
    if (d.quarter) p.quarter = d.quarter;
    return p;
  });
  // Channel marks.
  const pairs: [number, number][] = [];
  for (let i = 0; i < drafts.length; i++)
    for (let j = i + 1; j < drafts.length; j++)
      if (Math.hypot(drafts[i].x - drafts[j].x, drafts[i].y - drafts[j].y) <= 4.5) pairs.push([i, j]);
  rng.shuffle(pairs);
  const kept: [number, number][] = [];
  const mid = ([a, b]: [number, number]) => ({
    x: (drafts[a].x + drafts[b].x) / 2,
    y: (drafts[a].y + drafts[b].y) / 2,
  });
  for (const [a, b] of pairs) {
    if (kept.length >= 16) break;
    if (drafts.some((p, k) => k !== a && k !== b && segDist(p, drafts[a], drafts[b]) < 0.6)) continue;
    if (
      kept.some(
        ([p, q]) =>
          p !== a && p !== b && q !== a && q !== b && crosses(drafts[a], drafts[b], drafts[p], drafts[q]),
      )
    )
      continue;
    const m = mid([a, b]);
    if (kept.some((s) => Math.hypot(mid(s).x - m.x, mid(s).y - m.y) < 0.8)) continue;
    if (drafts.some((p) => Math.hypot(p.x - m.x, p.y - m.y) < 0.8)) continue;
    kept.push([a, b]);
  }
  kept.sort((s, t) => s[0] - t[0] || s[1] - t[1]);
  const c: Case = { id: `slope-${shape}-${seed}`, points, slots: kept, least: [], slope: { seed, shape } };
  if (shape === 'two') {
    const wall = wallFor(c);
    if (wall) c.wall = wall;
  }
  if (kept.length <= 16) {
    const all = least(c);
    if (all.length === 1) c.least = waterOrder(c, all[0]);
  }
  return c;
}

/** The two-spring wall: the first vertical line (wx, 5)–(wx, 9.8), wx from 0.5 in steps of 0.25, that keeps quarters apart. */
export function wallFor(c: Case): { x: number; y: number }[] | null {
  const a = (wx: number) => ({ x: wx, y: 5 });
  const b = (wx: number) => ({ x: wx, y: 9.8 });
  for (let k = 0; k <= 24; k++) {
    const wx = 0.5 + k * 0.25;
    const sides = c.points.every(
      (p) => !p.quarter || p.y < 5 || (p.quarter === 'west' ? p.x < wx : p.x > wx),
    );
    const clear = c.points.every((p) => p.y < 4.4 || segDist(p, a(wx), b(wx)) >= 0.6);
    const marks = c.slots.every(([p, q]) => {
      const m = { x: (c.points[p].x + c.points[q].x) / 2, y: (c.points[p].y + c.points[q].y) / 2 };
      return m.y < 4.55 || segDist(m, a(wx), b(wx)) >= 0.45;
    });
    if (sides && clear && marks) return [a(wx), b(wx)];
  }
  return null;
}

/** Everything the rejection rule and the bank rows count, by exhaustive search over every plan. */
export interface SlopeProof {
  /** The first rejection reason, or null when the slope is accepted (the layout check lives in the upright test). */
  reject: string | null;
  working: number;
  least: number;
  stuck: number;
  traps: number;
  /** The first same-size trap in subset order (the ghost finger lays it). */
  firstTrap: number[] | null;
}

export function proveSlope(c: Case): SlopeProof {
  const n = c.slots.length;
  const out: SlopeProof = { reject: null, working: 0, least: 0, stuck: 0, traps: 0, firstTrap: null };
  const fail = (why: string) => ({ ...out, reject: why });
  if (n < 12) return fail('too few slots');
  if (n > 16) return fail('too many slots');
  const reach = reachable(c);
  const isKnoll = c.slope?.shape === 'knoll';
  if (outlets(c).some((o) => (!isKnoll || c.points[o].id !== 'FX') && !reach.has(o)))
    return fail('unreachable');
  if (isKnoll) {
    const fx = c.points.findIndex((p) => p.id === 'FX');
    if (fx < 0 || !c.slots.some(([a, b]) => a === fx || b === fx)) return fail('no knoll mark');
  }
  const signs = expectedSigns(c);
  const all = (1 << n) - 1;
  const ok = new Uint8Array(1 << n);
  const isFirst = new Uint8Array(1 << n);
  const size = (m: number) => {
    let k = 0;
    for (let x = m; x; x &= x - 1) k++;
    return k;
  };
  for (let m = 0; m <= all; m++) {
    const f = fault(c, planOf(m, n), signs);
    if (!f) ok[m] = 1;
    else if (f.kind === 'first') isFirst[m] = 1;
  }
  if (ok[all]) return fail('every slot works');
  let best = Infinity;
  let bestCount = 0;
  let bestMask = -1;
  for (let m = 0; m <= all; m++) {
    if (!ok[m]) continue;
    out.working++;
    const k = size(m);
    if (k < best) {
      best = k;
      bestCount = 1;
      bestMask = m;
    } else if (k === best) bestCount++;
  }
  if (!out.working) return fail('unsolvable');
  if (bestCount > 1) return fail('tied least');
  out.least = best;
  if (best < 5 || best > 9) return fail('least size');
  for (let m = 0; m <= all; m++) {
    if (!ok[m] || m === bestMask) continue;
    let liftable = false;
    for (let x = m; x && !liftable; x &= x - 1) if (ok[m & ~(x & -x)]) liftable = true;
    if (!liftable) out.stuck++;
  }
  if (out.stuck > 3) return fail('stuck');
  if (n - best < 5) return fail('too few traps');
  for (let m = 0; m <= all; m++) {
    if (!isFirst[m] || size(m) > best) continue;
    out.traps++;
    if (!out.firstTrap) out.firstTrap = [...planOf(m, n)];
  }
  if (!out.traps) return fail('no same-size trap');
  const lp = [...planOf(bestMask, n)];
  const used = new Set(lp.flatMap((s) => c.slots[s]));
  if (![...used].some((p) => c.points[p].kind === 'basin')) return fail('no basin');
  if (c.slope?.shape === 'two' || springs(c).length > 1) {
    if (!springs(c).every((sp) => used.has(sp))) return fail('one spring enough');
    if (!c.wall) return fail('no wall');
  }
  return out;
}

/**
 * The bank (definition, *The bank and the replay slopes*): the first 16 accepted one-spring seeds, the first 8
 * accepted two-spring seeds, and the first 16 accepted knoll seeds, each re-proved by the rule tests.
 */
export const BANK: Record<Shape, readonly number[]> = {
  one: [379, 569, 605, 829, 832, 922, 1002, 1157, 1172, 1182, 1223, 1299, 1303, 1417, 1436, 1499],
  two: [321, 848, 910, 1737, 1959, 2068, 2246, 2942],
  knoll: [197, 227, 241, 424, 484, 961, 1340, 1344, 1538, 1962, 1964, 2059, 2218, 2361, 2608, 2751],
};

/** A bank slope, built once and kept. */
const built = new Map<string, Case>();
export function bankCase(shape: Shape, seed: number): Case {
  const key = `${shape}-${seed}`;
  let c = built.get(key);
  if (!c) {
    c = slope(seed, shape)!;
    built.set(key, c);
  }
  return c;
}

/**
 * Next round's slope: level 5 starts with one spring and alternates between one and two; level 6 picks from `knoll`;
 * neither repeats the previous round's slope.
 */
export function nextSlope(
  previous: { shape: Shape; seed: number } | null,
  rng: () => number,
  level = 5,
): { shape: Shape; seed: number } {
  const shape: Shape = level >= 6 ? 'knoll' : previous?.shape === 'one' ? 'two' : 'one';
  const pool = BANK[shape].filter((s) => !(previous && previous.shape === shape && previous.seed === s));
  return { shape, seed: pool[Math.floor(rng() * pool.length)] };
}
