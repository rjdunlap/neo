import type { Rng } from '../../engine/random';
import type { Band } from '../../progress/bands';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Lantern Lights' rules (Lights Out, on a pond at dusk). A board is a square of paper lanterns, each lit or dark.
 * Pressing a lantern flips it and the lanterns above, below and beside it; the goal is every lantern lit. A board is a
 * flat array, row by row, `true` for lit.
 *
 * Pressing is its own undo, and the order of presses never matters, so a way to win is just *which* lanterns get
 * pressed an odd number of times: a set of cells. Which sets win is a system of linear equations over two numbers
 * (every dark lantern must be flipped an odd number of times and every lit one an even number), solved exactly
 * below, so the fewest presses for any board is worked out rather than guessed.
 *
 * A pond may have lily pads (level 9): cells with no lantern. A mask, one entry per cell with `false` on a pad, clips
 * every footprint at the pads; a pad is stored lit, never flips, and is never pressed. Without a mask every cell is a
 * lantern, as on levels 1 to 8 and the couch course.
 */
export type Size = 3 | 4 | 5 | 6;
export type Board = readonly boolean[];

/** Which cells hold a lantern: `false` on a lily pad. Undefined means every cell does. */
export type Mask = readonly boolean[];

/** Whether a cell holds a lantern rather than a lily pad. */
export const isLantern = (cell: number, mask?: Mask) => !mask || mask[cell];

/** The lantern and its neighbours, as cell numbers: none on a pad, and a pad beside it is left out. */
export function footprint(size: number, cell: number, mask?: Mask): number[] {
  if (!isLantern(cell, mask)) return [];
  const r = Math.floor(cell / size),
    c = cell % size;
  const out = [cell];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out.filter((k) => isLantern(k, mask)).sort((a, b) => a - b);
}

/** The board after pressing one lantern (a pad changes nothing). */
export function press(board: Board, size: number, cell: number, mask?: Mask): boolean[] {
  const out = board.slice();
  for (const c of footprint(size, cell, mask)) out[c] = !out[c];
  return out;
}

/** The board after pressing each of these lanterns once. */
export const pressAll = (board: Board, size: number, cells: readonly number[], mask?: Mask): boolean[] =>
  cells.reduce<boolean[]>((b, c) => press(b, size, c, mask), board.slice());

export const allLit = (board: Board) => board.every(Boolean);
/** Lit lanterns; a pad is not one. */
export const litCount = (board: Board, mask?: Mask) =>
  board.filter((on, i) => on && isLantern(i, mask)).length;
/** How many lanterns the pond holds. */
export const lanternCount = (size: number, mask?: Mask) => (mask ? mask.filter(Boolean).length : size * size);
export const fullBoard = (size: number): boolean[] => Array<boolean>(size * size).fill(true);

export interface Solution {
  /** Every way to win with the fewest presses: sorted cell lists. */
  best: number[][];
  /** How many presses the fewest takes. */
  weight: number;
  /** How many different sets of presses win at all (2 to the number of free choices). */
  ways: number;
}

/**
 * Solve the board exactly: every set of lanterns whose presses light them all, found by Gaussian elimination over
 * two numbers, with the fewest presses picked out. A set of presses is a way to win; presses beyond it that come in
 * pairs only cancel. Returns null when no set of presses can light the board (a 4 by 4 board that was not built by
 * pressing can be like that; boards made here never are). A pad is never pressed: its row says so.
 */
