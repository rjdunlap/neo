import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Drift Cards (docs/definitions/drift-cards.md): a pretend sea painted with current arrows carries a numbered wooden card,
 * cell by cell, to a beach where a friend finds it. Level 1 predicts the beach; level 2 chooses the boat that reaches a friend.
 * Level 3 works back from returned cards: which of three patches of arrows fills the fog so every card lands where it was found.
 * Level 5 (docs/definitions/drift-cards-5.md) puts one island in level 2's sea: a card that runs into it washes up on its shore.
 */

/** East, south, west. No current points north, toward the harbour wall. */
export type Dir = 'e' | 's' | 'w';
/** Beaches round the sea; level 1 has one south beach, level 2 splits it into south-west and south-east. `I` is level 5's island. */
export type Beach = 'W' | 'S' | 'SW' | 'SE' | 'E' | 'I';
/** The beaches on the coast, which excludes the island. */
export type CoastBeach = Exclude<Beach, 'I'>;
export type Mode = 'predict' | 'send' | 'patch';

export interface Cell {
  r: number;
  c: number;
}

export interface Sea {
  cols: number;
  rows: number;
  /** `cells[r][c]`, row 0 under the harbour wall. */
  cells: Dir[][];
  /** The bottom beach is split at the middle column into south-west and south-east. */
  split: boolean;
  /** Level 5's island: one land cell, never in row 0. Its `cells` entry is a placeholder, never drawn or traced. */
  land?: Cell;
}

export interface Plan {
  level: number;
  mode: Mode;
  name: string;
  cols: number;
  rows: number;
  /** The columns the boats sit over, left to right (level 3: its case's return columns). */
  boats: readonly number[];
  split: boolean;
  /** Level 5: the sea has one island cell. */
  island?: boolean;
  /** Level 6: the sideways currents can reverse. */
  wind?: boolean;
  /** Planning rounds ask the player to choose the drops before reading the returns. */
  planning?: boolean;
  patchWidth?: 2 | 3;
  maxPath?: number;
}

export const PLANS: readonly Plan[] = [
  {
    level: 1,
    mode: 'predict',
    name: 'Where will it wash up? Tap the beach each card reaches',
    cols: 5,
    rows: 4,
    boats: [0, 2, 4],
    split: false,
  },
  {
    level: 2,
    mode: 'send',
    name: 'Send it to a friend: pick the boat whose card reaches them',
    cols: 6,
    rows: 4,
    boats: [1, 3, 5],
    split: true,
  },
  {
    level: 3,
    mode: 'patch',
    name: 'Find the hidden current: pick the arrows under the fog that send every returned card where it was found',
    cols: 6,
    rows: 4,
    boats: [1, 4],
    split: true,
  },
  {
    level: 4,
    mode: 'patch',
    name: 'Fewest cards: pick two boats whose returns can tell every patch apart',
    planning: true,
    cols: 6,
    rows: 4,
    boats: [0, 2, 4],
    split: true,
  },
  {
    level: 5,
    mode: 'predict',
    name: 'An island in the sea: tap the beach, or the island, each card reaches',
    cols: 6,
    rows: 4,
    boats: [1, 3, 5],
    split: true,
    island: true,
  },
  {
    level: 6,
    mode: 'predict',
    name: 'The wind changes: watch summer’s cards, turn the wind, then tap where each card washes up now',
    cols: 6,
    rows: 4,
    boats: [1, 3, 5],
    split: true,
    wind: true,
  },
  {
    level: 7,
    mode: 'patch',
    name: 'A wider fog: choose two boats that can tell all four patches apart',
    cols: 7,
    rows: 4,
    boats: [0, 2, 4, 6],
    split: true,
    planning: true,
    patchWidth: 3,
    maxPath: 12,
  },
];

export const dcPlan = (level: number): Plan =>
  PLANS[Math.max(1, Math.min(PLANS.length, Math.round(level))) - 1];

export const BAND_LEVELS: BandLevels = {
  // The prediction rounds lead to level 3’s inference; levels 4 and 7 are grown-up only.
  school: { min: 1, max: 6, order: [1, 2, 5, 6, 3] },
  grownup: { min: 3, max: 7, order: [3, 4, 7] },
};

/** The longest drift any cell may have, in cells (about 3.5 s at the drift's pace). */
export const MAX_PATH = 10;
export const CARDS = 3;
export const REQUESTS = 3;

export const beachesFor = (split: boolean): readonly Beach[] =>
  split ? ['W', 'SW', 'SE', 'E'] : ['W', 'S', 'E'];
/** Order round the coast, west to east along the bottom. */
export const COAST: Record<CoastBeach, number> = { W: 0, S: 1, SW: 1, SE: 2, E: 3 };

// The sea ---------------------------------------------------------------------------------------

const ARROW: Record<string, Dir> = { '→': 'e', '↓': 's', '←': 'w' };

/** Arrows written row by row, top first (→ east, ↓ south, ← west, X the island), as in the definitions. */
export function parseSea(rows: readonly string[], split: boolean): Sea {
  let land: Cell | undefined;
  const cells = rows.map((row, r) =>
    row
      .split(/\s+/)
      .filter(Boolean)
      .map((a, c) => {
        if (a === 'X') {
          if (land) throw new Error('one island only');
          land = { r, c };
          return 's';
        }
        const d = ARROW[a];
        if (!d) throw new Error(`not an arrow: ${a}`);
        return d;
      }),
  );
  return { cols: cells[0].length, rows: cells.length, cells, split, ...(land ? { land } : {}) };
}

export const isLand = (sea: Sea, cell: Cell) => !!sea.land && sea.land.r === cell.r && sea.land.c === cell.c;

