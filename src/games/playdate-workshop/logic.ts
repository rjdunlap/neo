/**
 * Playdate Workshop's rules: two friends, their pages, a stamp pad and (levels 2–3) a two-handled roller. Every plan card
 * compiles to the finite set of traces that carry it out; an action is accepted only when the trace so far plus that action
 * is a prefix of one of them, and `whyNot` only explains a refusal. State is always replayed from the trace, so Undo is
 * dropping the last action. Definition: docs/definitions/playdate-workshop.md.
 */
import type { CritterName } from '../../art/critter';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

export type Friend = 'A' | 'B';
export type Surface = 'pageA' | 'pageB' | 'banner';
export type Tool = 'pad' | 'roller';
export type Holder = Friend | 'both' | 'tray';
export type Action =
  | { k: 'give'; tool: Tool; to: Friend | 'both' }
  | { k: 'pass'; tool: Tool }
  | { k: 'stamp'; surface: Surface }
  | { k: 'roll'; surface: Surface };
export type Trace = readonly Action[];

export interface Mark {
  by: Friend | 'both';
  tool: Tool;
}

export type PlanId =
  | 'stampPass'
  | 'turns'
  | 'roll'
  | 'side'
  | 'bannerThenPage'
  | 'pageThenBanner'
  | 'justBanner'
  // Level 4, the smudged banner.
  | 'stampOver'
  | 'rollOver'
  | 'fresh'
  // Level 5, a new idea: the first two stars, then the revised plans.
  | 'turnsTwo'
  | 'flowersStamp'
  | 'flowersRoll'
  | 'keepGoing';
export type RequestId =
  'page' | 'banner' | 'bannerOr' | 'own' | 'start' | 'spill' | 'keepMade' | 'flowers' | 'keepOurs' | 'help';
export type Why = 'full' | 'notInPlan' | 'waiting' | 'turns' | 'myStep' | 'chooseFirst' | 'later';

export const FRIENDS: readonly Friend[] = ['A', 'B'];
export const other = (f: Friend): Friend => (f === 'A' ? 'B' : 'A');
export const pageOf = (f: Friend): Surface => (f === 'A' ? 'pageA' : 'pageB');
export const ownerOf = (s: Surface): Friend | null => (s === 'pageA' ? 'A' : s === 'pageB' ? 'B' : null);

export const give = (tool: Tool, to: Friend | 'both'): Action => ({ k: 'give', tool, to });
export const pass = (tool: Tool = 'pad'): Action => ({ k: 'pass', tool });
export const stamp = (surface: Surface): Action => ({ k: 'stamp', surface });
export const roll = (surface: Surface): Action => ({ k: 'roll', surface });

export function key(a: Action): string {
  return a.k === 'give'
    ? `give:${a.tool}:${a.to}`
    : a.k === 'pass'
      ? `pass:${a.tool}`
      : `${a.k}:${a.surface}`;
}
export const sameAction = (a: Action, b: Action) => key(a) === key(b);

// ——— Levels, plans and requests ———

export interface Plan {
  id: PlanId;
  surfaces: readonly Surface[];
  tools: readonly Tool[];
  /** The banner is made in turns with the pad (the `turns` refusal applies). */
  takesTurns: boolean;
  /** Every trace that carries the plan out, from a blank table. */
  traces: readonly Trace[];
  /** A draft: it leaves the friend's new or kept-stars request out (Try it shows which; Make it only previews). */
  leavesOut?: boolean;
}

export interface LevelSpec {
  level: number;
  name: string;
  describe: string;
  /** Banner cells (0 when the level has no banner). */
  cells: number;
  /** Banner marks allowed (level 4's banner needs only the repair; it differs from `cells`, the cells drawn). */
  capacity: number;
  /** The cards in the Plan phase (level 1 has one plan and no Plan phase). */
  plans: readonly PlanId[];
  /** Level 5: the cards of the second Plan phase, after the friends' request changes. */
  plans2?: readonly PlanId[];
  /** Level 5: each friend's request once it has changed. */
  changed?: Record<Friend, RequestId>;
  /** Which request each friend makes. */
  requests: Record<Friend, RequestId>;
  /** Level 6: the friend whose request is not spoken until she asks. */
  unspoken?: Friend;
}

export interface Variation {
  cast: [CritterName, CritterName];
  picture: StampPicture;
  theme: BannerTheme;
  /** Level 3: the friend who asks to keep their own page. Level 5: the friend with the new idea. */
  own: Friend;
  /** Level 4: the smudged banner cell (index 1–3). */
  smudge?: number;
  /** Level 5: the picture the new idea asks for. */
  renewed?: StampPicture;
  /** Level 6: what the unspoken friend says when asked: to keep their own page, or to help with the banner too. */
  answer?: 'own' | 'help';
}

