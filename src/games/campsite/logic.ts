import type { BandLevels } from '../../progress/difficulty';

/**
 * School plays the authored board, then level 3's bigger camp (docs/definitions/campsite-3.md); grown-ups meet the bigger
 * camp on the way to level 2's big ones (docs/definitions/campsite-2.md).
 */
export const LEVELS: BandLevels = {
  school: { min: 1, max: 3, order: [1, 3] },
  grownup: { min: 1, max: 3, order: [1, 3, 2] },
};

export const describeLevel = (level: number) =>
  level === 3
    ? 'Bigger camp: 5×5, five trees, the same rules; look for a forced line or a forced tree'
    : level >= 2
      ? 'Big camp: 7×7, eight trees, the same rules; read the counts to find the tents one at a time'
      : 'Pitch the tents: 4×4 camp, three trees, a tent beside each tree, row and column counts, no tents touching';

/** Level 1's side. Every helper takes the camp's side `n`, 4 unless told. */
export const N = 4;
/** Square index from a row and column counted from 1, as the definition writes them (R1C2 is `at(1, 2)`). */
export const at = (row: number, col: number, n = N) => (row - 1) * n + (col - 1);
export const rowOf = (s: number, n = N) => Math.floor(s / n);
export const colOf = (s: number, n = N) => s % n;

export interface Camp {
  /** The camp's side: 4 at level 1, 7 at level 2. */
  n: number;
  /** Tree squares, fixed. */
  trees: number[];
  /** Tents wanted in each row, top first. */
  rows: number[];
  /** Tents wanted in each column, left first. */
  cols: number[];
  /** The one answer, in the order the deductions find it. */
  solution: number[];
}

/** The authored opening board, used on every round and replay. */
export const CAMP: Camp = {
  n: 4,
  trees: [at(1, 1), at(2, 3), at(2, 4)],
  rows: [2, 0, 1, 0],
  cols: [0, 1, 1, 1],
  solution: [at(1, 2), at(3, 3), at(1, 4)],
};

/** The board that meets every count and pairs every tree but has two tents touching: the scripted wrong answer. */
export const TOUCHING_BOARD = [at(1, 2), at(1, 3), at(3, 4)];

/** One tent per tree. */
export const TENTS = CAMP.trees.length;

/** The orthogonal neighbours of a square. */
export function sides(s: number, n = N): number[] {
  const r = rowOf(s, n);
  const c = colOf(s, n);
  const out: number[] = [];
  if (r > 0) out.push(s - n);
  if (c > 0) out.push(s - 1);
  if (c < n - 1) out.push(s + 1);
  if (r < n - 1) out.push(s + n);
  return out;
}

/** Grass squares beside a tree: where its tent may go. */
export const treeSides = (camp: Camp, tree: number) =>
  sides(tree, camp.n).filter((s) => !camp.trees.includes(s));

export const touches = (a: number, b: number, n = N) =>
  a !== b && Math.abs(rowOf(a, n) - rowOf(b, n)) <= 1 && Math.abs(colOf(a, n) - colOf(b, n)) <= 1;

/** Every pair of tents that meet along an edge or at a corner. */
export function touchingPairs(tents: readonly number[], n = N): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < tents.length; i++)
    for (let j = i + 1; j < tents.length; j++)
      if (touches(tents[i], tents[j], n)) out.push([tents[i], tents[j]]);
  return out;
}

export const countIn = (tents: readonly number[], axis: 'row' | 'col', line: number, n = N) =>
  tents.filter((t) => (axis === 'row' ? rowOf(t, n) : colOf(t, n)) === line).length;

/** The first row, then the first column, whose tent count differs from its sign. */
export function countError(
  camp: Camp,
  tents: readonly number[],
): { axis: 'row' | 'col'; line: number } | null {
  const n = camp.n;
  for (let r = 0; r < n; r++)
    if (countIn(tents, 'row', r, n) !== camp.rows[r]) return { axis: 'row', line: r };
  for (let c = 0; c < n; c++)
    if (countIn(tents, 'col', c, n) !== camp.cols[c]) return { axis: 'col', line: c };
  return null;
}

/**
 * Gives each tree its own tent beside it, whatever order the tents went up (a bipartite matching). Returns the pairing,
 * or the trees left out: one tree alone has no tent beside it; two or more are competing for too few tents.
 */
