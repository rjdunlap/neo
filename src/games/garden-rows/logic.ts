import type { Rng } from '../../engine/random';
import { spread } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * A flower bed is a grid, square except One row's single row; each cell holds a flower (0 to kinds - 1) or nothing yet
 * (null). The numbers are the bed's own flowers: the puzzle's `kinds` says which of the five each one is drawn and named as.
 */
export type Bed = (number | null)[][];

/**
 * `rows`: each row needs one of every flower. `both`: each column does too. `boxes`: and each hedge box (a 2 by 2 on a 4 by 4
 * bed). `pairs`: two kinds of flower, and every row and column holds half of each (two of each on a 4 by 4 bed).
 */
export type Rule = 'rows' | 'both' | 'boxes' | 'pairs';

export interface RowsPlan {
  /** For grown-ups. */
  name: string;
  /** Columns, and rows too unless `rows` says otherwise; also the kinds of flower unless `kinds` says otherwise. */
  size: number;
  /** Kinds of flower (seed packets) when fewer than `size`: 2 for Two-flower beds. */
  kinds?: number;
  /** One row: a bed of a single row (rows-only), with one empty spot that moves from bed to bed. */
  rows?: number;
  rule: Rule;
  /** Empty spots in a fresh bed. A rows-only bed has one in each row, so this is `size`. */
  blanks: number;
  /** Beds in one round. */
  beds: number;
  /** Mend the bed: every spot starts planted and hers to lift, with two flowers in one row swapped; `blanks` is 0. */
  mend?: boolean;
  bee?: boolean;
}

/** The ladder: one missing flower per row, then columns too, then bigger beds with fewer flowers to start. */
export const PLANS: RowsPlan[] = [
  { name: 'Plant the missing flower in each row of a 3 by 3 bed', size: 3, rule: 'rows', blanks: 3, beds: 2 },
  {
    name: 'Rows and columns: no flower repeats in a row or a column (3 by 3)',
    size: 3,
    rule: 'both',
    blanks: 4,
    beds: 2,
  },
  { name: 'A 4 by 4 bed with a few flowers missing', size: 4, rule: 'both', blanks: 6, beds: 2 },
  { name: 'A 4 by 4 bed with more flowers to work out', size: 4, rule: 'both', blanks: 9, beds: 2 },
  {
    name: 'A 4 by 4 bed with only a few flowers planted to start',
    size: 4,
    rule: 'both',
    blanks: 11,
    beds: 1,
  },
  {
    name: 'A 5 by 5 bed: rows and columns, five kinds of flower',
    size: 5,
    rule: 'both',
    blanks: 14,
    beds: 1,
  },
  {
    name: 'Mend the bed: two flowers in one row swapped places; find them and swap them back (4 by 4)',
    size: 4,
    rule: 'both',
    blanks: 0,
    beds: 2,
    mend: true,
  },
  {
    name: 'Hedge boxes: no flower repeats in a row, a column or a 2 by 2 hedge box (4 by 4)',
    size: 4,
    rule: 'boxes',
    blanks: 6,
    beds: 2,
  },
  {
    name: 'Hedge boxes with fewer flowers to start (4 by 4, ten spots empty)',
    size: 4,
    rule: 'boxes',
    blanks: 10,
    beds: 1,
  },
  {
    name: 'One row of three flowers: plant the missing one (three rows in turn)',
    size: 3,
    rows: 1,
    rule: 'rows',
    blanks: 1,
    beds: 3,
  },
  {
    name: 'The bee counts tall flowers: plant three heights to match each gate’s view',
    size: 3,
    rule: 'both',
    blanks: 8,
    beds: 1,
    bee: true,
  },
  {
    name: 'Two-flower beds: two of each flower in every row and column (4 by 4)',
    size: 4,
    kinds: 2,
    rule: 'pairs',
    blanks: 8,
    beds: 2,
  },
  {
    name: 'Four tall flowers: plant four heights to match each gate’s view (4 by 4)',
    size: 4,
    rule: 'both',
    blanks: 16,
    beds: 1,
    bee: true,
  },
];

