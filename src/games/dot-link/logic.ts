import type { ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Dot Link, after Two Dots: drag a line through neighboring dots of one color and they pop;
 * new dots drop in from the top. Later levels ask for a color, a longer chain, or a closed
 * square (which clears every dot of that color).
 */
export type DotMode =
  'big' | 'tap' | 'pair' | 'buddy' | 'color' | 'two' | 'chain' | 'square' | 'pattern' | 'ten' | 'garden';

export interface DotPlan {
  mode: DotMode;
  rows: number;
  cols: number;
  colors: number;
  /** Pops (big, tap), links (pair), buddies joined (buddy), dots of the color, chains, or squares to finish. */
  goal: number;
  /** two: how many dots of the first and second named color; `goal` is their sum. */
  goals?: readonly [number, number];
  /** chain: how long a chain must be. */
  length?: number;
  /** chain: only a line with exactly this many dots counts. */
  exactLength?: boolean;
  /** pattern: the sign's colors as places in the round's palette (0, 1, 0, 1 is red, blue, red, blue). */
  pattern?: readonly number[];
  /** Levels 3–6: the board shapes a round picks from, each the size of the board (a heart, a ring). */
  shapes?: readonly BoardShape[];
  name: string;
}

/**
 * A board shape: rows from the top, `#` a place for a dot and `.` an empty cell. An empty cell is a wall: no dot ever
 * stands in it, a line cannot cross it, and falling dots pass over it to the next place below.
 */
export interface BoardShape {
  name: string;
  rows: string;
}

/** Five by five (level 3): a heart, and a ring with its corners rounded and a hole in the middle. */
export const SHAPES_5X5: readonly BoardShape[] = [
  { name: 'heart', rows: '##.##/#####/#####/.###./..#..' },
  { name: 'ring', rows: '.###./#####/##.##/#####/.###.' },
];

/** Five by six (levels 4–6): the same two, a little wider. Each keeps a row of six and 2×2 blocks for squares. */
export const SHAPES_5X6: readonly BoardShape[] = [
  { name: 'heart', rows: '##..##/######/######/.####./..##..' },
  { name: 'ring', rows: '.####./######/##..##/######/.####.' },
];

/** Whether each place of a shape is an empty cell, row by row. */
export const shapeHoles = (shape: BoardShape): boolean[][] =>
  shape.rows.split('/').map((row) => [...row].map((k) => k === '.'));

export const PLANS: DotPlan[] = [
  { mode: 'tap', rows: 4, cols: 5, colors: 3, goal: 12, name: 'Tap dots to pop them' },
  {
    mode: 'pair',
    rows: 4,
    cols: 4,
    colors: 3,
    goal: 6,
    name: 'Draw a line between two dots of the same color',
  },
  {
    mode: 'color',
    rows: 5,
    cols: 5,
    colors: 4,
    goal: 8,
    shapes: SHAPES_5X5,
    name: 'Pop 8 dots of one color',
  },
  {
    mode: 'chain',
    rows: 5,
    cols: 6,
    colors: 4,
    goal: 3,
    length: 4,
    shapes: SHAPES_5X6,
    name: 'Make three chains of 4 dots',
  },
  {
    mode: 'square',
    rows: 5,
    cols: 6,
    colors: 4,
    goal: 2,
    shapes: SHAPES_5X6,
    name: 'Close a square to clear a whole color, twice',
  },
  {
    mode: 'chain',
    rows: 5,
    cols: 6,
    colors: 4,
    goal: 3,
    length: 5,
    exactLength: true,
    shapes: SHAPES_5X6,
    name: 'Make three chains of exactly 5 dots',
  },
];

/** Level 7, Two colors: the sign names two colors and a number for each, and a line of either counts toward its own. */
export const TWO: DotPlan = {
  mode: 'two',
  rows: 5,
  cols: 5,
  colors: 4,
  goal: 10,
  goals: [6, 4],
  name: 'Two colors: pop 6 of one color and 4 of another',
};

/**
 * Level 8, Same, different: the sign shows a color pattern and a line counts when it follows it, starting on the
 * sign's first color, at least once through; it may go on repeating. Lines may cross colors while she draws.
 */
export const PATTERN: DotPlan = {
  mode: 'pattern',
  rows: 5,
  cols: 5,
  colors: 3,
  goal: 3,
  pattern: [0, 1, 0, 1],
  name: 'Same, different: draw three lines that follow the color pattern',
};

/**
 * Level 9, Make ten: every same-color line adds its dots to a counter, and she builds exactly ten from several lines
 * (4 + 3 + 3, 5 + 5, 2 + 8). A line cannot grow past what is left, and with one left a single dot pops by a tap.
 */
export const TEN: DotPlan = {
  mode: 'ten',
  rows: 5,
  cols: 5,
  colors: 4,
  goal: 10,
  name: 'Make ten: lines of dots that add up to exactly 10',
};

/**
 * Level 10, Clear the garden: a fixed 4×4 board of three colors and no refill. Popped dots leave gaps, the dots above
 * fall, and nothing new drops in; she clears every dot in as few lines as she can. A tap pops a single dot, so every
 * board clears and nothing is a failure; undo steps back one line. The fewest lines come from an exact solver.
 */
export const GARDEN: DotPlan = {
  mode: 'garden',
  rows: 4,
  cols: 4,
  colors: 3,
  goal: 16,
  name: 'Clear the garden: pop every dot in as few lines as you can',
};

/** Make ten: how many dots are still needed after `have`. */
export const tenLeft = (plan: DotPlan, have: number) => Math.max(0, plan.goal - have);

/** Make ten: whether a line may grow to `length` dots with `left` still needed (it stops at the limit). */
export const tenFits = (left: number, length: number) => length <= left;

/** Make ten: whether a finished line of `length` dots counts: one dot only when one is left, never past the limit. */
export const tenCounts = (left: number, length: number) =>
  length >= 1 && length <= left && (length >= 2 || left === 1);

/**
 * Make ten: a line to suggest with `left` still needed: one that finishes exactly when the board has it, else the
 * longest that fits; a single dot when one is left. Lines are same-color neighbors, as everywhere else.
 */
export function tenLine(grid: Grid, left: number): Cell[] | null {
  if (left <= 0) return null;
  if (left === 1) return [{ r: 0, c: 0 }];
  for (let k = Math.min(left, grid.length * grid[0].length); k >= 2; k--) {
    const line = findLine(grid, k);
    if (line) return line;
  }
  return null;
}

/** Level 11, the toddler entry before level 2: one pair of dots wiggles from the start, and only that pair links. */
export const BUDDY_LEVEL = 11;

/** Level 12, lap's opening before level 1: one big dot, and a touch anywhere pops the dot nearest her finger. */
export const BIG_LEVEL = 12;

export const LEVELS: BandLevels = {
  // Level 12, One big dot, opens lap before level 1's board of twenty.
  lap: { min: 1, max: BIG_LEVEL, order: [BIG_LEVEL, 1] },
  // Level 11, Find my buddy, is the toddler step between tapping and linking any pair.
  toddler: { min: 1, max: 11, order: [1, BUDDY_LEVEL, 2] },
  preschool: { min: 2, max: 4 },
  // Level 9, Make ten, is school play and a stretch for pre-K at the top of its window.
  prek: { min: 3, max: 9 },
  // Level 8, Same, different, opens the school window (decided 2026-10-14); 10, Clear the garden, tops it.
  school: { min: 8, max: 10 },
};
export const BUDDY: DotPlan = {
  mode: 'buddy',
  rows: 3,
  cols: 3,
  colors: 2,
  goal: 4,
  name: 'Find my buddy: link the two wiggling dots',
};

export const BIG: DotPlan = {
  mode: 'big',
  rows: 3,
  cols: 3,
  colors: 3,
  goal: 8,
  name: 'One big dot: a touch anywhere pops it',
};

/** The order the big board's places fill: the middle first, then the sides, then the corners. */
export const BIG_FILL: readonly Cell[] = [
  { r: 1, c: 1 },
  { r: 1, c: 0 },
  { r: 1, c: 2 },
  { r: 0, c: 1 },
  { r: 2, c: 1 },
  { r: 0, c: 0 },
  { r: 2, c: 2 },
  { r: 0, c: 2 },
  { r: 2, c: 0 },
];

/** How many places hold a dot after `pops` pops: one to start, and each pop brings one more until the board is full. */
export const bigShown = (pops: number) => Math.min(BIG_FILL.length, 1 + Math.max(0, pops));

/** The place a pop brings in: the next unfilled place in `BIG_FILL`, or none once the board is full. */
export const bigArrival = (pops: number): Cell | null => (pops < BIG_FILL.length ? BIG_FILL[pops] : null);

/** The dot nearest a board point (`x`, `y` in cell units), at any distance: a touch anywhere is for some dot. */
export function nearestCell(cells: readonly Cell[], x: number, y: number): Cell | null {
  let best: Cell | null = null;
  let d = Infinity;
  for (const c of cells) {
    const e = Math.hypot(c.c - x, c.r - y);
    if (e < d) [best, d] = [c, e];
  }
  return best;
}

/** Every plan by level ID. */
export const LEVEL_PLANS: ReadonlyMap<number, DotPlan> = new Map([
  ...PLANS.map((p, i) => [i + 1, p] as const),
  [7, TWO],
  [8, PATTERN],
  [9, TEN],
  [10, GARDEN],
  [BUDDY_LEVEL, BUDDY],
  [BIG_LEVEL, BIG],
]);

export const planFor = (level: number) =>
  LEVEL_PLANS.get(level) ?? PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** Two colors: the first named color still short of its number, or -1 once both are full. */
export function twoNeed(plan: DotPlan, have: readonly number[]): number {
  return (plan.goals ?? []).findIndex((g, i) => (have[i] ?? 0) < g);
}

/**
 * Two colors: what a line of `n` dots of named color `which` (or -1 for another color) adds. Counts stop at each
 * color's number, so a loop that overshoots is fine; a color already full, like another color, adds nothing.
 */
export function twoAdd(plan: DotPlan, have: readonly number[], which: number, n: number): number {
  const goal = plan.goals?.[which];
  return goal === undefined ? 0 : Math.max(0, Math.min(n, goal - (have[which] ?? 0)));
}

/** Pattern: the sign's colors for a round's palette. */
export const patternColors = (plan: DotPlan, palette: readonly ColorName[]): ColorName[] =>
  (plan.pattern ?? []).map((i) => palette[i]);

/**
 * Pattern: a line counts when it starts on the sign's first color, follows the sign's colors in turn (going round
 * again after the last), and is at least as long as the sign. A line of one color, a break, or one too short does not.
 */
export function patternCounts(colors: readonly ColorName[], pattern: readonly ColorName[]): boolean {
  return (
    pattern.length > 0 &&
    colors.length >= pattern.length &&
    colors.every((k, i) => k === pattern[i % pattern.length])
  );
}

export function chainCounts(plan: DotPlan, length: number, loop: boolean): boolean {
  return plan.exactLength ? length === plan.length && !loop : length >= (plan.length ?? 2) || loop;
}

export const DOT_COLORS: ColorName[] = ['red', 'blue', 'yellow', 'green', 'purple'];

export type DotMark = 'heart' | 'drop' | 'star' | 'leaf' | 'moon';
/** A mark inside each color's dot, always drawn, so red and green differ by more than hue. */
export const DOT_MARKS: Partial<Record<ColorName, DotMark>> = {
  red: 'heart',
  blue: 'drop',
  yellow: 'star',
  green: 'leaf',
  purple: 'moon',
};

/** The board, row by row from the top; null is an empty cell (a shape's hole, or a garden's popped gap). */
export type Grid = (ColorName | null)[][];
export interface Cell {
  r: number;
  c: number;
}

export const same = (a: Cell, b: Cell) => a.r === b.r && a.c === b.c;
export const adjacent = (a: Cell, b: Cell) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

/** A fresh board: a dot of a random color in every place, and none in a shape's empty cells. */
export function makeGrid(plan: DotPlan, rng: Rng, palette: ColorName[], shape?: BoardShape): Grid {
  const holes = shape ? shapeHoles(shape) : null;
  return Array.from({ length: plan.rows }, (_, r) =>
    Array.from({ length: plan.cols }, (_, c) => (holes?.[r]?.[c] ? null : rng.pick(palette))),
  );
}

export type StepResult = 'extend' | 'back' | 'loop' | 'no';

/**
 * Dragging onto `next`: extend the line through a same-color neighbor, step back onto the
 * previous dot to undo, or close a loop by returning to a dot already in the line.
 */
export function step(grid: Grid, path: Cell[], next: Cell, anyColor = false): StepResult {
  const last = path[path.length - 1];
  if (!last || same(last, next) || !adjacent(last, next) || grid[next.r][next.c] === null) return 'no';
  // A pattern line crosses colors, so any neighbor extends it; it is judged when she lets go.
  if (!anyColor && grid[next.r][next.c] !== grid[last.r][last.c]) return 'no';
  if (path.length >= 2 && same(path[path.length - 2], next)) return 'back';
  // A pattern line never closes a loop: a loop pops a whole color, which is not the pattern.
  if (path.some((p) => same(p, next))) return path.length >= 4 && !anyColor ? 'loop' : 'no';
  return 'extend';
}

/** Which dots a finished line pops: the line itself, or every dot of the color for a loop. */
export function popped(grid: Grid, path: Cell[], loop: boolean): Cell[] {
  if (!loop) return path;
  const color = grid[path[0].r][path[0].c];
  const out: Cell[] = [];
  if (color === null) return out;
  grid.forEach((row, r) => row.forEach((c, ci) => c === color && out.push({ r, c: ci })));
  return out;
}

/**
 * Popped dots leave gaps; dots above fall down and new ones drop in at the top. An empty cell (null) is a wall that
 * stays empty: a dot falls over it to the next place below, so every place refills.
 */
export function collapse(
  grid: Grid,
  gone: Cell[],
  rng: Rng,
  palette: ColorName[],
): { grid: Grid; falls: { from: number; to: number; c: number }[] } {
  const rows = grid.length;
  const cols = grid[0].length;
  const out: Grid = Array.from({ length: rows }, () => Array(cols));
  const falls: { from: number; to: number; c: number }[] = [];
  for (let c = 0; c < cols; c++) {
    // The column's places from the bottom up; its empty cells stay empty.
    const places: number[] = [];
    for (let r = rows - 1; r >= 0; r--) {
      if (grid[r][c] === null) out[r][c] = null;
      else places.push(r);
    }
    const keep: { color: ColorName; r: number }[] = [];
    for (const r of places) {
      const color = grid[r][c];
      if (color !== null && !gone.some((g) => g.r === r && g.c === c)) keep.push({ color, r });
    }
    keep.forEach((k, i) => {
      const r = places[i];
      out[r][c] = k.color;
      if (k.r !== r) falls.push({ from: k.r, to: r, c });
    });
    // New dots come from above the grid.
    let above = -1;
    for (let i = keep.length; i < places.length; i++) {
      out[places[i]][c] = rng.pick(palette);
      falls.push({ from: above--, to: places[i], c });
    }
  }
  return { grid: out, falls };
}

/** A same-color line of at least `min` dots (for hints and to make sure a move exists). */
export function findLine(grid: Grid, min: number, color?: ColorName): Cell[] | null {
  const rows = grid.length;
  const cols = grid[0].length;
  const dfs = (path: Cell[]): Cell[] | null => {
    if (path.length >= min) return path;
    const last = path[path.length - 1];
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const n = { r: last.r + dr, c: last.c + dc };
      if (n.r < 0 || n.c < 0 || n.r >= rows || n.c >= cols) continue;
      if (path.some((p) => same(p, n)) || grid[n.r][n.c] !== grid[last.r][last.c]) continue;
      const found = dfs([...path, n]);
      if (found) return found;
    }
    return null;
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] !== null && (!color || grid[r][c] === color)) {
        const found = dfs([{ r, c }]);
        if (found) return found;
      }
  return null;
}

