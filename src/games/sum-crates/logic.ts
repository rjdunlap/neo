import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/** Pre-K plays 5 then 6 (the little crates); school plays 1 then 2; the grown-up band plays 3 then 4. */
export const LEVELS: BandLevels = {
  prek: { min: 5, max: 6 },
  school: { min: 1, max: 2 },
  grownup: { min: 3, max: 4 },
};

/** Levels 5 and 6, the little crates: pre-K's opening, with big dotted signs, a sign tap and words without row or column. */
export const LITTLE_LEVELS = [5, 6] as const;
export const isLittle = (level: number) => (LITTLE_LEVELS as readonly number[]).includes(level);

export const describeLevel = (level: number) =>
  level === 5
    ? 'Little crates: three or four crates, two in every line, fruit 1 to 4, a dot on the sign for every one'
    : level === 6
      ? 'Five two ways: four or five crates in a step or a zigzag, two in every line, fruit 1 to 4, and a 5 that can be made two ways'
      : level <= 1
        ? 'Two lines cross: four or five crates, every line two crates long, fruit 1 to 5'
        : level === 2
          ? 'A longer line: six or seven crates, lines of two or three, fruit 1 to 6'
          : level === 3
            ? 'Nine and no repeats: ten crates in a 5×5 stack, lines of two to four, fruit 1 to 9'
            : 'The big stack: thirteen or fourteen crates in up to a 6×6 stack, lines of up to five, fruit 1 to 9';

interface Spec {
  rows: number;
  cols: number;
  /** Fewest and most crates. */
  crates: [number, number];
  /** The longest line, in crates. */
  maxLine: number;
  /** Fruit run 1 to this. */
  fruit: number;
  /**
   * The most line-by-line eliminations the rule-only solver may need (measured by a seeded sweep, `solverSweep` in the
   * tests, with room to spare), so no level needs a leap she cannot see.
   */
  cap: number;
  /** The fewest crates that sit in two lines at once (2 unless set; the little crates' L shape has one). */
  crossings?: number;
  /** Require at least one line whose sign has more than one distinct pair within `1..fruit`. */
  twoWay?: boolean;
  /** Reject boards where two lines' centred signs sit in the same grid slot. */
  oneSignPerSlot?: boolean;
}

export const SPECS: Record<number, Spec> = {
  1: { rows: 3, cols: 3, crates: [4, 5], maxLine: 2, fruit: 5, cap: 12 },
  2: { rows: 3, cols: 4, crates: [6, 7], maxLine: 3, fruit: 6, cap: 24 },
  3: { rows: 5, cols: 5, crates: [10, 10], maxLine: 4, fruit: 9, cap: 40 },
  4: { rows: 6, cols: 6, crates: [13, 14], maxLine: 5, fruit: 9, cap: 36 },
  5: { rows: 2, cols: 2, crates: [3, 4], maxLine: 2, fruit: 4, cap: 6, crossings: 1 },
  6: { rows: 3, cols: 3, crates: [4, 5], maxLine: 2, fruit: 4, cap: 10, twoWay: true, oneSignPerSlot: true },
};
/** A level's own ID in `SPECS`, or the nearest of 1 to 4 for anything else. */
const known = (level: number) => (SPECS[level] ? level : Math.min(4, Math.max(1, level)));
export const specOf = (level: number): Spec => SPECS[known(level)];

export interface Line {
  dir: 'across' | 'down';
  /** Crate indices (row * cols + col), in order. */
  cells: number[];
  sum: number;
}

export interface Board {
  rows: number;
  cols: number;
  /** The fruit of the one answer, by crate index; 0 where there is no crate. */
  solution: number[];
  lines: Line[];
  maxFruit: number;
}

export const isCrate = (b: Pick<Board, 'solution'>, at: number) => b.solution[at] > 0;

/** Every maximal run of two or more crates, across then down, read off a crate map. */
export function runsOf(rows: number, cols: number, crate: (at: number) => boolean) {
  const out: { dir: Line['dir']; cells: number[] }[] = [];
  for (const dir of ['across', 'down'] as const) {
    const outer = dir === 'across' ? rows : cols;
    const inner = dir === 'across' ? cols : rows;
    for (let o = 0; o < outer; o++) {
      let run: number[] = [];
      const flush = () => {
        if (run.length >= 2) out.push({ dir, cells: run });
        run = [];
      };
      for (let i = 0; i < inner; i++) {
        const at = dir === 'across' ? o * cols + i : i * cols + o;
        if (crate(at)) run.push(at);
        else flush();
      }
      flush();
    }
  }
  return out;
}

