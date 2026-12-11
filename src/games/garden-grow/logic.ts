import type { ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Garden Grow: tap the soil and a seed goes in; rain makes it grow into a smiling flower that
 * sings when tapped. Lap levels are pure cause and effect. Later levels plant the color asked for,
 * count flowers, mix colors, find one more than a picture, and build a two-by-three array. The lap entry (level 8)
 * is one big bed where any touch moves the flower on one stage. Pre-K then chooses a packet and plants it by position:
 * rows of colors (9), columns of colors (10) and the same number in every row (11). Levels 12–13 grow two beds from the same
 * packet in a toy garden: she reads which one thing differs and which bed grew taller (12), then sets the second bed so only
 * the asked thing differs (13, a fair test). Levels 14–15 lift the soil: roots and shoot grow together and a leaf crumbles (14),
 * then the matched beds are read above and below the ground (15). Level 16 plants five pots of each row from the same seeds,
 * one pair at a time, and reads whether a difference made them taller or they only vary the way any two plantings do.
 */
export type GardenMode =
  | 'plant'
  | 'water'
  | 'color'
  | 'count'
  | 'mix'
  | 'more'
  | 'array'
  | 'big'
  | 'rows'
  | 'columns'
  | 'equal'
  | 'compare'
  | 'fair'
  | 'look'
  | 'under'
  | 'again';

export interface GardenPlan {
  mode: GardenMode;
  /** Requests in the round; free-play levels fill every bed instead. */
  requests: number;
  name: string;
}

export const PLANS: GardenPlan[] = [
  { mode: 'plant', requests: 0, name: 'Tap the soil: a seed goes in and grows into a flower' },
  { mode: 'water', requests: 0, name: 'Plant seeds, then tap the cloud to make it rain and grow them' },
  { mode: 'color', requests: 4, name: 'Plant the color asked for: "a red flower"' },
  { mode: 'count', requests: 3, name: 'Plant exactly 2 to 5 seeds, then make it rain' },
  { mode: 'mix', requests: 3, name: 'Two colors with a number of each: "2 red and 3 yellow"' },
  { mode: 'more', requests: 3, name: 'Plant one more flower than the sign shows' },
  { mode: 'array', requests: 3, name: 'Plant two rows of three flowers' },
  { mode: 'big', requests: 0, name: 'One big bed: every touch grows the flower one step, three flowers' },
  { mode: 'rows', requests: 3, name: 'Rows of colors: choose a packet and plant each row its color' },
  { mode: 'columns', requests: 3, name: 'Columns of colors: plant each column its color' },
  { mode: 'equal', requests: 3, name: 'Same in every row: plant the same number in each row, in any beds' },
  {
    mode: 'compare',
    requests: 3,
    name: 'Same seeds, one difference: name what differs, then which bed grew taller',
  },
  {
    mode: 'fair',
    requests: 2,
    name: 'You change one thing: set the second bed so only the asked thing differs',
  },
  { mode: 'look', requests: 2, name: 'Lift the soil: see the roots and the shoot, then a leaf crumble' },
  {
    mode: 'under',
    requests: 2,
    name: 'Above and below: lift both beds and find the longer roots or the taller shoot',
  },
  {
    mode: 'again',
    requests: 3,
    name: 'Plant it again: five pots of each, then say if the difference made them taller',
  },
];

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 8, order: [8, 1, 2] },
  toddler: { min: 2, max: 14, order: [2, 3, 4, 14] },
  preschool: { min: 3, max: 14, order: [3, 4, 5, 14] },
  prek: { min: 6, max: 14, order: [6, 7, 9, 10, 11, 12, 14] },
  school: { min: 12, max: 16, order: [12, 13, 15, 16] },
};

/** Levels 2–3 beds are a 2×3 grid: beds 0–2 are the top row, 3–5 the bottom, and a column is a bed's index mod 3. */
export const GRID_MODES: GardenMode[] = ['array', 'rows', 'columns', 'equal'];
/** Modes where she first chooses a packet (it lifts with a ring) and then taps beds. */
export const CHOOSE_MODES: GardenMode[] = ['rows', 'columns', 'equal'];
export const ROW_LEN = 3;
export const rowOf = (bed: number) => Math.floor(bed / ROW_LEN);
export const colOf = (bed: number) => bed % ROW_LEN;

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** The shapes a flower can take. Only its color and number are ever judged, never its kind. */
export type FlowerKind = 'blossom' | 'daisy' | 'tulip' | 'sunflower' | 'bell';
export const KINDS: FlowerKind[] = ['blossom', 'daisy', 'tulip', 'sunflower', 'bell'];