/** Pattern: a line of `pattern.length` dots through neighbors that follows the sign's colors from its first. */
export function findPattern(grid: Grid, pattern: readonly ColorName[]): Cell[] | null {
  if (!pattern.length) return null;
  const rows = grid.length;
  const cols = grid[0].length;
  const dfs = (path: Cell[]): Cell[] | null => {
    if (path.length >= pattern.length) return path;
    const last = path[path.length - 1];
    const want = pattern[path.length % pattern.length];
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const n = { r: last.r + dr, c: last.c + dc };
      if (n.r < 0 || n.c < 0 || n.r >= rows || n.c >= cols) continue;
      if (path.some((p) => same(p, n)) || grid[n.r][n.c] !== want) continue;
      const found = dfs([...path, n]);
      if (found) return found;
    }
    return null;
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === pattern[0]) {
        const found = dfs([{ r, c }]);
        if (found) return found;
      }
  return null;
}

/** A 2×2 block of one color: walking around it closes a square. */
export function findSquare(grid: Grid): Cell[] | null {
  for (let r = 0; r + 1 < grid.length; r++) {
    for (let c = 0; c + 1 < grid[0].length; c++) {
      const k = grid[r][c];
      if (k !== null && grid[r][c + 1] === k && grid[r + 1][c] === k && grid[r + 1][c + 1] === k)
        return [
          { r, c },
          { r, c: c + 1 },
          { r: r + 1, c: c + 1 },
          { r: r + 1, c },
        ];
    }
  }
  return null;
}