export type StampPicture = 'star' | 'flower' | 'fish';
export type BannerTheme = 'sun' | 'sea' | 'leaf';

/**
 * Three authored variations per level (cast, stamp picture, banner theme and, at level 3, which friend asks for the page);
 * index 0 is the first round and the how-to demonstration's table.
 */
export const VARIATIONS: Record<number, readonly Variation[]> = {
  1: [
    { cast: ['bunny', 'bear'], picture: 'star', theme: 'sun', own: 'B' },
    { cast: ['cat', 'duck'], picture: 'flower', theme: 'leaf', own: 'B' },
    { cast: ['pig', 'dog'], picture: 'fish', theme: 'sea', own: 'B' },
  ],
  2: [
    { cast: ['duck', 'bunny'], picture: 'star', theme: 'sun', own: 'B' },
    { cast: ['bear', 'cat'], picture: 'fish', theme: 'sea', own: 'B' },
    { cast: ['dog', 'cow'], picture: 'flower', theme: 'leaf', own: 'B' },
  ],
  3: [
    { cast: ['cat', 'bear'], picture: 'star', theme: 'sun', own: 'B' },
    { cast: ['bunny', 'pig'], picture: 'flower', theme: 'leaf', own: 'A' },
    { cast: ['duck', 'dog'], picture: 'fish', theme: 'sea', own: 'B' },
  ],
  4: [
    { cast: ['bunny', 'cat'], picture: 'star', theme: 'sun', own: 'B', smudge: 2 },
    { cast: ['bear', 'duck'], picture: 'flower', theme: 'leaf', own: 'B', smudge: 1 },
    { cast: ['dog', 'pig'], picture: 'fish', theme: 'sea', own: 'B', smudge: 3 },
  ],
  5: [
    { cast: ['bear', 'bunny'], picture: 'star', theme: 'sun', own: 'B', renewed: 'flower' },
    { cast: ['cat', 'dog'], picture: 'flower', theme: 'leaf', own: 'A', renewed: 'fish' },
    { cast: ['pig', 'duck'], picture: 'fish', theme: 'sea', own: 'B', renewed: 'star' },
  ],
  6: [
    { cast: ['cat', 'bear'], picture: 'star', theme: 'sun', own: 'B', answer: 'own' },
    { cast: ['bunny', 'pig'], picture: 'flower', theme: 'leaf', own: 'A', answer: 'help' },
    { cast: ['duck', 'dog'], picture: 'fish', theme: 'sea', own: 'B', answer: 'help' },
  ],
};

const PLANS: readonly Omit<LevelSpec, 'requests'>[] = [
  {
    level: 1,
    name: 'Stamp and pass',
    describe: "Stamp and pass: one stamp pad, a star on each friend's page",
    cells: 0,
    capacity: 0,
    plans: ['stampPass'],
  },
  {
    level: 2,
    name: 'Two ways to make',
    describe: 'Two ways to make: take turns or roll together for one banner',
    cells: 4,
    capacity: 4,
    plans: ['turns', 'roll'],
  },
  {
    level: 3,
    name: 'My page, our plan',
    describe: "My page, our plan: a plan that works for both friends' requests",
    cells: 2,
    capacity: 2,
    plans: ['side', 'bannerThenPage', 'pageThenBanner', 'justBanner'],
  },
  {
    level: 4,
    name: 'The smudged banner',
    describe: "The smudged banner: fix the spill so both friends' requests are met",
    cells: 4,
    capacity: 1,
    plans: ['stampOver', 'rollOver', 'fresh'],
  },
  {
    level: 5,
    name: 'A new idea',
    describe: 'A new idea: change the plan when a friend has a new request',
    cells: 4,
    capacity: 4,
    plans: ['turnsTwo'],
    plans2: ['flowersStamp', 'flowersRoll', 'keepGoing'],
  },
  {
    level: 6,
    name: 'Ask first',
    describe: 'Ask first: tap Ask to hear what a friend wants, then pick a plan that works for both',
    cells: 2,
    capacity: 2,
    plans: ['side', 'bannerThenPage', 'pageThenBanner', 'justBanner'],
  },
];

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 1 },
  prek: { min: 1, max: 3 },
  school: { min: 3, max: 6 },
};

export const LEVEL_COUNT = PLANS.length;

