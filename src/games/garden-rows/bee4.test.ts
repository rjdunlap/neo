import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  beeHint,
  beePuzzle,
  checkBeeBed,
  clash,
  copyBed,
  gateLine,
  inspectGate,
  makeBeds,
  planFor,
  sightline,
  type Bed,
} from './logic';

const ORDERS = (() => {
  const out: number[][] = [];
  const go = (p: number[]) => {
    if (p.length === 4) return void out.push(p);
    for (let v = 0; v < 4; v++) if (!p.includes(v)) go([...p, v]);
  };
  go([]);
  return out;
})();
const SQUARES: number[][][] = ORDERS.flatMap((a) =>
  ORDERS.filter((b) => b.every((v, i) => v !== a[i])).flatMap((b) =>
    ORDERS.filter((c) => c.every((v, i) => v !== a[i] && v !== b[i])).flatMap((c) =>
      ORDERS.filter((d) => d.every((v, i) => v !== a[i] && v !== b[i] && v !== c[i])).map((d) => [
        a,
        b,
        c,
        d,
      ]),
    ),
  ),
);

const CLUES = [
  [
    [3, 2, 2, 1],
    [1, 2, 2, 3],
    [4, 2, 2, 1],
    [1, 3, 2, 3],
  ],
  [
    [4, 1, 2, 2],
    [1, 3, 2, 3],
    [2, 3, 2, 1],
    [2, 1, 2, 3],
  ],
];

const four = (board: number) => beePuzzle(board, 4);
const fits = (bed: Bed, board: number) => checkBeeBed(bed, four(board), new Set()).kind === 'solved';
const skipFits = (bed: Bed, board: number, skip: number) => {
  const puzzle = four(board);
  puzzle.gates.splice(skip, 1);
  return checkBeeBed(bed, puzzle, new Set()).kind === 'solved';
};