/** Every pair of neighboring dots that share a color. */
export function pairs(grid: Grid): [Cell, Cell][] {
  const out: [Cell, Cell][] = [];
  grid.forEach((row, r) =>
    row.forEach((k, c) => {
      if (k === null) return;
      if (c + 1 < row.length && row[c + 1] === k)
        out.push([
          { r, c },
          { r, c: c + 1 },
        ]);
      if (r + 1 < grid.length && grid[r + 1][c] === k)
        out.push([
          { r, c },
          { r: r + 1, c },
        ]);
    }),
  );
  return out;
}

/**
 * The buddy pair that wiggles, chosen from the board's same-color neighbors. A full two-color 3×3 board always has
 * at least two such pairs (only a checkerboard has none, and `ensureMove` repaints one), so only the chosen one is lit.
 */
export function pickBuddy(grid: Grid, rng: Rng): [Cell, Cell] | null {
  const all = pairs(grid);
  return all.length ? rng.pick(all) : null;
}

/** A buddy line counts when it joins both buddies, in either direction; a longer line through both still counts. */
export const buddyCounts = (buddy: readonly Cell[], path: readonly Cell[]) =>
  buddy.length === 2 && buddy.every((b) => path.some((p) => same(p, b)));

/** A clean next move for the demonstration, including the return to the first dot for a square. */
export function demoMove(
  plan: DotPlan,
  grid: Grid,
  target?: ColorName,
  buddy?: readonly Cell[],
  pattern?: readonly ColorName[],
  left?: number,
): Cell[] | null {
  if (plan.mode === 'big') return [BIG_FILL[0]];
  if (plan.mode === 'pattern') return findPattern(grid, pattern ?? []);
  if (plan.mode === 'ten') return tenLine(grid, left ?? plan.goal);
  if (plan.mode === 'tap') return [{ r: 0, c: 0 }];
  if (plan.mode === 'buddy') return buddy?.length === 2 ? [...buddy] : findLine(grid, 2);
  if (plan.mode === 'square') {
    const square = findSquare(grid);
    return square ? [...square, square[0]] : null;
  }
  return findLine(
    grid,
    plan.mode === 'chain' ? plan.length! : 2,
    plan.mode === 'color' || plan.mode === 'two' ? target : undefined,
  );
}