/** The flower kind a book request names (RW11 slice 2), or null for no request or one that is no kind. */
export const requestedKind = (request: unknown): FlowerKind | null =>
  KINDS.find((k) => k === request) ?? null;

/** Level 8: five touches grow one flower (seed in, sprout, leaves, bud, open), and three flowers end the round. */
export const BIG_STAGES = 5;
export const BIG_FLOWERS = 3;
export interface BigState {
  /** Flowers finished and in the vase. */
  done: number;
  /** Stages the current flower has been through, 0 (bare bed) to BIG_STAGES (open and singing). */
  stage: number;
}
/** One touch anywhere on the garden. A flower already open is vased by the touch, which also puts the next seed in. */
export function bigTouch(s: BigState): BigState {
  if (s.done >= BIG_FLOWERS) return s;
  if (s.stage >= BIG_STAGES) return { done: s.done + 1, stage: 1 };
  // The last flower opening ends the round; it needs no touch to be put away.
  if (s.stage + 1 >= BIG_STAGES && s.done + 1 >= BIG_FLOWERS) return { done: BIG_FLOWERS, stage: BIG_STAGES };
  return { done: s.done, stage: s.stage + 1 };
}
export const bigFinished = (s: BigState) => s.done >= BIG_FLOWERS;

/** Garden beds: always room for every request. */
export const BEDS = 6;
export const SEEDS: ColorName[] = ['red', 'yellow', 'blue', 'pink', 'purple', 'orange'];

/** What a request asks for: how many seeds of each color (one color for 'color' and 'count'). */
export interface Request {
  /** What the flowers look like on the sign and packets. */
  kind: FlowerKind;
  want: Partial<Record<ColorName, number>>;
  /** A pictured amount that the child uses to work out the requested amount. */
  shown?: Partial<Record<ColorName, number>>;
  /** Rows and columns levels: the color wanted in each of the six beds, by position. */
  grid?: ColorName[];
  /** 'equal' level: how many flowers each row takes (`want` holds the one color and the total). */
  perRow?: number;
}

/** Two requests are the same when they ask for the same layout, not just the same colors. */
export const requestKey = (r: Request) => JSON.stringify([r.want, r.grid, r.perRow]);

const countOf = (colors: ColorName[]) => {
  const want: Partial<Record<ColorName, number>> = {};
  for (const c of colors) want[c] = (want[c] ?? 0) + 1;
  return want;
};

/** One kind per request, never the same twice running. */
export function kindsFor(n: number, rng: Rng): FlowerKind[] {
  const out: FlowerKind[] = [];
  while (out.length < n) out.push(rng.pick(KINDS.filter((k) => k !== out.at(-1))));
  return out;
}

export function makeRequests(plan: GardenPlan, rng: Rng): Request[] {
  const out: Request[] = [];
  // The conditions levels (12–16) make their own rounds with `makeCompare`, `makeFair`, `makeUnder` and `makeAgain`.
  if (['compare', 'fair', 'look', 'under', 'again'].includes(plan.mode)) return out;
  const key = requestKey;
  const kinds = kindsFor(plan.requests, rng);
  while (out.length < plan.requests) {
    const kind = kinds[out.length];
    let r: Request;
    if (plan.mode === 'color') r = { kind, want: { [rng.pick(SEEDS.slice(0, 3))]: 1 } };
    else if (plan.mode === 'count') r = { kind, want: { [rng.pick(SEEDS)]: rng.int(2, 5) } };
    else if (plan.mode === 'more') {
      const color = rng.pick(SEEDS);
      const shown = rng.int(1, 4);
      r = { kind, want: { [color]: shown + 1 }, shown: { [color]: shown } };
    } else if (plan.mode === 'array') {
      const color = rng.pick(SEEDS);
      r = { kind, want: { [color]: 6 }, shown: { [color]: 6 } };
    } else if (plan.mode === 'rows') {
      const [top, bottom] = rng.shuffle(SEEDS.slice(0, 4));
      const grid = [...Array<ColorName>(ROW_LEN).fill(top), ...Array<ColorName>(ROW_LEN).fill(bottom)];
      r = { kind, want: countOf(grid), grid };
    } else if (plan.mode === 'columns') {
      const pool = rng.shuffle(SEEDS.slice(0, 4));
      const cols: ColorName[] = rng.chance(0.5) ? [pool[0], pool[1], pool[0]] : [pool[0], pool[1], pool[2]];
      const grid = [...cols, ...cols];
      r = { kind, want: countOf(grid), grid };
    } else if (plan.mode === 'equal') {
      const n = rng.int(1, 2);
      r = { kind, want: { [rng.pick(SEEDS.slice(0, 4))]: 2 * n }, perRow: n };
    } else {
      const [a, b] = rng.shuffle(SEEDS.slice(0, 4)).slice(0, 2);
      const n = rng.int(1, 3);
      const m = rng.int(1, Math.min(3, BEDS - n));
      r = { kind, want: { [a]: n, [b]: m } };
    }
    if (out.length && key(out.at(-1)!) === key(r)) continue;
    out.push(r);
  }
  return out;
}