export const LEVELS: BandLevels = {
  // One row (10) opens preschool, then the 3 by 3 rows-only bed.
  preschool: { min: 1, max: 10, order: [10, 1] },
  prek: { min: 1, max: 3 },
  // Two-flower beds (12) comes after the bee, so the steps she has already reached stay as they are; the 4 by 4 bee (13) tops it.
  school: { min: 3, max: 13, order: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13] },
};

/** How many rows the plan's beds have. */
export const rowsOf = (plan: RowsPlan) => plan.rows ?? plan.size;

/** How many kinds of flower (seed packets) the plan's beds use. */
export const kindsOf = (plan: RowsPlan) => plan.kinds ?? plan.size;

/** How many of one flower a line may hold under `pairs`: half the line. */
const half = (bed: Bed, by: 'row' | 'column') => (by === 'row' ? bed[0].length : bed.length) / 2;

export const planFor = (level: number): RowsPlan => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** Spoken names of the flowers, in the order the palette shows them. Every name takes "a". */
export const FLOWER_NAMES = ['daisy', 'tulip', 'rose', 'bluebell', 'sunflower'] as const;

/** The same flowers, more than one: Two-flower beds counts them ("two daisies"). */
export const FLOWER_PLURALS = ['daisies', 'tulips', 'roses', 'bluebells', 'sunflowers'] as const;

/** The side of a hedge box: 2 on a 4 by 4 bed. */
export const boxSide = (size: number) => Math.round(Math.sqrt(size));

/** Whether (r1, c1) and (r2, c2) share a hedge box. */
export const sameBox = (size: number, r1: number, c1: number, r2: number, c2: number) => {
  const b = boxSide(size);
  return Math.floor(r1 / b) === Math.floor(r2 / b) && Math.floor(c1 / b) === Math.floor(c2 / b);
};

/** Every spot in the hedge box around (r, c), (r, c) itself included. */
export function boxSpots(size: number, r: number, c: number): { r: number; c: number }[] {
  const b = boxSide(size);
  const r0 = r - (r % b);
  const c0 = c - (c % b);
  return Array.from({ length: b * b }, (_, i) => ({ r: r0 + Math.floor(i / b), c: c0 + (i % b) }));
}

export const emptyBed = (size: number, rows = size): Bed =>
  Array.from({ length: rows }, () => Array<number | null>(size).fill(null));
export const copyBed = (bed: Bed): Bed => bed.map((row) => [...row]);

/** Which flowers can still go in a spot without repeating one already in its row (or column, or hedge box). */
export function candidates(bed: Bed, rule: Rule, r: number, c: number): number[] {
  const n = bed[r].length;
  if (rule === 'pairs') {
    const count = (f: number, cells: (number | null)[]) => cells.filter((v) => v === f).length;
    const row = bed[r].filter((_, i) => i !== c);
    const col = bed.filter((_, i) => i !== r).map((line) => line[c]);
    return [0, 1].filter((f) => count(f, row) < half(bed, 'row') && count(f, col) < half(bed, 'column'));
  }
  const used = new Set<number>();
  for (let i = 0; i < n; i++) if (i !== c && bed[r][i] !== null) used.add(bed[r][i]!);
  if (rule !== 'rows')
    for (let i = 0; i < bed.length; i++) if (i !== r && bed[i][c] !== null) used.add(bed[i][c]!);
  if (rule === 'boxes')
    for (const s of boxSpots(n, r, c))
      if ((s.r !== r || s.c !== c) && bed[s.r][s.c] !== null) used.add(bed[s.r][s.c]!);
  return Array.from({ length: n }, (_, f) => f).filter((f) => !used.has(f));
}

export interface Clash {
  by: 'row' | 'column' | 'box';
  r: number;
  c: number;
  /** Two-flower beds: the second flower of the pair already in the line, flashed with the first. */
  also?: { r: number; c: number };
}

/**
 * The flower that stops `flower` going at (r, c): the same kind already in its row or column, else (with hedges) in its
 * box. A box clash is named only when the repeat shares neither the row nor the column, so the line she hears is the new rule.
 * In Two-flower beds it is the line (row first) that already holds its share of that flower: the first two of them.
 */