/** Make sure the level's next move exists, repainting a few dots if it doesn't. */
export function ensureMove(
  plan: DotPlan,
  grid: Grid,
  rng: Rng,
  target?: ColorName,
  pattern?: readonly ColorName[],
): Grid {
  const g = grid.map((row) => [...row]);
  const has = () => demoMove(plan, g, target, undefined, pattern);
  if (has()) return g;
  const rows = g.length;
  const cols = g[0].length;
  const r0 = rng.int(0, rows - 2);
  const c0 = rng.int(0, cols - 2);
  const open = (cells: Cell[]) => cells.every((p) => g[p.r][p.c] !== null);
  // Where to paint: a 2×2 block at (r0, c0) for a square, else a row from its left end; on a shaped board, the first
  // such place after it (going round) that has no empty cell. A board with no holes paints exactly as before.
  const square = plan.mode === 'square';
  const n = Math.min(cols, plan.mode === 'pattern' && pattern?.length ? pattern.length : (plan.length ?? 2));
  let cells: Cell[] | null = null;
  for (let i = 0; i < rows * cols && !cells; i++) {
    const at = (r0 * cols + (square ? c0 : 0) + i) % (rows * cols);
    const r = Math.floor(at / cols);
    const c = at % cols;
    const try_: Cell[] = square
      ? r + 1 < rows && c + 1 < cols
        ? [
            { r, c },
            { r, c: c + 1 },
            { r: r + 1, c },
            { r: r + 1, c: c + 1 },
          ]
        : []
      : c + n <= cols
        ? Array.from({ length: n }, (_, k) => ({ r, c: c + k }))
        : [];
    if (try_.length && open(try_)) cells = try_;
  }
  if (!cells) return g;
  // The color of the dot at (r0, c0), as before; on a shaped board that place may be empty, and any color will do.
  const color = target ?? g[r0][c0] ?? g[cells[0].r][cells[0].c]!;
  // Pattern: paint the sign's colors along the row, in order.
  cells.forEach((p, i) => (g[p.r][p.c] = plan.mode === 'pattern' && pattern?.length ? pattern[i] : color));
  return g;
}