/** Packets to choose from: on 'count' levels just the one asked for; otherwise three colors including all wanted. */
export function packetsFor(plan: GardenPlan, r: Request | undefined, rng: Rng): ColorName[] {
  if (!r || plan.mode === 'plant' || plan.mode === 'water' || plan.mode === 'big') return [];
  const wanted = Object.keys(r.want) as ColorName[];
  if (plan.mode === 'count' || plan.mode === 'equal') return wanted;
  const extra = rng.shuffle(SEEDS.filter((c) => !wanted.includes(c)));
  return rng.shuffle([...wanted, ...extra].slice(0, 3));
}

/** Whether the planted seeds match the request exactly. */
export function matches(r: Request, planted: ColorName[]): boolean {
  const counts: Partial<Record<ColorName, number>> = {};
  for (const c of planted) counts[c] = (counts[c] ?? 0) + 1;
  const keys = new Set([...Object.keys(counts), ...Object.keys(r.want)]) as Set<ColorName>;
  return [...keys].every((k) => (counts[k] ?? 0) === (r.want[k] ?? 0));
}

/**
 * How a planted garden compares with a rows/columns/equal request. `wrong` lists the beds to light after two misses: a
 * rows or columns bed that is empty or the wrong color; in the equal level the free beds of a short row or the extra seeds
 * of an over-full one, never a bed that would break a row. `first` names the first thing to say: which row or column, and the
 * color it needs (for the equal level, the row's count).
 */
export interface GridJudgement {
  ok: boolean;
  wrong: number[];
  first: { row?: number; col?: number; color?: ColorName; have?: number } | null;
}
export function judgeGrid(r: Request, beds: readonly (ColorName | null)[]): GridJudgement {
  if (r.perRow !== undefined) {
    const color = Object.keys(r.want)[0] as ColorName;
    const wrong: number[] = [];
    let first: GridJudgement['first'] = null;
    for (let row = 0; row < 2; row++) {
      const idx = [0, 1, 2].map((c) => row * ROW_LEN + c);
      const planted = idx.filter((i) => beds[i]);
      if (planted.length === r.perRow && planted.every((i) => beds[i] === color)) continue;
      first ??= { row, color, have: planted.length };
      if (planted.length < r.perRow) wrong.push(...idx.filter((i) => !beds[i]));
      else wrong.push(...planted.slice(r.perRow));
    }
    return { ok: !first, wrong, first };
  }
  const grid = r.grid ?? [];
  const wrong = grid.map((c, i) => (beds[i] === c ? -1 : i)).filter((i) => i >= 0);
  if (!wrong.length) return { ok: true, wrong, first: null };
  const i = wrong[0];
  // A rows level names the row, a columns level the column; a row is one color all along, so the first wrong bed names it.
  const byRow =
    new Set(grid.slice(0, ROW_LEN)).size === 1 &&
    new Set(grid.slice(ROW_LEN)).size === 1 &&
    grid[0] !== grid[ROW_LEN];
  return {
    ok: false,
    wrong,
    first: byRow ? { row: rowOf(i), color: grid[i] } : { col: colOf(i), color: grid[i] },
  };
}