export const AUTHORED_1 = parseSea(['↓ ↓ ↓ ↓ ←', '→ ↓ ↓ → →', '↓ ↓ → → ↓', '← ← ← ← ↓'], false);
export const AUTHORED_2 = parseSea(['← ↓ ← ← ↓ ↓', '↓ ↓ → → ↓ ↓', '↓ → ↓ ← ← →', '↓ ↓ ← ↓ ← →'], true);
/** The authored first request: the frog on the south-west beach. */
export const AUTHORED_2_ASK: Beach = 'SW';

export interface Drift {
  path: Cell[];
  beach: Beach;
}

const bottomBeach = (sea: Sea, c: number): Beach => (sea.split ? (c < sea.cols / 2 ? 'SW' : 'SE') : 'S');

/**
 * The card follows the currents from `start` until a step leaves the sea; the side it leaves by names the beach. A step
 * into the island ends the drift on its shore (`I`), and the land cell is not in the path.
 */
export function driftFrom(sea: Sea, start: Cell): Drift {
  const path: Cell[] = [];
  let { r, c } = start;
  for (let guard = 0; guard < sea.cols * sea.rows + 1; guard++) {
    if (path.length && isLand(sea, { r, c })) return { path, beach: 'I' };
    path.push({ r, c });
    const d = sea.cells[r][c];
    if (d === 'e') {
      if (c + 1 >= sea.cols) return { path, beach: 'E' };
      c++;
    } else if (d === 'w') {
      if (c - 1 < 0) return { path, beach: 'W' };
      c--;
    } else {
      if (r + 1 >= sea.rows) return { path, beach: bottomBeach(sea, c) };
      r++;
    }
  }
  throw new Error('a drift that never ends');
}

/** A card dropped from the boat over `col` enters row 0 of that column. */
export const drift = (sea: Sea, col: number): Drift => driftFrom(sea, { r: 0, c: col });

/** Level 1: a prediction is right when the card really washes up there. */
export const predict = (sea: Sea, col: number, beach: Beach) => drift(sea, col).beach === beach;

/** Level 2: the boats whose card reaches `beach`. Any of them is right. */
export const boatsFor = (sea: Sea, boats: readonly number[], beach: Beach) =>
  boats.filter((b) => drift(sea, b).beach === beach);

/** The free trace and the hint: the current at a cell and the cell it leads to (null when it leaves the sea or meets the island). */
export function nextStep(sea: Sea, cell: Cell): { dir: Dir; next: Cell | null } {
  const dir = sea.cells[cell.r][cell.c];
  const next =
    dir === 'e'
      ? { r: cell.r, c: cell.c + 1 }
      : dir === 'w'
        ? { r: cell.r, c: cell.c - 1 }
        : { r: cell.r + 1, c: cell.c };
  const inside = next.r < sea.rows && next.c >= 0 && next.c < sea.cols && !isLand(sea, next);
  return { dir, next: inside ? next : null };
}

/** The free trace: `ahead` cells along the current from `cell`, the cell itself first; the island has no arrow and traces nothing. */
export function traceAhead(sea: Sea, cell: Cell, ahead = 2): Cell[] {
  if (isLand(sea, cell)) return [];
  const out: Cell[] = [cell];
  let at: Cell | null = cell;
  for (let i = 0; i < ahead && at; i++) {
    at = nextStep(sea, at).next;
    if (at) out.push(at);
  }
  return out;
}

/** The sideways (east or west) steps in a drift. */
export const sideways = (sea: Sea, d: Drift) => d.path.filter((p) => sea.cells[p.r][p.c] !== 's').length;

/** No water neighbours face each other (east just left of west), and every water cell reaches a beach within the path cap. */
export function validSea(sea: Sea, maxPath = MAX_PATH): boolean {
  for (let r = 0; r < sea.rows; r++) {
    for (let c = 0; c + 1 < sea.cols; c++) {
      if (isLand(sea, { r, c }) || isLand(sea, { r, c: c + 1 })) continue;
      if (sea.cells[r][c] === 'e' && sea.cells[r][c + 1] === 'w') return false;
    }
  }
  for (let r = 0; r < sea.rows; r++)
    for (let c = 0; c < sea.cols; c++)
      if (!isLand(sea, { r, c }) && driftFrom(sea, { r, c }).path.length > maxPath) return false;
  return true;
}

/** A seeded sea: filled left to right so no east current sits just left of a west one. */
export function randomSea(rng: Rng, cols: number, rows: number, split: boolean): Sea {
  const cells: Dir[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Dir[] = [];
    for (let c = 0; c < cols; c++) {
      const left = row[c - 1];
      const roll = rng.next();
      let d: Dir = roll < 0.4 ? 's' : roll < 0.7 ? 'e' : 'w';
      if (left === 'e' && d === 'w') d = rng.chance(0.5) ? 'e' : 's';
      row.push(d);
    }
    cells.push(row);
  }
  return { cols, rows, cells, split };
}

const TRIES = 2000;

/** Level 1's seeded sea: the three landings cover two beaches or more, every drift has three cells or more, and one has two sideways steps. */
export function predictSea(rng: Rng, plan: Plan = PLANS[0]): Sea {
  for (let i = 0; i < TRIES; i++) {
    const sea = randomSea(rng, plan.cols, plan.rows, plan.split);
    if (!validSea(sea)) continue;
    const drifts = plan.boats.map((b) => drift(sea, b));
    if (new Set(drifts.map((d) => d.beach)).size < 2) continue;
    if (drifts.some((d) => d.path.length < 3)) continue;
    if (!drifts.some((d) => sideways(sea, d) >= 2)) continue;
    return sea;
  }
  return AUTHORED_1;
}

export interface Request {
  sea: Sea;
  /** The friend asking, by beach. */
  ask: Beach;
}