/** A garden board: a color index (0-2 into the round's palette) or null for a gap, row by row from the top. */
export type Garden = (number | null)[][];

/** One line she can draw: the dots in drawing order (a loop ends back on an earlier dot) and the dots it pops. */
export interface GardenLine {
  path: Cell[];
  loop: boolean;
  /** The popped dots as bits, row by row (bit `r * cols + c`). */
  mask: number;
}

export const gardenBit = (cols: number, c: Cell) => 1 << (c.r * cols + c.c);

/** A frozen board's letters (a, b, c by color, rows joined by '/') as a garden. */
export const parseGarden = (s: string): Garden =>
  s.split('/').map((row) => [...row].map((k) => (k === '.' ? null : 'abc'.indexOf(k))));

export const gardenText = (g: Garden) =>
  g.map((row) => row.map((k) => (k === null ? '.' : 'abc'[k])).join('')).join('/');

export const gardenLeft = (g: Garden) => g.flat().filter((k) => k !== null).length;

/**
 * Every line she could draw on a garden, one per set of popped dots: each simple path through same-color neighbors
 * (a single dot is a tap), and a loop wherever a line can come back to one of its own dots, as `step` allows, which
 * pops every dot of that color. The first path found for a set is kept, so a hint and the demo have a real line.
 */