/** The lines of a board from a full set of fruit. */
export function linesFrom(rows: number, cols: number, fruit: readonly number[]): Line[] {
  return runsOf(rows, cols, (at) => fruit[at] > 0).map((r) => ({
    ...r,
    sum: r.cells.reduce((s, at) => s + fruit[at], 0),
  }));
}

/** Which lines a crate belongs to. */
export const linesOf = (b: Pick<Board, 'lines'>, at: number) => b.lines.filter((l) => l.cells.includes(at));

/** Lines a fill breaks, by index: a full line with the wrong sum, or a repeated fruit (whether or not the line is full). */
export function lineStatus(line: Line, fill: readonly number[]) {
  const vals = line.cells.map((c) => fill[c]);
  const placed = vals.filter((v) => v > 0);
  const repeat = new Set(vals.filter((v, i) => v > 0 && vals.indexOf(v) !== i));
  const full = placed.length === line.cells.length;
  const made = placed.reduce((s, v) => s + v, 0);
  return {
    full,
    made,
    repeat,
    wrong: repeat.size > 0 || (full && made !== line.sum),
    right: full && made === line.sum && repeat.size === 0,
  };
}

export const isFull = (b: Board, fill: readonly number[]) =>
  b.solution.every((v, at) => v === 0 || fill[at] > 0);
export const isSolved = (b: Board, fill: readonly number[]) =>
  isFull(b, fill) && b.lines.every((l) => lineStatus(l, fill).right);

/** Every crate has fruit and some line is wrong. */
export const wrongLines = (b: Board, fill: readonly number[]) =>
  b.lines.filter((l) => lineStatus(l, fill).wrong);