/** A seeded request: the asked friend is reached by at least one boat and missed by at least one (two right boats when `two`). */
export function sendRequest(rng: Rng, plan: Plan = PLANS[1], two = false, avoid?: Beach): Request {
  for (let i = 0; i < TRIES; i++) {
    const sea = randomSea(rng, plan.cols, plan.rows, plan.split);
    if (!validSea(sea)) continue;
    const reached = new Map<Beach, number>();
    for (const b of plan.boats) {
      const beach = drift(sea, b).beach;
      reached.set(beach, (reached.get(beach) ?? 0) + 1);
    }
    let asks = [...reached.entries()]
      .filter(([, n]) => n < plan.boats.length && (!two || n >= 2))
      .map(([b]) => b);
    if (!asks.length) continue;
    if (asks.length > 1 && avoid) asks = asks.filter((b) => b !== avoid);
    return { sea, ask: rng.pick(asks) };
  }
  return { sea: AUTHORED_2, ask: AUTHORED_2_ASK };
}

/** Level 2's three requests, the authored one first when `authored`; at least one has two right boats. */
export function sendRound(rng: Rng, authored: boolean, plan: Plan = PLANS[1]): Request[] {
  const out: Request[] = authored ? [{ sea: AUTHORED_2, ask: AUTHORED_2_ASK }] : [];
  while (out.length < REQUESTS) out.push(sendRequest(rng, plan, false, out[out.length - 1]?.ask));
  if (!out.some((q) => boatsFor(q.sea, plan.boats, q.ask).length >= 2))
    out[REQUESTS - 1] = sendRequest(rng, plan, true, out[REQUESTS - 2].ask);
  return out;
}

/** Start each prediction mode on its authored sea. */
export function predictRound(rng: Rng, authored: boolean, level = 1): Sea {
  if (level === 6) return authored ? AUTHORED_6 : windSea(rng);
  if (level === 5) return authored ? AUTHORED_5 : islandSea(rng);
  return authored ? AUTHORED_1 : predictSea(rng);
}

// Level 5: an island in the sea ---------------------------------------------------------------------

/** The authored island sea: boats over columns 1, 3 and 5 reach West, the island and South-east. */
export const AUTHORED_5 = parseSea(['→ ↓ ← ↓ ↓ ←', '↓ ↓ ↓ ← ↓ ↓', '← ← X ↓ ← ↓', '↓ ↓ ↓ ↓ ↓ ↓'], true);

const WEST: readonly Beach[] = ['W', 'SW'];
const EAST: readonly Beach[] = ['SE', 'E'];

/** Does the drift pass beside the island (a path cell left, right, above or below it)? */
export function besideIsland(sea: Sea, d: Drift): boolean {
  const land = sea.land;
  if (!land) return false;
  return d.path.some((p) => Math.abs(p.r - land.r) + Math.abs(p.c - land.c) === 1);
}

/** The side of the island a coast card went round, by where it washed up: left for the west side, right for the east. */
export const sideOf = (beach: Beach): 'left' | 'right' => (WEST.includes(beach) ? 'left' : 'right');

/**
 * Level 5's guarantees (definition, "Seeded seas"): valid, three different landings with exactly one the island, one
 * coast card on each side, every drift at least three cells, and a coast card passing beside the island. Returns the
 * index of the boat that reaches the island, or -1.
 */
export function islandBoat(sea: Sea, boats: readonly number[]): number {
  if (!sea.land || sea.land.r < 1 || !validSea(sea)) return -1;
  const drifts = boats.map((b) => drift(sea, b));
  const beaches = drifts.map((d) => d.beach);
  if (new Set(beaches).size !== boats.length) return -1;
  if (beaches.filter((b) => b === 'I').length !== 1) return -1;
  if (beaches.filter((b) => WEST.includes(b)).length !== 1) return -1;
  if (beaches.filter((b) => EAST.includes(b)).length !== 1) return -1;
  if (drifts.some((d) => d.path.length < 3)) return -1;
  if (!drifts.some((d) => d.beach !== 'I' && besideIsland(sea, d))) return -1;
  return beaches.indexOf('I');
}

/**
 * Level 5's seeded sea. The boat whose card reaches the island is chosen from the seed first, so no one boat becomes the
 * rule, and the island is drawn in row 1 or 2 within one column of it, kept to columns 1–4. 5,000 draws for that boat,
 * then 2,000 for any boat, then the authored sea.
 */
export function islandSea(rng: Rng, plan: Plan = PLANS[4]): Sea {
  const want = rng.int(0, plan.boats.length - 1);
  for (const [tries, fixed] of [
    [5000, true],
    [2000, false],
  ] as const) {
    for (let i = 0; i < tries; i++) {
      const k = fixed ? want : rng.int(0, plan.boats.length - 1);
      const land = {
        r: rng.int(1, 2),
        c: Math.max(1, Math.min(plan.cols - 2, plan.boats[k] + rng.int(-1, 1))),
      };
      const sea: Sea = { ...randomSea(rng, plan.cols, plan.rows, plan.split), land };
      sea.cells[land.r][land.c] = 's';
      const got = islandBoat(sea, plan.boats);
      if (got >= 0 && (!fixed || got === k)) return sea;
    }
  }
  return AUTHORED_5;
}

// Level 6: the wind changes ------------------------------------------------------------------------

export const AUTHORED_6 = parseSea(['→ ↓ ↓ ↓ → ↓', '→ ↓ → ↓ ↓ ↓', '↓ → ↓ → → ↓', '→ → ↓ ↓ ↓ ↓'], true);

/** Wind reversal affects sideways arrows only and leaves the summer sea intact. */
export function turnWind(sea: Sea): Sea {
  return {
    ...sea,
    cells: sea.cells.map((row) => row.map((d) => (d === 'e' ? 'w' : d === 'w' ? 'e' : d))),
  };
}

const MIRROR: Record<Beach, Beach> = { W: 'E', E: 'W', SW: 'SE', SE: 'SW', S: 'S', I: 'I' };