export function gardenLines(g: Garden): GardenLine[] {
  const rows = g.length,
    cols = g[0].length,
    found = new Map<number, GardenLine>();
  const colorMask = (k: number) => {
    let m = 0;
    g.forEach((row, r) => row.forEach((x, c) => x === k && (m |= gardenBit(cols, { r, c }))));
    return m;
  };
  const dfs = (path: Cell[], mask: number) => {
    if (!found.has(mask)) found.set(mask, { path: [...path], loop: false, mask });
    const last = path[path.length - 1],
      k = g[last.r][last.c];
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const n = { r: last.r + dr, c: last.c + dc };
      if (n.r < 0 || n.c < 0 || n.r >= rows || n.c >= cols || g[n.r][n.c] !== k) continue;
      if (mask & gardenBit(cols, n)) {
        // Back onto an earlier dot (not the one just left) closes a loop: the whole color pops.
        if (path.length >= 4 && !same(n, path[path.length - 2])) {
          const all = colorMask(k!);
          if (!found.has(all) || !found.get(all)!.loop)
            found.set(all, { path: [...path, n], loop: true, mask: all });
        }
        continue;
      }
      path.push(n);
      dfs(path, mask | gardenBit(cols, n));
      path.pop();
    }
  };
  g.forEach((row, r) =>
    row.forEach((k, c) => {
      if (k !== null) dfs([{ r, c }], gardenBit(cols, { r, c }));
    }),
  );
  return [...found.values()];
}