export function specFor(level: number, own: Friend = 'B', answer: 'own' | 'help' = 'own'): LevelSpec {
  const s = PLANS[Math.max(1, Math.min(LEVEL_COUNT, level)) - 1];
  const requests: Record<Friend, RequestId> =
    s.level === 1
      ? { A: 'page', B: 'page' }
      : s.level === 2
        ? { A: 'banner', B: 'banner' }
        : own === 'B'
          ? { A: 'bannerOr', B: 'own' }
          : { A: 'own', B: 'bannerOr' };
  const spec: LevelSpec = { ...s, requests };
  if (s.level === 6) {
    spec.unspoken = own;
    if (answer === 'help') spec.requests = { ...requests, [own]: 'help' };
  }
  if (s.level === 4) spec.requests = { A: 'spill', B: 'keepMade' };
  if (s.level === 5) {
    spec.requests = { A: 'start', B: 'start' };
    spec.changed = own === 'A' ? { A: 'flowers', B: 'keepOurs' } : { A: 'keepOurs', B: 'flowers' };
  }
  return spec;
}

/** Every interleaving of two ordered lists. */
function interleavings<T>(a: readonly T[], b: readonly T[]): T[][] {
  if (!a.length) return [[...b]];
  if (!b.length) return [[...a]];
  return [
    ...interleavings(a.slice(1), b).map((r) => [a[0], ...r]),
    ...interleavings(a, b.slice(1)).map((r) => [b[0], ...r]),
  ];
}

/** The banner in turns with the pad, the pad starting with `starter` already holding it: stamp, pass, stamp… */
function bannerTurns(cells: number): Action[] {
  const out: Action[] = [];
  for (let i = 0; i < cells; i++) {
    if (i > 0) out.push(pass());
    out.push(stamp('banner'));
  }
  return out;
}

/** The plan card's every allowed trace at this level (`own` is level 3's page-asking friend). */
export function planFor(id: PlanId, cells: number, own: Friend = 'B', prefix: Trace = []): Plan {
  const mate = other(own);
  switch (id) {
    case 'stampPass':
      return {
        id,
        surfaces: ['pageA', 'pageB'],
        tools: ['pad'],
        takesTurns: true,
        traces: FRIENDS.map((x) => [give('pad', x), stamp(pageOf(x)), pass(), stamp(pageOf(other(x)))]),
      };
    case 'turns':
      return {
        id,
        surfaces: ['banner'],
        tools: ['pad'],
        takesTurns: true,
        traces: FRIENDS.map((x) => [give('pad', x), ...bannerTurns(cells)]),
      };
    case 'roll':
      return {
        id,
        surfaces: ['banner'],
        tools: ['roller'],
        takesTurns: false,
        traces: [[give('roller', 'both'), ...Array.from({ length: cells }, () => roll('banner'))]],
      };
    case 'side': {
      const traces: Action[][] = [];
      for (const [tA, tB] of [
        ['pad', 'roller'],
        ['roller', 'pad'],
      ] as [Tool, Tool][]) {
        const mark = (f: Friend, t: Tool) => (t === 'pad' ? stamp(pageOf(f)) : roll(pageOf(f)));
        traces.push(...interleavings([give(tA, 'A'), mark('A', tA)], [give(tB, 'B'), mark('B', tB)]));
      }
      return { id, surfaces: ['pageA', 'pageB'], tools: ['pad', 'roller'], takesTurns: false, traces };
    }
    case 'bannerThenPage':
      return {
        id,
        surfaces: ['banner', pageOf(own)],
        tools: ['pad'],
        takesTurns: true,
        traces: FRIENDS.map((x) => {
          const t: Action[] = [give('pad', x), ...bannerTurns(cells)];
          // After the banner the pad is with whoever stamped last.
          const last = cells % 2 === 1 ? x : other(x);
          if (last !== own) t.push(pass());
          t.push(stamp(pageOf(own)));
          return t;
        }),
      };
    case 'pageThenBanner':
      return {
        id,
        surfaces: [pageOf(own), 'banner'],
        tools: ['pad'],
        takesTurns: true,
        traces: [
          [give('pad', own), stamp(pageOf(own)), ...bannerTurns(cells)],
          [give('pad', own), stamp(pageOf(own)), pass(), ...bannerTurns(cells)],
        ],
      };
    case 'justBanner':
      return {
        id,
        surfaces: ['banner'],
        tools: ['pad'],
        takesTurns: true,
        traces: [mate, own].map((x) => [give('pad', x), ...bannerTurns(cells)]),
      };
    case 'stampOver':
      return {
        id,
        surfaces: ['banner'],
        tools: ['pad'],
        takesTurns: true,
        traces: FRIENDS.map((x) => [give('pad', x), stamp('banner')]),
      };
    case 'rollOver':
      return {
        id,
        surfaces: ['banner'],
        tools: ['roller'],
        takesTurns: false,
        traces: [[give('roller', 'both'), roll('banner')]],
      };
    case 'fresh':
      return {
        id,
        surfaces: ['banner'],
        tools: ['pad'],
        takesTurns: true,
        leavesOut: true,
        traces: [[give('pad', 'A'), stamp('banner')]],
      };
    case 'turnsTwo':
      return {
        id,
        surfaces: ['banner'],
        tools: ['pad'],
        takesTurns: true,
        traces: FRIENDS.map((x) => [give('pad', x), stamp('banner'), pass(), stamp('banner')]),
      };
    case 'flowersStamp':
    case 'keepGoing':
      // The two stars are on the banner (the prefix); the pad passes on for the last two.
      return {
        id,
        surfaces: ['banner'],
        tools: ['pad'],
        takesTurns: true,
        leavesOut: id === 'keepGoing',
        traces: [[...prefix, pass(), stamp('banner'), pass(), stamp('banner')]],
      };
    case 'flowersRoll':
      return {
        id,
        surfaces: ['banner'],
        tools: ['roller'],
        takesTurns: false,
        traces: [[...prefix, give('roller', 'both'), roll('banner'), roll('banner')]],
      };
  }
}