export function clash(bed: Bed, rule: Rule, r: number, c: number, flower: number): Clash | null {
  const n = bed[r].length;
  if (rule === 'pairs') {
    const inRow = bed[r].flatMap((v, i) => (i !== c && v === flower ? [{ r, c: i }] : []));
    if (inRow.length >= half(bed, 'row')) return { by: 'row', ...inRow[0], also: inRow[1] };
    const inCol = bed.flatMap((line, i) => (i !== r && line[c] === flower ? [{ r: i, c }] : []));
    if (inCol.length >= half(bed, 'column')) return { by: 'column', ...inCol[0], also: inCol[1] };
    return null;
  }
  // Row and column together, nearest index first, as the square bed has always named them.
  for (let i = 0; i < Math.max(n, bed.length); i++) {
    if (i < n && i !== c && bed[r][i] === flower) return { by: 'row', r, c: i };
    if (rule !== 'rows' && i < bed.length && i !== r && bed[i][c] === flower)
      return { by: 'column', r: i, c };
  }
  if (rule === 'boxes')
    for (const s of boxSpots(n, r, c))
      if (s.r !== r && s.c !== c && bed[s.r][s.c] === flower) return { by: 'box', ...s };
  return null;
}

/** Empty spots where no flower fits any more: the bed cannot be finished without taking something out. */
export function deadEnds(bed: Bed, rule: Rule): { r: number; c: number }[] {
  const out: { r: number; c: number }[] = [];
  bed.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v === null && candidates(bed, rule, r, c).length === 0) out.push({ r, c });
    }),
  );
  return out;
}

export const isFull = (bed: Bed) => bed.every((row) => row.every((v) => v !== null));

/** A full bed with no repeat in any row (or column). */
export function isSolved(bed: Bed, rule: Rule): boolean {
  if (!isFull(bed)) return false;
  return bed.every((row, r) => row.every((v, c) => clash(bed, rule, r, c, v!) === null));
}

/** How many ways the bed can be finished, counting no further than `limit`. */
export function countSolutions(bed: Bed, rule: Rule, limit = 2): number {
  const work = copyBed(bed);
  let found = 0;
  const go = () => {
    if (found >= limit) return;
    // Work on the emptiest-choice spot first, which keeps this quick on 5 by 5.
    let best: { r: number; c: number; options: number[] } | null = null;
    for (let r = 0; r < work.length; r++)
      for (let c = 0; c < work[r].length; c++) {
        if (work[r][c] !== null) continue;
        const options = candidates(work, rule, r, c);
        if (!best || options.length < best.options.length) best = { r, c, options };
      }
    if (!best) return void found++;
    for (const f of best.options) {
      work[best.r][best.c] = f;
      go();
      work[best.r][best.c] = null;
      if (found >= limit) return;
    }
  };
  go();
  return found;
}

/** The finished bed for a puzzle with exactly one solution. */
export function solve(bed: Bed, rule: Rule): Bed | null {
  const work = copyBed(bed);
  const go = (): boolean => {
    let best: { r: number; c: number; options: number[] } | null = null;
    for (let r = 0; r < work.length; r++)
      for (let c = 0; c < work[r].length; c++) {
        if (work[r][c] !== null) continue;
        const options = candidates(work, rule, r, c);
        if (!best || options.length < best.options.length) best = { r, c, options };
      }
    if (!best) return true;
    for (const f of best.options) {
      work[best.r][best.c] = f;
      if (go()) return true;
      work[best.r][best.c] = null;
    }
    return false;
  };
  return go() ? work : null;
}

/**
 * A random full bed with every flower once in each row and column: a shuffled cyclic square. With hedges the rows are
 * shifted by 0, b, 1, b + 1 … (0, 2, 1, 3 on a 4 by 4), which also fills every box, then shuffled only in ways that keep the
 * boxes: bands of rows, rows inside a band, stacks of columns, columns inside a stack, and the flowers themselves.
 */