/** Pop the dots in `mask`: the dots above fall into the gaps and nothing new comes in. */
export function gardenFall(g: Garden, mask: number): Garden {
  const rows = g.length,
    cols = g[0].length;
  const out: Garden = Array.from({ length: rows }, () => Array<number | null>(cols).fill(null));
  for (let c = 0; c < cols; c++) {
    let r = rows - 1;
    for (let s = rows - 1; s >= 0; s--) {
      const k = g[s][c];
      if (k !== null && !(mask & gardenBit(cols, { r: s, c }))) out[r--][c] = k;
    }
  }
  return out;
}

/** Where each dot that stays lands after a pop: from its row to its new row, by column. */
export function gardenFalls(g: Garden, mask: number): { from: number; to: number; c: number }[] {
  const rows = g.length,
    cols = g[0].length,
    out: { from: number; to: number; c: number }[] = [];
  for (let c = 0; c < cols; c++) {
    let r = rows - 1;
    for (let s = rows - 1; s >= 0; s--)
      if (g[s][c] !== null && !(mask & gardenBit(cols, { r: s, c }))) {
        if (s !== r) out.push({ from: s, to: r, c });
        r--;
      }
  }
  return out;
}

export interface GardenSolution {
  /** The fewest lines that clear the board. */
  lines: number;
  /** One fewest-lines route, line by line, each drawn on the board as it stands then. */
  route: GardenLine[];
  /** Board positions the search looked at. */
  positions: number;
}

/** Exact fewest-lines search: breadth first by lines drawn, each board position looked at once. */
export function solveGarden(start: Garden): GardenSolution {
  const key = gardenText;
  if (!gardenLeft(start)) return { lines: 0, route: [], positions: 1 };
  const seen = new Map<string, { from: string | null; line: GardenLine | null }>([
    [key(start), { from: null, line: null }],
  ]);
  let frontier = [start];
  for (let depth = 1; frontier.length; depth++) {
    const next: Garden[] = [];
    for (const g of frontier)
      for (const line of gardenLines(g)) {
        const after = gardenFall(g, line.mask),
          k = key(after);
        if (seen.has(k)) continue;
        seen.set(k, { from: key(g), line });
        if (!gardenLeft(after)) {
          const route: GardenLine[] = [];
          for (let at: string | null = k; at !== null;) {
            const step: { from: string | null; line: GardenLine | null } = seen.get(at)!;
            if (step.line) route.unshift(step.line);
            at = step.from;
          }
          return { lines: depth, route, positions: seen.size };
        }
        next.push(after);
      }
    frontier = next;
  }
  throw new Error('a garden always clears: a tap pops any dot');
}

/** Repeatedly draw the line that pops the most dots (a player who does not plan ahead), and count the lines. */
export function greedyGarden(start: Garden): number {
  let g = start,
    n = 0;
  while (gardenLeft(g)) {
    const best = gardenLines(g).reduce((a, b) => (popcount(b.mask) > popcount(a.mask) ? b : a));
    g = gardenFall(g, best.mask);
    n++;
  }
  return n;
}

export const popcount = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};

/* Where the board stands, sideways and upright (chunk 31, docs/definitions/phone-portrait.md) --------------------------- */