// ——— The table ———

export interface Table {
  holder: Record<Tool, Holder>;
  marks: Record<Surface, Mark[]>;
  /** The pad's holder has stamped since it last came to them. */
  padUsed: boolean;
}

export function blankTable(): Table {
  return {
    holder: { pad: 'tray', roller: 'tray' },
    marks: { pageA: [], pageB: [], banner: [] },
    padUsed: false,
  };
}

export const capacity = (s: Surface, cells: number) => (s === 'banner' ? cells : 1);

/** Who would make the mark (null when nobody holds the tool). */
export function marker(t: Table, a: Action): Friend | 'both' | null {
  if (a.k === 'stamp') {
    const h = t.holder.pad;
    return h === 'tray' ? null : h;
  }
  if (a.k === 'roll') {
    const h = t.holder.roller;
    return h === 'tray' ? null : h;
  }
  return null;
}

/** The table after an action, applied without asking whether the plan allows it (the trace rule does that). */
export function apply(t: Table, a: Action): Table {
  const n: Table = {
    holder: { ...t.holder },
    marks: { pageA: [...t.marks.pageA], pageB: [...t.marks.pageB], banner: [...t.marks.banner] },
    padUsed: t.padUsed,
  };
  if (a.k === 'give') {
    n.holder[a.tool] = a.to;
    if (a.tool === 'pad') n.padUsed = false;
  } else if (a.k === 'pass') {
    const h = n.holder[a.tool];
    if (h === 'A' || h === 'B') n.holder[a.tool] = other(h);
    if (a.tool === 'pad') n.padUsed = false;
  } else {
    const by = marker(t, a);
    if (by) n.marks[a.surface].push({ by, tool: a.k === 'stamp' ? 'pad' : 'roller' });
    if (a.k === 'stamp') n.padUsed = true;
  }
  return n;
}

export const replay = (trace: Trace): Table => trace.reduce(apply, blankTable());

const isPrefix = (p: Trace, full: Trace) =>
  p.length <= full.length && p.every((a, i) => sameAction(a, full[i]));

/** The allowed traces that extend this one. */
export const extensions = (plan: Plan, trace: Trace) => plan.traces.filter((t) => isPrefix(trace, t));

export const accepts = (plan: Plan, trace: Trace, a: Action) => extensions(plan, [...trace, a]).length > 0;

/** The chosen plan has been carried out. */
export const complete = (plan: Plan, trace: Trace) =>
  plan.traces.some((t) => t.length === trace.length && isPrefix(trace, t));

/**
 * Why an action is refused, the first that applies. Only explains: whether an action is accepted is `accepts`.
 */