export function pairTrees(
  camp: Camp,
  tents: readonly number[],
): { ok: true; tentOf: Map<number, number> } | { ok: false; trees: number[] } {
  const treeOfTent = new Map<number, number>();
  const tryTree = (tree: number, seen: Set<number>): boolean => {
    for (const s of sides(tree, camp.n)) {
      if (!tents.includes(s) || seen.has(s)) continue;
      seen.add(s);
      const owner = treeOfTent.get(s);
      if (owner === undefined || tryTree(owner, seen)) {
        treeOfTent.set(s, tree);
        return true;
      }
    }
    return false;
  };
  const left = camp.trees.filter((tree) => !tryTree(tree, new Set()));
  if (left.length === 0) {
    const tentOf = new Map<number, number>();
    for (const [tent, tree] of treeOfTent) tentOf.set(tree, tent);
    return { ok: true, tentOf };
  }
  // A tree with no tent beside it at all is named alone; otherwise every tree reaching only the contested tents.
  const lonely = left.find((tree) => !sides(tree, camp.n).some((s) => tents.includes(s)));
  if (lonely !== undefined) return { ok: false, trees: [lonely] };
  const contested = new Set(left.flatMap((tree) => sides(tree, camp.n).filter((s) => tents.includes(s))));
  return {
    ok: false,
    trees: camp.trees.filter((tree) => sides(tree, camp.n).some((s) => contested.has(s))),
  };
}

export type Verdict =
  | { kind: 'short'; left: number }
  | { kind: 'touch'; pair: [number, number] }
  | { kind: 'count'; axis: 'row' | 'col'; line: number }
  | { kind: 'pairing'; trees: number[] }
  | { kind: 'solved' };

/** Check camp: fewer than three tents, then touching, then a wrong count, then trees without their own tent. */
export function judge(camp: Camp, tents: readonly number[]): Verdict {
  const want = camp.trees.length;
  if (tents.length < want) return { kind: 'short', left: want - tents.length };
  const pair = touchingPairs(tents, camp.n)[0];
  if (pair) return { kind: 'touch', pair };
  const count = countError(camp, tents);
  if (count) return { kind: 'count', ...count };
  const paired = pairTrees(camp, tents);
  if (!paired.ok) return { kind: 'pairing', trees: paired.trees };
  return { kind: 'solved' };
}

/** A board's identity whatever order its tents went up. */
export const campKey = (tents: readonly number[]) => [...tents].sort((a, b) => a - b).join(',');

/**
 * Miss accounting for Check camp: a full wrong board counts once the first time it is checked in the round; a part-full
 * board, or one already checked, is free. Returns whether this check is a new miss.
 */
export function checkCounts(checked: Set<string>, camp: Camp, tents: readonly number[]): boolean {
  if (tents.length < camp.trees.length) return false;
  const v = judge(camp, tents);
  if (v.kind === 'solved') return false;
  const key = campKey(tents);
  if (checked.has(key)) return false;
  checked.add(key);
  return true;
}

export type Step = 'first' | 'second' | 'third';
export type Hint =
  | { kind: 'pack'; cell: number }
  | { kind: 'pitch'; cell: number; step: Step; also: { tree?: number; row?: number } };

/** What each deduction points at as well as its square: the tree it serves, and the count it leans on. */
const STEPS: { step: Step; tree: number; row?: number }[] = [
  { step: 'first', tree: at(1, 1), row: 1 },
  { step: 'second', tree: at(2, 3) },
  { step: 'third', tree: at(2, 4), row: 2 },
];

/** The next help: the first tent (in row order) outside the answer comes down; otherwise the next square in deduction order. */
export function hintFor(camp: Camp, tents: readonly number[]): Hint | null {
  const wrong = [...tents].sort((a, b) => a - b).find((t) => !camp.solution.includes(t));
  if (wrong !== undefined) return { kind: 'pack', cell: wrong };
  const i = camp.solution.findIndex((s) => !tents.includes(s));
  if (i < 0) return null;
  const { step, tree, row } = STEPS[i];
  return { kind: 'pitch', cell: camp.solution[i], step, also: row === undefined ? { tree } : { tree, row } };
}

/** Every way to choose `k` of the grass squares, for the uniqueness test. */
export function choices(camp: Camp, k = TENTS): number[][] {
  const grass = Array.from({ length: camp.n * camp.n }, (_, s) => s).filter((s) => !camp.trees.includes(s));
  const out: number[][] = [];
  const pick = (from: number, chosen: number[]) => {
    if (chosen.length === k) {
      out.push([...chosen]);
      return;
    }
    for (let i = from; i < grass.length; i++) pick(i + 1, [...chosen, grass[i]]);
  };
  pick(0, []);
  return out;
}

