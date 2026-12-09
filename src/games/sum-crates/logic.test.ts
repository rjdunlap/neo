import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { firstLevel, landing, rangeFor, stepLevel } from '../../progress/difficulty';
import { game } from './index';
import {
  BIG_STACKS,
  LEVELS,
  LITTLE_LEVELS,
  SPECS,
  attempt,
  countSolutions,
  countsMiss,
  fallbackBoard,
  fillKey,
  hasOneSignPerSlot,
  hintFor,
  humanSolve,
  isCrate,
  isSolved,
  lineStatus,
  makeBoard,
  pairOf,
  pairsFor,
  runsOf,
  specOf,
  describeLevel,
  turned,
  linesFrom,
  wrongLines,
  type Board,
} from './logic';

const SEEDS = [1, 2, 3, 7, 42, 99, 123, 2024];
const LEVEL_LIST = [1, 2, 3, 4, 5, 6];

const bigStackOf = (rows: readonly string[]): Board => {
  const t = turned(rows, 0);
  return {
    rows: t.rows,
    cols: t.cols,
    solution: t.fruit,
    lines: linesFrom(t.rows, t.cols, t.fruit),
    maxFruit: 9,
  };
};

const solutions = (b: Board) => countSolutions(b.rows, b.cols, (at) => isCrate(b, at), b.lines, b.maxFruit);

describe('Sum Crates ladder', () => {
  it('gives school levels 1 to 2 and the grown-up band levels 3 to 4', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 1, max: 2 });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 3, max: 4 });
  });

  it('gives pre-K the little crates 5 then 6, and lands a saved 5 or 6 on the older bands at their easiest level', () => {
    const prek = rangeFor(LEVELS, 'prek');
    expect(prek).toEqual({ min: 5, max: 6 });
    expect(firstLevel(prek)).toBe(5);
    expect(stepLevel(5, 1, prek)).toBe(6);
    expect(stepLevel(6, -1, prek)).toBe(5);
    expect(stepLevel(6, 1, prek)).toBe(6);
    expect(firstLevel(rangeFor(LEVELS, 'school'))).toBe(1);
    expect(game.entryLevels).toEqual([...LITTLE_LEVELS]);
    expect(landing(5, rangeFor(LEVELS, 'school'), game.entryLevels)).toBe(1);
    expect(landing(6, rangeFor(LEVELS, 'school'), game.entryLevels)).toBe(1);
    expect(landing(5, rangeFor(LEVELS, 'grownup'), game.entryLevels)).toBe(3);
    expect(landing(6, rangeFor(LEVELS, 'grownup'), game.entryLevels)).toBe(3);
    expect(landing(5, prek, game.entryLevels)).toBe(5);
    expect(landing(6, prek, game.entryLevels)).toBe(6);
  });
});