export function fullBed(size: number, rule: Rule, rng: Rng, height = size): Bed {
  if (rule === 'pairs') {
    const beds = balancedBeds(size);
    return copyBed(beds[rng.int(0, beds.length - 1)]);
  }
  if (rule === 'rows')
    return Array.from({ length: height }, () => rng.shuffle(Array.from({ length: size }, (_, f) => f)));
  if (rule === 'boxes') {
    const b = boxSide(size);
    const order = () =>
      rng
        .shuffle(Array.from({ length: b }, (_, i) => i))
        .flatMap((band) => rng.shuffle(Array.from({ length: b }, (_, i) => band * b + i)));
    const rows = order();
    const cols = order();
    const kinds = rng.shuffle(Array.from({ length: size }, (_, i) => i));
    const shift = (r: number) => (r % b) * b + Math.floor(r / b);
    return rows.map((r) => cols.map((c) => kinds[(shift(r) + c) % size]));
  }
  const rows = rng.shuffle(Array.from({ length: size }, (_, i) => i));
  const cols = rng.shuffle(Array.from({ length: size }, (_, i) => i));
  const kinds = rng.shuffle(Array.from({ length: size }, (_, i) => i));
  return rows.map((r) => cols.map((c) => kinds[(r + c) % size]));
}

const balanced = new Map<number, Bed[]>();

/** Every full two-flower bed of `size` with half of each flower in every row and column: 90 on a 4 by 4 bed. */
export function balancedBeds(size: number): Bed[] {
  const known = balanced.get(size);
  if (known) return known;
  const rows: number[][] = [];
  for (let mask = 0; mask < 1 << size; mask++) {
    const row = Array.from({ length: size }, (_, i) => (mask >> i) & 1);
    if (row.filter((v) => v === 1).length === size / 2) rows.push(row);
  }
  const out: Bed[] = [];
  const pick = (bed: number[][]) => {
    // Prune once a column already holds more than half of one flower.
    for (let c = 0; c < size; c++) {
      const ones = bed.filter((row) => row[c] === 1).length;
      if (ones > size / 2 || bed.length - ones > size / 2) return;
    }
    if (bed.length === size) return void out.push(bed.map((row) => [...row]));
    for (const row of rows) pick([...bed, row]);
  };
  pick([]);
  balanced.set(size, out);
  return out;
}

export interface Puzzle {
  /** What the bed shows to start: planted flowers and empty spots. */
  start: Bed;
  /** The one way to finish it (for Mend the bed, the bed before the swap; any bed with no repeat is accepted). */
  solution: Bed;
  /** Which of the five flowers the bed's 0 to size - 1 are, in palette order: the packets show these. */
  kinds: number[];
}

/** `count` of the five flowers, chosen by the seed and listed in palette order. */
export const chooseKinds = (count: number, rng: Rng): number[] =>
  rng
    .shuffle(Array.from({ length: FLOWER_NAMES.length }, (_, f) => f))
    .slice(0, count)
    .sort((a, b) => a - b);

/** Mend the bed: a full bed with two flowers in one row swapped, so each of their two columns holds a repeat. */
export function makeMend(plan: RowsPlan, rng: Rng): Puzzle {
  const kinds = chooseKinds(plan.size, rng);
  const solution = fullBed(plan.size, 'both', rng);
  const start = copyBed(solution);
  const r = rng.int(0, plan.size - 1);
  const [a, b] = rng.shuffle(Array.from({ length: plan.size }, (_, i) => i));
  [start[r][a], start[r][b]] = [start[r][b], start[r][a]];
  return { start, solution, kinds };
}

/**
 * A bed with exactly the plan's number of empty spots and exactly one way to finish it. A rows-only bed leaves
 * one spot in each row; a rows-and-columns bed takes flowers out in random order, keeping each removal only if
 * the bed can still be finished one way.
 */
export function makePuzzle(plan: RowsPlan, rng: Rng): Puzzle {
  if (plan.mend) return makeMend(plan, rng);
  if (plan.bee) return beePuzzle(rng.int(0, 1), plan.size);
  const kinds = chooseKinds(kindsOf(plan), rng);
  for (let attempt = 0; attempt < 60; attempt++) {
    const solution = fullBed(plan.size, plan.rule, rng, rowsOf(plan));
    const start = copyBed(solution);
    if (plan.rule === 'rows') {
      for (let r = 0; r < start.length; r++) start[r][rng.int(0, plan.size - 1)] = null;
      return { start, solution, kinds };
    }
    const spots = rng.shuffle(
      Array.from({ length: plan.size * plan.size }, (_, i) => ({
        r: Math.floor(i / plan.size),
        c: i % plan.size,
      })),
    );
    let blanks = 0;
    for (const { r, c } of spots) {
      if (blanks >= plan.blanks) break;
      const was = start[r][c];
      start[r][c] = null;
      if (countSolutions(start, plan.rule) === 1) blanks++;
      else start[r][c] = was;
    }
    if (blanks === plan.blanks) return { start, solution, kinds };
  }
  throw new Error(`could not make a bed with ${plan.blanks} empty spots for ${plan.name}`);
}

