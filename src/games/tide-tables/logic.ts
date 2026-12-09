import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = { grownup: { min: 1, max: 5 } };
export const describeLevel = (level: number) =>
  level === 1
    ? 'Find a time: fit three jobs to the tide heights.'
    : level === 2
      ? 'Make room: fit the heights and the order of jobs.'
      : level === 3
        ? 'Falling tide: six times, four jobs; a shell walk on a falling tide and a picnic between two jobs.'
        : level === 4
          ? 'Two harbors: compare Gull Point and Reed Bay across the same four times.'
          : "Last week's plan: fix it for today's later tide by changing as few jobs as possible.";

/** Levels 1–2's three jobs and four rows; level 3 adds the shell walk (job 3) and six rows (docs/definitions/tide-tables-3.md). */
export const JOBS = [0, 1, 2] as const;
export const ROWS = [0, 1, 2, 3] as const;
/** The jobs: 0 rock-pool sketch, 1 toy-boat float, 2 terrace picnic, 3 shell walk (level 3). */
export type Job = number;
export type Row = number;
export type Harbor = 0 | 1;
export const HARBORS: readonly Harbor[] = [0, 1];
export const HARBOR_NAMES = ['Gull Point', 'Reed Bay'] as const;
export type Draft = readonly (Row | null)[];
export type Schedule = readonly Row[];
export const EMPTY: Draft = [null, null, null];
export const SHELLS = 3;

const HOURS = [
  ['07:00', '11:00', '15:00', '19:00'],
  ['07:30', '11:30', '15:30', '19:30'],
  ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00'],
  ['07:30', '09:30', '11:30', '13:30', '15:30', '17:30'],
] as const;

export interface Board {
  readonly times: readonly string[];
  readonly heights: readonly number[];
  /** Level 4's two harbors ([Gull Point, Reed Bay]), sharing `times`. */
  readonly harbors?: readonly [readonly number[], readonly number[]];
  readonly sketchMax: number;
  /** The picnic's order rule; `between` (level 3) is after the toy boat and before the shell walk. */
  readonly order: 'any' | 'before' | 'after' | 'between';
  /** Level 5: last week's heights at the same times and the plan that fitted them; `heights` is today's tide. */
  readonly lastWeek?: { readonly heights: readonly number[]; readonly plan: Schedule };
}

/** The heights for `harbor` (0 = Gull Point, 1 = Reed Bay on level 4; single table on levels 1–3). */
export const heightsOf = (board: Board, harbor: Harbor = 0): readonly number[] =>
  board.harbors ? board.harbors[harbor] : board.heights;

/** The board's jobs and rows, in order. */
export const jobsOf = (board: Board): Job[] => (board.order === 'between' ? [0, 1, 2, SHELLS] : [...JOBS]);
export const rowsOf = (board: Board): Row[] => board.heights.map((_, i) => i);
export const emptyFor = (board: Board): Draft => jobsOf(board).map(() => null);
/** A row on a falling tide: lower than the row before it. The first row has no earlier height. */
export const falling = (board: Board, row: Row) => row > 0 && board.heights[row] < board.heights[row - 1];

// Heights are in tenths of a metre, so comparisons at a boundary are exact.
export const BOAT_MIN = 30;
export const metres = (tenths: number) => (tenths / 10).toFixed(1);

export const BOARDS: readonly (readonly Board[])[] = [
  [
    { times: HOURS[0], heights: [10, 30, 20, 40], sketchMax: 20, order: 'any' },
    { times: HOURS[1], heights: [32, 12, 30, 20], sketchMax: 20, order: 'any' },
  ],
  [
    { times: HOURS[0], heights: [20, 40, 10, 30], sketchMax: 10, order: 'before' },
    { times: HOURS[1], heights: [10, 30, 20, 40], sketchMax: 10, order: 'after' },
  ],
  [
    { times: HOURS[2], heights: [18, 34, 40, 26, 12, 22], sketchMax: 15, order: 'between' },
    { times: HOURS[3], heights: [12, 24, 38, 30, 16, 26], sketchMax: 15, order: 'between' },
    { times: HOURS[2], heights: [36, 28, 14, 20, 32, 24], sketchMax: 15, order: 'between' },
  ],
  [
    {
      times: HOURS[0],
      heights: [8, 34, 42, 20],
      harbors: [
        [8, 34, 42, 20],
        [20, 6, 24, 36],
      ],
      sketchMax: 10,
      order: 'before',
    },
    {
      times: HOURS[1],
      heights: [14, 22, 34, 18],
      harbors: [
        [14, 22, 34, 18],
        [10, 26, 28, 34],
      ],
      sketchMax: 15,
      order: 'after',
    },
  ],
  // Level 5 (docs/definitions/tide-tables-5.md): today's tide comes 7 × 50 minutes later than last week's.
  [
    {
      times: HOURS[0],
      heights: [30, 20, 10, 30],
      lastWeek: { heights: [10, 18, 32, 12], plan: [3, 2, 0] },
      sketchMax: 15,
      order: 'before',
    },
    {
      times: HOURS[1],
      heights: [18, 10, 30, 22],
      lastWeek: { heights: [18, 32, 12, 16], plan: [0, 1, 2] },
      sketchMax: 20,
      order: 'after',
    },
  ],
];

export function boardFor(level: number, rng: Rng): Board {
  return rng.pick(BOARDS[level - 1]);
}