function windCandidate(rng: Rng, { cols, rows, split }: Plan): Sea {
  const cells: Dir[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Dir[] = [];
    for (let c = 0; c < cols; c++) {
      const left = row[c - 1];
      const roll = rng.next();
      let dir: Dir = roll < 0.4 ? 's' : roll < 0.8 ? 'e' : 'w';
      // A pair pointing apart in summer would point into each other in winter.
      if (left && left !== 's' && dir !== 's' && left !== dir) dir = rng.chance(0.5) ? left : 's';
      row.push(dir);
    }
    cells.push(row);
  }
  return { cols, rows, cells, split };
}

export function windSea(rng: Rng, plan: Plan = PLANS[5]): Sea {
  for (let i = 0; i < 5000; i++) {
    const summer = windCandidate(rng, plan);
    const winter = turnWind(summer);
    const arrows = summer.cells.flat();
    const east = arrows.filter((d) => d === 'e').length;
    const west = arrows.filter((d) => d === 'w').length;
    if (east < 2 * west || !validSea(summer) || !validSea(winter)) continue;
    const warm = plan.boats.map((col) => drift(summer, col));
    const cold = plan.boats.map((col) => drift(winter, col));
    if ([...warm, ...cold].some(({ path }) => path.length < 3)) continue;
    if ([warm, cold].some((rides) => new Set(rides.map(({ beach }) => beach)).size < 2)) continue;
    const moved = warm.map(({ beach }, k) => [beach, cold[k].beach]).filter(([a, b]) => a !== b);
    if (moved.length === 2 && moved.some(([a, b]) => MIRROR[a] !== b)) return summer;
  }
  return AUTHORED_6;
}

// Level 3: the fogged patch ------------------------------------------------------------------------

/** The arrows of a two-row patch, in row order. */
export type Patch = readonly Dir[];

export interface Return {
  /** The boat the card was dropped from. */
  col: number;
  /** Where a friend found it, in the true sea. */
  beach: Beach;
}

export interface PatchCase {
  /** The true sea. Only `fits`, `contradictedBy` and the tests read it; the screen reads `shownSea`. */
  sea: Sea;
  /** The patch's top-left cell; it extends down one row and right by its width. */
  at: Cell;
  patchWidth?: 2 | 3;
  options: Patch[];
  answer: number;
  /** In boat order; card n is `returns[n - 1]`. */
  returns: Return[];
}

export const patchCells = (at: Cell, width = 2): Cell[] =>
  Array.from({ length: width * 2 }, (_, i) => ({
    r: at.r + Math.floor(i / width),
    c: at.c + (i % width),
  }));

export const inPatch = (at: Cell, cell: Cell, width = 2) =>
  cell.r >= at.r && cell.r <= at.r + 1 && cell.c >= at.c && cell.c < at.c + width;

/** The sea with `patch` laid into the fog. */
export function filled(sea: Sea, at: Cell, patch: Patch): Sea {
  const cells = sea.cells.map((row) => [...row]);
  patchCells(at, patch.length / 2).forEach((p, i) => (cells[p.r][p.c] = patch[i]));
  return { ...sea, cells };
}

/** What the screen may know: the true sea outside the fog, and her patch (or nothing) inside it. */
export interface ShownSea {
  sea: Sea;
  /** Cells whose arrows are hidden; their `sea.cells` entries are placeholders and must never be drawn or traced. */
  fog: Cell[];
}

/** The sea the screen draws and traces: her patch in the fog, or the fogged cells masked (all 's' placeholders). */
export function shownSea(
  pc: Pick<PatchCase, 'sea' | 'at' | 'options' | 'patchWidth'>,
  option: number | null,
): ShownSea {
  if (option !== null) return { sea: filled(pc.sea, pc.at, pc.options[option]), fog: [] };
  const fog = patchCells(pc.at, pc.patchWidth);
  return {
    sea: filled(
      pc.sea,
      pc.at,
      fog.map(() => 's'),
    ),
    fog,
  };
}

/** The free trace in a fogged sea stops before the fog. */
export function traceShown(shown: ShownSea, cell: Cell, ahead = 2): Cell[] {
  if (shown.fog.some((f) => f.r === cell.r && f.c === cell.c)) return [];
  const out = traceAhead(shown.sea, cell, ahead);
  const stop = out.findIndex((p) => shown.fog.some((f) => f.r === p.r && f.c === p.c));
  return stop < 0 ? out : out.slice(0, stop);
}

const optionSea = (pc: Pick<PatchCase, 'sea' | 'at' | 'options'>, option: number) =>
  filled(pc.sea, pc.at, pc.options[option]);

/** The first return (in boat order) that lands elsewhere with this option in the fog, and where; null when it fits. */
export function contradictedBy(
  pc: PatchCase,
  option: number,
): { card: number; beach: Beach; path: Cell[] } | null {
  const sea = optionSea(pc, option);
  for (let i = 0; i < pc.returns.length; i++) {
    const d = drift(sea, pc.returns[i].col);
    if (d.beach !== pc.returns[i].beach) return { card: i + 1, beach: d.beach, path: d.path };
  }
  return null;
}

export const fits = (pc: PatchCase, option: number) => contradictedBy(pc, option) === null;

/** The options a single return leaves fitting. */
export const fitsReturn = (pc: PatchCase, option: number, ret: Return) =>
  drift(optionSea(pc, option), ret.col).beach === ret.beach;