export function solve(board: Board, size: number, mask?: Mask): Solution | null {
  const n = size * size;
  // Row i: bit j set if pressing lantern j flips lantern i; the last bit is whether lantern i is dark (must flip).
  // Footprints are symmetric, so lantern i's own footprint lists the lanterns whose press reaches it.
  const rows: bigint[] = [];
  for (let i = 0; i < n; i++) {
    if (!isLantern(i, mask)) {
      rows.push(1n << BigInt(i));
      continue;
    }
    let row = board[i] ? 0n : 1n << BigInt(n);
    for (const j of footprint(size, i, mask)) row |= 1n << BigInt(j);
    rows.push(row);
  }
  const bit = (r: bigint, j: number) => (r >> BigInt(j)) & 1n;
  const pivotRow = new Array<number>(n).fill(-1);
  let next = 0;
  for (let col = 0; col < n; col++) {
    let p = -1;
    for (let r = next; r < n; r++)
      if (bit(rows[r], col)) {
        p = r;
        break;
      }
    if (p < 0) continue;
    [rows[next], rows[p]] = [rows[p], rows[next]];
    for (let r = 0; r < n; r++) if (r !== next && bit(rows[r], col)) rows[r] ^= rows[next];
    pivotRow[col] = next++;
  }
  // A row that is all zeros except the answer bit says no set of presses works.
  for (let r = next; r < n; r++) if (bit(rows[r], n)) return null;
  const free = Array.from({ length: n }, (_, c) => c).filter((c) => pivotRow[c] < 0);
  // One way to win with every free lantern left alone, and a "do nothing" pattern for each free lantern.
  const base = new Array<boolean>(n).fill(false);
  for (let c = 0; c < n; c++) if (pivotRow[c] >= 0) base[c] = bit(rows[pivotRow[c]], n) === 1n;
  const nulls = free.map((f) => {
    const v = new Array<boolean>(n).fill(false);
    v[f] = true;
    for (let c = 0; c < n; c++) if (pivotRow[c] >= 0 && bit(rows[pivotRow[c]], f)) v[c] = true;
    return v;
  });
  const ways = 2 ** free.length;
  let weight = Infinity,
    best: number[][] = [];
  for (let mask = 0; mask < ways; mask++) {
    const set = base.slice();
    nulls.forEach((v, k) => {
      if (mask & (1 << k)) for (let c = 0; c < n; c++) set[c] = set[c] !== v[c];
    });
    const cells = set.map((on, c) => (on ? c : -1)).filter((c) => c >= 0);
    if (cells.length < weight) {
      weight = cells.length;
      best = [cells];
    } else if (cells.length === weight) best.push(cells);
  }
  return { best, weight, ways };
}

/** The fewest presses that light the board, or null when none can. */
export const fewestPresses = (board: Board, size: number, mask?: Mask): number | null =>
  solve(board, size, mask)?.weight ?? null;

export interface LanternPlan {
  /** For grown-ups. */
  name: string;
  size: Size;
  /** How many lanterns are pressed to scramble a fresh board, so the fewest to put it right is at most this many. */
  scramble: number;
  /** The fewest presses a board may need: a board is dropped if it turns out easier than this. */
  atLeast: number;
  /** Boards in one round. */
  boards: number;
  /** Lily-pad ponds: each board takes a different one of these shapes (`#` a lantern, ` ` a pad, `size` rows of `size`). */
  shapes?: readonly (readonly string[])[];
  /** Level 10: each lantern steps dark, half lit, lit, so a scramble presses each chosen lantern once or twice. */
  steps?: 3;
}

/**
 * Level 9's pond shapes, all 5 by 5 so each is checked against every set of presses. Each leaves at most four free
 * choices, so `solve` weighs at most sixteen ways.
 */
export const SHAPES: Record<string, readonly string[]> = {
  plus: [' ### ', '#####', '#####', '#####', ' ### '],
  ring: ['#####', '#####', '## ##', '#####', '#####'],
  ell: ['##   ', '##   ', '##   ', '#####', '#####'],
  diamond: ['  #  ', ' ### ', '#####', ' ### ', '  #  '],
};

/** A shape's mask: `true` where a lantern hangs. */
export const shapeMask = (shape: readonly string[]): boolean[] =>
  shape
    .join('')
    .split('')
    .map((ch) => ch !== ' ');

/**
 * The ladder: small boards with a few presses to find, then 4 by 4, then 5 by 5 and 6 by 6 boards that need real
 * planning. A 6 by 6 pond has exactly one winning set, so its fewest is exactly the scramble.
 */