export const total = (r: Request) => Object.values(r.want).reduce((a, b) => a + (b ?? 0), 0);

/** What a bed holds, as far as the demonstration needs to know. */
export interface BedState {
  seed: ColorName | null;
  bloom: boolean;
}

/** One touch of the garden: a bed (by position), a seed packet (by color), or the rain cloud. */
export type GardenTouch = { bed: number } | { packet: ColorName } | 'rain';

/**
 * What a capable child touches next. Free play fills the beds, one tap each (and on the rain level, a tap on the cloud once
 * every bed has a seed); a color level takes the packet that was asked for; a counting level takes the packets until the
 * seeds in the beds are exactly what the sign shows, and only then makes it rain. Null while there is nothing left to do.
 */
export function gardenTouch(
  plan: GardenPlan,
  request: Request | undefined,
  beds: readonly BedState[],
  chosen: ColorName | null = null,
): GardenTouch | null {
  if (plan.mode === 'big') return null;
  if (plan.mode === 'plant' || plan.mode === 'water') {
    const empty = beds.findIndex((b) => !b.seed);
    if (empty >= 0) return { bed: empty };
    return plan.mode === 'water' && beds.some((b) => !b.bloom) ? 'rain' : null;
  }
  // Flowers in the beds mean the request was met (rain only grows what matches) and the next one is on its way.
  if (!request || beds.some((b) => b.bloom)) return null;
  if (CHOOSE_MODES.includes(plan.mode)) {
    const seeds = beds.map((b) => b.seed);
    const j = judgeGrid(request, seeds);
    if (j.ok) return 'rain';
    // The first bed still to plant (every wrong bed is empty for a capable child), with its color chosen first.
    // Keep planting the color already in hand while any wrong bed still wants it, so the packet is changed as few times as needed.
    const at = request.grid ? (j.wrong.find((i) => request.grid![i] === chosen) ?? j.wrong[0]) : j.wrong[0];
    const need = request.grid ? request.grid[at] : (Object.keys(request.want)[0] as ColorName);
    if (chosen !== need) return { packet: need };
    return { bed: at };
  }
  const want = Object.entries(request.want) as [ColorName, number][];
  // A color level is one seed of the color on the sign.
  if (plan.mode === 'color') return beds.some((b) => b.seed === want[0][0]) ? null : { packet: want[0][0] };
  const planted = beds.filter((b) => b.seed && !b.bloom).map((b) => b.seed!);
  for (const [color, n] of want) if (planted.filter((c) => c === color).length < n) return { packet: color };
  return 'rain';
}

// ---- Levels 12–13: growing conditions (a toy garden; see docs/definitions/growing-conditions.md) ----

export type Light = 'sun' | 'shade';
export type Water = 'more' | 'less';
export type Condition = 'light' | 'water';
export const CONDITIONS: Condition[] = ['light', 'water'];
/** One bed's two cards. */
export interface Setup {
  light: Light;
  water: Water;
}

/** The ruler has five marks. Every plant is healthy and in flower; the shorter ones are only smaller. */
export const RULER = 5;
/** Ruler steps for a bed: shade and little water 2, shade and a lot 3, sun and little 4, sun and a lot 5. */
export const growthHeight = (s: Setup) => 2 + (s.light === 'sun' ? 2 : 0) + (s.water === 'more' ? 1 : 0);

/** The conditions on which two setups differ. */
export const differing = (a: Setup, b: Setup): Condition[] => CONDITIONS.filter((c) => a[c] !== b[c]);

/** The same setup with one condition flipped. */
export function flipped(s: Setup, c: Condition): Setup {
  return c === 'light'
    ? { ...s, light: s.light === 'sun' ? 'shade' : 'sun' }
    : { ...s, water: s.water === 'more' ? 'less' : 'more' };
}

const HIGH: Setup = { light: 'sun', water: 'more' };
const higher = (s: Setup, c: Condition): Setup => ({ ...s, [c]: HIGH[c] });
const lower = (s: Setup, c: Condition): Setup => flipped(higher(s, c), c);

export interface CompareRound {
  kind: FlowerKind;
  color: ColorName;
  a: Setup;
  b: Setup;
  /** The one condition that differs. */
  changed: Condition;
  /** The bed that grew taller. */
  taller: 'a' | 'b';
}