/** Placing a job frees its old row and lifts any occupant of the new row in a single edit. */
export function place(draft: Draft, job: Job, row: Row): Draft {
  if (draft[job] === row) return draft;
  const next = [...draft];
  const occupant = draft.findIndex((r) => r === row);
  if (occupant >= 0) next[occupant] = null;
  next[job] = row;
  return next;
}

export type Verdict =
  | { kind: 'missing'; job: Job }
  | { kind: 'sketch' | 'boat' | 'shells' | 'before' | 'after' | 'until'; row: Row }
  | { kind: 'ready'; plan: Schedule };

/**
 * Tests a draft in a fixed order: every job placed, the sketch's height, the boat's height, (level 3) the shell walk's
 * falling tide, then the picnic's order. `until` is level 3's picnic at or after the shell walk.
 */
export function check(board: Board, draft: Draft, harbor: Harbor = 0): Verdict {
  const missing = jobsOf(board).find((job) => draft[job] === null || draft[job] === undefined);
  if (missing !== undefined) return { kind: 'missing', job: missing };
  const heights = heightsOf(board, harbor);
  const [sketch, boat, picnic, shells] = draft as Schedule;
  if (heights[sketch] > board.sketchMax) return { kind: 'sketch', row: sketch };
  if (heights[boat] < BOAT_MIN) return { kind: 'boat', row: boat };
  if (board.order === 'between' && !falling(board, shells)) return { kind: 'shells', row: shells };
  if (board.order === 'before' && picnic >= sketch) return { kind: 'before', row: sketch };
  if ((board.order === 'after' || board.order === 'between') && picnic <= boat)
    return { kind: 'after', row: boat };
  if (board.order === 'between' && picnic >= shells) return { kind: 'until', row: shells };
  return { kind: 'ready', plan: [...(draft as Schedule)] };
}

/** Every fitting schedule for `harbor`, in row order of the jobs (the sketch's row first). */
export function solutions(board: Board, harbor: Harbor = 0): Schedule[] {
  const plans: Schedule[] = [];
  const rows = rowsOf(board);
  const jobs = jobsOf(board);
  const walk = (draft: Row[]) => {
    if (draft.length === jobs.length) {
      const verdict = check(board, draft, harbor);
      if (verdict.kind === 'ready') plans.push(verdict.plan);
      return;
    }
    for (const row of rows) if (!draft.includes(row)) walk([...draft, row]);
  };
  walk([]);
  return plans;
}

const matches = (plan: Schedule, draft: Draft) => plan.filter((row, job) => draft[job] === row).length;

export function hintFor(plans: readonly Schedule[], draft: Draft): { job: Job; row: Row } | null {
  // The first tied plan in row order stays preferred. A move towards it always adds a matching job.
  const plan = plans.reduce((best, candidate) =>
    matches(candidate, draft) > matches(best, draft) ? candidate : best,
  );
  const job = plan.findIndex((row, id) => row !== draft[id]);
  return job < 0 ? null : { job, row: plan[job] };
}

export type HarborPlan = { readonly harbor: Harbor; readonly plan: Schedule };
export type HarborHint =
  | { readonly kind: 'harbor'; readonly harbor: Harbor }
  | { readonly kind: 'move'; readonly job: Job; readonly row: Row };

/** Every fitting (harbor, schedule) pair on the board. */
export function harborSolutions(board: Board): HarborPlan[] {
  if (!board.harbors) return solutions(board).map((plan) => ({ harbor: 0 as Harbor, plan }));
  return HARBORS.flatMap((harbor) => solutions(board, harbor).map((plan) => ({ harbor, plan })));
}

/**
 * Hint for a two-harbor board: switches harbor first if the chosen harbor has fewer matches (or no solution),
 * otherwise points to the first differing job. Each step adds one match.
 */
export function harborHintFor(plans: readonly HarborPlan[], harbor: Harbor, draft: Draft): HarborHint | null {
  const score = (entry: HarborPlan) => (entry.harbor === harbor ? 1 : 0) + matches(entry.plan, draft);
  const best = plans.reduce((a, b) => (score(b) > score(a) ? b : a));
  if (best.harbor !== harbor) return { kind: 'harbor', harbor: best.harbor };
  const job = best.plan.findIndex((row, id) => row !== draft[id]);
  return job < 0 ? null : { kind: 'move', job, row: best.plan[job] };
}

/** Level 5: a fitting plan may change at most this many jobs from last week's plan. */
export const MAX_CHANGES = 2;

/** How many placed jobs sit at a different time from `plan`. A job lifted to the tray is not yet counted. */
export const changesFrom = (plan: Schedule, draft: Draft) =>
  plan.filter((row, job) => draft[job] !== null && draft[job] !== undefined && draft[job] !== row).length;

export type WeekVerdict = Verdict | { kind: 'changes'; changes: number };

/** Level 5's check: today's tide in the level 2 order, then a fitting plan that changes too many jobs. */
export function checkWeek(board: Board, draft: Draft): WeekVerdict {
  const verdict = check(board, draft);
  if (verdict.kind !== 'ready' || !board.lastWeek) return verdict;
  const changes = changesFrom(board.lastWeek.plan, draft);
  return changes > MAX_CHANGES ? { kind: 'changes', changes } : verdict;
}

/** Level 5's fitting plans that change few enough jobs (one per authored board); every fitting plan elsewhere. */
export const weekSolutions = (board: Board): Schedule[] => {
  const { lastWeek } = board;
  return lastWeek
    ? solutions(board).filter((plan) => changesFrom(lastWeek.plan, plan) <= MAX_CHANGES)
    : solutions(board);
};