export const PLANS: LanternPlan[] = [
  {
    name: 'A 3 by 3 pond: find the one or two lanterns to press',
    size: 3,
    scramble: 2,
    atLeast: 2,
    boards: 3,
  },
  { name: 'A 3 by 3 pond with a few more presses to find', size: 3, scramble: 4, atLeast: 3, boards: 3 },
  {
    name: 'A 4 by 4 pond with a short way to light every lantern',
    size: 4,
    scramble: 4,
    atLeast: 3,
    boards: 2,
  },
  { name: 'A 4 by 4 pond that takes planning', size: 4, scramble: 7, atLeast: 5, boards: 2 },
  {
    name: 'A 5 by 5 pond with a short way to light every lantern',
    size: 5,
    scramble: 5,
    atLeast: 4,
    boards: 2,
  },
  { name: 'A 5 by 5 pond that takes planning', size: 5, scramble: 10, atLeast: 8, boards: 2 },
  {
    name: 'A 6 by 6 pond with a short way to light every lantern',
    size: 6,
    scramble: 7,
    atLeast: 7,
    boards: 2,
  },
  { name: 'A 6 by 6 pond that takes planning', size: 6, scramble: 12, atLeast: 12, boards: 2 },
  {
    name: 'Lily-pad ponds: a shaped pond where the pads stop the flips',
    size: 5,
    scramble: 6,
    atLeast: 5,
    boards: 2,
    shapes: Object.values(SHAPES),
  },
  {
    name: 'Half-lit lanterns: each press steps a lantern dark, half lit, lit',
    size: 4,
    scramble: 4,
    atLeast: 6,
    boards: 2,
    steps: 3,
  },
  {
    name: 'Five by five, three steps: half-lit lanterns on a 5 by 5 pond',
    size: 5,
    scramble: 6,
    atLeast: 8,
    boards: 2,
    steps: 3,
  },
];

/**
 * Lantern Lake's grown-up puzzle. The island plays it by touch; couch play drives the same board with a controller. School
 * plays the two 3 by 3 ponds.
 */
export const LEVELS: BandLevels = { school: { min: 1, max: 2 }, grownup: { min: 1, max: 11 } };

/**
 * School only: the press count on one pond at which, still unlit, she is told once where Hint is (the fewest plus six).
 * Null at every other band, where a long wander is left alone.
 */
export const stuckAt = (band: Band, par: number): number | null => (band === 'school' ? par + 6 : null);

export const planFor = (level: number): LanternPlan => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

export interface Pond {
  board: boolean[];
  size: Size;
  /** The fewest presses that light every lantern. */
  par: number;
  /** Lily pads: `false` on a pad. Absent on a pond of lanterns only. */
  mask?: boolean[];
  /** Level 10's three-step lanterns (0 dark, 1 half, 2 lit); `board` then says which are fully lit. */
  steps?: number[];
}

/**
 * Light every lantern, then press `scramble` different lanterns at random: a board that can always be put right. A
 * lily-pad pond takes the given shape, or the plan's first.
 */
export function makePond(plan: LanternPlan, rng: Rng, shape = plan.shapes?.[0]): Pond {
  if (plan.steps === 3) return makeStepPond(plan, rng);
  const n = plan.size * plan.size,
    mask = shape ? shapeMask(shape) : undefined;
  const lanterns = Array.from({ length: n }, (_, i) => i).filter((i) => isLantern(i, mask));
  for (let attempt = 0; attempt < 300; attempt++) {
    const cells = rng.shuffle(lanterns.slice()).slice(0, plan.scramble);
    const board = pressAll(fullBoard(plan.size), plan.size, cells, mask);
    if (allLit(board)) continue;
    const par = fewestPresses(board, plan.size, mask);
    if (par !== null && par >= plan.atLeast)
      return mask ? { board, size: plan.size, par, mask } : { board, size: plan.size, par };
  }
  throw new Error(`could not make a pond for ${plan.name}`);
}

/** A round's ponds; on a lily-pad level each takes a different shape. */
export function makePonds(plan: LanternPlan, rng: Rng): Pond[] {
  const shapes = plan.shapes ? rng.shuffle(plan.shapes.slice()) : [];
  return Array.from({ length: plan.boards }, (_, k) =>
    makePond(plan, rng, shapes[k % Math.max(1, shapes.length)]),
  );
}

/** A board from its picture: `*` for a lit lantern, `.` for a dark one, ` ` for a lily pad. */
export function parsePond(rows: readonly string[]): Pond {
  const size = rows.length as Size;
  if (![3, 4, 5, 6].includes(size) || rows.some((r) => r.length !== size))
    throw new Error('a pond is a square, 3 to 6 lanterns across');
  const cells = rows.join('').split('');
  const mask = cells.includes(' ') ? cells.map((ch) => ch !== ' ') : undefined;
  // A pad is stored lit, so it never stands between her and a lit pond.
  const board = cells.map((ch) => ch !== '.');
  const par = fewestPresses(board, size, mask);
  if (par === null) throw new Error('this pond cannot be lit');
  return mask ? { board, size, par, mask } : { board, size, par };
}

