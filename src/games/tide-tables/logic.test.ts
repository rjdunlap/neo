import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  BOARDS,
  EMPTY,
  HARBORS,
  JOBS,
  LEVELS,
  ROWS,
  boardFor,
  check,
  describeLevel,
  emptyFor,
  falling,
  harborHintFor,
  harborSolutions,
  hintFor,
  jobsOf,
  place,
  rowsOf,
  solutions,
  MAX_CHANGES,
  changesFrom,
  checkWeek,
  weekSolutions,
  type Draft,
  type Harbor,
  type Row,
} from './logic';

const values = [null, ...ROWS] as const;
const drafts: Draft[] = values.flatMap((r) =>
  values.flatMap((b) =>
    values.flatMap((p) => {
      const draft: Draft = [r, b, p];
      const occupied = draft.filter((row) => row !== null);
      return new Set(occupied).size === occupied.length ? [draft] : [];
    }),
  ),
);

describe('Tide Tables rules', () => {
  it('selects both authored boards at each level and repeats a board for the same seed', () => {
    for (const level of [1, 2]) {
      const seeds = Array.from({ length: 48 }, (_, i) => i + 1);
      const boards = seeds.map((seed) => boardFor(level, new Rng(seed)));
      expect(new Set(boards)).toEqual(new Set(BOARDS[level - 1]));
      expect(seeds.map((seed) => boardFor(level, new Rng(seed)))).toEqual(boards);
    }
  });

  it('rejects only the first unmet condition after the complete draft is submitted', () => {
    const [before, after] = BOARDS[1];
    expect(check(before, [0, null, 1])).toEqual({ kind: 'missing', job: 1 });
    expect(check(before, [0, 2, 1])).toEqual({ kind: 'sketch', row: 0 });
    expect(check(before, [2, 0, 3])).toEqual({ kind: 'boat', row: 0 });
    expect(check(before, [2, 1, 3])).toEqual({ kind: 'before', row: 2 });
    expect(check(after, [0, 3, 1])).toEqual({ kind: 'after', row: 3 });
    expect(check(after, [0, 1, 2])).toEqual({ kind: 'ready', plan: [0, 1, 2] });
    expect(check(BOARDS[0][0], [2, 1, 0]).kind).toBe('ready');
    expect(check(BOARDS[0][1], [3, 2, 1]).kind).toBe('ready');
  });

  it('replaces an occupant in one edit and leaves the previous draft intact for undo', () => {
    const first = place(EMPTY, 0, 0);
    const second = place(first, 1, 1);
    const third = place(second, 0, 1);
    expect(third).toEqual([1, null, null]);
    expect(place(third, 0, 1)).toBe(third);
    expect(second).toEqual([0, 1, null]);
    expect(first).toEqual([0, null, null]);
  });

  it.each([
    { board: BOARDS[0][0], count: 8 },
    { board: BOARDS[0][1], count: 8 },
    { board: BOARDS[1][0], count: 3 },
    { board: BOARDS[1][1], count: 2 },
  ])('teaches a fitting plan from every draft on board $board.heights', ({ board, count }) => {
    expect(drafts).toHaveLength(73);
    const full = drafts.filter((d) => d.every((row) => row !== null));
    expect(full).toHaveLength(24);
    const plans = solutions(board);
    expect(plans).toHaveLength(count);
    expect(plans).toEqual(full.filter((draft) => check(board, draft).kind === 'ready'));
    for (const draft of drafts) {
      let current = draft;
      for (let step = 0; step < 3; step++) {
        const hint = hintFor(plans, current);
        if (!hint) break;
        const score = (plan: Draft) => JOBS.filter((job) => plan[job] === current[job]).length;
        const scoreMax = Math.max(...plans.map(score));
        const first = plans.find((plan) => score(plan) === scoreMax)!;
        const job = JOBS.find((job) => first[job] !== current[job])!;
        expect(hint).toEqual({ job, row: first[job] });
        current = place(current, hint.job, hint.row);
      }
      expect(check(board, current).kind).toBe('ready');
      expect(hintFor(plans, current)).toBeNull();
    }
  });

  describe('level 3, the falling tide', () => {
    const level3 = BOARDS[2];
    /** Every draft that puts the four jobs in different rows (or none), 1,045 of them on six rows. */
    const drafts3: Draft[] = (() => {
      const out: Draft[] = [];
      const walk = (draft: (Row | null)[]) => {
        if (draft.length === 4) return void out.push(draft);
        walk([...draft, null]);
        for (const row of rowsOf(level3[0])) if (!draft.includes(row)) walk([...draft, row]);
      };
      walk([]);
      return out;
    })();

    it('is grown-up level 3 with its own description and four jobs on six rows', () => {
      expect(LEVELS.grownup?.min).toBe(1);
      expect(LEVELS.grownup?.max).toBeGreaterThanOrEqual(3);
      expect(describeLevel(3)).toMatch(/falling tide/i);
      for (const board of level3) {
        expect(board.heights).toHaveLength(6);
        expect(board.times).toHaveLength(6);
        expect(jobsOf(board)).toEqual([0, 1, 2, 3]);
        expect(emptyFor(board)).toEqual([null, null, null, null]);
      }
      const seen = new Set(Array.from({ length: 60 }, (_, i) => boardFor(3, new Rng(i + 1))));
      expect(seen).toEqual(new Set(level3));
    });

    it('reads a falling tide only against the row before, never on the first row', () => {
      const [a] = level3;
      expect(rowsOf(a).filter((row) => falling(a, row))).toEqual([3, 4]);
      expect(falling(a, 0)).toBe(false);
      expect(rowsOf(level3[2]).filter((row) => falling(level3[2], row))).toEqual([1, 2, 5]);
    });

    it('checks the sketch, the boat, the shell walk, then the picnic between the boat and the shells', () => {
      const [a] = level3;
      expect(check(a, [4, 1, 2, null])).toEqual({ kind: 'missing', job: 3 });
      expect(check(a, [0, 1, 2, 3])).toEqual({ kind: 'sketch', row: 0 });
      expect(check(a, [4, 3, 2, 5])).toEqual({ kind: 'boat', row: 3 });
      expect(check(a, [4, 1, 2, 5])).toEqual({ kind: 'shells', row: 5 });
      expect(check(a, [4, 1, 2, 0])).toEqual({ kind: 'shells', row: 0 });
      expect(check(a, [4, 2, 0, 3])).toEqual({ kind: 'after', row: 2 });
      expect(check(a, [4, 1, 5, 3])).toEqual({ kind: 'until', row: 3 });
      expect(check(a, [4, 1, 2, 3])).toEqual({ kind: 'ready', plan: [4, 1, 2, 3] });
    });

    it('has a known set of fitting plans on each board, and the tempting highest-tide boat fails on the first', () => {
      expect(solutions(level3[0])).toEqual([[4, 1, 2, 3]]);
      expect(solutions(level3[1])).toEqual([[0, 2, 3, 4]]);
      expect(solutions(level3[2])).toEqual([
        [2, 0, 1, 5],
        [2, 0, 3, 5],
        [2, 0, 4, 5],
      ]);
      // On board A the highest water (row 2) floats the boat but leaves no picnic time before the shells.
      expect(solutions(level3[0]).some((plan) => plan[1] === 2)).toBe(false);
    });

    it.each(level3.map((board, i) => ({ board, i })))(
      'reaches a fitting plan from every one of the 1,045 drafts by following hints on board $i',
      ({ board }) => {
        expect(drafts3).toHaveLength(1045);
        const plans = solutions(board);
        for (const draft of drafts3) {
          let current = draft;
          for (let step = 0; step < 4; step++) {
            const hint = hintFor(plans, current);
            if (!hint) break;
            current = place(current, hint.job, hint.row);
          }
          expect(check(board, current).kind).toBe('ready');
          expect(hintFor(plans, current)).toBeNull();
        }
      },
    );
  });

  describe('level 4, two harbors', () => {
    const level4 = BOARDS[3];

    it('is grown-up level 4 with two authored boards selected repeatably by seed', () => {
      expect(LEVELS.grownup?.max).toBeGreaterThanOrEqual(4);
      expect(describeLevel(4)).toMatch(/two harbors/i);
      const seen = new Set(Array.from({ length: 48 }, (_, i) => boardFor(4, new Rng(i + 1))));
      expect(seen).toEqual(new Set(level4));
      for (const board of level4) {
        expect(board.harbors).toHaveLength(2);
        expect(board.times).toHaveLength(4);
        expect(jobsOf(board)).toEqual([0, 1, 2]);
      }
    });

    it('matches the exact plan sets and 24-draft verdict counts on each harbor of both boards', () => {
      const full = drafts.filter((d) => d.every((row) => row !== null));
      expect(full).toHaveLength(24);
      const countsFor = (board: (typeof level4)[number], harbor: Harbor) => {
        const counts = { sketch: 0, boat: 0, order: 0, ready: 0 };
        for (const draft of full) {
          const v = check(board, draft, harbor).kind;
          if (v === 'before' || v === 'after') counts.order++;
          else if (v === 'sketch' || v === 'boat' || v === 'ready') counts[v]++;
        }
        return counts;
      };
      const [a, b] = level4;
      expect(countsFor(a, 0)).toEqual({ sketch: 18, boat: 2, order: 4, ready: 0 });
      expect(countsFor(a, 1)).toEqual({ sketch: 18, boat: 4, order: 1, ready: 1 });
      expect(countsFor(b, 0)).toEqual({ sketch: 18, boat: 4, order: 1, ready: 1 });
      expect(countsFor(b, 1)).toEqual({ sketch: 18, boat: 4, order: 2, ready: 0 });

      expect(solutions(a, 0)).toEqual([]);
      expect(solutions(a, 1)).toEqual([[1, 3, 0]]);
      expect(solutions(b, 0)).toEqual([[0, 2, 3]]);
      expect(solutions(b, 1)).toEqual([]);
      expect(harborSolutions(a)).toEqual([{ harbor: 1, plan: [1, 3, 0] }]);
      expect(harborSolutions(b)).toEqual([{ harbor: 0, plan: [0, 2, 3] }]);
    });

    it.each(level4.map((board, i) => ({ board, i })))(
      'reaches the fitting (harbor, plan) from every one of the 146 states on board $i',
      ({ board }) => {
        expect(drafts).toHaveLength(73);
        const plans = harborSolutions(board);
        let states = 0;
        for (const startHarbor of HARBORS) {
          for (const startDraft of drafts) {
            states++;
            let harbor: Harbor = startHarbor;
            let current = startDraft;
            for (let step = 0; step < 4; step++) {
              const hint = harborHintFor(plans, harbor, current);
              if (!hint) break;
              if (hint.kind === 'harbor') harbor = hint.harbor;
              else current = place(current, hint.job, hint.row);
            }
            expect(check(board, current, harbor).kind).toBe('ready');
            expect(harborHintFor(plans, harbor, current)).toBeNull();
          }
        }
        expect(states).toBe(146);
      },
    );
  });
  describe("level 5, last week's plan", () => {
    const level5 = BOARDS[4];
    const full = drafts.filter((d) => d.every((row) => row !== null));
    const lastWeekOf = (board: (typeof level5)[number]) => board.lastWeek!;

    it('is grown-up level 5 with two authored boards selected repeatably by seed', () => {
      expect(LEVELS.grownup).toEqual({ min: 1, max: 5 });
      expect(describeLevel(5)).toMatch(/last week/i);
      const seen = new Set(Array.from({ length: 48 }, (_, i) => boardFor(5, new Rng(i + 1))));
      expect(seen).toEqual(new Set(level5));
      for (const board of level5) {
        expect(board.lastWeek?.heights).toHaveLength(4);
        expect(jobsOf(board)).toEqual([0, 1, 2]);
        expect(board.harbors).toBeUndefined();
      }
    });

    it("fits last week's plan to last week's column and fails today's on one job", () => {
      const [a, b] = level5;
      for (const board of level5) {
        const { heights, plan } = lastWeekOf(board);
        expect(check({ ...board, heights }, plan).kind).toBe('ready');
      }
      expect(check(a, lastWeekOf(a).plan)).toEqual({ kind: 'sketch', row: 3 });
      expect(check(b, lastWeekOf(b).plan)).toEqual({ kind: 'boat', row: 1 });
    });

    it('matches the 24-draft verdict counts and the fitting plans by jobs changed', () => {
      const countsFor = (board: (typeof level5)[number]) => {
        const counts = { sketch: 0, boat: 0, order: 0, two: 0, three: 0 };
        for (const draft of full) {
          const v = checkWeek(board, draft).kind;
          if (v === 'before' || v === 'after') counts.order++;
          else if (v === 'sketch' || v === 'boat') counts[v]++;
          else if (v === 'ready') counts.two++;
          else if (v === 'changes') counts.three++;
        }
        return counts;
      };
      const [a, b] = level5;
      expect(countsFor(a)).toEqual({ sketch: 18, boat: 2, order: 1, two: 1, three: 2 });
      expect(countsFor(b)).toEqual({ sketch: 12, boat: 8, order: 2, two: 1, three: 1 });
      expect(solutions(a).map((plan) => [plan, changesFrom(lastWeekOf(a).plan, plan)])).toEqual([
        [[2, 0, 1], 3],
        [[2, 3, 0], 2],
        [[2, 3, 1], 3],
      ]);
      expect(solutions(b).map((plan) => [plan, changesFrom(lastWeekOf(b).plan, plan)])).toEqual([
        [[0, 2, 3], 2],
        [[1, 2, 3], 3],
      ]);
      expect(weekSolutions(a)).toEqual([[2, 3, 0]]);
      expect(weekSolutions(b)).toEqual([[0, 2, 3]]);
      expect(checkWeek(a, [2, 0, 1])).toEqual({ kind: 'changes', changes: 3 });
      expect(checkWeek(a, [2, 3, 0]).kind).toBe('ready');
    });

    it('has a tempting one-job fix that does not fit on each board', () => {
      const [a, b] = level5;
      // 5A: the sketch to the free 11:00 is too deep; 5B: the boat to the free 19:30 is too shallow.
      expect(check(a, [1, 2, 0])).toEqual({ kind: 'sketch', row: 1 });
      expect(check(b, [0, 3, 2])).toEqual({ kind: 'boat', row: 3 });
    });

    it('counts changes after moves, lifts and back to last week, never past two on the way to the fix', () => {
      const [a] = level5;
      const { plan } = lastWeekOf(a);
      expect(changesFrom(plan, plan)).toBe(0);
      const lifted = place(plan, 0, 2); // the sketch takes 15:00 and lifts the boat
      expect(lifted).toEqual([2, null, 0]);
      expect(changesFrom(plan, lifted)).toBe(1);
      const fixed = place(lifted, 1, 3);
      expect(changesFrom(plan, fixed)).toBe(MAX_CHANGES);
      // The boat back on last week's row unchanges it and lifts the sketch, which then counts as not yet placed.
      expect(changesFrom(plan, place(fixed, 1, 2))).toBe(0);
      expect(changesFrom(plan, place(fixed, 2, 1))).toBe(3);
    });

    it.each(level5.map((board, i) => ({ board, i })))(
      'reaches the two-change plan from all 73 drafts on board $i, each hint adding a match, and in two taps from last week',
      ({ board }) => {
        const plans = weekSolutions(board);
        const [target] = plans;
        const matches = (d: Draft) => target.filter((row, job) => d[job] === row).length;
        for (const start of drafts) {
          let current = start;
          for (let step = 0; step < 3; step++) {
            const hint = hintFor(plans, current);
            if (!hint) break;
            const next = place(current, hint.job, hint.row);
            expect(matches(next)).toBeGreaterThan(matches(current));
            current = next;
          }
          expect(checkWeek(board, current).kind).toBe('ready');
          expect(hintFor(plans, current)).toBeNull();
        }
        let current: Draft = lastWeekOf(board).plan;
        let taps = 0;
        for (let hint = hintFor(plans, current); hint; hint = hintFor(plans, current)) {
          current = place(current, hint.job, hint.row);
          taps++;
        }
        expect(taps).toBe(2);
      },
    );
  });
});