/** How many answers a stack has (stops at `limit`), searching crate by crate with sums and repeats checked as it goes. */
export function countSolutions(
  rows: number,
  cols: number,
  crate: (at: number) => boolean,
  lines: Line[],
  maxFruit: number,
  limit = 2,
): number {
  const order: number[] = [];
  for (let at = 0; at < rows * cols; at++) if (crate(at)) order.push(at);
  const mine = new Map<number, Line[]>();
  for (const at of order)
    mine.set(
      at,
      lines.filter((l) => l.cells.includes(at)),
    );
  const fill = new Array<number>(rows * cols).fill(0);
  let found = 0;
  const go = (i: number) => {
    if (found >= limit) return;
    if (i === order.length) {
      found++;
      return;
    }
    const at = order[i];
    for (let v = 1; v <= maxFruit; v++) {
      let ok = true;
      for (const l of mine.get(at)!) {
        let used = v;
        let open = 0;
        let dup = false;
        for (const c of l.cells) {
          if (c === at) continue;
          if (fill[c] === 0) open++;
          else {
            used += fill[c];
            if (fill[c] === v) dup = true;
          }
        }
        // Open crates still to fill need at least 1 + 2 + ... more, and at most the biggest fruit each.
        const least = (open * (open + 1)) / 2;
        const most = open * maxFruit;
        const rest = l.sum - used;
        if (dup || rest < (open ? least : 0) || rest > most || (open === 0 && rest !== 0)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      fill[at] = v;
      go(i + 1);
      fill[at] = 0;
    }
  };
  go(0);
  return found;
}

export interface Step {
  cell: number;
  value: number;
  /** The line whose sum fixed it. */
  line: number;
}

/**
 * The rule-only solver (no guessing). Each crate keeps the fruit it could still be; for every line, a fruit no way of making
 * the sign with distinct fruit uses is ruled out of that crate; repeat until nothing changes. `placed` are the fruit already
 * set. Returns the crates it settles in order, how many line eliminations it took, and whether it finished.
 */
export function humanSolve(
  b: Pick<Board, 'rows' | 'cols' | 'lines' | 'maxFruit' | 'solution'>,
  placed: readonly number[] = [],
): { steps: Step[]; eliminations: number; done: boolean } {
  const n = b.rows * b.cols;
  const all = (1 << b.maxFruit) - 1;
  const dom = new Array<number>(n).fill(0).map((_, at) => (b.solution[at] > 0 ? all : 0));
  placed.forEach((v, at) => {
    if (v > 0 && dom[at]) dom[at] = 1 << (v - 1);
  });
  const settled = new Set<number>();
  const steps: Step[] = [];
  let eliminations = 0;
  const single = (d: number) => d !== 0 && (d & (d - 1)) === 0;
  const valueOf = (d: number) => 31 - Math.clz32(d) + 1;
  placed.forEach((v, at) => v > 0 && dom[at] && settled.add(at));
  let changed = true;
  while (changed) {
    changed = false;
    b.lines.forEach((l, li) => {
      const k = l.cells.length;
      const keep = new Array<number>(k).fill(0);
      const pick: number[] = [];
      const go = (i: number, used: number, left: number) => {
        if (i === k) {
          if (left === 0) for (let j = 0; j < k; j++) keep[j] |= 1 << (pick[j] - 1);
          return;
        }
        for (let v = 1; v <= b.maxFruit && v <= left; v++) {
          const bit = 1 << (v - 1);
          if (!(dom[l.cells[i]] & bit) || used & bit) continue;
          pick[i] = v;
          go(i + 1, used | bit, left - v);
        }
      };
      go(0, 0, l.sum);
      let moved = false;
      l.cells.forEach((c, j) => {
        if (keep[j] !== dom[c]) {
          dom[c] = keep[j];
          moved = true;
        }
      });
      if (moved) {
        eliminations++;
        changed = true;
        for (const c of l.cells)
          if (single(dom[c]) && !settled.has(c)) {
            settled.add(c);
            steps.push({ cell: c, value: valueOf(dom[c]), line: li });
          }
      }
    });
  }
  const done = b.solution.every((v, at) => v === 0 || single(dom[at]));
  return { steps, eliminations, done };
}

/** The stack cut down to the smallest grid that holds every crate, so it is drawn as big as it can be. */
export function trim(rows: number, cols: number, fruit: readonly number[]) {
  const rs = Array.from({ length: rows }, (_, r) => r).filter((r) =>
    fruit.slice(r * cols, r * cols + cols).some((v) => v > 0),
  );
  const cs = Array.from({ length: cols }, (_, c) => c).filter((c) =>
    Array.from({ length: rows }, (_, r) => fruit[r * cols + c]).some((v) => v > 0),
  );
  const r0 = rs[0];
  const c0 = cs[0];
  const out = { rows: rs[rs.length - 1] - r0 + 1, cols: cs[cs.length - 1] - c0 + 1, fruit: [] as number[] };
  for (let r = r0; r < r0 + out.rows; r++)
    for (let c = c0; c < c0 + out.cols; c++) out.fruit.push(fruit[r * cols + c]);
  return out;
}

/** A seeded stack: grow a connected shape, give every crate a fruit with no repeat in a line, read the signs. */
export function attempt(level: number, rng: Rng, gate = true): Board | null {
  const s = specOf(level);
  const total = rng.int(s.crates[0], s.crates[1]);
  const shape = new Set<number>([rng.int(0, s.rows * s.cols - 1)]);
  const neighbours = (at: number) => {
    const r = Math.floor(at / s.cols);
    const c = at % s.cols;
    return [
      r > 0 ? at - s.cols : -1,
      r < s.rows - 1 ? at + s.cols : -1,
      c > 0 ? at - 1 : -1,
      c < s.cols - 1 ? at + 1 : -1,
    ].filter((x) => x >= 0);
  };
  while (shape.size < total) {
    const frontier = [...shape].flatMap(neighbours).filter((x) => !shape.has(x));
    if (!frontier.length) return null;
    shape.add(rng.pick(frontier));
  }
  const crate = (at: number) => shape.has(at);
  const runs = runsOf(s.rows, s.cols, crate);
  if (runs.some((r) => r.cells.length > s.maxLine)) return null;
  const inLines = new Map<number, number>();
  for (const r of runs) for (const c of r.cells) inLines.set(c, (inLines.get(c) ?? 0) + 1);
  if (
    [...inLines.values()].filter((v) => v >= 2).length < (s.crossings ?? 2) ||
    [...shape].some((c) => !inLines.has(c))
  )
    return null;
  // Fruit with no repeat in a line.
  const fruit = new Array<number>(s.rows * s.cols).fill(0);
  for (const at of [...shape].sort((a, b) => a - b)) {
    const banned = new Set<number>();
    for (const r of runs)
      if (r.cells.includes(at)) for (const c of r.cells) if (fruit[c]) banned.add(fruit[c]);
    const open = Array.from({ length: s.fruit }, (_, i) => i + 1).filter((v) => !banned.has(v));
    if (!open.length) return null;
    fruit[at] = rng.pick(open);
  }
  const t = trim(s.rows, s.cols, fruit);
  const lines = linesFrom(t.rows, t.cols, t.fruit);
  if (s.twoWay && !lines.some((l) => pairsFor(l.sum, s.fruit).length > 1)) return null;
  if (s.oneSignPerSlot && !hasOneSignPerSlot(t.cols, lines)) return null;
  const board: Board = { rows: t.rows, cols: t.cols, solution: t.fruit, lines, maxFruit: s.fruit };
  // A board the rule-only solver finishes has one answer (it only ever rules fruit out), so the gated path skips the
  // exhaustive count, which is slow on the grown-up stacks.
  if (gate) {
    const h = humanSolve(board);
    return h.done && h.eliminations <= s.cap ? board : null;
  }
  return countSolutions(t.rows, t.cols, (at) => t.fruit[at] > 0, lines, s.fruit) === 1 ? board : null;
}

/** The audited stacks (found by a seeded search, unique and solvable by rule): used if the seeded search runs dry. */
const grid = (rows: readonly string[]) => [...rows.join('')].map((ch) => (ch === '#' ? 0 : Number(ch)));
const FALLBACK: Record<number, { rows: number; cols: number; fruit: number[] }> = {
  1: { rows: 2, cols: 2, fruit: grid(['51', '23']) },
  2: { rows: 3, cols: 4, fruit: grid(['#23#', '615#', '5#1#']) },
  3: { rows: 5, cols: 5, fruit: grid(['#14##', '##32#', '###61', '###35', '###12']) },
  5: { rows: 2, cols: 2, fruit: grid(['12', '34']) },
  6: { rows: 2, cols: 3, fruit: grid(['#12', '24#']) },
};
export const fallbackBoard = (level: number): Board => {
  const l = known(level);
  const f = l === 4 ? turned(BIG_STACKS[0], 0) : FALLBACK[l];
  return {
    rows: f.rows,
    cols: f.cols,
    solution: [...f.fruit],
    lines: linesFrom(f.rows, f.cols, f.fruit),
    maxFruit: specOf(l).fruit,
  };
};

/**
 * Level 4's stacks: twenty audited boards (13 or 14 crates, found by a seeded search of `attempt(4)`, each unique and
 * finished by the rule-only solver in 17 to 28 eliminations). A random search finds one in tens of thousands of tries,
 * too slow for a phone, so a round picks one and turns or mirrors it by seed: eighty stacks with the same answers.
 */
export const BIG_STACKS: readonly (readonly string[])[] = [
  ['##59', '#946', '5612', '983#', '#5##'],
  ['#981', '#87#', '6521', '9768'],
  ['###94', '#694#', '#18##', '1249#', '##17#'],
  ['95##', '8192', '##85', '#17#', '#967'],
  ['###83', '##13#', '895##', '382##', '#53##', '#6###'],
  ['#13##', '82###', '#6321', '#5798', '##1##'],
  ['97##', '2153', '#97#', '#539', '##85'],
  ['#79##', '12#31', '4695#', '2#87#'],
  ['#978#', '3715#', '#8275', '##69#'],
  ['3###', '12##', '#589', '#371', '319#', '1###'],
  ['18####', '5968#9', '#51764', '####95'],
  ['###18', '###25', '#6#39', '#9347', '489##'],
  ['#31#', '41##', '7413', '#759', '597#'],
  ['##4##', '##58#', '#5261', '173##', '#813#', '###9#'],
  ['4#####', '16489#', '#23641', '##79##', '##9###'],
  ['379##', '132#9', '#9873', '#862#'],
  ['##97#', '1#42#', '21739', '4231#'],
  ['###21', '1##95', '26#6#', '#4179', '##48#'],
  ['##68', '4215', '86##', '71##', '531#', '9###'],
  ['#124#', '95#87', '1253#', '248##'],
];

/** A stack's grid turned by `turn` (bit 1 transpose, bit 2 mirror left to right, bit 4 flip top to bottom). */
export function turned(rows: readonly string[], turn: number) {
  let g = rows.map((r) => [...r]);
  if (turn & 1) g = g[0].map((_, c) => g.map((row) => row[c]));
  if (turn & 2) g = g.map((row) => [...row].reverse());
  if (turn & 4) g = [...g].reverse();
  return { rows: g.length, cols: g[0].length, fruit: grid(g.map((row) => row.join(''))) };
}

/** A level 4 stack drawn from the audited list. */
export function bigStack(rng: Rng): Board {
  const t = turned(rng.pick(BIG_STACKS), rng.int(0, 7));
  return {
    rows: t.rows,
    cols: t.cols,
    solution: t.fruit,
    lines: linesFrom(t.rows, t.cols, t.fruit),
    maxFruit: 9,
  };
}

/** The round's stack, drawn from `rng`; a bounded search, then an audited one. */
export function makeBoard(level: number, rng: Rng): Board {
  if (level === 4) return bigStack(rng);
  for (let i = 0; i < 6000; i++) {
    const b = attempt(level, rng);
    if (b) return b;
  }
  return fallbackBoard(level);
}

/** A full board that is wrong is one miss; the same board judged again without a change is none. */
export const fillKey = (fill: readonly number[]) => fill.join(',');
export const countsMiss = (b: Board, fill: readonly number[], lastJudged: string | null) =>
  isFull(b, fill) && !isSolved(b, fill) && fillKey(fill) !== lastJudged;

export type Hint = { kind: 'remove'; cell: number } | { kind: 'place'; cell: number; line: number };

/** The next help: a fruit that cannot be in the answer comes back first; otherwise the next crate the rules settle. */
export function hintFor(b: Board, fill: readonly number[]): Hint | null {
  const wrong = fill.findIndex((v, at) => v > 0 && b.solution[at] !== v);
  if (wrong >= 0) return { kind: 'remove', cell: wrong };
  const next = humanSolve(b, fill).steps.find((s) => !(fill[s.cell] > 0));
  if (next) return { kind: 'place', cell: next.cell, line: next.line };
  const missing = b.solution.findIndex((v, at) => v > 0 && !(fill[at] > 0));
  if (missing < 0) return null;
  return { kind: 'place', cell: missing, line: b.lines.findIndex((l) => l.cells.includes(missing)) };
}

/**
 * The two fruit of a two-crate line, smaller first: the little crates' hint names them ("7 is 3 and 4"), since every sign
 * at level 5 has only one pair.
 */
export function pairOf(b: Pick<Board, 'lines' | 'solution'>, line: number): [number, number] {
  const [a, c] = b.lines[line].cells.map((at) => b.solution[at]);
  return a < c ? [a, c] : [c, a];
}

/** Every distinct pair `(a, b)` with `1 <= a < b <= maxFruit` that adds up to `sum`, smaller pair first. */
export function pairsFor(sum: number, maxFruit: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a <= maxFruit && 2 * a < sum; a++) {
    const b = sum - a;
    if (b <= maxFruit) out.push([a, b]);
  }
  return out;
}

/** Grid coordinate `(row, col)` where a centred sign sits (left of an across line, above a down line). */
export function signSlot(cols: number, l: Pick<Line, 'dir' | 'cells'>): [number, number] {
  const first = l.cells[0];
  const r = Math.floor(first / cols);
  const c = first % cols;
  return l.dir === 'across' ? [r, c - 1] : [r - 1, c];
}

/** True when no two lines place their centred sign in the same grid slot. */
export function hasOneSignPerSlot(cols: number, lines: readonly Pick<Line, 'dir' | 'cells'>[]) {
  const seen = new Set<string>();
  for (const l of lines) {
    const [r, c] = signSlot(cols, l);
    const key = `${r},${c}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