export const formatPond = (board: Board, size: number, mask?: Mask): string[] =>
  Array.from({ length: size }, (_, r) =>
    board
      .slice(r * size, r * size + size)
      .map((on, c) => (!isLantern(r * size + c, mask) ? ' ' : on ? '*' : '.'))
      .join(''),
  );

/** Whether the pond has exactly one fewest-press way to light it from here, or several: the hint line names which. */
export type HintKind = 'one' | 'many';

export interface Hint {
  /** The lantern to try: in one of the fewest-press ways. */
  cell: number;
  kind: HintKind;
}

/**
 * Where a hint should point: a lantern in one of the fewest-press ways to light the board from here, and whether that
 * way is the only one. Pressing it always brings the fewest down by exactly one, so a hint never leads away from the
 * finish.
 */
export function namedHint(board: Board, size: number, near = 0, mask?: Mask): Hint | null {
  const s = solve(board, size, mask);
  if (!s || !s.weight) return null;
  const options = s.best.flat();
  // With several ways to win, the lantern closest to where she is looking.
  const dist = (c: number) =>
    Math.abs(Math.floor(c / size) - Math.floor(near / size)) + Math.abs((c % size) - (near % size));
  return {
    cell: options.sort((a, b) => dist(a) - dist(b) || a - b)[0],
    kind: s.best.length === 1 ? 'one' : 'many',
  };
}

/** The lantern a hint points at (the bot and the demo read only this). */
export const hintFor = (board: Board, size: number, near = 0, mask?: Mask): number | null =>
  namedHint(board, size, near, mask)?.cell ?? null;

/**
 * "Show me a short way": the lanterns the replay presses, in order, from the pond as it began. Always the first of the
 * fewest-press ways, so the same pond always replays the same way; null for a pond that is already lit or cannot be.
 */
export function shortWay(board: Board, size: number, mask?: Mask): number[] | null {
  const s = solve(board, size, mask);
  return s && s.weight ? s.best[0].slice() : null;
}

/* ---------------------------------------------------------------------------------------------- */
/* Level 10: half-lit lanterns                                                                     */
/* ---------------------------------------------------------------------------------------------- */

/**
 * A three-step board: each lantern 0 dark, 1 half lit, 2 lit. A press moves a lantern and its neighbours one step on,
 * and a lit one round to dark, so three presses of one lantern put the pond back and a way to win is a count of 0, 1
 * or 2 presses per lantern. Levels 1 to 9 keep the boolean board above; nothing here touches them.
 */
export type StepBoard = readonly number[];
export const LIT_STEP = 2;

export const fullSteps = (size: number): number[] => Array<number>(size * size).fill(LIT_STEP);
export const stepsLit = (board: StepBoard) => board.every((s) => s === LIT_STEP);
/** Which lanterns are fully lit: what the counts and the boolean checks read. */
export const litOf = (board: StepBoard): boolean[] => board.map((s) => s === LIT_STEP);

/** The board after pressing one lantern `times` times (Undo is two more presses: a step back). */
export function pressStep(board: StepBoard, size: number, cell: number, times = 1): number[] {
  const out = board.slice();
  for (const c of footprint(size, cell)) out[c] = (out[c] + times) % 3;
  return out;
}

/** The board after pressing each listed lantern once; a lantern listed twice is pressed twice. */
export const pressSteps = (board: StepBoard, size: number, cells: readonly number[]): number[] =>
  cells.reduce<number[]>((b, c) => pressStep(b, size, c), board.slice());

/**
 * Solve a three-step board exactly by Gaussian elimination over three numbers: every lantern's footprint presses must
 * add up to what it lacks, `(2 - step) mod 3`. Every free choice is tried, so `best` holds every fewest way. A way is a
 * sorted cell list in which a lantern pressed twice appears twice, so a replay presses it twice in a row.
 */