/** What a level 12 round must not repeat from the one before: the condition that differed and the side that grew taller. */
export interface CompareAvoid {
  changed: Condition;
  taller: 'a' | 'b';
}

/** Level 12: two beds that differ in exactly one condition; which one differs and which side is taller are seeded. */
export function makeCompare(rng: Rng, avoid?: CompareAvoid, lastKind?: FlowerKind): CompareRound {
  for (;;) {
    const changed = rng.pick(CONDITIONS);
    const taller = rng.pick<'a' | 'b'>(['a', 'b']);
    if (avoid && avoid.changed === changed && avoid.taller === taller) continue;
    const base: Setup = {
      light: rng.pick<Light>(['sun', 'shade']),
      water: rng.pick<Water>(['more', 'less']),
    };
    const hi = higher(base, changed);
    const lo = lower(base, changed);
    return {
      kind: rng.pick(KINDS.filter((k) => k !== lastKind)),
      color: rng.pick(SEEDS),
      a: taller === 'a' ? hi : lo,
      b: taller === 'a' ? lo : hi,
      changed,
      taller,
    };
  }
}

export interface FairRound {
  kind: FlowerKind;
  color: ColorName;
  /** The fixed bed. */
  a: Setup;
  /** The condition the question asks about. */
  ask: Condition;
}

/** Level 13: a fixed bed A and a question; the next question asks about the other condition. */
export function makeFair(rng: Rng, avoid?: Condition, lastKind?: FlowerKind): FairRound {
  const ask = avoid ? CONDITIONS.find((c) => c !== avoid)! : rng.pick(CONDITIONS);
  return {
    kind: rng.pick(KINDS.filter((k) => k !== lastKind)),
    color: rng.pick(SEEDS),
    a: { light: rng.pick<Light>(['sun', 'shade']), water: rng.pick<Water>(['more', 'less']) },
    ask,
  };
}

/** How bed B's cards compare with A for the asked question: the one setup that works is 'fair'. */
export type FairVerdict = 'fair' | 'none' | 'other' | 'two';
export function judgeFair(a: Setup, b: Setup, ask: Condition): FairVerdict {
  const d = differing(a, b);
  if (!d.length) return 'none';
  if (d.length > 1) return 'two';
  return d[0] === ask ? 'fair' : 'other';
}
/** The one B that makes a fair test of the asked condition. */
export const fairAnswer = (a: Setup, ask: Condition): Setup => flipped(a, ask);

/** The B card to flip to move toward a fair test, or null when it already is one: the asked card, or back the other one. */
export function fairHint(a: Setup, b: Setup, ask: Condition): Condition | null {
  const v = judgeFair(a, b, ask);
  if (v === 'fair') return null;
  return v === 'none' ? ask : CONDITIONS.find((c) => c !== ask)!;
}

/** What the result line says changed and which way: "more sun", "more water". */
export const moreOf = (c: Condition) => (c === 'light' ? 'more sun' : 'more water');

// ---- Levels 14–15: under the soil (a toy garden; see docs/definitions/under-the-soil.md) ----

/** The root ruler below the soil line reads the same steps as the shoot ruler above it: one stylised root system, one table. */
export const rootDepth = (s: Setup) => growthHeight(s);

/** Three pictured snapshots of one leaf under the soil. There is no time scale and no number. */
export const LEAF_STEPS = ['whole', 'holey', 'crumbs'] as const;
export type LeafStep = (typeof LEAF_STEPS)[number];
/** The next picture, and back to the first after the last. */
export const nextLeafStep = (i: number) => (i + 1) % LEAF_STEPS.length;

export type UnderAsk = 'roots' | 'shoot';
export interface UnderRound extends CompareRound {
  ask: UnderAsk;
}
/** What level 15 must not repeat: the pair the last round showed and the part it asked about. */
export interface UnderAvoid extends CompareAvoid {
  ask: UnderAsk;
}

/** Level 15: a matched pair of beds as at level 12, and which part to read; the asked part alternates between rounds. */
export function makeUnder(rng: Rng, avoid?: UnderAvoid, lastKind?: FlowerKind): UnderRound {
  const round = makeCompare(rng, avoid && { changed: avoid.changed, taller: avoid.taller }, lastKind);
  const ask: UnderAsk = avoid
    ? avoid.ask === 'roots'
      ? 'shoot'
      : 'roots'
    : rng.pick<UnderAsk>(['roots', 'shoot']);
  return { ...round, ask };
}