describe.each(LEVEL_LIST)('Sum Crates level %i boards', (level) => {
  const spec = SPECS[level];
  const boards = SEEDS.map((s) => makeBoard(level, new Rng(s + level * 1000)));

  it('has exactly one solution, with fruit 1 to the level maximum', () => {
    for (const b of boards) {
      expect(solutions(b)).toBe(1);
      for (const v of b.solution) expect(v).toBeLessThanOrEqual(spec.fruit);
    }
  });

  it('repeats no fruit in any line of the answer and reads every sign off it', () => {
    for (const b of boards)
      for (const l of b.lines) {
        const vals = l.cells.map((c) => b.solution[c]);
        expect(new Set(vals).size).toBe(vals.length);
        expect(vals.reduce((s, v) => s + v, 0)).toBe(l.sum);
      }
  });

  it('has lines of two or more crates, every crate in a line and at least two crossing', () => {
    for (const b of boards) {
      const runs = runsOf(b.rows, b.cols, (at) => isCrate(b, at));
      expect(runs.length).toBe(b.lines.length);
      const count = new Map<number, number>();
      for (const l of b.lines) {
        expect(l.cells.length).toBeGreaterThanOrEqual(2);
        expect(l.cells.length).toBeLessThanOrEqual(spec.maxLine);
        for (const c of l.cells) count.set(c, (count.get(c) ?? 0) + 1);
      }
      const crates = b.solution.filter((v) => v > 0).length;
      expect(crates).toBeGreaterThanOrEqual(spec.crates[0]);
      expect(crates).toBeLessThanOrEqual(spec.crates[1]);
      expect(count.size).toBe(crates);
      expect([...count.values()].filter((v) => v >= 2).length).toBeGreaterThanOrEqual(spec.crossings ?? 2);
    }
  });

  it('is finished by the rule-only solver within its cap, and the answer it reaches is the answer', () => {
    for (const b of boards) {
      const h = humanSolve(b);
      expect(h.done).toBe(true);
      expect(h.eliminations).toBeLessThanOrEqual(spec.cap);
      for (const s of h.steps) expect(b.solution[s.cell]).toBe(s.value);
    }
  });

  it('varies with the seed', () => {
    expect(new Set(boards.map((b) => b.solution.join(','))).size).toBeGreaterThan(1);
  });

  it('has an audited fallback that is unique and solvable by rule', () => {
    const f = fallbackBoard(level);
    expect(solutions(f)).toBe(1);
    const h = humanSolve(f);
    expect(h.done).toBe(true);
    expect(h.eliminations).toBeLessThanOrEqual(spec.cap);
  });

  it('shows measured solver effort well inside the cap (a seeded sweep)', () => {
    let worst = 0;
    const rng = new Rng(level * 31);
    let got = 0;
    // Level 4 is too rare for a random sweep (one board in tens of thousands): its audited list is the sweep.
    if (level === 4)
      for (const rows of BIG_STACKS) {
        got++;
        worst = Math.max(worst, humanSolve(bigStackOf(rows)).eliminations);
      }
    for (let i = 0; level !== 4 && i < 4000 && got < 12; i++) {
      const b = attempt(level, rng, false);
      if (!b) continue;
      got++;
      const h = humanSolve(b);
      if (h.done) worst = Math.max(worst, h.eliminations);
    }
    expect(got).toBeGreaterThan(0);
    expect(worst).toBeLessThanOrEqual(spec.cap);
  });
});

describe('Sum Crates definition examples', () => {
  it('level 1: rows 5 1 / 2 3 give signs row 6, row 5, column 7, column 4', () => {
    const b = fallbackBoard(1);
    expect(b.lines.map((l) => `${l.dir}${l.sum}`)).toEqual(['across6', 'across5', 'down7', 'down4']);
  });
  it('level 2 and 3 audited stacks read the signs the definition names', () => {
    expect(
      fallbackBoard(2)
        .lines.map((l) => l.sum)
        .sort((a, b) => a - b),
    ).toEqual([3, 5, 9, 11, 12]);
    expect(
      fallbackBoard(3)
        .lines.map((l) => l.sum)
        .sort((a, b) => a - b),
    ).toEqual([3, 5, 5, 7, 7, 8, 8, 12]);
  });
});

describe('Sum Crates judging and hints', () => {
  const b = fallbackBoard(1);
  const empty = new Array<number>(b.rows * b.cols).fill(0);

  it('reads back what a full line made, and rings a repeat even in a part-full line', () => {
    const fill = [...empty];
    fill[0] = 5;
    fill[1] = 2;
    const top = lineStatus(b.lines[0], fill);
    expect(top.full && top.made === 7 && !top.right && top.wrong).toBe(true);
    const rep = [...empty];
    rep[0] = 3;
    rep[1] = 3;
    expect(lineStatus(b.lines[0], rep).repeat.has(3)).toBe(true);
    expect(lineStatus(b.lines[0], rep).wrong).toBe(true);
    expect(lineStatus(b.lines[0], [5, 1, 0, 0]).right).toBe(true);
  });

  it('counts one miss for a full wrong board and none for the same board again', () => {
    const wrong = [1, 1, 1, 1];
    expect(countsMiss(b, wrong, null)).toBe(true);
    expect(countsMiss(b, wrong, fillKey(wrong))).toBe(false);
    expect(countsMiss(b, [2, 1, 1, 1], fillKey(wrong))).toBe(true);
    expect(countsMiss(b, [5, 1, 2, 3], null)).toBe(false);
    expect(wrongLines(b, wrong).length).toBeGreaterThan(0);
    expect(isSolved(b, [5, 1, 2, 3])).toBe(true);
    expect(countsMiss(b, [5, 1, 2, 0], null)).toBe(false);
  });

  it.each(LEVEL_LIST)(
    'level %i: every hint crate is right in the solution and the hints lead to the answer',
    (level) => {
      for (const seed of SEEDS) {
        const board = makeBoard(level, new Rng(seed * 5 + level));
        const fill = new Array<number>(board.rows * board.cols).fill(0);
        for (let guard = 0; guard < 40; guard++) {
          const h = hintFor(board, fill);
          if (!h) break;
          expect(h.kind).toBe('place');
          expect(board.solution[h.cell]).toBeGreaterThan(0);
          expect(fill[h.cell]).toBe(0);
          fill[h.cell] = board.solution[h.cell];
        }
        expect(isSolved(board, fill)).toBe(true);
      }
    },
  );

  it('points at a fruit that cannot be in any answer before anything else', () => {
    const fill = [...empty];
    fill[0] = 1;
    fill[3] = 3;
    expect(hintFor(b, fill)).toEqual({ kind: 'remove', cell: 0 });
  });
});