/** A round's beds. In One row the empty spot moves: each bed's gap is a different spot, in shuffled order, while there are spots to go round. */
export function makeBeds(plan: RowsPlan, rng: Rng): Puzzle[] {
  const beds = Array.from({ length: plan.beds }, () => makePuzzle(plan, rng));
  if (rowsOf(plan) !== 1) return beds;
  let gaps: number[] = [];
  return beds.map(({ solution, kinds }) => {
    if (!gaps.length) gaps = rng.shuffle(Array.from({ length: plan.size }, (_, c) => c));
    const gap = gaps.pop()!;
    return { start: [solution[0].map((v, c) => (c === gap ? null : v))], solution, kinds };
  });
}

export type Hint =
  /** A flower the child planted that is not part of the way to finish: try another here. */
  | { kind: 'fix'; r: number; c: number }
  /** An empty spot with only one flower that fits. */
  | { kind: 'plant'; r: number; c: number; flower: number };

/**
 * Where a hint should point. First a planted flower that does not belong (taking it out is the way forward);
 * otherwise the empty spot with the fewest choices, which a careful look at its row and column can decide.
 */
export function hintFor(bed: Bed, given: boolean[][], solution: Bed, rule: Rule): Hint | null {
  for (let r = 0; r < bed.length; r++)
    for (let c = 0; c < bed[r].length; c++)
      if (!given[r][c] && bed[r][c] !== null && bed[r][c] !== solution[r][c]) return { kind: 'fix', r, c };
  let best: { r: number; c: number; options: number } | null = null;
  for (let r = 0; r < bed.length; r++)
    for (let c = 0; c < bed[r].length; c++) {
      if (bed[r][c] !== null) continue;
      const options = candidates(bed, rule, r, c).length;
      if (!best || options < best.options) best = { r, c, options };
    }
  return best ? { kind: 'plant', r: best.r, c: best.c, flower: solution[best.r][best.c]! } : null;
}

/**
 * The planting a capable child does next: the empty spot with the fewest flowers that fit (a spot with one choice, if there
 * is one), planted with the flower of the one way to finish. Among equally tight spots it prefers one that takes the packet
 * already chosen, so the seeds are not swapped more than needed. Null when the bed is full.
 */
export function nextPlanting(
  bed: Bed,
  solution: Bed,
  rule: Rule,
  selected: number,
): { r: number; c: number; flower: number } | null {
  let best: { r: number; c: number; flower: number; key: number } | null = null;
  for (let r = 0; r < bed.length; r++)
    for (let c = 0; c < bed[r].length; c++) {
      if (bed[r][c] !== null) continue;
      const flower = solution[r][c]!;
      const key = candidates(bed, rule, r, c).length * 2 + (flower === selected ? 0 : 1);
      if (!best || key < best.key) best = { r, c, flower, key };
    }
  return best && { r: best.r, c: best.c, flower: best.flower };
}

/** Every planted spot that repeats a flower in its row (or column). */
export function clashing(bed: Bed, rule: Rule): { r: number; c: number }[] {
  const out: { r: number; c: number }[] = [];
  bed.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v !== null && clash(bed, rule, r, c, v)) out.push({ r, c });
    }),
  );
  return out;
}

/**
 * The bed a Mend the bed hint leads to: her bed with every repeating flower cleared, finished one way, so a repair she has
 * already begun is kept; the bed before the swap when her flowers leave no way to finish.
 */
export function mendTarget(bed: Bed, rule: Rule, solution: Bed): Bed {
  const open = copyBed(bed);
  for (const { r, c } of clashing(bed, rule)) open[r][c] = null;
  return solve(open, rule) ?? solution;
}

