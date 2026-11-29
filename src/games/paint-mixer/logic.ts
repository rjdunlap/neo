import { channels, oklabDistance as distance, toLinear, toSrgb } from '../../art/oklab';
/**
 * Paint Mixer rules: drops from big pots into a bucket, judged against a small sample jar by an exact count rule.
 * The bucket's colour is the drop-weighted mean of the pot colours (equal ratios are exactly the same colour); the
 * drop rows inside the bucket are the proof (every row a copy of the sample's row, with its gaps and loose drops).
 * Levels 1–2 copy and double the row; level 3 fills to a line with a stray pot and the ratio table; level 4 takes any amount,
 * then the same colour at a different amount; level 5 keeps three pots in step to the line; level 6 picks the lidded jars whose
 * labels match the sample (`jars.ts`); level 9 (grown-ups) rescues a bucket someone mixed wrong, adding the fewest drops.
 * Definitions: docs/definitions/paint-mixer.md (levels 1–4), docs/definitions/paint-mixer-5-6.md (levels 5–6),
 * docs/definitions/paint-mixer-9.md (level 9; 7–8 stay the study's school top).
 */
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export type Pot = 'red' | 'yellow' | 'blue' | 'white';
export const POTS: readonly Pot[] = ['red', 'yellow', 'blue', 'white'];

/** The pot paints, the palette's fills (a test compares them to `swatch`). */
export const POT_COLOR: Record<Pot, number> = {
  red: 0xf2545b,
  yellow: 0xffd54a,
  blue: 0x4fa3f7,
  white: 0xffffff,
};

export type Pair = readonly [Pot, Pot];
export type MixName = 'orange' | 'pink' | 'sky' | 'purple';
/** The authored pairs. The cream pair (yellow + white) waits on the iPad art check; blue + yellow averages to grey and is never authored. */
export const PAIRS: readonly { pair: Pair; name: MixName }[] = [
  { pair: ['red', 'yellow'], name: 'orange' },
  { pair: ['red', 'white'], name: 'pink' },
  { pair: ['blue', 'white'], name: 'sky' },
  { pair: ['red', 'blue'], name: 'purple' },
];

/** Level 5's recipes: the only two triples that avoid blue + yellow, each in three orders. Names and ids are permanent. */
export type ShelfColour = 'peach' | 'coral' | 'blush' | 'lavender' | 'rose' | 'lilac';
export const TRIPLES: readonly (readonly Pot[])[] = [
  ['red', 'yellow', 'white'],
  ['red', 'blue', 'white'],
];
const TRIPLE_POOL: readonly (readonly number[])[] = [
  [1, 2, 1],
  [2, 1, 1],
  [1, 1, 2],
];
export const RECIPES: readonly { name: ShelfColour; pots: readonly Pot[]; counts: readonly number[] }[] = [
  { name: 'peach', pots: TRIPLES[0], counts: [1, 2, 1] },
  { name: 'coral', pots: TRIPLES[0], counts: [2, 1, 1] },
  { name: 'blush', pots: TRIPLES[0], counts: [1, 1, 2] },
  { name: 'lavender', pots: TRIPLES[1], counts: [1, 2, 1] },
  { name: 'rose', pots: TRIPLES[1], counts: [2, 1, 1] },
  { name: 'lilac', pots: TRIPLES[1], counts: [1, 1, 2] },
];

export interface Sample {
  /** The sample's pots in recipe order: an authored pair (levels 1–4) or a triple (level 5). */
  pots: readonly Pot[];
  /** Drops of each pot in the sample's row, in `pots` order. */
  counts: readonly number[];
  /** Levels 3–4: a pot this sample doesn't use, on screen beside the pair, and where it stands (0 leftmost of three). */
  stray?: Pot;
  strayAt?: number;
  /** Level 5: the line's depth in batches, drawn 2 or 3. */
  batches?: number;
  /** Level 9: the drops already in the bucket, in `pots` order; they can't come out. */
  start?: readonly number[];
}
export type Counts = Record<Pot, number>;
export type Kind = 'copy' | 'double' | 'line' | 'any' | 'jars' | 'rescue';

