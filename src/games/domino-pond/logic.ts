import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export type Level = 1 | 2 | 3 | 4;
export type Direction = 0 | 1 | 2 | 3;
export type Stone = { id: number; dots: readonly [number, number] };
export type Placement = { stone: number; anchor: number; direction: Direction };
export type Clue = {
  cells: readonly number[];
  relation: 'match' | 'equal' | 'less' | 'more';
  target: number;
};
export type Board = {
  level: Level;
  columns: number;
  cells: readonly number[];
  stones: readonly Stone[];
  clues: readonly Clue[];
};
const DESCRIPTIONS = [
  'Match the dots on both ends of two stepping stones.',
  'Lay stones so each row adds up to its number.',
  'Lay stones so each column meets its comparison sign.',
  'Lay six stones so every row and every column meets its sign.',
];
export const LEVELS: BandLevels = {
  prek: { min: 1, max: 1 },
  school: { min: 2, max: 2 },
  grownup: { min: 3, max: 4 },
};
export const describeLevel = (level: number) => DESCRIPTIONS[level - 1] ?? DESCRIPTIONS[0];

const STEPS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;
const MASKS = [
  [0, 1, 3, 4],
  [0, 1, 2, 3],
  [0, 1, 2, 3, 4, 5],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
] as const;
const PATCHES: readonly (readonly (readonly number[])[])[] = [
  [[0], [1], [3], [4]],
  [
    [0, 1],
    [2, 3],
  ],
  [
    [0, 3],
    [1, 4],
    [2, 5],
  ],
  // Level 4: the three rows, then the four columns.
  [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10, 11],
    [0, 4, 8],
    [1, 5, 9],
    [2, 6, 10],
    [3, 7, 11],
  ],
] as const;

export function directions(board: Board, stone: Stone): Direction[] {
  if (board.level === 1) return [0, 2];
  return stone.dots[0] === stone.dots[1] ? [0, 1] : [0, 1, 2, 3];
}

export function ends(board: Board, move: Placement): [number, number] {
  const [dx, dy] = STEPS[move.direction];
  const x = (move.anchor % board.columns) + dx;
  const other = x < 0 || x >= board.columns ? -1 : move.anchor + dx + dy * board.columns;
  return [move.anchor, other];
}

export function fits(board: Board, placed: readonly Placement[], move: Placement): boolean {
  const stone = board.stones.find((stone) => stone.id === move.stone);
  if (!stone || !directions(board, stone).includes(move.direction)) return false;
  const cells = ends(board, move);
  return (
    cells.every((cell) => board.cells.includes(cell)) &&
    placed.every(
      (other) => other.stone !== move.stone && ends(board, other).every((cell) => !cells.includes(cell)),
    )
  );
}

export function tilings(board: Board): Placement[][] {
  const options = board.stones.flatMap((stone) =>
    board.cells.flatMap((anchor) =>
      directions(board, stone)
        .map((direction) => ({ stone: stone.id, anchor, direction }))
        .filter((move) => fits(board, [], move)),
    ),
  );
  const complete: Placement[][] = [];
  function fill(placed: Placement[], empty: readonly number[]) {
    if (empty.length === 0) {
      complete.push(placed);
      return;
    }
    for (const move of options) {
      const cells = ends(board, move);
      if (
        cells.includes(empty[0]) &&
        cells.every((cell) => empty.includes(cell)) &&
        placed.every((other) => other.stone !== move.stone)
      ) {
        fill(
          [...placed, move],
          empty.filter((cell) => !cells.includes(cell)),
        );
      }
    }
  }
  fill([], board.cells);
  return complete;
}

export function counts(board: Board, placed: readonly Placement[]): Map<number, number> {
  const values = new Map<number, number>();
  for (const move of placed) {
    const stone = board.stones.find((stone) => stone.id === move.stone);
    ends(board, move).forEach((cell, end) => values.set(cell, stone?.dots[end] ?? 0));
  }
  return values;
}

function passes(clue: Clue, values: ReadonlyMap<number, number>): boolean {
  if (clue.relation === 'match') return (values.get(clue.cells[0]) ?? clue.target) === clue.target;
  if (!clue.cells.every((cell) => values.has(cell))) return false;
  const total = clue.cells.reduce((sum, cell) => sum + (values.get(cell) ?? 0), 0);
  if (clue.relation === 'less') return total < clue.target;
  if (clue.relation === 'more') return total > clue.target;
  return total === clue.target;
}

export function unmetClues(board: Board, placed: readonly Placement[]): Clue[] {
  const values = counts(board, placed);
  return board.clues.filter((clue) => !passes(clue, values));
}

export function isSolved(board: Board, placed: readonly Placement[]): boolean {
  return (
    placed.length === board.stones.length &&
    placed.length * 2 === board.cells.length &&
    placed.every((move, i) => fits(board, placed.slice(0, i), move)) &&
    unmetClues(board, placed).length === 0
  );
}