export type PackWhy = 'zero-row' | 'zero-col' | 'no-tree' | 'in-the-way';

/** Why a tent outside the answer comes down, from the board she can see: a zero sign, no tree beside it, or in another tree's way. */
export function packWhy(camp: Camp, cell: number): PackWhy {
  if (camp.rows[rowOf(cell, camp.n)] === 0) return 'zero-row';
  if (camp.cols[colOf(cell, camp.n)] === 0) return 'zero-col';
  if (!sides(cell, camp.n).some((s) => camp.trees.includes(s))) return 'no-tree';
  return 'in-the-way';
}

/* Level 2: big camps ------------------------------------------------------------------------------------------ */

/** Why the rule solver pitches a tent: a row or column with exactly as many open squares as tents still wanted, or a tree
 * with no tent beside it and one open square left. */
export type BigWhy = 'row' | 'col' | 'tree';
export interface BigStep {
  cell: number;
  why: BigWhy;
  /** The row, column or tree the step leans on. */
  line: number;
}

/**
 * The rule solver: only what a person does on paper. A square is ruled out when it is beside no tree, in a line whose
 * count is met (a zero line from the start), or touching a tent (corners too). A tent goes in when a line's open squares
 * are exactly the tents it still wants, or when a tree with no tent beside it has one open square left.
 */
export function solveBig(camp: Camp): { steps: BigStep[]; tents: number[]; done: boolean } {
  const n = camp.n;
  const tents: number[] = [];
  const steps: BigStep[] = [];
  const all = Array.from({ length: n * n }, (_, s) => s);
  const open = (s: number) => {
    if (camp.trees.includes(s) || tents.includes(s)) return false;
    if (!sides(s, n).some((t) => camp.trees.includes(t))) return false;
    if (countIn(tents, 'row', rowOf(s, n), n) >= camp.rows[rowOf(s, n)]) return false;
    if (countIn(tents, 'col', colOf(s, n), n) >= camp.cols[colOf(s, n)]) return false;
    return !tents.some((t) => touches(t, s, n));
  };
  const pitch = (cell: number, why: BigWhy, line: number) => {
    tents.push(cell);
    steps.push({ cell, why, line });
  };
  for (let guard = 0; guard < n * n && tents.length < camp.trees.length; guard++) {
    let moved = false;
    for (const axis of ['row', 'col'] as const) {
      for (let k = 0; k < n && !moved; k++) {
        const want = (axis === 'row' ? camp.rows : camp.cols)[k] - countIn(tents, axis, k, n);
        if (want <= 0) continue;
        const free = all.filter((s) => (axis === 'row' ? rowOf(s, n) : colOf(s, n)) === k && open(s));
        // Open squares that touch each other cannot both take a tent; only a line of apart squares is forced.
        if (free.length === want && touchingPairs(free, n).length === 0) {
          pitch(free[0], axis, k);
          moved = true;
        }
      }
      if (moved) break;
    }
    if (!moved)
      for (const tree of camp.trees) {
        if (sides(tree, n).some((t) => tents.includes(t))) continue;
        const free = sides(tree, n).filter(open);
        if (free.length === 1) {
          pitch(free[0], 'tree', tree);
          moved = true;
          break;
        }
      }
    if (!moved) break;
  }
  const done = tents.length === camp.trees.length && judge(camp, tents).kind === 'solved';
  return { steps, tents, done };
}

/** Every tent set that solves the camp, up to `limit` (the uniqueness check): a tent per tree, in tree order. */
export function solveAll(camp: Camp, limit = 2): number[][] {
  const n = camp.n;
  const found = new Map<string, number[]>();
  const used: number[] = [];
  const walk = (i: number) => {
    if (found.size >= limit) return;
    if (i === camp.trees.length) {
      if (!countError(camp, used)) found.set(campKey(used), [...used]);
      return;
    }
    for (const s of treeSides(camp, camp.trees[i])) {
      if (used.includes(s) || used.some((t) => touches(t, s, n))) continue;
      if (countIn(used, 'row', rowOf(s, n), n) >= camp.rows[rowOf(s, n)]) continue;
      if (countIn(used, 'col', colOf(s, n), n) >= camp.cols[colOf(s, n)]) continue;
      used.push(s);
      walk(i + 1);
      used.pop();
    }
  };
  walk(0);
  return [...found.values()];
}