describe('Sum Crates level 5, the little crates', () => {
  const boards = Array.from({ length: 60 }, (_, s) => makeBoard(5, new Rng(s * 13 + 5)));

  it('lays three or four crates on a 2×2 stack, two in every line, fruit 1 to 4, signs only 3, 4, 6 or 7', () => {
    const shapes = new Set<number>();
    for (const b of boards) {
      expect(b.rows).toBeLessThanOrEqual(2);
      expect(b.cols).toBeLessThanOrEqual(2);
      expect(b.maxFruit).toBe(4);
      const crates = b.solution.filter((v) => v > 0).length;
      shapes.add(crates);
      for (const l of b.lines) {
        expect(l.cells.length).toBe(2);
        expect([3, 4, 6, 7]).toContain(l.sum);
      }
      expect(solutions(b)).toBe(1);
      const h = humanSolve(b);
      expect(h.done).toBe(true);
      expect(h.eliminations).toBeLessThanOrEqual(6);
    }
    expect([...shapes].sort()).toEqual([3, 4]);
  });

  it('has its own spec, fallback and description, and never draws a level 4 stack', () => {
    expect(specOf(5)).toBe(SPECS[5]);
    expect(specOf(5)).not.toBe(SPECS[4]);
    expect(fallbackBoard(5).solution).toEqual([1, 2, 3, 4]);
    expect(fallbackBoard(5).maxFruit).toBe(4);
    expect(describeLevel(5)).toMatch(/^Little crates/);
    expect(describeLevel(4)).toMatch(/^The big stack/);
    for (const b of boards) expect(b.maxFruit).not.toBe(9);
  });

  it('names a hint pair that makes the line and holds the settled fruit', () => {
    for (const b of boards.slice(0, 20)) {
      const fill = new Array<number>(b.rows * b.cols).fill(0);
      for (let guard = 0; guard < 8; guard++) {
        const h = hintFor(b, fill);
        if (!h) break;
        expect(h.kind).toBe('place');
        if (h.kind !== 'place') break;
        const [a, c] = pairOf(b, h.line);
        expect(a).toBeLessThan(c);
        expect(a + c).toBe(b.lines[h.line].sum);
        expect([a, c]).toContain(b.solution[h.cell]);
        fill[h.cell] = b.solution[h.cell];
      }
      expect(isSolved(b, fill)).toBe(true);
    }
  });
});