describe('Four tall flowers (level 13)', () => {
  it('has all 576 Latin squares to test against', () => {
    expect(SQUARES).toHaveLength(576);
  });

  it.each([0, 1])('board %i fits exactly one Latin square, even with any one clue removed', (board) => {
    const puzzle = four(board);
    expect(puzzle.gates).toHaveLength(16);
    expect(SQUARES.filter((bed) => fits(bed, board))).toEqual([puzzle.solution]);
    for (let skip = 0; skip < 16; skip++)
      expect(SQUARES.filter((bed) => skipFits(bed, board, skip))).toEqual([puzzle.solution]);
  });

  it.each([0, 1])('board %i pins its clues to the sightlines of its solution', (board) => {
    const puzzle = four(board);
    expect(puzzle.gates.map((g) => g.goal)).toEqual(CLUES[board].flat());
    puzzle.gates.forEach((gate, i) => {
      expect(inspectGate(puzzle.solution, gate).count).toBe(gate.goal);
      expect(gate.size).toBe(4);
      expect(gate.side).toBe(['top', 'bottom', 'left', 'right'][Math.floor(i / 4)]);
      expect(gate.index).toBe(i % 4);
    });
    expect(puzzle.gates.map((g, i) => (g.goal === 4 ? i : -1)).filter((i) => i >= 0)).toEqual([
      puzzle.teachingGate,
    ]);
    expect(puzzle.teachingGate).toBe(board === 0 ? 8 : 0);
    expect(puzzle.start).toEqual(Array.from({ length: 4 }, () => [null, null, null, null]));
    expect(puzzle.start).not.toBe(four(board).start);
  });

  it('runs gates inward from their own end, opposite gates reversed', () => {
    const puzzle = four(0);
    for (let i = 0; i < 4; i++) {
      const column = [0, 1, 2, 3].map((r) => ({ r, c: i }));
      const row = [0, 1, 2, 3].map((c) => ({ r: i, c }));
      expect(gateLine(puzzle.gates[i])).toEqual(column);
      expect(gateLine(puzzle.gates[4 + i])).toEqual([...column].reverse());
      expect(gateLine(puzzle.gates[8 + i])).toEqual(row);
      expect(gateLine(puzzle.gates[12 + i])).toEqual([...row].reverse());
    }
    expect(gateLine(puzzle.gates[7])[0]).toEqual({ r: 3, c: 3 });
    expect(gateLine(puzzle.gates[12])[0]).toEqual({ r: 0, c: 3 });
    expect(sightline([0, 1, 2, 3]).count).toBe(4);
    expect(sightline([3, 2, 1, 0]).count).toBe(1);
    expect(sightline([1, null, 3, 0]).count).toBeNull();
  });

  it.each([0, 1])(
    'board %i hints open on the teaching gate and reach the solution from every correct partial',
    (board) => {
      const puzzle = four(board);
      const solution = puzzle.solution;
      expect(beeHint(puzzle.start, puzzle)).toMatchObject({
        kind: 'plant',
        reason: 'four',
        gate: puzzle.teachingGate,
        ...gateLine(puzzle.gates[puzzle.teachingGate])[0],
      });
      for (let mask = 0; mask < 0xffff; mask++) {
        const bed: Bed = Array.from({ length: 4 }, (_, r) =>
          Array.from({ length: 4 }, (_, c) => ((mask >> (r * 4 + c)) & 1 ? solution[r][c] : null)),
        );
        for (let step = 0; ; step++) {
          const hint = beeHint(bed, puzzle);
          if (!hint) break;
          if (step > 16) throw new Error(`no convergence from ${mask}`);
          if (
            hint.kind !== 'plant' ||
            hint.reason === 'cross' ||
            clash(bed, 'both', hint.r, hint.c, hint.flower)
          )
            throw new Error(`bad hint from ${mask}: ${JSON.stringify(hint)}`);
          if (bed[hint.r][hint.c] !== null || hint.flower !== solution[hint.r][hint.c])
            throw new Error(`wrong spot from ${mask}`);
          bed[hint.r][hint.c] = hint.flower;
        }
        if (JSON.stringify(bed) !== JSON.stringify(solution)) throw new Error(`stuck from ${mask}`);
      }
    },
  );

  it.each([0, 1])('board %i lifts a wrong flower first from a full wrong Latin square', (board) => {
    const puzzle = four(board);
    const wrong = SQUARES.filter((bed) => JSON.stringify(bed) !== JSON.stringify(puzzle.solution));
    for (const bed of wrong.filter((_, i) => i % 7 === 0)) {
      const hint = beeHint(copyBed(bed), puzzle)!;
      expect(hint.kind).toBe('fix');
      expect(bed[hint.r][hint.c]).not.toBe(puzzle.solution[hint.r][hint.c]);
      expect(hint.reason).not.toBe('cross');
    }
  });

  it.each([0, 1])('board %i counts an incomplete bed as free and a repeated rejection once', (board) => {
    const puzzle = four(board);
    const rejected = new Set<string>();
    const partial = copyBed(puzzle.solution);
    partial[2][1] = null;
    expect(checkBeeBed(partial, puzzle, rejected)).toEqual({ kind: 'incomplete' });
    expect(checkBeeBed(puzzle.start, puzzle, rejected)).toEqual({ kind: 'incomplete' });
    expect(rejected.size).toBe(0);
    const wrong = SQUARES.find((bed) => JSON.stringify(bed) !== JSON.stringify(puzzle.solution))!;
    const first = puzzle.gates.findIndex((g) => inspectGate(wrong, g).count !== g.goal);
    expect(checkBeeBed(wrong, puzzle, rejected)).toMatchObject({ kind: 'revise', gate: first, fresh: true });
    expect(checkBeeBed(copyBed(wrong), puzzle, rejected)).toMatchObject({
      kind: 'revise',
      gate: first,
      fresh: false,
    });
    expect(rejected.size).toBe(1);
    expect(checkBeeBed(copyBed(puzzle.solution), puzzle, rejected)).toEqual({ kind: 'solved' });
  });

  it('level 13 plans a 4 by 4 bee bed and seeds both boards, and only them', () => {
    const plan = planFor(13);
    expect(plan.size).toBe(4);
    expect(plan.bee).toBe(true);
    const seen = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const beds = makeBeds(plan, new Rng(seed));
      expect(beds).toHaveLength(1);
      expect(beds[0].start).toEqual(four(0).start);
      seen.add(JSON.stringify(beds[0].solution));
      expect(JSON.stringify(makeBeds(plan, new Rng(seed))[0].solution)).toBe(
        JSON.stringify(beds[0].solution),
      );
    }
    expect(seen).toEqual(new Set([0, 1].map((b) => JSON.stringify(four(b).solution))));
  });
});