/** The case's guarantees (definition, "The model"): one fitting option, every wrong one contradicted, every return through the patch, no return decides alone. */
export function validCase(pc: PatchCase): boolean {
  if (pc.at.r < 1 || pc.at.r + 1 >= pc.sea.rows || pc.at.c < 0 || pc.at.c + 1 >= pc.sea.cols) return false;
  if (pc.options.length !== 3) return false;
  if (
    !pc.options.every(
      (o, i) => validSea(optionSea(pc, i)) && pc.options.findIndex((p) => p.join() === o.join()) === i,
    )
  )
    return false;
  if (pc.options.filter((_, i) => fits(pc, i)).length !== 1 || !fits(pc, pc.answer)) return false;
  for (const ret of pc.returns) {
    const d = drift(pc.sea, ret.col);
    if (d.beach !== ret.beach || !d.path.some((p) => inPatch(pc.at, p))) return false;
    if (pc.options.filter((_, i) => fitsReturn(pc, i, ret)).length < 2) return false;
  }
  for (let i = 1; i < pc.returns.length; i++) if (pc.returns[i].col - pc.returns[i - 1].col < 2) return false;
  return true;
}

const AUTHORED_3_SEA = parseSea(['→ ↓ → → ↓ ↓', '← ↓ → ↓ ← ←', '→ → ↓ → ↓ ↓', '↓ ↓ ↓ → ↓ →'], true);
/** The definition's authored case, options A (the answer), B (ruled out by card 1) and C (by card 2), in that order. */
export const AUTHORED_3: PatchCase = {
  sea: AUTHORED_3_SEA,
  at: { r: 1, c: 2 },
  options: [
    ['e', 's', 's', 'e'],
    ['e', 's', 'e', 'e'],
    ['e', 's', 's', 'w'],
  ],
  answer: 0,
  returns: [
    { col: 1, beach: 'SW' },
    { col: 4, beach: 'SE' },
  ],
};

const DIRS: readonly Dir[] = ['e', 's', 'w'];
const ALL_PATCHES: Patch[] = DIRS.flatMap((a) =>
  DIRS.flatMap((b) => DIRS.flatMap((c) => DIRS.map((d) => [a, b, c, d]))),
);
const differ = (a: Patch, b: Patch) => a.filter((d, i) => d !== b[i]).length;

/** Sets of boat columns at least two apart, largest first. */
function boatSets(cols: number, n: number): number[][] {
  const out: number[][] = [];
  const go = (from: number, acc: number[]) => {
    if (acc.length === n) return void out.push(acc);
    for (let c = from; c < cols; c++) go(c + 2, [...acc, c]);
  };
  go(0, []);
  return out;
}

/** A seeded case on a 6 × 4 sea: three returns when the sea allows, else two, under every guarantee; the options shuffled. */
export function patchCase(rng: Rng, plan: Plan = PLANS[2]): PatchCase {
  for (let i = 0; i < TRIES; i++) {
    const sea = randomSea(rng, plan.cols, plan.rows, plan.split);
    if (!validSea(sea)) continue;
    const at = { r: 1, c: rng.int(0, plan.cols - 2) };
    const answer = patchCells(at).map((p) => sea.cells[p.r][p.c]);
    const through = new Set(
      Array.from({ length: plan.cols }, (_, c) => c).filter((c) =>
        drift(sea, c).path.some((p) => inPatch(at, p)),
      ),
    );
    for (const n of [3, 2]) {
      const sets = boatSets(plan.cols, n).filter((set) => set.every((c) => through.has(c)));
      if (!sets.length) continue;
      const cols = rng.pick(sets);
      const returns = cols.map((col) => ({ col, beach: drift(sea, col).beach }));
      // Wrong patches that keep the sea valid and are ruled out, closest to the answer first.
      const wrong = rng
        .shuffle(
          ALL_PATCHES.filter(
            (p) => differ(p, answer) > 0 && differ(p, answer) <= 2 && validSea(filled(sea, at, p)),
          ),
        )
        .map((p) => ({ p, ok: returns.map((ret) => drift(filled(sea, at, p), ret.col).beach === ret.beach) }))
        .filter((w) => w.ok.some((x) => !x))
        .sort((a, b) => differ(a.p, answer) - differ(b.p, answer));
      for (let x = 0; x < wrong.length; x++) {
        for (let y = x + 1; y < wrong.length; y++) {
          // Together the two wrong patches must fit every return at least once, so no single card decides.
          if (!returns.every((_, k) => wrong[x].ok[k] || wrong[y].ok[k])) continue;
          const options = rng.shuffle([answer, wrong[x].p, wrong[y].p]);
          const pc: PatchCase = { sea, at, options, answer: options.indexOf(answer), returns };
          if (validCase(pc)) return pc;
        }
      }
    }
  }
  return AUTHORED_3;
}

/** Level 3's case for a round: the authored one first. */
export function patchRound(rng: Rng, authored: boolean): PatchCase {
  if (!authored) return patchCase(rng);
  // The authored case's options in a seeded order on screen.
  const options = rng.shuffle([...AUTHORED_3.options]);
  return { ...AUTHORED_3, options, answer: options.indexOf(AUTHORED_3.options[AUTHORED_3.answer]) };
}

// Level 4: plan the drops -------------------------------------------------------------------------

export interface PlanCase extends Omit<PatchCase, 'returns'> {
  boats: number[];
}

export const AUTHORED_4: PlanCase = {
  sea: parseSea(['→ ↓ ↓ ↓ ↓ →', '↓ ↓ ← ↓ ← ↓', '→ ↓ ← → → ↓', '← ↓ ← ← → ↓'], true),
  at: { r: 1, c: 1 },
  boats: [0, 2, 4],
  options: [
    ['s', 'w', 's', 'w'],
    ['s', 'e', 's', 's'],
    ['e', 'e', 's', 'w'],
  ],
  answer: 0,
};

export const AUTHORED_7: PlanCase = {
  sea: parseSea(['→ ↓ → ↓ ↓ → ↓', '↓ → ↓ ↓ → ↓ ←', '← ↓ ↓ → → → →', '→ ↓ ↓ ↓ → → ↓'], true),
  at: { r: 1, c: 2 },
  patchWidth: 3,
  boats: [0, 2, 4, 6],
  options: [
    ['s', 's', 'e', 's', 'e', 'e'],
    ['s', 's', 'e', 'w', 's', 'e'],
    ['s', 's', 'w', 's', 'e', 's'],
    ['s', 's', 'e', 'w', 'e', 's'],
  ],
  answer: 0,
};