/** The ghost finger's next move toward `target`: lift a flower that differs from it, else plant as `nextPlanting` does. */
export function nextMove(
  bed: Bed,
  given: boolean[][],
  target: Bed,
  rule: Rule,
  selected: number,
): { lift: true; r: number; c: number } | { lift: false; r: number; c: number; flower: number } | null {
  for (let r = 0; r < bed.length; r++)
    for (let c = 0; c < bed[r].length; c++)
      if (!given[r][c] && bed[r][c] !== null && bed[r][c] !== target[r][c]) return { lift: true, r, c };
  const step = nextPlanting(bed, target, rule, selected);
  return step && { lift: false, ...step };
}

export type Spot = { r: number; c: number };
export type Side = 'top' | 'bottom' | 'left' | 'right';
export const SIDES: readonly Side[] = ['top', 'bottom', 'left', 'right'];
/** Spoken heights, shortest first; only the 4 by 4 bed (level 13) reaches the giant flower. */
export const HEIGHTS = ['short', 'medium', 'tall', 'giant'] as const;
const indices = (n: number) => Array.from({ length: n }, (_, i) => i);
const spots = (n: number) => indices(n).flatMap((r) => indices(n).map((c) => ({ r, c })));

/** Every order of the heights 0 to n − 1 along one line. */
function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  return permutations(n - 1).flatMap((rest) =>
    indices(n).map((at) => [...rest.slice(0, at), n - 1, ...rest.slice(at)]),
  );
}
const PERMUTATIONS: Record<number, number[][]> = {};
const permutationsOf = (n: number) => (PERMUTATIONS[n] ??= permutations(n));

export interface Gate {
  side: Side;
  index: number;
  goal: number;
  /** The bed's width; 3 when left out (level 11). */
  size?: number;
}

export interface BeePuzzle extends Puzzle {
  gates: Gate[];
  teachingGate: number;
}

interface BeeBoard {
  solution: number[][];
  /** A flower planted from the start; the 4 by 4 boards need none. */
  given?: Spot;
  /** Top, bottom, left and right, each counted from its own gate inward. */
  clues: number[][];
  teachingGate: number;
}

// Flower IDs run from 0 (short) to 2 (tall), and at 4 by 4 to 3 (giant).
const BOARDS_3: BeeBoard[] = [
  {
    solution: [
      [0, 1, 2],
      [1, 2, 0],
      [2, 0, 1],
    ],
    given: { r: 1, c: 0 },
    clues: [
      [3, 2, 1],
      [1, 2, 2],
      [3, 2, 1],
      [1, 2, 2],
    ],
    teachingGate: 6,
  },
  {
    solution: [
      [0, 2, 1],
      [1, 0, 2],
      [2, 1, 0],
    ],
    given: { r: 1, c: 1 },
    clues: [
      [3, 1, 2],
      [1, 2, 2],
      [2, 2, 1],
      [2, 1, 3],
    ],
    teachingGate: 0,
  },
];

/**
 * Four tall flowers (level 13, docs/definitions/garden-rows-tall-flowers-4.md): each board's sixteen clues fit one of
 * the 576 Latin squares with no flower given, and its one gate of 4 is the teaching gate (a row on A, a column on B).
 */
const BOARDS_4: BeeBoard[] = [
  {
    solution: [
      [0, 1, 2, 3],
      [2, 3, 1, 0],
      [1, 0, 3, 2],
      [3, 2, 0, 1],
    ],
    clues: [
      [3, 2, 2, 1],
      [1, 2, 2, 3],
      [4, 2, 2, 1],
      [1, 3, 2, 3],
    ],
    teachingGate: 8,
  },
  {
    solution: [
      [0, 3, 1, 2],
      [1, 2, 0, 3],
      [2, 0, 3, 1],
      [3, 1, 2, 0],
    ],
    clues: [
      [4, 1, 2, 2],
      [1, 3, 2, 3],
      [2, 3, 2, 1],
      [2, 1, 2, 3],
    ],
    teachingGate: 0,
  },
];

export function beePuzzle(board: number, size = 3): BeePuzzle {
  const { solution, given, clues, teachingGate } = (size === 4 ? BOARDS_4 : BOARDS_3)[board];
  const start = emptyBed(size);
  if (given) start[given.r][given.c] = solution[given.r][given.c];
  return {
    start,
    solution: solution.map((row) => [...row]),
    kinds: indices(size),
    gates: SIDES.flatMap((side, rank) =>
      indices(size).map((index) => ({
        side,
        index,
        goal: clues[rank][index],
        ...(size === 3 ? {} : { size }),
      })),
    ),
    teachingGate,
  };
}