/** The bed with the longer roots, which is also the taller shoot in this toy garden. */
export const answerUnder = (r: CompareRound): 'a' | 'b' => (rootDepth(r.a) > rootDepth(r.b) ? 'a' : 'b');

// ---- Level 16: plant it again (a toy garden; see docs/definitions/garden-grow-plant-it-again.md) ----

export type AgainAsk = 'light' | 'water' | 'pot';
export const AGAIN_ASKS: AgainAsk[] = ['light', 'water', 'pot'];
/** Pots in each row: five pairs grow, one pair per tap. */
export const AGAIN_PAIRS = 5;
/** Each row's two cards for a question; `pot` rows share one setup, drawn per round from these three. */
export const AGAIN_ROWS: Record<Exclude<AgainAsk, 'pot'>, { a: Setup; b: Setup }> = {
  light: { a: { light: 'shade', water: 'less' }, b: { light: 'sun', water: 'less' } },
  water: { a: { light: 'shade', water: 'less' }, b: { light: 'shade', water: 'more' } },
};
const POT_SETUPS: Setup[] = [
  { light: 'shade', water: 'less' },
  { light: 'shade', water: 'more' },
  { light: 'sun', water: 'less' },
];
/** Row A's pot colour at the pot question (never a red-like one), and both rows' plain colour otherwise. */
export const POT_COLORS: ColorName[] = ['blue', 'yellow', 'green', 'purple'];
/** The pots of the `pot` question's row B: the question names the red ones. */
export const RED_POT: ColorName = 'red';

/** A pot's height: the one conditions table plus the pot's own small wobble of -1, 0 or +1 ruler step. */
export const potHeight = (s: Setup, wobble: number) => growthHeight(s) + wobble;
/** Which pot of a pair is taller, or the same. */
export const pairMark = (a: number, b: number): 'a' | 'b' | 'same' => (a > b ? 'a' : b > a ? 'b' : 'same');

export interface AgainRound {
  kind: FlowerKind;
  color: ColorName;
  ask: AgainAsk;
  a: Setup;
  b: Setup;
  /** Row A's and row B's pot colours. */
  potColors: [ColorName, ColorName];
  wobblesA: number[];
  wobblesB: number[];
  /** A water round drawn so the first pair is a tie or the other way round: one pot each can fool you. */
  misleadingFirst: boolean;
  /** Set only when the rejection draw ran out of tries and the plain rule was used (the rule test shows it never does). */
  fellBack?: boolean;
}

/** Each pair's two heights, top row first. */
export const againHeights = (r: AgainRound) =>
  r.wobblesA.map((w, i) => [potHeight(r.a, w), potHeight(r.b, r.wobblesB[i])] as const);
/** Each pair's mark, in growing order. */
export const againMarks = (r: AgainRound) => againHeights(r).map(([a, b]) => pairMark(a, b));
/** How many pairs each row won, and how many were the same, over the first `upTo` pairs. */
export function againTally(r: AgainRound, upTo = AGAIN_PAIRS) {
  const t = { a: 0, b: 0, same: 0 };
  for (const m of againMarks(r).slice(0, upTo)) t[m]++;
  return t;
}

/** Whether a draw's stars read clearly for its question (see the definition's rejection rules). */
export function againReadable(
  r: Pick<AgainRound, 'ask' | 'a' | 'b' | 'wobblesA' | 'wobblesB'>,
  misleadingFirst = false,
) {
  const marks = againMarks(r as AgainRound);
  const t = { a: 0, b: 0, same: 0 };
  for (const m of marks) t[m]++;
  if (r.ask === 'pot') return marks[0] !== 'same' && t.a <= 2 && t.b <= 2;
  if (t.b < 4 || t.a > 1) return false;
  return !misleadingFirst || marks[0] !== 'b';
}

/** The answer follows the cause, never the draw: sun and water make the plants taller, the pot's colour does not. */
export const againAnswer = (r: Pick<AgainRound, 'ask'>): 'taller' | 'none' =>
  r.ask === 'pot' ? 'none' : 'taller';

