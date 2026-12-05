import { assert, describe, expect, it } from 'vitest';
import {
  answerCells,
  colOf,
  countSolutions,
  hintFor,
  humanSolve,
  isSolved,
  reachOf,
  rowOf,
  type Board,
  type Step,
} from './logic';
import { PAR_MEADOWS } from './par-meadows';

function expectDeduction({ n, patch }: Board, placed: readonly number[], step: Step) {
  const covered = reachOf(n, patch, placed);
  const open = new Set(patch.flatMap((_, at) => (placed.includes(at) || covered.has(at) ? [] : [at])));
  for (const { axis, lines, patches, candidates: marked, crossedOut } of step.reservations ?? []) {
    const lineOf = (at: number) => (axis === 'row' ? rowOf(n, at) : colOf(n, at));
    const candidates = [...open].filter((at) => patches.includes(patch[at]));
    expect(new Set(candidates.map(lineOf))).toEqual(new Set(lines));
    expect(new Set(candidates.map((at) => patch[at]))).toEqual(new Set(patches));
    expect(lines).toHaveLength(patches.length);
    expect(marked).toEqual(candidates);
    expect(crossedOut).toEqual(
      [...open].filter((at) => lines.includes(lineOf(at)) && !patches.includes(patch[at])),
    );
    for (const at of crossedOut) open.delete(at);
  }
  const groupOf = (at: number) =>
    step.why === 'patch' ? patch[at] : step.why === 'row' ? rowOf(n, at) : colOf(n, at);
  expect([...open].filter((at) => groupOf(at) === groupOf(step.cell))).toEqual([step.cell]);
}

function connectedSize(n: number, cells: number[]): number {
  const remaining = new Set(cells);
  const queue = cells.slice(0, 1);
  remaining.delete(queue[0]);
  for (const at of queue) {
    const row = rowOf(n, at);
    const col = colOf(n, at);
    for (const next of [
      row > 0 ? at - n : -1,
      row < n - 1 ? at + n : -1,
      col > 0 ? at - 1 : -1,
      col < n - 1 ? at + 1 : -1,
    ]) {
      if (remaining.delete(next)) queue.push(next);
    }
  }
  return queue.length;
}

/** Rename patches in reading order so the comparison only cares about the shapes and positions. */
function canonicalLabels(patch: number[]): string {
  const order = [...new Set(patch)];
  return patch.map((id) => order.indexOf(id)).join('');
}

function orientations(n: number, patch: readonly number[]): string[] {
  const res: string[] = [];
  for (const swap of [false, true]) {
    for (const flipRows of [false, true]) {
      for (const flipCols of [false, true]) {
        const turned = patch.map((_, at) => {
          const row = rowOf(n, at);
          const col = colOf(n, at);
          const r = flipRows ? n - 1 - row : row;
          const c = flipCols ? n - 1 - col : col;
          return swap ? patch[c * n + r] : patch[r * n + c];
        });
        res.push(canonicalLabels(turned));
      }
    }
  }
  return res;
}

describe('Big meadow par', () => {
  it('keeps 12 stable numbered meadows and no repeats under turning, reflection or relabeling', () => {
    expect(PAR_MEADOWS.map(({ id }) => id)).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
      '11',
      '12',
    ]);
    const canon = PAR_MEADOWS.map(({ board }) => orientations(board.n, board.patch).sort()[0]);
    expect(new Set(canon).size).toBe(PAR_MEADOWS.length);
  });

  describe.each(PAR_MEADOWS)('Meadow $id', ({ board, par }) => {
    const { n, patch } = board;
    const answer = answerCells(board);

    it('has 8 connected patches of 2–14 squares, each with one bunny in the unique solution', () => {
      expect(n).toBe(8);
      expect(patch).toHaveLength(64);
      expect([...new Set(patch)].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      for (let id = 0; id < n; id++) {
        const cells = patch.flatMap((p, at) => (p === id ? [at] : []));
        expect(cells.length).toBeGreaterThanOrEqual(2);
        expect(cells.length).toBeLessThanOrEqual(14);
        expect(connectedSize(n, cells)).toBe(cells.length);
      }
      expect(answer.every((at) => at >= 0 && at < 64)).toBe(true);
      expect(countSolutions(n, patch)).toBe(1);
      expect(isSolved(board, answer)).toBe(true);
    });

    it('solves by deduction and counts one reference hint per stall that needs a reservation', () => {
      const solve = humanSolve(n, patch, [], true);
      expect(solve.done).toBe(true);
      expect(solve.steps.map(({ cell }) => cell).sort((a, b) => a - b)).toEqual(answer);
      expect(solve.steps.filter((step) => step.reservations?.length).length).toBe(par);
    });

    it('justifies a remaining answer from every proper subset and removes a wrong bunny first', () => {
      const wrong = patch.findIndex((_, at) => !answer.includes(at));
      for (let mask = 0; mask < (1 << n) - 1; mask++) {
        const placed = answer.filter((_, i) => mask & (1 << i));
        const remaining = answer.filter((_, i) => !(mask & (1 << i)));
        const hint = hintFor(board, placed);
        assert(hint?.kind === 'place');
        expect(remaining).toContain(hint.cell);
        expectDeduction(board, placed, hint);
        expect(hintFor(board, [...placed, wrong])).toEqual({ kind: 'remove', cell: wrong });
      }
      expect(hintFor(board, answer)).toBeNull();
    });
  });

  it('starts Meadow 01 by reserving the first two rows for patches C and E', () => {
    const { board } = PAR_MEADOWS[0];
    const hint = hintFor(board, []);
    expect(hint).toMatchObject({
      kind: 'place',
      cell: 22,
      why: 'patch',
      reservations: expect.arrayContaining([
        expect.objectContaining({ axis: 'row', lines: [0, 1], patches: [2, 4] }),
      ]),
    });
  });
});
