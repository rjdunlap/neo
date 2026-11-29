import { describe, expect, it } from 'vitest';
import type { ColorName } from '../../art/palette';
import { Rng } from '../../engine/random';
import {
  type BoardShape,
  type Cell,
  collapse,
  demoMove,
  ensureMove,
  findLine,
  findSquare,
  type Grid,
  LEVEL_PLANS,
  makeGrid,
  pairs,
  planFor,
  popped,
  shapeHoles,
  SHAPES_5X5,
  SHAPES_5X6,
  step,
} from './logic';

const R: ColorName = 'red';
const B: ColorName = 'blue';
const SHAPED = [3, 4, 5, 6].map(planFor);
const holesOf = (g: Grid) => g.map((row) => row.map((k) => k === null));
const places = (shape: BoardShape) =>
  shapeHoles(shape)
    .flat()
    .filter((h) => !h).length;
const onBoard = (g: Grid, cells: readonly Cell[]) => cells.every((c) => g[c.r]?.[c.c] != null);

describe('Dot Link boards with empty cells', () => {
  it('shapes only levels 3–6, each shape the size of its board with a few empty cells', () => {
    for (const [level, plan] of LEVEL_PLANS) {
      if (level < 3 || level > 6) {
        expect(plan.shapes, plan.name).toBeUndefined();
        continue;
      }
      expect(plan.shapes?.map((s) => s.name)).toEqual(['heart', 'ring']);
      for (const shape of plan.shapes!) {
        const holes = shapeHoles(shape);
        expect(holes).toHaveLength(plan.rows);
        expect(holes.every((row) => row.length === plan.cols)).toBe(true);
        const empty = holes.flat().filter(Boolean).length;
        expect(empty, shape.name).toBeGreaterThan(0);
        // A few cells: most of the board still holds dots.
        expect(empty, shape.name).toBeLessThanOrEqual((plan.rows * plan.cols) / 3);
        // Room to repaint a move: a whole row of the board and a 2×2 block with no empty cell.
        expect(holes.some((row) => row.every((h) => !h))).toBe(true);
        expect(
          holes.some((row, r) =>
            row.some(
              (_, c) =>
                r + 1 < holes.length &&
                c + 1 < row.length &&
                ![holes[r][c], holes[r][c + 1], holes[r + 1][c], holes[r + 1][c + 1]].some(Boolean),
            ),
          ),
        ).toBe(true);
      }
    }
    expect(SHAPES_5X5.every((s) => places(s) >= 16)).toBe(true);
    expect(SHAPES_5X6.every((s) => places(s) >= 20)).toBe(true);
  });

  it('deals no dot into an empty cell and a dot into every other place', () => {
    for (const plan of SHAPED)
      for (const shape of plan.shapes!) {
        const g = makeGrid(plan, new Rng(7), [R, B], shape);
        expect(holesOf(g)).toEqual(shapeHoles(shape));
      }
  });

  it('lets a falling dot pass over an empty cell, and keeps the cell empty', () => {
    // One column: a blue dot on top, an empty cell, and a red dot at the bottom that pops.
    const g: Grid = [[B], [null], [R]];
    const { grid, falls } = collapse(g, [{ r: 2, c: 0 }], new Rng(1), [R]);
    expect(grid.map((row) => row[0])).toEqual([R, null, B]);
    expect(falls).toEqual([
      { from: 0, to: 2, c: 0 },
      { from: -1, to: 0, c: 0 },
    ]);
  });

  it('never lets a line, a square or a pair use an empty cell', () => {
    const g: Grid = [
      [null, null, R],
      [null, null, R],
      [R, R, R],
    ];
    expect(step(g, [{ r: 2, c: 0 }], { r: 1, c: 0 })).toBe('no');
    expect(step(g, [{ r: 2, c: 0 }], { r: 1, c: 0 }, true)).toBe('no');
    expect(findSquare(g)).toBeNull();
    expect(pairs(g).every((p) => onBoard(g, p))).toBe(true);
    expect(onBoard(g, findLine(g, 5)!)).toBe(true);
    expect(findLine(g, 6)).toBeNull();
    // A loop pops every dot of its color, never an empty cell.
    expect(onBoard(g, popped(g, [{ r: 2, c: 0 }], true))).toBe(true);
  });

  it('repaints a move into places without empty cells when a shaped board has none', () => {
    for (const plan of SHAPED)
      for (const shape of plan.shapes!)
        for (let seed = 1; seed <= 50; seed++) {
          // A board of only blue, asked for red: no move at all until the repaint.
          const g = makeGrid(plan, new Rng(seed), [B], shape);
          const target = plan.mode === 'color' ? R : undefined;
          const fixed = ensureMove(
            plan,
            plan.mode === 'color' ? g : g.map((row, r) => row.map((k, c) => (k && (r + c) % 2 ? R : k))),
            new Rng(seed),
            target,
          );
          expect(holesOf(fixed)).toEqual(shapeHoles(shape));
          expect(demoMove(plan, fixed, target), `${plan.name} ${shape.name} ${seed}`).not.toBeNull();
        }
  });

  it('paints a board without empty cells exactly as before', () => {
    // A checkerboard has no line of two: the repaint takes row r (drawn first) from its left end, in the color of
    // the dot at (r, c) (drawn second), as it did before boards had shapes.
    for (const level of [2, 4, 9]) {
      const plan = planFor(level);
      const g: Grid = makeGrid(plan, new Rng(1), [R]).map((row, r) =>
        row.map((_, c) => ((r + c) % 2 ? R : B)),
      );
      const n = plan.length ?? 2;
      for (let seed = 1; seed <= 20; seed++) {
        const fixed = ensureMove(plan, g, new Rng(seed));
        const rng = new Rng(seed);
        const r = rng.int(0, plan.rows - 2);
        const c0 = rng.int(0, plan.cols - 2);
        const changed = fixed.flatMap((row, i) => row.map((k, c) => (k === g[i][c] ? null : `${i},${c}`)));
        expect(changed.filter(Boolean), `${plan.name} ${seed}`).toEqual(
          Array.from({ length: n }, (_, c) => c)
            .filter((c) => g[r][c] !== g[r][c0])
            .map((c) => `${r},${c}`),
        );
      }
    }
  });

  it('keeps a move that counts on every board after any pop, round after round', () => {
    for (const plan of SHAPED)
      for (const shape of plan.shapes!)
        for (let seed = 1; seed <= 60; seed++) {
          const rng = new Rng(seed);
          const palette: ColorName[] = ['red', 'blue', 'yellow', 'green'];
          const target = plan.mode === 'color' ? R : undefined;
          let g = ensureMove(plan, makeGrid(plan, rng, palette, shape), rng, target);
          for (let turn = 0; turn < 25; turn++) {
            expect(holesOf(g), `${plan.name} ${shape.name} ${seed}`).toEqual(shapeHoles(shape));
            const move = demoMove(plan, g, target);
            expect(move, `${plan.name} ${shape.name} ${seed} turn ${turn}`).not.toBeNull();
            const square = plan.mode === 'square';
            const walked = square ? move!.slice(0, -1) : move!;
            expect(onBoard(g, walked)).toBe(true);
            for (let i = 1; i < walked.length; i++)
              expect(step(g, walked.slice(0, i), walked[i])).toBe('extend');
            if (square) expect(step(g, walked, move!.at(-1)!)).toBe('loop');
            if (target) expect(g[walked[0].r][walked[0].c]).toBe(target);
            // Any line she might draw instead: sometimes the demo, sometimes a pair somewhere else.
            const other = rng.pick(pairs(g).length ? pairs(g) : [walked as [Cell, Cell]]);
            const line = turn % 2 ? walked : other;
            const gone = popped(g, line, square && line === walked);
            g = ensureMove(plan, collapse(g, gone, rng, palette).grid, rng, target);
          }
        }
  });
});