export function gateLine({ side, index, size = 3 }: Gate): Spot[] {
  const far = size - 1;
  switch (side) {
    case 'top':
      return indices(size).map((r) => ({ r, c: index }));
    case 'bottom':
      return indices(size).map((r) => ({ r: far - r, c: index }));
    case 'left':
      return indices(size).map((c) => ({ r: index, c }));
    case 'right':
      return indices(size).map((c) => ({ r: index, c: far - c }));
  }
}

export function sightline(flowers: readonly (number | null)[]) {
  let tallest = -1;
  const visible = flowers.map((flower) => {
    if (flower === null || flower <= tallest) return false;
    tallest = flower;
    return true;
  });
  return { visible, count: flowers.includes(null) ? null : visible.filter(Boolean).length };
}

export function inspectGate(bed: Bed, gate: Gate) {
  const line = gateLine(gate);
  const flowers = line.map(({ r, c }) => bed[r][c]);
  return { line, flowers, ...sightline(flowers) };
}

export function checkBeeBed(bed: Bed, puzzle: BeePuzzle, rejected: Set<string>) {
  if (!isSolved(bed, 'both')) return { kind: 'incomplete' } as const;
  for (const [gate, clue] of puzzle.gates.entries()) {
    const { count } = inspectGate(bed, clue);
    if (count === null || count === clue.goal) continue;
    const key = bed.map((row) => row.join('')).join('/');
    const fresh = !rejected.has(key);
    rejected.add(key);
    return { kind: 'revise', gate, count, fresh } as const;
  }
  return { kind: 'solved' } as const;
}

type HintReason =
  | { reason: 'three' | 'four' | 'one' | 'line'; gate: number }
  | { reason: 'cross'; gate: number; otherGate: number }
  | { reason: 'missing-row' | 'missing-column'; gate: number };

export type BeeHint =
  (Spot & HintReason & { kind: 'fix' }) | (Spot & HintReason & { kind: 'plant'; flower: number });

function lineChoices(bed: Bed, puzzle: BeePuzzle, gateIndex: number, otherIndex: number, spot: Spot) {
  const gate = puzzle.gates[gateIndex];
  const line = gateLine(gate);
  const at = line.findIndex(({ r, c }) => r === spot.r && c === spot.c);
  return new Set(
    permutationsOf(line.length)
      .filter((flowers) => {
        if (sightline(flowers).count !== gate.goal) return false;
        if (sightline([...flowers].reverse()).count !== puzzle.gates[otherIndex].goal) return false;
        return line.every(({ r, c }, i) =>
          bed[r][c] === null ? !clash(bed, 'both', r, c, flowers[i]) : bed[r][c] === flowers[i],
        );
      })
      .map((flowers) => flowers[at]),
  );
}

function hintReason(bed: Bed, puzzle: BeePuzzle, spot: Spot): HintReason {
  const { r, c } = spot;
  const n = bed.length;
  const teaching = puzzle.teachingGate;
  if (gateLine(puzzle.gates[teaching]).some((p) => p.r === r && p.c === c))
    return { gate: teaching, reason: n === 4 ? 'four' : 'three' };
  const row = 2 * n + r;
  const column = c;
  const ends = [row, row + n, column, column + n];
  const one = ends.find((gate) => {
    const clue = puzzle.gates[gate];
    const [near] = gateLine(clue);
    return clue.goal === 1 && near.r === r && near.c === c;
  });
  if (one !== undefined) return { gate: one, reason: 'one' };
  if (bed[r].filter((flower) => flower !== null).length === n - 1)
    return { gate: row, reason: 'missing-row' };
  if (bed.filter((line) => line[c] !== null).length === n - 1)
    return { gate: column, reason: 'missing-column' };
  if (lineChoices(bed, puzzle, row, row + n, spot).size === 1) return { gate: row, reason: 'line' };
  if (lineChoices(bed, puzzle, column, column + n, spot).size === 1) return { gate: column, reason: 'line' };
  return { gate: row, otherGate: column, reason: 'cross' };
}