type BoatPair = readonly [number, number];

function indexPairs(count: number): BoatPair[] {
  const pairs: BoatPair[] = [];
  for (let a = 0; a < count; a++) for (let b = a + 1; b < count; b++) pairs.push([a, b]);
  return pairs;
}

function decidingPairs(outcomes: readonly Beach[][], pairs: readonly BoatPair[]) {
  return pairs.filter(
    ([a, b]) => new Set(outcomes.map((row) => [row[a], row[b]].join())).size === outcomes.length,
  );
}

/** The beaches all boats would reach under the given patch, in boat order. */
export function landings(pc: PlanCase, option: number): Beach[] {
  const sea = optionSea(pc, option);
  return pc.boats.map((col) => drift(sea, col).beach);
}

export function confusedBy(pc: PlanCase, pair: readonly number[]): [number, number] | undefined {
  const columns = pair.map((col) => pc.boats.indexOf(col));
  const outcomes = pc.options.map((_, option) => {
    const row = landings(pc, option);
    return columns.map((i) => row[i]).join();
  });
  for (const [a, b] of indexPairs(outcomes.length)) if (outcomes[a] === outcomes[b]) return [a, b];
}

export const decides = (pc: PlanCase, pair: readonly number[]): boolean =>
  pair.length === 2 &&
  pair[0] !== pair[1] &&
  pair.every((col) => pc.boats.includes(col)) &&
  !confusedBy(pc, pair);

export function decidingPair(pc: PlanCase): BoatPair {
  const [[a, b]] = decidingPairs(
    pc.options.map((_, i) => landings(pc, i)),
    indexPairs(pc.boats.length),
  );
  return [pc.boats[a], pc.boats[b]];
}

export const blind = (pc: PlanCase, col: number): boolean =>
  pc.options.every(
    (_, i) => !drift(optionSea(pc, i), col).path.some((cell) => inPatch(pc.at, cell, pc.patchWidth)),
  );

export const planReturns = (pc: PlanCase, pair: readonly number[]): Return[] =>
  pc.boats.filter((col) => pair.includes(col)).map((col) => ({ col, beach: drift(pc.sea, col).beach }));

/** Choose from legal patches and reuse their three landings while checking pairs. */
export function planCase(rng: Rng, authored = false, plan: Plan = PLANS[3]): PlanCase {
  const first = plan.patchWidth === 3 ? AUTHORED_7 : AUTHORED_4;
  if (!authored && plan.patchWidth === 3) {
    const wider = widerPlanCase(rng, plan);
    if (wider) return wider;
  } else if (!authored) {
    const boats = [
      ...rng.pick([
        [0, 2, 4],
        [1, 3, 5],
      ]),
    ];
    const boatPairs = indexPairs(boats.length);
    for (let attempt = 0; attempt < 200; attempt++) {
      const sea = randomSea(rng, plan.cols, plan.rows, plan.split);
      if (!validSea(sea)) continue;
      const at = { r: 1, c: rng.int(0, sea.cols - 2) };
      const answer = patchCells(at).map(({ r, c }) => sea.cells[r][c]);
      const paths = boats.map((col) => drift(sea, col));
      const actual = paths.map((path) => path.beach);
      const candidates = rng.shuffle([...ALL_PATCHES]).flatMap((patch) => {
        const distance = differ(patch, answer);
        if (distance === 0 || distance > 2) return [];
        const trial = filled(sea, at, patch);
        if (!validSea(trial)) return [];
        const beaches = boats.map((col) => drift(trial, col).beach);
        return beaches.some((beach, i) => beach !== actual[i]) ? [{ patch, beaches }] : [];
      });
      for (let x = 0; x < candidates.length; x++) {
        for (let y = x + 1; y < candidates.length; y++) {
          const outcomes = [actual, candidates[x].beaches, candidates[y].beaches];
          if (boats.some((_, i) => new Set(outcomes.map((row) => row[i])).size === 3)) continue;
          const pairs = decidingPairs(outcomes, boatPairs);
          if (pairs.length !== 1 || !pairs[0].every((i) => paths[i].path.some((cell) => inPatch(at, cell))))
            continue;
          const options = rng.shuffle([answer, candidates[x].patch, candidates[y].patch]);
          return { sea, at, boats, options, answer: options.indexOf(answer) };
        }
      }
    }
  }
  const options = rng.shuffle([...first.options]);
  return { ...first, options, answer: options.indexOf(first.options[first.answer]) };
}

/** Every patch with exactly one or two changed arrows. */
function nearbyPatches(answer: Patch): Patch[] {
  const patches: Patch[] = [];
  for (let i = 0; i < answer.length; i++) {
    for (const dir of DIRS) {
      if (dir === answer[i]) continue;
      const one = [...answer];
      one[i] = dir;
      patches.push(one);
      for (let j = i + 1; j < answer.length; j++) {
        for (const other of DIRS) {
          if (other === answer[j]) continue;
          const two = [...one];
          two[j] = other;
          patches.push(two);
        }
      }
    }
  }
  return patches;
}