export function solveSteps(board: StepBoard, size: number): Solution | null {
  const n = size * size;
  // Row i: coefficients of each lantern's presses on lantern i, then what lantern i lacks.
  const rows = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    for (const j of footprint(size, i)) row[j] = 1;
    row[n] = (LIT_STEP - board[i] + 3) % 3;
    return row;
  });
  // Over three numbers, 1 and 2 are each their own inverse.
  const inv = [0, 1, 2];
  const pivotRow = new Array<number>(n).fill(-1);
  let next = 0;
  for (let col = 0; col < n; col++) {
    const p = rows.findIndex((r, k) => k >= next && r[col] !== 0);
    if (p < 0) continue;
    [rows[next], rows[p]] = [rows[p], rows[next]];
    const k = inv[rows[next][col]];
    rows[next] = rows[next].map((v) => (v * k) % 3);
    for (let r = 0; r < n; r++) {
      const f = rows[r][col];
      if (r === next || !f) continue;
      rows[r] = rows[r].map((v, j) => (((v - f * rows[next][j]) % 3) + 3) % 3);
    }
    pivotRow[col] = next++;
  }
  for (let r = next; r < n; r++) if (rows[r][n]) return null;
  const free = Array.from({ length: n }, (_, c) => c).filter((c) => pivotRow[c] < 0);
  const ways = 3 ** free.length;
  let weight = Infinity,
    best: number[][] = [];
  for (let m = 0; m < ways; m++) {
    const counts = new Array<number>(n).fill(0);
    let rest = m;
    for (const f of free) {
      counts[f] = rest % 3;
      rest = Math.floor(rest / 3);
    }
    for (let c = 0; c < n; c++) {
      const r = pivotRow[c];
      if (r < 0) continue;
      let v = rows[r][n];
      for (const f of free) v -= rows[r][f] * counts[f];
      counts[c] = ((v % 3) + 3) % 3;
    }
    const cells = counts.flatMap((k, c) => Array<number>(k).fill(c));
    if (cells.length < weight) {
      weight = cells.length;
      best = [cells];
    } else if (cells.length === weight) best.push(cells);
  }
  return { best, weight, ways };
}

/**
 * Light every lantern, then press `scramble` different lanterns once or twice each at random. A board still all lit,
 * or one that needs fewer than `atLeast` presses, is dropped.
 */
export function makeStepPond(plan: LanternPlan, rng: Rng): Pond {
  const n = plan.size * plan.size,
    cells = Array.from({ length: n }, (_, i) => i);
  for (let attempt = 0; attempt < 300; attempt++) {
    let steps = fullSteps(plan.size);
    for (const c of rng.shuffle(cells.slice()).slice(0, plan.scramble))
      steps = pressStep(steps, plan.size, c, rng.chance(0.5) ? 1 : 2);
    if (stepsLit(steps)) continue;
    const par = solveSteps(steps, plan.size)?.weight ?? null;
    if (par !== null && par >= plan.atLeast) return { board: litOf(steps), size: plan.size, par, steps };
  }
  throw new Error(`could not make a pond for ${plan.name}`);
}

/** Level 10's hint names one way, a few, or that the short way presses the glowing lantern twice. */
export interface StepHint {
  cell: number;
  kind: HintKind | 'twice';
}

/**
 * The hint on a three-step board: the lantern nearest where she is looking among the fewest ways, as on levels 1 to
 * 9. When the way it came from presses that lantern twice, the line says so. Pressing it always leaves a way one
 * press shorter.
 */
export function namedStepHint(board: StepBoard, size: number, near = 0): StepHint | null {
  const s = solveSteps(board, size);
  if (!s || !s.weight) return null;
  const dist = (c: number) =>
    Math.abs(Math.floor(c / size) - Math.floor(near / size)) + Math.abs((c % size) - (near % size));
  const options = s.best.flatMap((way, w) => way.map((cell) => ({ cell, w })));
  const pick = options.sort((a, b) => dist(a.cell) - dist(b.cell) || a.cell - b.cell || a.w - b.w)[0];
  const twice = s.best[pick.w].filter((c) => c === pick.cell).length === 2;
  return { cell: pick.cell, kind: twice ? 'twice' : s.best.length === 1 ? 'one' : 'many' };
}

/** "Show me a short way" on a three-step pond: the first fewest way, a twice-lantern pressed twice in a row. */
export function shortStepWay(board: StepBoard, size: number): number[] | null {
  const s = solveSteps(board, size);
  return s && s.weight ? s.best[0].slice() : null;
}