/** The space between dots at full size (a dot catches a finger within 0.45 of it). */
export const GAP = 108;
/** Two colors: the sign's width at the right of the board. */
export const SIGN_W = 210;
/** Pattern, make ten and the garden: the room the sign takes beside or above the board. */
export const PAT_ROOM = 150;
/** Clear the garden: the Undo button, and the lines card's height at the right and its width above the board. */
export const UNDO_W = 136;
export const UNDO_H = 100;
export const CARD_H = 140;
export const CARD_ABOVE_W = 200;

export interface DotLayout {
  /** The board's scale and where its top-left dot sits. */
  fit: number;
  board: { x: number; y: number };
  /** Pattern, make ten and the garden: whether the sign stands above the board (on a tall view) rather than at its right. */
  pattern: boolean;
  above: boolean;
  sign: { x: number; y: number };
  /** Clear the garden: Undo's centre. */
  undo: { x: number; y: number };
}

/**
 * The board, its sign and Undo on a `w` × `h` view. Sideways the board keeps clear of the Home and help column by its
 * left edge (190). Upright (768 wide) the column only reaches 210 down, so the board runs the whole width under it and
 * above the guide corner, centred with its sign in the tall screen, and its dots grow from about 84 units apart to over
 * 100.
 */
export function dotLayout(plan: DotPlan, w: number, h: number, upright = false): DotLayout {
  const bw = (plan.cols - 1) * GAP;
  const bh = (plan.rows - 1) * GAP;
  // The small buddy board grows so each dot's catch area stays well over 100 units for a toddler.
  const grow = plan.mode === 'buddy' || plan.mode === 'big' ? 1.4 : 1;
  // Two colors: the sign stands at the right, and the board centers in the room left of it. Pattern: the sign goes along
  // the long side, above the board in an upright view and at its right otherwise.
  const pattern = plan.mode === 'pattern' || plan.mode === 'ten' || plan.mode === 'garden';
  const above = pattern && h > w;
  const side = plan.mode === 'two' ? SIGN_W : pattern && !above ? PAT_ROOM : 0;
  const top = above ? PAT_ROOM : 0;
  let fit: number;
  let board: { x: number; y: number };
  if (upright) {
    // Two colors' sign takes 210 at the right: the board then runs nearer the edges so its dots stay over 100 apart.
    const room = side
      ? { x0: 12, x1: w - side - 14, y0: 220, y1: h - 190 }
      : { x0: 24, x1: w - 24, y0: 220, y1: h - 190 };
    fit = Math.min(grow, (room.x1 - room.x0) / (bw + GAP), (room.y1 - room.y0 - top) / (bh + GAP));
    const tall = top + (bh + GAP) * fit;
    board = {
      x: room.x0 + (room.x1 - room.x0 - (bw + GAP) * fit) / 2 + (GAP * fit) / 2,
      y: room.y0 + Math.max(0, (room.y1 - room.y0 - tall) / 2) + top + (GAP * fit) / 2,
    };
  } else {
    const s = Math.min(grow, (h - 150) / (bh + GAP), (w - 260) / (bw + GAP));
    fit = Math.min(s, (w - 260 - side) / (bw + GAP), (h - 150 - top) / (bh + GAP));
    board = {
      x: Math.max(190 + (GAP * fit) / 2, (w - side - bw * fit) / 2),
      y: (h - bh * fit + top) / 2 + 20,
    };
  }
  const middle = upright ? board.y + (bh * fit) / 2 : h / 2 + 20;
  const sign = above
    ? { x: board.x + (bw * fit) / 2, y: board.y - (GAP * fit) / 2 - PAT_ROOM / 2 }
    : { x: w - (pattern ? PAT_ROOM : SIGN_W) / 2 - 10, y: middle };
  // Clear the garden: Undo stands beside the lines card above the board, or under it at the right.
  const undo = {
    x: sign.x + (above ? (CARD_ABOVE_W + 12) / 2 : 0),
    y: sign.y + (above ? 0 : (CARD_H + 12) / 2),
  };
  return { fit, board, pattern, above, sign, undo };
}