function sameMove(a: Placement, b: Placement) {
  return a.stone === b.stone && a.anchor === b.anchor && a.direction === b.direction;
}

export function hintFor(
  board: Board,
  placed: readonly Placement[],
  solutions = tilings(board).filter((moves) => unmetClues(board, moves).length === 0),
): { kind: 'place' | 'remove'; move: Placement } | null {
  let best: Placement[] | undefined;
  let keep = -1;
  for (const solution of solutions) {
    const retained = placed.filter((current) => solution.some((move) => sameMove(current, move))).length;
    if (retained <= keep) continue;
    best = solution;
    keep = retained;
  }
  if (!best) return null;
  const remove = placed.find((current) => !best.some((move) => sameMove(current, move)));
  if (remove) return { kind: 'remove', move: remove };
  const next = best.find((move) => !placed.some((current) => sameMove(current, move)));
  return next ? { kind: 'place', move: next } : null;
}

function blank(level: Level, dots: readonly Stone['dots'][]): Board {
  return {
    level,
    columns: [5, 2, 3, 4][level - 1],
    cells: MASKS[level - 1],
    stones: dots.map((pair, id) => ({ id, dots: pair })),
    clues: [],
  };
}

function withClues(board: Board, moves: readonly Placement[], offsets: readonly [number, number]): Board {
  const values = counts(board, moves);
  const clues = PATCHES[board.level - 1].map((cells, i): Clue => {
    const total = cells.reduce((sum, cell) => sum + (values.get(cell) ?? 0), 0);
    if (board.level === 1) return { cells, relation: 'match', target: total };
    if (board.level === 2 || i === 1) return { cells, relation: 'equal', target: total };
    return i === 0
      ? { cells, relation: 'less', target: total + offsets[0] }
      : { cells, relation: 'more', target: total - offsets[1] };
  });
  return { ...board, clues };
}