export function whyNot(plan: Plan, trace: Trace, a: Action, cells: number): Why {
  const t = replay(trace);
  if ((a.k === 'stamp' || a.k === 'roll') && t.marks[a.surface].length >= capacity(a.surface, cells))
    return 'full';
  if ((a.k === 'stamp' || a.k === 'roll') && !plan.surfaces.includes(a.surface)) return 'notInPlan';
  const tool: Tool = a.k === 'stamp' ? 'pad' : a.k === 'roll' ? 'roller' : a.tool;
  if (!plan.tools.includes(tool)) return 'notInPlan';
  if (a.k === 'stamp' || a.k === 'roll') {
    const owner = ownerOf(a.surface);
    if (owner && t.holder.pad !== owner && t.holder.roller !== owner) return 'waiting';
    if (!owner && marker(t, a) === null) return 'waiting';
    if (a.k === 'stamp' && a.surface === 'banner' && plan.takesTurns && t.padUsed) return 'turns';
  }
  if (a.k === 'pass' && t.holder[a.tool] !== 'tray' && a.tool === 'pad' && !t.padUsed) return 'myStep';
  if (a.k === 'pass' && t.holder[a.tool] === 'tray') return 'chooseFirst';
  return 'later';
}

// ——— Requests ———

const madeBy = (marks: readonly Mark[], f: Friend) => marks.some((m) => m.by === f || m.by === 'both');
const ownPage = (t: Table, f: Friend) =>
  t.marks[pageOf(f)].length > 0 && t.marks[pageOf(f)].every((m) => m.by === f);
const bannerTogether = (t: Table, cells: number) =>
  cells > 0 && t.marks.banner.length >= cells && FRIENDS.every((f) => madeBy(t.marks.banner, f));

/** Is the friend's request met by these surfaces? */
export function check(t: Table, request: RequestId, f: Friend, cells: number, leavesOut = false): boolean {
  switch (request) {
    case 'page':
    case 'own':
      return ownPage(t, f);
    case 'banner':
      return bannerTogether(t, cells);
    case 'bannerOr':
      return bannerTogether(t, cells) || (ownPage(t, 'A') && ownPage(t, 'B'));
    case 'start':
      return bannerTogether(t, 2);
    case 'help':
      return bannerTogether(t, cells);
    case 'spill':
      return t.marks.banner.length >= 1;
    case 'keepMade':
      return !leavesOut && t.marks.banner.length >= 1;
    case 'flowers':
      return !leavesOut && t.marks.banner.length >= cells;
    case 'keepOurs':
      return t.marks.banner.length >= 2;
  }
}

export interface Preview {
  table: Table;
  met: Record<Friend, boolean>;
  ok: boolean;
}

/** The plan's first allowed trace run on a blank table, and each request's result. */
export function previewOf(plan: Plan, spec: LevelSpec, requests = spec.requests): Preview {
  const table = replay(plan.traces[0]);
  const met = {
    A: check(table, requests.A, 'A', spec.cells, plan.leavesOut),
    B: check(table, requests.B, 'B', spec.cells, plan.leavesOut),
  };
  return { table, met, ok: met.A && met.B };
}

/** The cards whose preview meets both requests. */
export const acceptedPlans = (spec: LevelSpec, own: Friend, stage: 1 | 2 = 1, prefix: Trace = []) =>
  (stage === 2 ? (spec.plans2 ?? []) : spec.plans).filter(
    (p) =>
      previewOf(planFor(p, spec.cells, own, prefix), spec, stage === 2 ? spec.changed : spec.requests).ok,
  );

/** The next action of the shortest allowed completion (null when finished). */
export function nextStep(plan: Plan, trace: Trace): Action | null {
  const ext = extensions(plan, trace).filter((t) => t.length > trace.length);
  if (!ext.length) return null;
  const best = ext.reduce((a, b) => (b.length < a.length ? b : a));
  return best[trace.length];
}

export type Hint = { ask: Friend } | { card: PlanId } | { action: Action } | null;

/** One next useful thing: in the Plan phase an accepted card (the selected one if it is accepted), in the Make phase the next step. */
export function hintFor(
  spec: LevelSpec,
  own: Friend,
  phase: 'plan' | 'make',
  selected: PlanId | null,
  plan: Plan | null,
  trace: Trace,
  stage: 1 | 2 = 1,
  prefix: Trace = [],
  asked = true,
): Hint {
  if (phase === 'plan') {
    if (spec.unspoken && !asked) return { ask: spec.unspoken };
    const ok = acceptedPlans(spec, own, stage, prefix);
    return { card: selected && ok.includes(selected) ? selected : ok[0] };
  }
  const a = plan ? nextStep(plan, trace) : null;
  return a ? { action: a } : null;
}

// ——— Help accounting ———

export type Decision = 'ask' | 'plan' | 'revise' | 'make';

/**
 * Misses are always 0: trying plans, refused taps, Undo and Watch again are free. Each decision counts at most one hint;
 * at level 1 the *plan* decision is who gets the pad first, so the pet doing both roles costs two hints at every level.
 */