/**
 * Level 2's audited bank: 7 × 7 camps with eight trees, each with one answer that the rule solver reaches step by step.
 * Rows are written top first; `T` is a tree, `^` its tent, `.` grass. A round draws one and turns or mirrors it.
 */
export const BIG_CAMPS: readonly string[][] = [
  ['T..^..^', '^..T..T', '.T^...T', '^T....^', '.T.....', '.^..^T.', '.......'],
  ['T^...T.', 'T..T.^.', '^..^..T', '......^', 'T^.....', 'T..T^..', '^......'],
  ['T^.....', '..T.T^.', '..^....', '....^.T', '....T.^', 'T^....T', '..T^..^'],
  ['..^T..^', '......T', '^T^....', '..T....', '.^..T..', '.T..^..', '..^T.T^'],
  ['T^..^T.', '.......', '...T...', '^T.^...', '....T^.', '.^.^T.T', '.T....^'],
  ['..T....', '..^....', 'T....^.', '^.T.TT.', '..^.^.^', 'T.....T', '^.^T...'],
];

/** A bank picture as a camp, its counts read off the tents. */
export function campFrom(rows: readonly string[]): Camp {
  const n = rows.length;
  const trees: number[] = [];
  const tents: number[] = [];
  rows.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (ch === 'T') trees.push(r * n + c);
      if (ch === '^') tents.push(r * n + c);
    }),
  );
  return {
    n,
    trees,
    rows: rows.map((_, r) => countIn(tents, 'row', r, n)),
    cols: rows.map((_, c) => countIn(tents, 'col', c, n)),
    solution: tents,
  };
}

/** The eight turns and mirrors of a square picture. */
export function turned(rows: readonly string[], k: number): string[] {
  let g = rows.map((r) => [...r]);
  const n = g.length;
  for (let t = 0; t < k % 4; t++) g = g.map((_, r) => g.map((row) => row[r]).reverse());
  if (k >= 4) g = g.map((row) => [...row].reverse());
  return g.slice(0, n).map((row) => row.join(''));
}

/**
 * Level 3's audited bank (docs/definitions/campsite-3.md): 5 × 5 camps with five trees, each with one answer the rule
 * solver reaches, each with a zero row or column to open on. Turned or mirrored by the seed, like level 2's.
 */
export const MID_CAMPS: readonly string[][] = [
  ['^..^.', 'T..TT', '....^', '.T^.T', '....^'],
  ['T.^.^', '^.T.T', '.T...', '.^.T^', '.....'],
  ['...^.', '^..T.', 'T.^..', '^TT..', '...^T'],
  ['.^.^.', '.T.TT', 'T.^T^', '^....', '.....'],
  ['.....', '^T.^.', '...T.', 'T.^.^', '^.T.T'],
  ['^T..^', '..^TT', '^....', 'T....', '.^T..'],
  ['...^T', '.^T..', '.....', 'T.^.^', '^.T.T'],
  ['.^TT^', 'T....', '^...T', '.T^.^', '.....'],
];

/** A round's camp from a bank (level 2's big one unless told), turned or mirrored, its answer in the rule solver's order. */
export function bigCamp(pick: number, turn: number, bank: readonly string[][] = BIG_CAMPS): Camp {
  const camp = campFrom(turned(bank[pick % bank.length], turn));
  return { ...camp, solution: solveBig(camp).steps.map((s) => s.cell) };
}

/** Level 3's camp for a round: a mid bank camp, turned or mirrored. */
export const midCamp = (pick: number, turn: number) => bigCamp(pick, turn, MID_CAMPS);

/** Level 2's next help: a tent outside the answer comes down; otherwise the rule solver's next tent she lacks. */
export function bigHint(camp: Camp, tents: readonly number[]): Hint | BigHint | null {
  const wrong = [...tents].sort((a, b) => a - b).find((t) => !camp.solution.includes(t));
  if (wrong !== undefined) return { kind: 'pack', cell: wrong };
  const step = solveBig(camp).steps.find((st) => !tents.includes(st.cell));
  return step ? { kind: 'big', cell: step.cell, why: step.why, line: step.line } : null;
}
export type BigHint = { kind: 'big'; cell: number; why: BigWhy; line: number };