export interface Plan {
  level: number;
  kind: Kind;
  name: string;
  /** Ratios in the sample's pot order (two counts, or three at level 5). */
  pool: readonly (readonly number[])[];
  /** The bucket holds this many copies of the sample's row (levels 1–2; level 3 sets it by the sample, level 4 has no line). */
  batches: number;
  /** Buckets in a round, each with a sample from a different pair. */
  buckets: number;
  /** A whole multiple below the size is "more, the same way", not a miss. */
  moreSameWay: boolean;
}

export const CAP = 12;
export const BUCKETS_PER_ROUND = 2;
const WIDE_POOL: Plan['pool'] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];

const PLANS: readonly Plan[] = [
  {
    level: 1,
    kind: 'copy',
    name: 'Copy the row',
    pool: [
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    batches: 1,
    buckets: BUCKETS_PER_ROUND,
    moreSameWay: false,
  },
  {
    level: 2,
    kind: 'double',
    name: 'Twice as much',
    pool: [
      [1, 1],
      [1, 2],
      [2, 1],
      [1, 3],
    ],
    batches: 2,
    buckets: BUCKETS_PER_ROUND,
    moreSameWay: true,
  },
  {
    level: 3,
    kind: 'line',
    name: 'Fill to the line',
    pool: WIDE_POOL,
    batches: 0,
    buckets: BUCKETS_PER_ROUND,
    moreSameWay: true,
  },
  // One sample, two ways: any amount, then the same colour at a different amount.
  {
    level: 4,
    kind: 'any',
    name: 'Any amount, two ways',
    pool: WIDE_POOL,
    batches: 0,
    buckets: 1,
    moreSameWay: false,
  },
  // Three pots to a line two or three batches deep (8 or 12 drops), level 3's rules with no stray.
  {
    level: 5,
    kind: 'line',
    name: 'Three pots: keep three counts in step to the line',
    pool: TRIPLE_POOL,
    batches: 0,
    buckets: BUCKETS_PER_ROUND,
    moreSameWay: true,
  },
  // Two cases of four lidded jars (jars.ts); no bucket.
  {
    level: 6,
    kind: 'jars',
    name: 'Which jars match: compare ratios from their labels',
    pool: WIDE_POOL,
    batches: 0,
    buckets: 2,
    moreSameWay: false,
  },
  // Grown-ups: a bucket arrives poured wrong; add the fewest drops (nothing comes out) to reach the sample's colour.
  {
    level: 9,
    kind: 'rescue',
    name: 'Rescue the bucket: the fewest drops to fix a wrong mix',
    pool: [...WIDE_POOL, [2, 5], [5, 2], [3, 4], [4, 3], [3, 5], [5, 3]],
    batches: 0,
    buckets: 3,
    moreSameWay: false,
  },
];

export const LEVELS: BandLevels = { school: { min: 1, max: 6 }, grownup: { min: 9, max: 9 } };
/** Level 9's bucket holds more: its matches run to 24 drops. */
export const RESCUE_CAP = 24;
/** The bucket's cap for a plan. */
export const capFor = (plan: Plan) => (plan.kind === 'rescue' ? RESCUE_CAP : CAP);

export function planFor(level: number): Plan {
  return PLANS.find((p) => p.level === level) ?? PLANS[0];
}

export const total = (s: Sample) => s.counts.reduce((a, b) => a + b, 0);
/** The sample's row of drops: each pot's share, in recipe order. */
export const rowOf = (s: Sample): Pot[] => s.pots.flatMap((pot, i) => Array<Pot>(s.counts[i]).fill(pot));
const uses = (s: Sample, pot: Pot) => s.pots.includes(pot);
/** The most whole copies of the sample the bucket's cap holds. */
export const maxMultiple = (s: Sample) => Math.floor(CAP / total(s));
/**
 * The bucket's size in copies of the sample's row: levels 1–2 the plan's; level 3's line is three batches for totals 3–4 and two
 * for total 5 (9, 12 or 10 drops); level 4 has no line (Infinity: any whole multiple matches).
 */
export function batchesFor(plan: Plan, s: Sample): number {
  if (plan.kind === 'rescue') return fewestMultiple(s);
  if (plan.kind === 'line') return s.batches ?? (total(s) >= 5 ? 2 : 3);
  if (plan.kind === 'any') return Infinity;
  return plan.batches;
}
export const sizeFor = (plan: Plan, s: Sample) => batchesFor(plan, s) * total(s);
/** The pots on screen for a sample: the pair, and from level 3 the stray at its seeded place. */
export function potsFor(s: Sample): Pot[] {
  const out: Pot[] = [...s.pots];
  if (s.stray) out.splice(Math.min(2, Math.max(0, s.strayAt ?? 2)), 0, s.stray);
  return out;
}
const samePots = (a: readonly Pot[], b: readonly Pot[]) =>
  a.length === b.length && a.every((p, i) => p === b[i]);
/** Level 5's recipe for a sample, by its pots and counts (null for a pair). */
export const recipeOf = (s: Sample) =>
  RECIPES.find((r) => samePots(r.pots, s.pots) && r.counts.every((c, i) => c === s.counts[i])) ?? null;
/** The colour's name: the authored pair's, or level 5's recipe's. */
export const mixName = (s: Sample): MixName | ShelfColour =>
  recipeOf(s)?.name ?? PAIRS.find((p) => samePots(p.pair, s.pots))!.name;

export function emptyCounts(): Counts {
  return { red: 0, yellow: 0, blue: 0, white: 0 };
}

export function countsOf(drops: readonly Pot[]): Counts {
  const c = emptyCounts();
  for (const d of drops) c[d]++;
  return c;
}

/** The sample's counts as a full count vector. */
export function sampleCounts(s: Sample): Counts {
  const c = emptyCounts();
  s.pots.forEach((pot, i) => {
    c[pot] = s.counts[i];
  });
  return c;
}

// ---- rounds ----

/** One sample from the level's pool and an authored pair, avoiding `avoid`'s pair so a round's buckets differ. */
export function makeSample(level: number, rng: Rng, avoid?: Sample): Sample {
  const plan = planFor(level);
  if (plan.level === 5) {
    // Level 5: a triple (the second bucket the other one), a recipe order, then the line's depth.
    const triples = TRIPLES.filter((t) => !avoid || !samePots(t, avoid.pots));
    const pots = triples[rng.int(0, triples.length - 1)];
    const counts = plan.pool[rng.int(0, plan.pool.length - 1)];
    return { pots, counts: [...counts], batches: rng.int(2, 3) };
  }
  const pairs = PAIRS.filter((p) => !avoid || !samePots(p.pair, avoid.pots));
  const { pair } = pairs[rng.int(0, pairs.length - 1)];
  const counts = plan.pool[rng.int(0, plan.pool.length - 1)];
  if (plan.kind === 'rescue') {
    const starts = rescueStarts(counts);
    const start = starts[rng.int(0, starts.length - 1)];
    const unused = POTS.filter((p) => p !== pair[0] && p !== pair[1]);
    return {
      pots: pair,
      counts: [counts[0], counts[1]],
      start,
      stray: unused[rng.int(0, unused.length - 1)],
      strayAt: rng.int(0, 2),
    };
  }
  if (plan.level < 3) return { pots: pair, counts: [counts[0], counts[1]] };
  // Levels 3–4: one of the two pots the pair doesn't use stands beside it (cosmetic draws after the counts, so 1–2 are unchanged).
  const unused = POTS.filter((p) => p !== pair[0] && p !== pair[1]);
  return {
    pots: pair,
    counts: [counts[0], counts[1]],
    stray: unused[rng.int(0, unused.length - 1)],
    strayAt: rng.int(0, 2),
  };
}

/**
 * A round's buckets. At level 5 a requested recipe (the collection book's colour goal, RW10 slice 2) makes the first
 * bucket that recipe, its depth still seeded; the second takes the other triple as usual. Without one nothing changes.
 */
export function makeRound(level: number, rng: Rng, recipe?: ShelfColour): Sample[] {
  const plan = planFor(level);
  const asked = plan.level === 5 && recipe ? RECIPES.find((r) => r.name === recipe) : undefined;
  const out: Sample[] = asked
    ? [{ pots: asked.pots, counts: [...asked.counts], batches: rng.int(2, 3) }]
    : [];
  for (let i = out.length; i < plan.buckets; i++) out.push(makeSample(level, rng, out[i - 1]));
  return out;
}

// ---- level 9: rescue the bucket ----

/** The fewest whole copies of the sample that hold every drop already in the bucket: max over pots of ⌈start ÷ share⌉. */
export function fewestMultiple(s: Sample): number {
  const start = s.start ?? s.counts.map(() => 0);
  return Math.max(1, ...s.counts.map((c, i) => Math.ceil(start[i] / c)));
}

/**
 * Level 9's fair wrong buckets for a two-pot ratio: the fix is k copies (k ≥ 2, k copies within the cap), the poured drops are
 * not already a match, at least a whole copy is poured, the fix adds 2 to `RESCUE_ADDS` drops, and some pot is short by more than one
 * copy's share (so finishing a started row is never the answer). Listed in a fixed order, so a seed picks the same one.
 */
export const RESCUE_ADDS = 10;
export function rescueStarts(counts: readonly number[]): number[][] {
  const [a, b] = counts,
    n = a + b;
  const out: number[][] = [];
  for (let k = 2; k * n <= RESCUE_CAP; k++)
    for (let x = 1; x <= k * a; x++)
      for (let y = 1; y <= k * b; y++) {
        if (Math.max(Math.ceil(x / a), Math.ceil(y / b)) !== k) continue;
        if (x + y < n || k * n - (x + y) < 2 || k * n - (x + y) > RESCUE_ADDS) continue;
        if (x * b === y * a) continue;
        if (x >= (k - 1) * a && y >= (k - 1) * b) continue;
        out.push([x, y]);
      }
  return out;
}

/** The bucket's whole contents: what was poured before, plus her drops. */
export function rescueCounts(s: Sample, drops: readonly Pot[]): Counts {
  const c = countsOf(drops);
  s.pots.forEach((pot, i) => (c[pot] += s.start?.[i] ?? 0));
  return c;
}

/** The drops the fix adds, per pot in the sample's order. */
export const rescueAdds = (s: Sample) => s.counts.map((c, i) => fewestMultiple(s) * c - (s.start?.[i] ?? 0));

export const isShelfColour = (c: unknown): c is ShelfColour => RECIPES.some((r) => r.name === c);

// ---- colour ----

export { distance };

/** The bucket's colour: the drop-weighted mean of the pot paints in linear RGB, as a hex colour (the empty bucket is undefined). */
export function mix(counts: Counts): number | undefined {
  let n = 0;
  const acc = [0, 0, 0];
  for (const pot of POTS) {
    const k = counts[pot];
    if (k <= 0) continue;
    const ch = channels(POT_COLOR[pot]);
    for (let i = 0; i < 3; i++) acc[i] += k * toLinear(ch[i] / 255);
    n += k;
  }
  if (n === 0) return undefined;
  const out = acc.map((v) => Math.round(Math.min(1, Math.max(0, toSrgb(v / n))) * 255));
  return (out[0] << 16) | (out[1] << 8) | out[2];
}

// ---- the drop rows ----

export interface Place {
  pot: Pot;
  filled: boolean;
}
export interface Rows {
  /** Rows of places in the sample's order: every complete batch, then a partial row when any of its places is filled. */
  rows: Place[][];
  complete: number;
  /** Drops outside any row: beyond the last allowed batch, beyond a row's share of a pot, or of a pot the sample does not use. */
  loose: Pot[];
}

/** Complete batches: the smallest whole number of the sample's row that every pot covers. */
export function completeBatches(s: Sample, counts: Counts): number {
  return Math.min(...s.pots.map((pot, i) => Math.floor(counts[pot] / s.counts[i])));
}

/**
 * The bucket's picture as a pure function of the counts. `limit` is the bucket's size in batches (levels 1–3); drops beyond it
 * are loose. A bucket is in ratio exactly when there is no unfilled place and no loose drop.
 */
export function rows(s: Sample, counts: Counts, limit = Infinity): Rows {
  const k = Math.min(completeBatches(s, counts), limit);
  const out: Place[][] = [];
  const row = (): Place[] => rowOf(s).map((pot) => ({ pot, filled: true }));
  for (let i = 0; i < k; i++) out.push(row());
  const loose: Pot[] = [];
  const partial: Place[] = [];
  let any = false;
  if (k < limit) {
    for (let i = 0; i < s.pots.length; i++) {
      const pot = s.pots[i],
        share = s.counts[i];
      const have = Math.min(share, counts[pot] - k * share);
      for (let j = 0; j < share; j++) partial.push({ pot, filled: j < have });
      if (have > 0) any = true;
      for (let j = (k + 1) * share; j < counts[pot]; j++) loose.push(pot);
    }
  } else {
    s.pots.forEach((pot, i) => {
      for (let j = k * s.counts[i]; j < counts[pot]; j++) loose.push(pot);
    });
  }
  if (any) out.push(partial);
  for (const pot of POTS) if (!uses(s, pot)) for (let j = 0; j < counts[pot]; j++) loose.push(pot);
  return { rows: out, complete: k, loose };
}

/** Whether the last drop poured sits loose (then Undo fixes it; a buried loose drop needs Tip out). */
export function lastIsLoose(s: Sample, drops: readonly Pot[], limit = Infinity): boolean {
  const last = drops[drops.length - 1];
  if (!last) return false;
  const counts = countsOf(drops);
  if (!uses(s, last)) return true;
  const i = s.pots.indexOf(last);
  const k = Math.min(completeBatches(s, counts), limit);
  const allowed = Math.min(k + 1, limit) * s.counts[i];
  return counts[last] > allowed;
}

// ---- the bucket's picture and the ratio table ----

export interface Drawn {
  pot: Pot;
  filled: boolean;
  loose: boolean;
  x: number;
  y: number;
}
export interface Picture {
  drops: Drawn[];
  /** Level 3's fill line, in the bucket's coordinates (the top of the line's rows); null without a line. */
  line: number | null;
}

/** Loose drops wrap in rows of six. */
const LOOSE_ROW = 6;

/**
 * Where every drop and empty place sits inside the bucket, as a pure function of the counts. Levels 1–2 pre-draw every place of
 * the bucket's rows, top down, with loose drops below. Level 3 stacks rows from the bottom up to the fill line, drawing a row's
 * places when its first drop arrives, with loose drops above the line. Level 4 draws started rows top down, loose drops after;
 * it reserves room for the most copies the cap holds so rows don't jump as they are added.
 */
export function picture(plan: Plan, s: Sample, counts: Counts): Picture {
  const n = total(s);
  const template = rowOf(s);
  const limit = batchesFor(plan, s);
  const r = rows(s, counts, limit);
  const looseRows = Math.ceil(r.loose.length / LOOSE_ROW);
  const out: Drawn[] = [];
  const place = (row: number, rowCount: number) => (pot: Pot, j: number, filled: boolean) => {
    const at = dropAt(row, j, n, rowCount);
    out.push({ pot, filled, loose: false, x: at.x, y: at.y });
  };
  const loose = (first: number, rowCount: number) =>
    r.loose.forEach((pot, j) => {
      const row = Math.floor(j / LOOSE_ROW),
        inRow = Math.min(LOOSE_ROW, r.loose.length - row * LOOSE_ROW);
      const at = dropAt(first + row, j - row * LOOSE_ROW, inRow, rowCount);
      out.push({ pot, filled: true, loose: true, x: at.x, y: at.y });
    });
  if (plan.kind === 'copy' || plan.kind === 'double') {
    const rowCount = limit + looseRows;
    for (let i = 0; i < limit; i++)
      template.forEach((pot, j) => place(i, rowCount)(pot, j, r.rows[i]?.[j].filled ?? false));
    loose(limit, rowCount);
    return { drops: out, line: null };
  }
  if (plan.kind === 'line') {
    const rowCount = looseRows + limit;
    r.rows.forEach((row, i) =>
      row.forEach((p, j) => place(looseRows + limit - 1 - i, rowCount)(p.pot, j, p.filled)),
    );
    loose(0, rowCount);
    return { drops: out, line: dropAt(looseRows, 0, n, rowCount).y - (DROP + DROP_GAP) / 2 };
  }
  const rowCount = Math.max(maxMultiple(s), r.rows.length + looseRows);
  r.rows.forEach((row, i) => row.forEach((p, j) => place(i, rowCount)(p.pot, j, p.filled)));
  loose(r.rows.length, rowCount);
  return { drops: out, line: null };
}

export interface Table {
  /** One column per copy of the sample: level 3 up to the line, level 4 as many as the cap holds. */
  columns: number;
  /** Columns filled: one per complete batch (a loose drop never fills one). */
  filled: number;
  /** Each column's counts, one per pot in the sample's order (`k × sample`). */
  values: (readonly number[])[];
}

/** The ratio table (levels 3–4): the ratio made into numbers, a column per complete batch; Undo that breaks a batch empties it. */
export function ratioTable(plan: Plan, s: Sample, counts: Counts): Table {
  const columns = plan.kind === 'any' ? maxMultiple(s) : batchesFor(plan, s);
  const values = Array.from({ length: columns }, (_, i) => s.counts.map((c) => (i + 1) * c));
  return { columns, filled: Math.min(columns, completeBatches(s, counts)), values };
}

// ---- check ----

export type Verdict =
  | { kind: 'match' }
  | { kind: 'fewer' }
  | { kind: 'moreSameWay' }
  | { kind: 'sameWay' }
  | { kind: 'wrong'; pot: Pot; direction: 'too-many' | 'short' | 'stray' };

/** The whole multiple `k` with `counts === k × sample`, or null. */
export function multipleOf(s: Sample, counts: Counts): number | null {
  for (const pot of POTS) if (!uses(s, pot) && counts[pot] > 0) return null;
  if (s.pots.every((pot) => counts[pot] === 0)) return null;
  if (s.pots.some((pot, i) => counts[pot] % s.counts[i] !== 0)) return null;
  const k = counts[s.pots[0]] / s.counts[0];
  return s.pots.every((pot, i) => counts[pot] / s.counts[i] === k) ? k : null;
}

/**
 * Level 4's nearest target for a wrong bucket: the whole multiple in 1..maxMultiple, other than `done`, whose counts are
 * nearest the bucket's by the summed difference over the sample's pots (ties to the smaller multiple).
 */
export function nearestMultiple(s: Sample, counts: Counts, done: number | null = null): number {
  let best = 0,
    gap = Infinity;
  for (let k = 1; k <= maxMultiple(s); k++) {
    if (k === done) continue;
    const d = s.pots.reduce((sum, pot, i) => sum + Math.abs(counts[pot] - k * s.counts[i]), 0);
    if (d < gap) {
      best = k;
      gap = d;
    }
  }
  return best;
}

/** The one commit. Only a `wrong` verdict counts a miss. `done` is level 4's first way (its multiple), null before it. */
export function check(plan: Plan, s: Sample, counts: Counts, done: number | null = null): Verdict {
  const k = multipleOf(s, counts);
  if (plan.kind === 'rescue') {
    // `counts` is the whole bucket (rescueCounts). A bigger whole multiple is the colour, but it wastes paint: a miss.
    if (k !== null && k === fewestMultiple(s)) return { kind: 'match' };
    if (k !== null && k > fewestMultiple(s)) return { kind: 'fewer' };
  } else if (plan.kind === 'any') {
    if (k !== null) return k === done ? { kind: 'sameWay' } : { kind: 'match' };
  } else {
    const n = batchesFor(plan, s);
    if (k !== null && k === n) return { kind: 'match' };
    if (k !== null && k < n && plan.moreSameWay) return { kind: 'moreSameWay' };
  }
  for (const pot of POTS)
    if (!uses(s, pot) && counts[pot] > 0) return { kind: 'wrong', pot, direction: 'stray' };
  if (s.pots.every((pot) => counts[pot] === 0)) return { kind: 'wrong', pot: s.pots[0], direction: 'short' };
  const target = sampleCounts(s);
  const times = plan.kind === 'any' ? nearestMultiple(s, counts, done) : batchesFor(plan, s);
  // The farthest pot, ties to the earliest in the recipe.
  let worst: Pot = s.pots[0],
    gap = 0;
  for (const pot of s.pots) {
    const d = Math.abs(counts[pot] - times * target[pot]);
    if (d > gap) {
      worst = pot;
      gap = d;
    }
  }
  return {
    kind: 'wrong',
    pot: worst,
    direction: counts[worst] > times * target[worst] ? 'too-many' : 'short',
  };
}

// ---- help ----

export type Glow = { at: 'pot'; pot: Pot } | { at: 'undo' } | { at: 'tip' } | { at: 'check' };

/**
 * Level 4's aim for the glow: the smallest unused whole multiple that keeps her complete rows and started row (so the glow builds
 * on her drops), else the smallest unused one under the cap (then her extra rows are loose and come out).
 */
export function aimFor(s: Sample, counts: Counts, done: number | null = null): number {
  const c = completeBatches(s, counts);
  const started = s.pots.some((p, i) => counts[p] > c * s.counts[i]);
  for (let k = Math.max(1, c + (started ? 1 : 0)); k <= maxMultiple(s); k++) if (k !== done) return k;
  for (let k = 1; k <= maxMultiple(s); k++) if (k !== done) return k;
  return 1;
}

/** The rows limit the glow works to: the bucket's line, or at level 4 the aimed multiple. */
export function limitFor(plan: Plan, s: Sample, counts: Counts, done: number | null = null): number {
  return plan.kind === 'any' ? aimFor(s, counts, done) : batchesFor(plan, s);
}

/**
 * The next useful control: Check when the counts match; Undo when the last drop is loose; Tip out when a loose drop is buried;
 * otherwise the pot of the first missing place. Following it from any state reaches `match` (a test walks every state).
 */
export function glowFor(plan: Plan, s: Sample, drops: readonly Pot[], done: number | null = null): Glow {
  if (plan.kind === 'rescue') return rescueGlow(plan, s, drops);
  const counts = countsOf(drops);
  if (check(plan, s, counts, done).kind === 'match') return { at: 'check' };
  const limit = limitFor(plan, s, counts, done);
  const r = rows(s, counts, limit);
  if (r.loose.length > 0) return lastIsLoose(s, drops, limit) ? { at: 'undo' } : { at: 'tip' };
  for (const row of r.rows) for (const place of row) if (!place.filled) return { at: 'pot', pot: place.pot };
  // Every drawn row is full but the bucket is short of its size: the next row starts with the first pot.
  return { at: 'pot', pot: s.pots[0] };
}

/** Level 9: Check at the match; Undo while any pot is past the fix (only her drops can be); else the first pot still short. */
function rescueGlow(plan: Plan, s: Sample, drops: readonly Pot[]): Glow {
  const counts = rescueCounts(s, drops);
  if (check(plan, s, counts).kind === 'match') return { at: 'check' };
  const k = fewestMultiple(s);
  const want = (pot: Pot) => (uses(s, pot) ? k * s.counts[s.pots.indexOf(pot)] : 0);
  if (POTS.some((pot) => counts[pot] > want(pot))) return { at: 'undo' };
  return { at: 'pot', pot: s.pots.find((pot) => counts[pot] < want(pot))! };
}

/** Apply one glow step to the drops (what a finger following the glow does). */
export function follow(glow: Glow, drops: readonly Pot[]): Pot[] {
  if (glow.at === 'pot') return [...drops, glow.pot];
  if (glow.at === 'undo') return drops.slice(0, -1);
  if (glow.at === 'tip') return [];
  return drops.slice();
}

/** The most glow steps from any bucket to a match: every drop out one Undo at a time, a full bucket poured back, then Check. */
export const SOLVE_STEPS = 2 * RESCUE_CAP + 1;

/** The taps from this state to a match, following the glow: the ghost pour's list (at most `SOLVE_STEPS`). */
export function solveFrom(plan: Plan, s: Sample, drops: readonly Pot[], done: number | null = null): Glow[] {
  const steps: Glow[] = [];
  let state = drops.slice();
  for (let i = 0; i < SOLVE_STEPS; i++) {
    const g = glowFor(plan, s, state, done);
    steps.push(g);
    if (g.at === 'check') return steps;
    state = follow(g, state);
  }
  throw new Error('Paint Mixer: the glow did not reach a match');
}

// ---- layout (logical units; the pet keeps the bottom-left corner, the shell the top corners) ----

export interface Pt {
  x: number;
  y: number;
}
export interface Box extends Pt {
  w: number;
  h: number;
}
export const POT_W = 120,
  POT_H = 130,
  BUCKET = 320,
  BUTTON_W = 130,
  BUTTON_H = 110,
  JAR_W = 150,
  JAR_H = 190,
  DROP = 30,
  DROP_GAP = 12;
/** The ratio table: a label column of pot marks, then up to four 40-unit columns; a header row and a row per pot. */
export const TABLE_LABEL = 36,
  TABLE_CELL = 40,
  TABLE_ROW = 36,
  TABLE_W = TABLE_LABEL + 4 * TABLE_CELL;
/** The table's height for a sample of `pots` pots (two, or three at level 5). */
export const tableH = (pots = 2) => (1 + pots) * TABLE_ROW;

export interface Layout {
  portrait: boolean;
  jar: Box;
  /** The centre of the sample's row of drops. */
  recipe: Pt;
  /** The ratio table (levels 3–4; a picture, not an input). */
  table: Box;
  bucket: Box;
  undo: Box;
  tip: Box;
  check: Box;
  pots: Box[];
}

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/**
 * `potCount` is the pots on screen; `tablePots` the sample's (its table rows). A three-pot table is a row taller: in landscape
 * the jar column rises by that row (clear of the pet), in portrait the bucket and buttons drop by it; nothing shrinks.
 */
export function layout(view: { w: number; h: number }, potCount: number, tablePots = 2): Layout {
  const { w, h } = view;
  const portrait = h > w;
  const TABLE_H = tableH(tablePots);
  const extra = (tablePots - 2) * TABLE_ROW;
  const cx = w / 2;
  const potY = h - 20 - POT_H / 2;
  const pots: Box[] = [];
  for (let i = 0; i < potCount; i++)
    pots.push(box(w - 90 - POT_W / 2 - i * (POT_W + 24), potY, POT_W, POT_H));
  if (!portrait) {
    const by = Math.min(h / 2 - 60, 340);
    const bx = cx - 40;
    const col = bx + BUCKET / 2 + 30 + BUTTON_W / 2;
    return {
      portrait,
      jar: box(215, 230 - extra, JAR_W, JAR_H),
      recipe: { x: 205, y: 230 - extra + JAR_H / 2 + 40 },
      table: box(205, 230 - extra + JAR_H / 2 + 40 + 30 + TABLE_H / 2, TABLE_W, TABLE_H),
      bucket: box(bx, by, BUCKET, BUCKET),
      undo: box(col, by - BUTTON_H - 12, BUTTON_W, BUTTON_H),
      tip: box(col, by, BUTTON_W, BUTTON_H),
      check: box(col, by + BUTTON_H + 12, BUTTON_W, BUTTON_H),
      pots,
    };
  }
  const jarY = 180;
  const by = jarY + JAR_H / 2 + 60 + BUCKET / 2 + extra;
  const row = by + BUCKET / 2 + 24 + BUTTON_H / 2;
  const step = BUTTON_W + 16;
  return {
    portrait,
    jar: box(cx - 120, jarY, JAR_W, JAR_H),
    recipe: { x: cx + 118, y: jarY - 10 },
    table: box(cx + 118, jarY + 20 + TABLE_H / 2, TABLE_W, TABLE_H),
    bucket: box(cx, by, BUCKET, BUCKET),
    undo: box(cx - step, row, BUTTON_W, BUTTON_H),
    tip: box(cx, row, BUTTON_W, BUTTON_H),
    check: box(cx + step, row, BUTTON_W, BUTTON_H),
    pots,
  };
}

/** Centres for the drops inside the bucket: row `r`, place `i` of `n`, in the bucket's own coordinates. */
export function dropAt(r: number, i: number, n: number, rowCount: number): Pt {
  const pitch = DROP + DROP_GAP;
  const x = (i - (n - 1) / 2) * pitch;
  const y = 20 + (r - (rowCount - 1) / 2) * pitch;
  return { x, y };
}

/** A sticker's sample, from its seed: one of the four authored colours and a 1:2 or 2:1 row. */
export function stickerSample(seed: number): Sample {
  const n = Math.abs(Math.floor(seed));
  const { pair } = PAIRS[n % PAIRS.length];
  return { pots: pair, counts: n % 2 === 0 ? [1, 2] : [2, 1] };
}