export class Tally {
  readonly misses = 0;
  hints = 0;
  private counted = new Set<Decision>();
  /** Previews of plans that leave a request out, this round. */
  unmetPreviews = 0;

  help(d: Decision) {
    if (this.counted.has(d)) return false;
    this.counted.add(d);
    this.hints++;
    return true;
  }

  has(d: Decision) {
    return this.counted.has(d);
  }

  /** A preview that leaves a request out: free; the second lights the request's glow. */
  unmetPreview(): boolean {
    this.unmetPreviews++;
    return this.unmetPreviews >= 2;
  }
}

/** The decision a hint would count for now. */
export function decisionNow(
  level: number,
  phase: 'plan' | 'make',
  trace: Trace,
  stage: 1 | 2 = 1,
  asked = true,
): Decision {
  if (phase === 'plan') return !asked ? 'ask' : stage === 2 ? 'revise' : 'plan';
  return level === 1 && trace.length === 0 ? 'plan' : 'make';
}

/** A seeded variation index (0 is the authored first round). */
export function variationFor(level: number, rng: Rng, first: boolean): Variation {
  const list = VARIATIONS[Math.max(1, Math.min(LEVEL_COUNT, level))];
  return first ? list[0] : list[rng.int(0, list.length - 1)];
}

/** The four cards' order is seeded at level 3; level 2 keeps its order. */
export function cardOrder(spec: LevelSpec, rng: Rng, first: boolean): PlanId[] {
  const cards = [...spec.plans];
  if (spec.level < 3 || first) return cards;
  for (let i = cards.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// ——— Layout ———

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}
export const centre = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const gapBetween = (a: Rect, b: Rect) =>
  Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
export const insideView = (a: Rect, v: View) => a.x >= 0 && a.y >= 0 && a.x + a.w <= v.w && a.y + a.h <= v.h;

/** The home and ? buttons (top left) and the guide (bottom left). */
export const HOME_CORNER = { w: 130, h: 215 };
export const PET_CORNER = { w: 160, h: 170 };
export function corners(v: View): Rect[] {
  return [
    { x: 0, y: 0, ...HOME_CORNER },
    { x: 0, y: v.h - PET_CORNER.h, ...PET_CORNER },
  ];
}

export const BOX = { w: 1024, h: 768 };
export const BUBBLE = { w: 260, h: 150 };
export const CARD = { w: 280, h: 180 };
export const SMALL_CARD = { w: 160, h: 100 };
export const BUTTON = { w: 120, h: 110 };
export const FRIEND = { w: 150, h: 190 };
export const HAND = 120;
export const PAGE = 200;
export const CELL = 120;
export const TOOL = 120;
export const CHIP = 56;
export const GAP = 30;

export interface WorkshopLayout {
  bubbles: Record<Friend, Rect>;
  friends: Record<Friend, Rect>;
  /** Plan phase: the cards; Make phase: empty. */
  cards: Rect[];
  /** Make phase: where a held tool sits under each friend; the roller held together sits above the banner. */
  hands: Record<Friend, Rect>;
  chosen: Rect | null;
  strip: Rect | null;
  banner: Rect[];
  pages: Record<Friend, Rect> | null;
  tray: Rect[];
  /** Plan phase: Try it, Make it, the lightbulb, the pet; Make phase: Undo, the lightbulb, the pet (Watch again sits left of them). */
  buttons: Rect[];
  /** Make phase, once done: Finish over the cleared tray, and Watch again at the start of the button row. */
  finish: Rect | null;
  again: Rect | null;
  /** Level 4, once done: Try the other way, beside Watch again. */
  other: Rect | null;
  /** Level 6, Plan phase: the Ask button beside the unspoken friend's bubble. */
  ask: Rect | null;
}

export interface LayoutAsk {
  level: number;
  phase: 'plan' | 'make';
  /** Plan phase: how many cards. */
  cards?: number;
  /** Level 6, Plan phase: the friend whose request has to be asked for. */
  unspoken?: Friend;
  /** Make phase: the plan's surfaces and tools. */
  surfaces?: readonly Surface[];
  tools?: number;
}

/**
 * Every rectangle, laid out in a 1024 × 768 box centred in the view (portrait and wide views get room around it): bubbles
 * along the top, the friends at the sides between the corners, the cards (Plan) or the banner, pages and tray (Make) in
 * the middle, the buttons along the bottom right of the guide. Null rather than a smaller target.
 */
export function workshopLayout(v: View, ask: LayoutAsk): WorkshopLayout | null {
  if (v.w < BOX.w && v.h >= UPRIGHT_H) return uprightWorkshop(v, ask);
  if (v.w < BOX.w || v.h < BOX.h) return null;
  const ox = (v.w - BOX.w) / 2;
  const oy = (v.h - BOX.h) / 2;
  const r = (x: number, y: number, w: number, h: number): Rect => ({ x: ox + x, y: oy + y, w, h });
  const bubbles = { A: r(140, 20, BUBBLE.w, BUBBLE.h), B: r(BOX.w - 140 - BUBBLE.w, 20, BUBBLE.w, BUBBLE.h) };
  const friends = { A: r(20, 235, FRIEND.w, FRIEND.h), B: r(BOX.w - 20 - FRIEND.w, 235, FRIEND.w, FRIEND.h) };
  const hands = { A: r(35, 455, HAND, HAND), B: r(BOX.w - 35 - HAND, 455, HAND, HAND) };
  const row = (n: number, w: number, h: number, y: number, x0 = 0, x1 = BOX.w): Rect[] => {
    const total = n * w + (n - 1) * GAP;
    const left = x0 + (x1 - x0 - total) / 2;
    return Array.from({ length: n }, (_, i) => r(left + i * (w + GAP), y, w, h));
  };
  if (ask.phase === 'plan') {
    const n = ask.cards ?? 2;
    const cards =
      n <= 2
        ? row(n, CARD.w, CARD.h, 305)
        : [...row(2, CARD.w, CARD.h, 200), ...row(n - 2, CARD.w, CARD.h, 200 + CARD.h + GAP)];
    const buttons = row(4, BUTTON.w, BUTTON.h, 625, 180, BOX.w);
    return {
      bubbles,
      friends,
      cards,
      hands,
      chosen: null,
      strip: null,
      banner: [],
      pages: null,
      tray: [],
      buttons,
      finish: null,
      again: null,
      other: null,
      ask: ask.unspoken
        ? ask.unspoken === 'B'
          ? r(bubbles.B.x - ox - GAP - BUTTON.w, 40, BUTTON.w, BUTTON.h)
          : r(bubbles.A.x - ox + BUBBLE.w + GAP, 40, BUTTON.w, BUTTON.h)
        : null,
    };
  }
  const surfaces = ask.surfaces ?? [];
  const cells = ask.level === 3 || ask.level === 6 ? 2 : ask.level >= 2 ? 4 : 0;
  const banner = surfaces.includes('banner') ? row(cells, CELL, CELL, 270) : [];
  const pages = { A: r(200, 420, PAGE, PAGE), B: r(BOX.w - 200 - PAGE, 420, PAGE, PAGE) };
  const tools = ask.tools ?? 1;
  const tray = tools === 1 ? row(1, TOOL, TOOL, 460) : banner.length ? [] : row(tools, TOOL, TOOL, 270);
  if (tools > 1 && banner.length) return null;
  const chosen = ask.level === 1 ? null : r((BOX.w - SMALL_CARD.w) / 2, 20, SMALL_CARD.w, SMALL_CARD.h);
  const strip = r(190, 190, BOX.w - 380, CHIP);
  // Watch again takes the row's first slot once done; Finish takes the cleared tray, so the made banner and pages stay in view.
  const slots =
    ask.level === 4
      ? row(5, BUTTON.w, BUTTON.h, 650, 180, BOX.w)
      : row(4, BUTTON.w, BUTTON.h, 650, 180, BOX.w);
  const [again, ...rest] = slots;
  const other = ask.level === 4 ? rest.shift()! : null;
  const buttons = rest;
  return {
    bubbles,
    friends,
    cards: [],
    hands,
    chosen,
    strip,
    banner,
    pages,
    tray,
    buttons,
    finish: r((BOX.w - 200) / 2, 445, 200, 150),
    again,
    other,
    ask: null,
  };
}

/** The shortest upright view (the small phone less its caption strip) the upright plan is drawn for. */
const UPRIGHT_H = 1200;
/** The upright plan's own height above the button row, centred in taller views. */
const UPRIGHT_BLOCK = 1206;

/**
 * On a phone held upright (768 wide, at least 1,200 tall) the 1024-wide box does not fit, so the workshop stacks: the two
 * bubbles along the top, the friends down the sides under them with their held tools below, and between them the chosen
 * card, the strip and the tray (or Finish, with level 4's Try the other way beside it); under that the banner and the two
 * pages side by side; the buttons along the bottom right of the guide. Plan phase puts the cards in rows of two under the
 * friends and level 6's Ask button between the bubbles' friends. Every target keeps its size and a 30-unit gap.
 */
function uprightWorkshop(v: View, ask: LayoutAsk): WorkshopLayout {
  const oy = Math.max(0, (v.h - UPRIGHT_BLOCK) / 2);
  const r = (x: number, y: number, w: number, h: number): Rect => ({ x, y: oy + y, w, h });
  const mid = { x0: 20 + FRIEND.w + GAP, x1: v.w - 20 - FRIEND.w - GAP };
  const row = (n: number, w: number, h: number, y: number, x0 = 0, x1 = v.w): Rect[] => {
    const total = n * w + (n - 1) * GAP;
    const left = x0 + (x1 - x0 - total) / 2;
    return Array.from({ length: n }, (_, i) => r(left + i * (w + GAP), y, w, h));
  };
  const bubbles = { A: r(140, 20, BUBBLE.w, BUBBLE.h), B: r(v.w - 20 - BUBBLE.w, 20, BUBBLE.w, BUBBLE.h) };
  const friends = { A: r(20, 220, FRIEND.w, FRIEND.h), B: r(v.w - 20 - FRIEND.w, 220, FRIEND.w, FRIEND.h) };
  const hands = { A: r(35, 440, HAND, HAND), B: r(v.w - 35 - HAND, 440, HAND, HAND) };
  // The buttons stay on the bottom edge whatever the view's height, right of the guide.
  const buttonRow = (n: number) => row(n, BUTTON.w, BUTTON.h, v.h - 40 - BUTTON.h - oy, 170, v.w);
  if (ask.phase === 'plan') {
    const n = ask.cards ?? 2;
    const cards =
      n <= 2
        ? row(n, CARD.w, CARD.h, 440)
        : [...row(2, CARD.w, CARD.h, 440), ...row(n - 2, CARD.w, CARD.h, 650)];
    return {
      bubbles,
      friends,
      cards,
      hands,
      chosen: null,
      strip: null,
      banner: [],
      pages: null,
      tray: [],
      buttons: buttonRow(4),
      finish: null,
      again: null,
      other: null,
      ask: ask.unspoken
        ? ask.unspoken === 'A'
          ? r(mid.x0, 200, BUTTON.w, BUTTON.h)
          : r(mid.x1 - BUTTON.w, 200, BUTTON.w, BUTTON.h)
        : null,
    };
  }
  const surfaces = ask.surfaces ?? [];
  const cells = ask.level === 3 || ask.level === 6 ? 2 : ask.level >= 2 ? 4 : 0;
  const banner = surfaces.includes('banner') ? row(cells, CELL, CELL, 590) : [];
  const pages = row(2, PAGE, PAGE, 740);
  const tools = ask.tools ?? 1;
  const tray =
    tools === 1 ? row(1, TOOL, TOOL, 422, mid.x0, mid.x1) : banner.length ? [] : row(tools, TOOL, TOOL, 590);
  const chosen = ask.level === 1 ? null : r((v.w - SMALL_CARD.w) / 2, 220, SMALL_CARD.w, SMALL_CARD.h);
  const strip = r(mid.x0, 336, mid.x1 - mid.x0, CHIP);
  const [again, ...buttons] = buttonRow(4);
  const four = ask.level === 4;
  return {
    bubbles,
    friends,
    cards: [],
    hands,
    chosen,
    strip,
    banner,
    pages: { A: pages[0], B: pages[1] },
    tray,
    buttons,
    finish: four ? r(mid.x0, 412, 200, 150) : r((v.w - 200) / 2, 412, 200, 150),
    again,
    other: four ? r(mid.x0 + 200 + GAP, 432, BUTTON.w, BUTTON.h) : null,
    ask: null,
  };
}

/** The tap targets that are live together (Finish and Watch again replace the middle once done). */
export function targets(l: WorkshopLayout, done = false): Rect[] {
  const base = [
    l.bubbles.A,
    l.bubbles.B,
    ...l.buttons,
    ...(l.chosen ? [l.chosen] : []),
    ...(l.ask ? [l.ask] : []),
  ];
  if (!l.pages) return [...base, ...l.cards];
  if (done) return [...base, l.finish!, l.again!, ...(l.other ? [l.other] : [])];
  // Watch again's slot is empty until done, but it stays clear of everything live.
  return [
    ...base,
    l.pages.A,
    l.pages.B,
    ...l.banner,
    ...l.tray,
    l.friends.A,
    l.friends.B,
    l.hands.A,
    l.hands.B,
  ];
}