/** Find a bounded four-suspect case. Patches with identical landings cannot both be in a deciding case. */
function widerPlanCase(rng: Rng, plan: Plan): PlanCase | undefined {
  const patchWidth = 3;
  const boats = [...plan.boats];
  const boatPairs = indexPairs(boats.length);
  for (let attempt = 0; attempt < 600; attempt++) {
    const sea = randomSea(rng, plan.cols, plan.rows, plan.split);
    if (!validSea(sea, plan.maxPath)) continue;
    const at = { r: 1, c: rng.int(0, sea.cols - patchWidth) };
    const through = (path: readonly Cell[]) => path.some((cell) => inPatch(at, cell, patchWidth));
    const actual = boats.map((col) => drift(sea, col));
    const actualVisits = actual.map(({ path }) => through(path));
    if (actualVisits.filter(Boolean).length < 2) continue;
    const beaches = actual.map(({ beach }) => beach);
    const answer = patchCells(at, patchWidth).map(({ r, c }) => sea.cells[r][c]);
    const seen = new Set<string>();
    const candidates = rng.shuffle(nearbyPatches(answer)).flatMap((patch) => {
      const trial = filled(sea, at, patch);
      if (!validSea(trial, plan.maxPath)) return [];
      const drifts = boats.map((col) => drift(trial, col));
      const outcomes = drifts.map(({ beach }) => beach);
      if (outcomes.every((beach, i) => beach === beaches[i])) return [];
      const visits = drifts.map(({ path }) => through(path));
      const key = [...outcomes, ...visits].join();
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ patch, outcomes, visits }];
    });
    for (let x = 0; x < candidates.length; x++) {
      for (let y = x + 1; y < candidates.length; y++) {
        for (let z = y + 1; z < candidates.length; z++) {
          const wrong = [candidates[x], candidates[y], candidates[z]];
          const outcomes = [beaches, ...wrong.map((candidate) => candidate.outcomes)];
          if (new Set(outcomes.map((row) => [row[0], row[boats.length - 1]].join())).size > 2) continue;
          if (boats.some((_, i) => new Set(outcomes.map((row) => row[i])).size === outcomes.length)) continue;
          const pairs = decidingPairs(outcomes, boatPairs);
          if (pairs.length !== 1 || !pairs[0].every((i) => actualVisits[i])) continue;
          if (boats.filter((_, i) => actualVisits[i] || wrong.some(({ visits }) => visits[i])).length < 3)
            continue;
          const options = rng.shuffle([answer, ...wrong.map(({ patch }) => patch)]);
          return { sea, at, patchWidth, boats, options, answer: options.indexOf(answer) };
        }
      }
    }
  }
}

// Accounting --------------------------------------------------------------------------------------

/**
 * One card (level 1) or one request (level 2). A free choice never counts; a counted wrong is one miss; the second miss
 * glows the answer, and that glow or an asked hint is one hint for the turn, never more.
 */
export class Turn {
  misses = 0;
  hinted = false;
  glow = false;
  done = false;

  /** Returns whether it counted. */
  choose(right: boolean, free = false): { counted: boolean; glow: boolean } {
    if (this.done) return { counted: false, glow: this.glow };
    if (right) {
      this.done = true;
      return { counted: false, glow: this.glow };
    }
    if (free) return { counted: false, glow: this.glow };
    this.misses++;
    if (this.misses >= 2 && !this.glow) {
      this.glow = true;
      this.hinted = true;
    }
    return { counted: true, glow: this.glow };
  }

  /** Show a hint: one hint for the turn, however often it is asked. */
  ask() {
    if (!this.done) this.hinted = true;
  }
}

/**
 * Level 3's Checks: a contradicted patch is one miss the first time it is checked; checking it again counts nothing
 * (the line repeats), so the glow comes only after two different wrong patches.
 */
export class PatchTurn extends Turn {
  readonly tried = new Set<number>();

  check(option: number, right: boolean): { counted: boolean; glow: boolean } {
    if (!right && this.tried.has(option)) return this.choose(false, true);
    if (!right) this.tried.add(option);
    return this.choose(right);
  }
}

export const tally = (turns: readonly Turn[]) => ({
  misses: turns.reduce((n, t) => n + t.misses, 0),
  hints: turns.filter((t) => t.hinted).length,
});

// Speech helpers ------------------------------------------------------------------------------------

export const FRIEND: Record<Beach, string> = {
  W: 'the turtle',
  S: 'the frog',
  SW: 'the frog',
  SE: 'the duck',
  E: 'the penguin',
  I: 'the platypus',
};
export const BEACH_NAME: Record<Beach, string> = {
  W: 'west',
  S: 'south',
  SW: 'south-west',
  SE: 'south-east',
  E: 'east',
  I: 'island',
};
export const DIR_WORD: Record<Dir, string> = { e: 'right', s: 'down', w: 'left' };

// Layout --------------------------------------------------------------------------------------

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PET = { w: 230, h: 230 };
export const petCorner = (view: View): Box => ({ x: 0, y: view.h - PET.h, w: PET.w, h: PET.h });
export const CORNER = 120;
/** Home and "?": one in each top corner sideways, a column down the top-left upright (where "?" sits under Home). */
export const cornerButtons = (view: View): Box[] =>
  view.h > view.w
    ? [{ x: 0, y: 0, w: CORNER, h: 210 }]
    : [
        { x: 0, y: 0, w: CORNER, h: CORNER },
        { x: view.w - CORNER, y: 0, w: CORNER, h: CORNER },
      ];
export const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (b: Box, v: View) => b.x >= 0 && b.y >= 0 && b.x + b.w <= v.w && b.y + b.h <= v.h;

export const MIN_CELL = 72;
export const MAX_CELL = 110;
export const BOAT = 110;
export const BEACH = 110;
export const WALL = 18;
/** Level 3's patch cards and Check button. */
export const PATCH_CARD = 160;
export const WIDE_PATCH_CARD = 140;
/** Level 5's island target, wider than the cell it sits in when the cells are small. */
export const ISLAND = 100;
export const CHECK = 130;
const GAP = 14;

export interface DriftLayout {
  cell: number;
  /** The sea itself (the free-trace area). */
  grid: Box;
  wall: Box;
  boats: Box[];
  beaches: Partial<Record<Beach, Box>>;
  /** Level 3: the three patch cards, and Check. */
  cards: Box[];
  check: Box | null;
  /** Level 5: the island's tap box, its cell grown to at least `ISLAND` about its centre. */
  island: Box | null;
  windFlag: Box | null;
}