export function beeHint(bed: Bed, puzzle: BeePuzzle): BeeHint | null {
  const order = [...gateLine(puzzle.gates[puzzle.teachingGate]), ...spots(bed.length)];
  const wrong = order.find(({ r, c }) => bed[r][c] !== null && bed[r][c] !== puzzle.solution[r][c]);
  if (wrong) {
    // Ignore all misplaced flowers while explaining the deduction that will replace this one.
    const correct = bed.map((row, r) =>
      row.map((flower, c) => (flower === puzzle.solution[r][c] ? flower : null)),
    );
    return { ...wrong, ...hintReason(correct, puzzle, wrong), kind: 'fix' };
  }
  const blank = order.find(({ r, c }) => bed[r][c] === null);
  return blank
    ? {
        ...blank,
        ...hintReason(bed, puzzle, blank),
        kind: 'plant',
        flower: puzzle.solution[blank.r][blank.c]!,
      }
    : null;
}

/** Keep a shown step until its spot is acted on or the deduction no longer holds. */
export function beeHintValid(bed: Bed, puzzle: BeePuzzle, hint: BeeHint): boolean {
  const { r, c } = hint;
  const n = bed.length;
  if (hint.kind === 'fix') return bed[r][c] !== null && bed[r][c] !== puzzle.solution[r][c];
  if (bed[r][c] !== null || clash(bed, 'both', r, c, hint.flower)) return false;
  switch (hint.reason) {
    case 'three':
    case 'four':
    case 'one':
      return true;
    case 'missing-row':
      return bed[r].filter((flower) => flower !== null).length === n - 1;
    case 'missing-column':
      return bed.filter((row) => row[c] !== null).length === n - 1;
    case 'line': {
      const choices = lineChoices(bed, puzzle, hint.gate, hint.gate + n, hint);
      return choices.size === 1 && choices.has(hint.flower);
    }
    case 'cross': {
      const row = lineChoices(bed, puzzle, hint.gate, hint.gate + n, hint);
      const column = lineChoices(bed, puzzle, hint.otherGate, hint.otherGate + n, hint);
      const shared = [...row].filter((flower) => column.has(flower));
      return shared.length === 1 && shared[0] === hint.flower;
    }
  }
}

// ——— Where things sit ———

/** A bed spot's side, and a seed packet's drawn radius (its touch area reaches `PACKET_REACH` further). */
export const CELL = 100;
export const PACKET = 52;
export const PACKET_REACH = 12;

export interface GardenLayout {
  /** The bed's top-left corner; its spots are `CELL` squares from there, `rows` down and `size` across. */
  board: { x: number; y: number; w: number; h: number };
  /** The centre of each seed packet, one per kind of flower. */
  packets: { x: number; y: number }[];
}

/**
 * The bed and its seed packets for a view: the packets in a column beside the bed when there is room for one (every
 * sideways screen, and the 3- and 4-wide beds on a phone held upright), and in a line under it otherwise (the 5 by 5 bed
 * upright). Spots are always `CELL` units: the bed never shrinks.
 */
export function gardenLayout(view: { w: number; h: number }, plan: RowsPlan): GardenLayout {
  const n = kindsOf(plan);
  const w = plan.size * CELL;
  const h = rowsOf(plan) * CELL;
  if (view.w - (w + 40) >= 300) {
    const total = w + 70 + PACKET * 2 + 20;
    const x = Math.max(160, (view.w - total) / 2);
    const y = Math.max(100, (view.h - h) / 2);
    // A fixed gap, so the round packets never overlap however few flowers there are.
    const gap = PACKET * 2 + 10;
    return {
      board: { x, y, w, h },
      packets: Array.from({ length: n }, (_, i) => ({
        x: x + w + 70 + PACKET,
        y: y + h / 2 + (i - (n - 1) / 2) * gap,
      })),
    };
  }
  const total = h + PACKET * 2 + 150;
  const y = Math.max(100, (view.h - total) / 2);
  const xs = spread(n, 150, view.w - 40, PACKET * 2 + 14);
  return {
    board: { x: (view.w - w) / 2, y, w, h },
    packets: xs.map((x) => ({ x, y: y + h + 60 + PACKET })),
  };
}