/** A level 16 round for one question. The wobbles are drawn when the round is made; nothing she does changes them. */
export function makeAgain(rng: Rng, ask: AgainAsk, lastKind?: FlowerKind): AgainRound {
  const kind = rng.pick(KINDS.filter((k) => k !== lastKind));
  const color = rng.pick(SEEDS);
  let a: Setup, b: Setup, potColors: [ColorName, ColorName];
  if (ask === 'pot') {
    a = rng.pick(POT_SETUPS);
    b = { ...a };
    potColors = [rng.pick(POT_COLORS), RED_POT];
  } else {
    ({ a, b } = AGAIN_ROWS[ask]);
    const plain = rng.pick(POT_COLORS);
    potColors = [plain, plain];
  }
  const misleadingFirst = ask === 'water' && rng.chance(0.5);
  const wob = () => Array.from({ length: AGAIN_PAIRS }, () => rng.int(-1, 1));
  for (let tries = 0; ; tries++) {
    const plain = tries >= 200;
    const draw = { ask, a, b, wobblesA: wob(), wobblesB: wob() };
    if (againReadable(draw, misleadingFirst && !plain))
      return {
        kind,
        color,
        potColors,
        ...draw,
        misleadingFirst: misleadingFirst && !plain,
        ...(plain && misleadingFirst ? { fellBack: true } : {}),
      };
  }
}

/** The three questions in a seeded order; the pot question is never first, so a yes comes before the no. */
export function againOrder(rng: Rng): AgainAsk[] {
  const first = rng.pick<AgainAsk>(['light', 'water']);
  return [first, ...rng.shuffle(AGAIN_ASKS.filter((a) => a !== first))];
}

/* Layout ------------------------------------------------------------------------------------------- */

/** A bed's tap box around its centre: a tall one in the row (the flower grows above), a shorter one in the grid. */
export const ROW_BED = { x: -62, y: -200, w: 124, h: 240 } as const;
export const GRID_BED = { x: -62, y: -80, w: 124, h: 150 } as const;
export const PACKET = { w: 120, h: 136 } as const;
export const CLOUD = { w: 220, h: 140 } as const;

type Pt = { x: number; y: number };

/** Centres for `n` things in a row between `left` and `right`, at most `gap` apart (engine/view.ts `spread`). */
function row(n: number, left: number, right: number, gap: number): number[] {
  const step = Math.min(gap, (right - left) / Math.max(1, n));
  const start = (left + right) / 2 - (step * (n - 1)) / 2;
  return Array.from({ length: n }, (_, i) => start + i * step);
}

/**
 * Where the planting levels put the beds, cloud, sign and seed packets (pure, so a test reads every view). Sideways the six
 * beds share one row (or a three by two grid). On a phone held upright (768 wide) six beds in a row would be 90 apart, so they
 * stand in two rows of three, and the grid's columns spread to the screen's width.
 */
export function gardenLayout(v: { w: number; h: number }, grid: boolean, packets: number) {
  const narrow = v.h > v.w && v.w < 900;
  let beds: Pt[];
  let cloud: Pt, sign: Pt;
  if (grid) {
    const xs = narrow ? row(3, 150, v.w - 40, 200) : row(3, 210, v.w - 210, 220);
    beds = Array.from({ length: BEDS }, (_, i) => ({ x: xs[i % 3], y: v.h * (i < 3 ? 0.44 : 0.68) }));
    cloud = { x: v.w - 140, y: 150 };
    sign = { x: v.w / 2, y: 150 };
  } else if (narrow) {
    const xs = row(3, 170, v.w - 60, 200);
    beds = Array.from({ length: BEDS }, (_, i) => ({ x: xs[i % 3], y: v.h * (i < 3 ? 0.5 : 0.72) }));
    cloud = { x: v.w / 2 + 60, y: 150 };
    sign = { x: v.w - 190, y: 300 };
  } else {
    beds = row(BEDS, 170, v.w - 60, 140).map((x) => ({ x, y: v.h * 0.7 }));
    cloud = { x: v.w / 2 + 60, y: 150 };
    sign = { x: v.w - 190, y: 300 };
  }
  const packetsAt = row(packets, 220, v.w - 120, 160).map((x) => ({ x, y: v.h - 75 }));
  return { beds, cloud, sign, packets: packetsAt };
}