describe('Sum Crates level 6, five two ways', () => {
  const boards = Array.from({ length: 30 }, (_, s) => makeBoard(6, new Rng(s * 5 + 6)));

  it('lays 4 or 5 crates on up to 3×3, fruit 1 to 4, at least one 5, one sign per slot, and reaches 2×3/3×2 and 3×3', () => {
    const dims = new Set<string>();
    for (const b of boards) {
      expect(b.rows).toBeLessThanOrEqual(3);
      expect(b.cols).toBeLessThanOrEqual(3);
      expect(b.maxFruit).toBe(4);
      dims.add(`${b.rows}x${b.cols}`);
      const crates = b.solution.filter((v) => v > 0).length;
      expect(crates).toBeGreaterThanOrEqual(4);
      expect(crates).toBeLessThanOrEqual(5);
      for (const l of b.lines) {
        expect(l.cells.length).toBe(2);
        const vals = l.cells.map((c) => b.solution[c]);
        expect(new Set(vals).size).toBe(2);
        for (const v of vals) {
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(4);
        }
      }
      expect(b.lines.some((l) => l.sum === 5)).toBe(true);
      expect(hasOneSignPerSlot(b.cols, b.lines)).toBe(true);
      expect(solutions(b)).toBe(1);
      const h = humanSolve(b);
      expect(h.done).toBe(true);
      expect(h.eliminations).toBeLessThanOrEqual(SPECS[6].cap);
    }
    expect(dims.has('2x3') || dims.has('3x2')).toBe(true);
    expect(dims.has('3x3')).toBe(true);
  });

  it('has its own fallback, spec and description, and never draws a level 4 stack', () => {
    const fb = fallbackBoard(6);
    expect(fb.rows).toBe(2);
    expect(fb.cols).toBe(3);
    expect(fb.solution).toEqual([0, 1, 2, 2, 4, 0]);
    expect(fb.maxFruit).toBe(4);
    expect(fb.lines.some((l) => l.sum === 5)).toBe(true);
    expect(hasOneSignPerSlot(fb.cols, fb.lines)).toBe(true);
    expect(solutions(fb)).toBe(1);
    const h = humanSolve(fb);
    expect(h.done).toBe(true);
    expect(h.eliminations).toBeLessThanOrEqual(SPECS[6].cap);
    expect(specOf(6)).toBe(SPECS[6]);
    expect(describeLevel(6)).toMatch(/^Five two ways:/);
    for (const b of boards) expect(b.maxFruit).not.toBe(9);
  });

  it('gives two pairs adding to 5 for every hint step on a 5 line, one holding the settled fruit', () => {
    for (const b of boards.slice(0, 15)) {
      const fill = new Array<number>(b.rows * b.cols).fill(0);
      let sawFiveHint = false;
      for (let guard = 0; guard < 10; guard++) {
        const h = hintFor(b, fill);
        if (!h) break;
        expect(h.kind).toBe('place');
        if (h.kind !== 'place') break;
        const l = b.lines[h.line];
        if (l.sum === 5) {
          sawFiveHint = true;
          const pairs = pairsFor(5, b.maxFruit);
          expect(pairs).toEqual([
            [1, 4],
            [2, 3],
          ]);
          for (const [a, c] of pairs) expect(a + c).toBe(5);
          expect(pairs.some(([a, c]) => a === b.solution[h.cell] || c === b.solution[h.cell])).toBe(true);
        }
        fill[h.cell] = b.solution[h.cell];
      }
      expect(sawFiveHint || b.lines.some((l) => l.sum === 5)).toBe(true);
      expect(isSolved(b, fill)).toBe(true);
    }
  });
});

describe('Sum Crates level 4 audited stacks', () => {
  it('are every one unique, rule-solvable within the cap and 13 or 14 crates, in every turn and mirror', () => {
    for (const rows of BIG_STACKS)
      for (let turn = 0; turn < 8; turn++) {
        const t = turned(rows, turn);
        const b: Board = {
          rows: t.rows,
          cols: t.cols,
          solution: t.fruit,
          lines: linesFrom(t.rows, t.cols, t.fruit),
          maxFruit: 9,
        };
        expect(b.rows).toBeLessThanOrEqual(6);
        expect(b.cols).toBeLessThanOrEqual(6);
        const h = humanSolve(b);
        expect(h.done).toBe(true);
        expect(h.eliminations).toBeLessThanOrEqual(SPECS[4].cap);
        const crates = b.solution.filter((v) => v > 0).length;
        expect(crates).toBeGreaterThanOrEqual(13);
        expect(crates).toBeLessThanOrEqual(14);
      }
  });
  it('are all different', () => {
    expect(new Set(BIG_STACKS.map((r) => r.join('/'))).size).toBe(BIG_STACKS.length);
  });
});