export const cellCentre = (L: DriftLayout, cell: Cell) => ({
  x: L.grid.x + (cell.c + 0.5) * L.cell,
  y: L.grid.y + (cell.r + 0.5) * L.cell,
});

/** The nearest cell to a point on the grid. */
export function cellAt(L: DriftLayout, plan: Plan, x: number, y: number): Cell {
  const c = Math.max(0, Math.min(plan.cols - 1, Math.floor((x - L.grid.x) / L.cell)));
  const r = Math.max(0, Math.min(plan.rows - 1, Math.floor((y - L.grid.y) / L.cell)));
  return { r, c };
}

/**
 * Every target and the sea, largest cells first; null rather than shrink the cells below `MIN_CELL`. Level 3 passes its
 * case's return columns as `boats` and adds a row under the sea: the three patch cards, then Check. (A column beside
 * the sea cannot hold three 160-unit cards and Check in a 768-unit-tall view.)
 */
export function driftLayout(
  view: View,
  level: number,
  boats: readonly number[] = dcPlan(level).boats,
  land?: Cell,
): DriftLayout | null {
  const plan = { ...dcPlan(level), boats };
  const patch = plan.mode === 'patch';
  const cardCount = (plan.patchWidth ?? 2) + 1;
  const cardSize = plan.patchWidth === 3 ? WIDE_PATCH_CARD : PATCH_CARD;
  for (let cell = MAX_CELL; cell >= MIN_CELL; cell -= 2) {
    const boardW = 2 * BEACH + plan.cols * cell;
    const stackH = BOAT + WALL + plan.rows * cell + BEACH + (patch ? GAP + cardSize : 0);
    for (const y0 of [Math.max(8, (view.h - stackH) / 2), 8]) {
      for (const x0 of [(view.w - boardW) / 2, PET.w + 6, CORNER + 6]) {
        const L = layoutAt(plan, cell, x0, y0);
        if (patch) placeRow(L, cardCount, cardSize);
        if (land) L.island = islandBox(L, land);
        if (plan.wind) {
          // Above the West beach; use the other corner if the shell covers this one.
          const flag = { x: x0 + (BEACH - 100) / 2, y: y0 + (BOAT - 100) / 2, w: 100, h: 100 };
          L.windFlag = flag;
          if (!layoutFits(L, view)) L.windFlag = { ...flag, x: L.grid.x + L.grid.w + (BEACH - 100) / 2 };
        }
        if (layoutFits(L, view)) return L;
      }
    }
  }
  return null;
}

/** The patch cards in a row under the bottom beaches, centred on the sea, with Check at its end. */
function placeRow(L: DriftLayout, count: number, size: number) {
  const rowW = count * (size + GAP) + CHECK;
  const y = L.grid.y + L.grid.h + BEACH + GAP;
  const x = L.grid.x + L.grid.w / 2 - rowW / 2;
  L.cards = Array.from({ length: count }, (_, i) => ({ x: x + i * (size + GAP), y, w: size, h: size }));
  L.check = { x: x + count * (size + GAP), y: y + (size - CHECK) / 2, w: CHECK, h: CHECK };
}

/** The island's tap box: the land cell, grown to at least `ISLAND` about its centre. */
export function islandBox(L: DriftLayout, land: Cell): Box {
  const s = Math.max(ISLAND, L.cell);
  const c = cellCentre(L, land);
  return { x: c.x - s / 2, y: c.y - s / 2, w: s, h: s };
}

function layoutAt(plan: Plan, cell: number, x0: number, y0: number): DriftLayout {
  const gx = x0 + BEACH;
  const gy = y0 + BOAT + WALL;
  const gw = plan.cols * cell;
  const gh = plan.rows * cell;
  const grid = { x: gx, y: gy, w: gw, h: gh };
  const boats = plan.boats.map((b) => ({ x: gx + (b + 0.5) * cell - BOAT / 2, y: y0, w: BOAT, h: BOAT }));
  const beaches: Partial<Record<Beach, Box>> = {
    W: { x: x0, y: gy, w: BEACH, h: gh },
    E: { x: gx + gw, y: gy, w: BEACH, h: gh },
  };
  if (plan.split) {
    const half = Math.ceil(plan.cols / 2) * cell;
    beaches.SW = { x: gx, y: gy + gh, w: half, h: BEACH };
    beaches.SE = { x: gx + half, y: gy + gh, w: gw - half, h: BEACH };
  } else beaches.S = { x: gx, y: gy + gh, w: gw, h: BEACH };
  return {
    cell,
    grid,
    wall: { x: gx - 10, y: y0 + BOAT, w: gw + 20, h: WALL },
    boats,
    beaches,
    cards: [],
    check: null,
    island: null,
    windFlag: null,
  };
}

/** The touch targets: boats and beach plates (and the sea, which only traces). */
export const targetsOf = (L: DriftLayout): Box[] => [
  ...L.boats,
  ...Object.values(L.beaches),
  L.grid,
  ...L.cards,
  ...(L.check ? [L.check] : []),
  ...(L.windFlag ? [L.windFlag] : []),
];

function layoutFits(L: DriftLayout, view: View): boolean {
  const all = targetsOf(L);
  if (!all.every((b) => inside(b, view))) return false;
  const keepClear = [...cornerButtons(view), petCorner(view)];
  if (all.some((b) => keepClear.some((k) => overlaps(b, k)))) return false;
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) if (overlaps(all[i], all[j])) return false;
  // The island sits on the sea (it wins over a water trace inside its box) but clear of every other target.
  const isl = L.island;
  if (isl) {
    if (!inside(isl, view)) return false;
    if ([...L.boats, ...Object.values(L.beaches), ...keepClear].some((b) => overlaps(isl, b))) return false;
  }
  return true;
}