export function sampleBoard(level: Level): Board {
  if (level === 4) return gridBoard(SAMPLE_4.stones, SAMPLE_4.relations, SAMPLE_4.targets);
  const pairs = [
    [
      [3, 1],
      [2, 4],
    ],
    [
      [1, 2],
      [2, 3],
    ],
    [
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  ] as const;
  const anchors = [
    [1, 4],
    [0, 2],
    [0, 1, 2],
  ][level - 1];
  const direction = ([2, 0, 1] as const)[level - 1];
  const board = blank(level, pairs[level - 1]);
  return withClues(
    board,
    anchors.map((anchor, stone) => ({ anchor, stone, direction })),
    [1, 2],
  );
}

const PAIRS: Stone['dots'][] = [
  [1, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 2],
  [2, 3],
  [2, 4],
  [3, 3],
  [3, 4],
  [4, 4],
];

/** Whether the dots laid so far can still meet `clue` (each empty cell will hold 1 to 4). */
function stillPossible(clue: Clue, values: ReadonlyMap<number, number>): boolean {
  let sum = 0;
  let open = 0;
  for (const cell of clue.cells) {
    const v = values.get(cell);
    if (v === undefined) open++;
    else sum += v;
  }
  if (clue.relation === 'match') return open > 0 || sum === clue.target;
  if (clue.relation === 'less') return sum + open < clue.target;
  if (clue.relation === 'more') return sum + 4 * open > clue.target;
  return sum + open <= clue.target && sum + 4 * open >= clue.target;
}

/**
 * Every complete placement that meets every clue, up to `limit`, by filling the first empty cell and pruning on the clues
 * (level 4's 3×4 pond has half a million plain tilings, too many to list and filter like the smaller ponds).
 */
export function solve(board: Board, limit = Infinity): Placement[][] {
  const out: Placement[][] = [];
  const values = new Map<number, number>();
  const used = new Set<number>();
  const placed: Placement[] = [];
  const go = () => {
    if (out.length >= limit) return;
    const empty = board.cells.find((cell) => !values.has(cell));
    if (empty === undefined) {
      out.push([...placed]);
      return;
    }
    for (const stone of board.stones) {
      if (used.has(stone.id)) continue;
      for (const direction of directions(board, stone)) {
        // The stone covers `empty` either with its marked end there, or with its far end there (laid from the neighbour).
        const [dx, dy] = STEPS[direction];
        for (const anchor of [empty, empty - dx - dy * board.columns]) {
          const move = { stone: stone.id, anchor, direction };
          const cells = ends(board, move);
          if (!cells.includes(empty) || !fits(board, placed, move)) continue;
          if (cells.some((cell) => values.has(cell))) continue;
          cells.forEach((cell, end) => values.set(cell, stone.dots[end]));
          if (board.clues.every((clue) => stillPossible(clue, values))) {
            used.add(stone.id);
            placed.push(move);
            go();
            placed.pop();
            used.delete(stone.id);
          }
          for (const cell of cells) values.delete(cell);
        }
      }
    }
  };
  go();
  return out;
}

/** Level 4's audited pond: six stones, rows 11, 9 and 16, columns <8, >8, =10 and =9; one way to lay it. */
const SAMPLE_4: {
  stones: Stone['dots'][];
  values: number[];
  relations: Clue['relation'][];
  targets: number[];
} = {
  stones: [
    [1, 4],
    [3, 3],
    [2, 2],
    [3, 4],
    [2, 4],
    [4, 4],
  ],
  values: [1, 4, 3, 3, 2, 2, 3, 2, 4, 4, 4, 4],
  relations: ['equal', 'equal', 'equal', 'less', 'more', 'equal', 'equal'],
  targets: [11, 9, 16, 8, 8, 10, 9],
};

function gridBoard(
  stones: readonly Stone['dots'][],
  relations: readonly Clue['relation'][],
  targets: readonly number[],
) {
  const board = blank(4, stones);
  const clues = PATCHES[3].map((cells, i): Clue => ({ cells, relation: relations[i], target: targets[i] }));
  return { ...board, clues };
}

/** The 3×4 pond's plain tilings, as cell pairs (eleven of them). */
const GRID_TILINGS: [number, number][][] = (() => {
  const out: [number, number][][] = [];
  const taken = new Array<boolean>(12).fill(false);
  const acc: [number, number][] = [];
  const go = () => {
    const e = taken.indexOf(false);
    if (e < 0) {
      out.push([...acc]);
      return;
    }
    for (const o of [e % 4 === 3 ? -1 : e + 1, e + 4]) {
      if (o < 0 || o >= 12 || taken[o]) continue;
      taken[e] = taken[o] = true;
      acc.push([e, o]);
      go();
      acc.pop();
      taken[e] = taken[o] = false;
    }
  };
  go();
  return out;
})();

/**
 * Level 4: six different stones laid at random, a sum for each row, and for the columns two exact sums, one fewer-than and
 * one more-than (off by 1 or 2). Kept only when exactly one way of laying the stones meets every sign.
 */
function gridPond(rng: Rng, attempts: number): Board {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const stones = rng.shuffle([...PAIRS]).slice(0, 6);
    const values = new Array<number>(12).fill(0);
    rng.pick(GRID_TILINGS).forEach(([a, b], i) => {
      const [p, q] = rng.chance(0.5) ? stones[i] : [stones[i][1], stones[i][0]];
      values[a] = p;
      values[b] = q;
    });
    const relations: Clue['relation'][] = [
      'equal',
      'equal',
      'equal',
      ...rng.shuffle(['equal', 'equal', 'less', 'more'] as const),
    ];
    const targets = PATCHES[3].map((cells, i) => {
      const total = cells.reduce((sum, cell) => sum + values[cell], 0);
      return relations[i] === 'less'
        ? total + rng.int(1, 2)
        : relations[i] === 'more'
          ? total - rng.int(1, 2)
          : total;
    });
    const board = gridBoard(stones, relations, targets);
    if (solve(board, 2).length === 1) return { ...board, stones: rng.shuffle([...board.stones]) };
  }
  const f = SAMPLE_4;
  return gridBoard(f.stones, f.relations, f.targets);
}

export function makeBoard(level: Level, rng: Rng, attempts = 24): Board {
  if (level === 4) {
    const board = gridPond(rng, attempts * 1000);
    return attempts > 0 ? board : { ...board, stones: rng.shuffle([...board.stones]) };
  }
  for (let attempt = 0; attempt < attempts; attempt++) {
    const pool = level === 1 ? PAIRS.filter(([a, b]) => a !== b) : PAIRS;
    const pairs = rng.shuffle([...pool]).slice(0, level === 3 ? 3 : 2);
    const empty = blank(
      level,
      pairs.map(([a, b]) => (rng.chance(0.5) ? [a, b] : [b, a])),
    );
    const arrangements = tilings(empty);
    const board = withClues(empty, rng.pick(arrangements), [rng.int(1, 2), rng.int(1, 2)]);
    const results = arrangements.map((moves) => unmetClues(board, moves));
    if (results.every((clues) => clues.length === 0)) continue;
    if (level === 2 && board.clues[0].target === board.clues[1].target) continue;
    if (
      level === 2 &&
      !arrangements.some(
        (moves, i) =>
          results[i].length > 0 &&
          moves.some((move) =>
            arrangements.every(
              (option, j) => results[j].length > 0 || !option.some((good) => sameMove(move, good)),
            ),
          ),
      )
    )
      continue;
    if (
      level === 3 &&
      board.clues.some(
        (clue) => clue.target < 2 || clue.target > 7 || !results.some((missed) => missed.includes(clue)),
      )
    )
      continue;
    return { ...board, stones: rng.shuffle([...board.stones]) };
  }
  const fallback = sampleBoard(level);
  return { ...fallback, stones: rng.shuffle([...fallback.stones]) };
}
