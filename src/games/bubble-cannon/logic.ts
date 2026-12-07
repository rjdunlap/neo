import type { View } from '../../engine/view';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';
import { PAR_BANK } from './par';

/**
 * Bubble Cannon's rules (docs/definitions/bubble-cannon.md): a hex cluster hangs from a beam; the cannon sends a bubble
 * along a straight path with mirror bounces off the two posts; it sticks next to what it touches; three or more of a colour
 * pop, and anything no longer hanging from the beam drifts down. All lengths are board units (y grows downward). Plain,
 * seeded, deterministic functions; no Pixi.
 */

// ---- The board ----

export const BOARD_W = 700;
export const BOARD_H = 720;
/** A bubble's radius: every bubble is 100 across and the board is never scaled. */
export const R = 50;
/** How close two centres come before a flying bubble sticks: a little under touching, so it can slip a narrow gap. */
export const STICK = 84;
export const ROW_H = Math.sqrt(3) * R;
/** Rows 0–5 hold bubbles; a bubble that would take row 6 drifts away. */
export const ROWS = 6;
export const CANNON = { x: 350, y: 670 } as const;
/** Where the beam stops a bubble's centre, and where a post bounces it. */
export const TOP_Y = 90;
export const WALL_L = R;
export const WALL_R = BOARD_W - R;
export const MIN_AIM = 15;
export const MAX_AIM = 165;
/** The cannon's art is 110 across; the waiting bubble sits beside it. */
export const CANNON_SIZE = 110;
export const WAITING = { x: CANNON.x + 130, y: CANNON.y + 10 } as const;
/** The tide pool where friends land, left of the cannon. */
export const POOL = { x0: 70, x1: 250, y0: 620, y1: 712 } as const;

export const COLOURS = ['red', 'blue', 'yellow', 'green'] as const;
export type Colour = (typeof COLOURS)[number];
export type Load = Colour | 'rainbow';
/** Level 7's stone: a cell that stops a shot and holds what hangs from it, but never pops (stone-bubbles definition). */
export const STONE = 'stone' as const;
/** What fills a cell: a colour, or a stone. */
export type Fill = Colour | typeof STONE;
export const FRIENDS = ['duck', 'bunny', 'cat', 'mouse', 'hen'] as const;
export type FriendKind = (typeof FRIENDS)[number];

export interface Bubble {
  colour: Fill;
  /** A friend never rides in a stone. */
  friend?: FriendKind;
}
export interface Cell {
  r: number;
  c: number;
}
/** `cells[r][c]`, rows 0–5; even rows hold 7 cells, odd rows 6. */
export interface Board {
  cells: (Bubble | null)[][];
}
export interface Pt {
  x: number;
  y: number;
}

export const rowLength = (r: number) => (r % 2 === 0 ? 7 : 6);
export const cellX = (r: number, c: number) => (r % 2 === 0 ? 50 + 100 * c : 100 + 100 * c);
export const cellY = (r: number) => TOP_Y + ROW_H * r;
export const centre = (cell: Cell): Pt => ({ x: cellX(cell.r, cell.c), y: cellY(cell.r) });
const key = (cell: Cell) => cell.r * 10 + cell.c;

export function emptyBoard(): Board {
  return { cells: Array.from({ length: ROWS }, (_, r) => Array<Bubble | null>(rowLength(r)).fill(null)) };
}

export function cloneBoard(b: Board): Board {
  return { cells: b.cells.map((row) => row.map((x) => (x ? { ...x } : null))) };
}

export const at = (b: Board, cell: Cell): Bubble | null => b.cells[cell.r]?.[cell.c] ?? null;

export function bubbles(b: Board): (Cell & Bubble)[] {
  const out: (Cell & Bubble)[] = [];
  b.cells.forEach((row, r) => row.forEach((x, c) => x && out.push({ r, c, ...x })));
  return out;
}

export const friendsOn = (b: Board) => bubbles(b).filter((x) => x.friend);
export const coloursOn = (b: Board): Colour[] =>
  COLOURS.filter((k) => bubbles(b).some((x) => x.colour === k));

/** The six neighbours of an offset hex grid (odd rows shifted right), down to `maxRow`. */
export function neighbours(r: number, c: number, maxRow = ROWS - 1): Cell[] {
  const odd = r % 2 === 1;
  const up = odd ? [c, c + 1] : [c - 1, c];
  const out: Cell[] = [
    { r, c: c - 1 },
    { r, c: c + 1 },
    ...up.map((cc) => ({ r: r - 1, c: cc })),
    ...up.map((cc) => ({ r: r + 1, c: cc })),
  ];
  return out.filter((n) => n.r >= 0 && n.r <= maxRow && n.c >= 0 && n.c < rowLength(n.r));
}

export const isStone = (x: Bubble | null): boolean => x?.colour === STONE;
/** A bubble's colour, or null for a stone or an empty cell. */
export const colourAt = (b: Board, cell: Cell): Colour | null => {
  const x = at(b, cell);
  return x && x.colour !== STONE ? x.colour : null;
};

/** The connected group of one colour through `start` (never through a stone: a stone is no colour). */
export function group(b: Board, start: Cell, colour: Fill = at(b, start)!.colour): Cell[] {
  if (colour === STONE) return [];
  const seen = new Set([key(start)]);
  const out: Cell[] = [start];
  for (let i = 0; i < out.length; i++)
    for (const n of neighbours(out[i].r, out[i].c))
      if (!seen.has(key(n)) && at(b, n)?.colour === colour) {
        seen.add(key(n));
        out.push(n);
      }
  return out;
}

/** Every bubble connected to the beam (row 0) through any colour. */
export function anchored(b: Board): Set<number> {
  const out: Cell[] = b.cells[0].flatMap((x, c) => (x ? [{ r: 0, c }] : []));
  const seen = new Set(out.map(key));
  for (let i = 0; i < out.length; i++)
    for (const n of neighbours(out[i].r, out[i].c))
      if (!seen.has(key(n)) && at(b, n)) {
        seen.add(key(n));
        out.push(n);
      }
  return seen;
}

// ---- The path ----

export interface Contact {
  /** The centre of the flying bubble when it stopped. */
  at: Pt;
  /** The stuck bubble it touched, or null for the beam. */
  touched: Cell | null;
}
export interface Path {
  /** The cannon, each bounce point and the contact. */
  points: Pt[];
  bounces: number;
  contact: Contact;
}

const EPS = 1e-9;

/** The aim from the cannon toward a point, in degrees above the horizontal, clamped to 15°–165°. */
export function aimToward(p: Pt): number {
  const a = (Math.atan2(CANNON.y - p.y, p.x - CANNON.x) * 180) / Math.PI;
  // Below the cannon: the nearest clamp.
  if (a < 0) return a < -90 ? MAX_AIM : MIN_AIM;
  return Math.min(MAX_AIM, Math.max(MIN_AIM, a));
}

/**
 * The closed-form flight of a bubble aimed at `angle` degrees: straight legs, mirror bounces at the posts, until its
 * centre reaches the beam or comes within STICK of a stuck bubble. Nothing is sampled.
 */
export function trace(b: Board, angle: number): Path {
  const a = (Math.min(MAX_AIM, Math.max(MIN_AIM, angle)) * Math.PI) / 180;
  let p: Pt = { x: CANNON.x, y: CANNON.y };
  let dx = Math.cos(a);
  const dy = -Math.sin(a);
  const stuck = bubbles(b).map((x) => ({ cell: { r: x.r, c: x.c }, ...centre(x) }));
  const points: Pt[] = [{ ...p }];
  let bounces = 0;
  for (;;) {
    let best = (TOP_Y - p.y) / dy;
    let touched: Cell | null = null;
    for (const q of stuck) {
      // |p + t·d − q| = STICK, the smaller root.
      const ox = p.x - q.x,
        oy = p.y - q.y;
      const bq = ox * dx + oy * dy;
      const cq = ox * ox + oy * oy - STICK * STICK;
      const disc = bq * bq - cq;
      if (disc < 0) continue;
      const t = -bq - Math.sqrt(disc);
      // Already overlapping (t ≤ 0 with the far root ahead) would mean starting inside; never happens from the cannon.
      if (t > EPS && t < best) {
        best = t;
        touched = q.cell;
      }
    }
    const wall = dx > EPS ? (WALL_R - p.x) / dx : dx < -EPS ? (WALL_L - p.x) / dx : Infinity;
    if (wall > EPS && wall < best && bounces < 8) {
      p = { x: dx > 0 ? WALL_R : WALL_L, y: p.y + wall * dy };
      points.push({ ...p });
      dx = -dx;
      bounces++;
      continue;
    }
    p = { x: p.x + best * dx, y: p.y + best * dy };
    points.push({ ...p });
    return { points, bounces, contact: { at: p, touched } };
  }
}

/** Where a bubble that stopped at `contact` sticks: a cell, or `null` when it would take row 6 and drifts away. */
export function snap(b: Board, contact: Contact): Cell | null {
  const d = (cell: Cell) => {
    const q = centre(cell);
    return Math.hypot(q.x - contact.at.x, q.y - contact.at.y);
  };
  const nearest = (cells: Cell[]) =>
    cells.filter((x) => x.r > ROWS - 1 || !at(b, x)).sort((u, v) => d(u) - d(v) || u.r - v.r || u.c - v.c)[0];
  let cell: Cell | undefined;
  if (contact.touched) cell = nearest(neighbours(contact.touched.r, contact.touched.c, ROWS));
  else cell = nearest(b.cells[0].map((_, c) => ({ r: 0, c })));
  if (!cell) {
    // Every neighbour full (a squeeze through a gap): the nearest empty cell anywhere.
    const all: Cell[] = [];
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c < rowLength(r); c++) all.push({ r, c });
    cell = nearest(all);
  }
  return !cell || cell.r > ROWS - 1 ? null : cell;
}

// ---- A shot ----

export interface Shot {
  path: Path;
  board: Board;
  /** Where it stuck (null when it drifted away or a rainbow burst on the beam). */
  cell: Cell | null;
  drifted: boolean;
  popped: (Cell & Bubble)[];
  dropped: (Cell & Bubble)[];
  friendsDown: (Cell & Bubble)[];
  /** It stuck touching a bubble of its own colour (a rainbow always counts). */
  touchedOwn: boolean;
  /** The colour it stuck as (a rainbow takes the colour of what it touched). */
  colour: Colour | null;
}

export function shoot(b: Board, load: Load, angle: number): Shot {
  const path = trace(b, angle);
  const board = cloneBoard(b);
  const none = { path, board, popped: [], dropped: [], friendsDown: [] };
  const cell = snap(b, path.contact);
  if (!cell) return { ...none, cell: null, drifted: true, touchedOwn: false, colour: null };
  let colour: Colour;
  let popping: Cell[];
  if (load === 'rainbow') {
    const t = path.contact.touched;
    // A rainbow that only touched the beam, or touched a stone first, just bursts.
    const first = t && at(b, t)!.colour;
    if (!first || first === STONE)
      return { ...none, cell: null, drifted: false, touchedOwn: true, colour: null };
    colour = first;
    board.cells[cell.r][cell.c] = { colour };
    popping = group(board, cell);
  } else {
    colour = load;
    board.cells[cell.r][cell.c] = { colour };
    popping = group(board, cell);
    if (popping.length < 3) popping = [];
  }
  const touchedOwn =
    load === 'rainbow' || neighbours(cell.r, cell.c).some((n) => at(b, n)?.colour === colour);
  const popped = popping
    .filter((x) => !(x.r === cell.r && x.c === cell.c))
    .map((x) => ({ ...x, ...at(board, x)! }));
  for (const x of popping) board.cells[x.r][x.c] = null;
  const dropped: (Cell & Bubble)[] = [];
  if (popping.length) {
    const held = anchored(board);
    for (const x of bubbles(board))
      if (!held.has(key(x))) {
        dropped.push(x);
        board.cells[x.r][x.c] = null;
      }
  }
  const friendsDown = [...popped, ...dropped].filter((x) => x.friend);
  return { path, board, cell, drifted: false, popped, dropped, friendsDown, touchedOwn, colour };
}

// ---- Working aims ----

export const AIM_STEP = 0.5;
export const AIMS: number[] = Array.from(
  { length: (MAX_AIM - MIN_AIM) / AIM_STEP + 1 },
  (_, i) => MIN_AIM + i * AIM_STEP,
);

/** A shot that pops or drops something. */
export function useful(b: Board, load: Load, angle: number): boolean {
  return shoot(b, load, angle).popped.length > 0;
}

export interface Window {
  from: number;
  to: number;
  /** Degrees: the samples it holds times the step. */
  width: number;
}

/** Contiguous runs of sampled aims (every 0.5°) where `ok` holds. */
export function runs(ok: (angle: number) => boolean): Window[] {
  const out: Window[] = [];
  let start: number | null = null;
  AIMS.forEach((a, i) => {
    const yes = ok(a);
    if (yes && start === null) start = a;
    if (start !== null && (!yes || i === AIMS.length - 1)) {
      const to = yes ? a : a - AIM_STEP;
      out.push({ from: start, to, width: to - start + AIM_STEP });
      start = null;
    }
  });
  return out;
}

export const windows = (b: Board, load: Load): Window[] => runs((a) => useful(b, load, a));
export const widest = (ws: Window[]) => ws.reduce((m, w) => Math.max(m, w.width), 0);

const score = (s: Shot) =>
  s.friendsDown.length * 1e6 + (s.popped.length + s.dropped.length) * 100 - s.path.bounces;

/**
 * The aim a good player picks: the most friends down, then the most bubbles, then the fewest bounces, from the middle of
 * the widest stretch of aims that does exactly that. Null only when nothing works (the cannon never loads such a colour).
 */
export function solve(b: Board, load: Load): number | null {
  const scores = AIMS.map((a) => {
    const s = shoot(b, load, a);
    return s.popped.length ? score(s) : -Infinity;
  });
  const top = Math.max(...scores);
  if (top === -Infinity) return null;
  const best = runs((a) => scores[Math.round((a - MIN_AIM) / AIM_STEP)] === top).sort(
    (u, v) => v.width - u.width,
  )[0];
  return (best.from + best.to) / 2;
}

/** The working aim nearest `angle` (ties go to the smaller aim). */
export function nearestWorking(b: Board, load: Load, angle: number): number | null {
  let out: number | null = null;
  for (const a of AIMS)
    if (useful(b, load, a) && (out === null || Math.abs(a - angle) < Math.abs(out - angle) - 1e-9)) out = a;
  return out;
}

/** What the cannon loads: a colour still on the board with a working aim, at random; the rainbow when none has one. */
export function loadNext(b: Board, rng: Rng): Load {
  const ok = coloursOn(b).filter((k) => AIMS.some((a) => useful(b, k, a)));
  return ok.length ? rng.pick(ok) : 'rainbow';
}

/**
 * The no-jam test (every level): a friend remains but no load, not even the rainbow, has a useful aim. Random play can get
 * here by filling row 5 edge to edge, so every aim meets row 5 from below and drifts away. The beam then lets go
 * (docs/definitions/bubble-cannon-stone-bubbles.md, "Let go").
 */
export function jammed(b: Board): boolean {
  if (!friendsOn(b).length) return false;
  if (AIMS.some((a) => useful(b, 'rainbow', a))) return false;
  return !coloursOn(b).some((k) => AIMS.some((a) => useful(b, k, a)));
}

/** The beam lets go: everything left comes down, the friends into the tide pool. */
export function letGo(b: Board): { board: Board; friends: (Cell & Bubble)[]; others: (Cell & Bubble)[] } {
  const all = bubbles(b);
  return { board: emptyBoard(), friends: all.filter((x) => x.friend), others: all.filter((x) => !x.friend) };
}

/** Keep the waiting bubble when it still works on this board; otherwise load afresh. */
export function keepOrLoad(b: Board, waiting: Load, rng: Rng): Load {
  if (waiting !== 'rainbow' && coloursOn(b).includes(waiting) && AIMS.some((a) => useful(b, waiting, a)))
    return waiting;
  return loadNext(b, rng);
}

// ---- Level 6, Fewest shots (docs/definitions/bubble-cannon-fewest-shots.md) ----

/** The reference player's precision floor: it only takes an outcome reachable over a stretch of aims this wide. */
export const PAR_FLOOR = 6;
/** The reference player finishes every bank board within this many shots (the board filter). */
export const PAR_CAP = 12;
export const PAR_RANGE = { min: 4, max: 9 } as const;

/** A colour on the board with a working aim (`keepOrLoad`'s test). */
export const works = (b: Board, load: Load): boolean =>
  load !== 'rainbow' && coloursOn(b).includes(load) && AIMS.some((a) => useful(b, load, a));

/**
 * The loading rule: the next colour in the queue, from `pos`, that works on this board, skipping the others and wrapping
 * round; the position moves past the colour it takes. The rainbow, position unchanged, when nothing in the queue works.
 */
export function parLoad(b: Board, queue: readonly Colour[], pos: number): { load: Load; pos: number } {
  for (let i = 0; i < queue.length; i++) {
    const at = (pos + i) % queue.length;
    if (works(b, queue[at])) return { load: queue[at], pos: (at + 1) % queue.length };
  }
  return { load: 'rainbow', pos };
}

/** The cannon's two places at level 6: the loaded bubble, the waiting one, and where the queue stands. */
export interface ParLoads {
  load: Load;
  waiting: Load;
  pos: number;
  /** The waiting colour no longer worked and was dropped (a soft bloop). */
  dropped?: boolean;
}

/** A board's start: the rule loads the cannon, then fills the waiting place. */
export function parStart(b: Board, queue: readonly Colour[]): ParLoads {
  const first = parLoad(b, queue, 0);
  const next = parLoad(b, queue, first.pos);
  return { load: first.load, waiting: next.load, pos: next.pos };
}

/** After a shot (`b` the board it left): load the waiting colour if it still works, else drop it and run the rule; refill. */
export function parStep(b: Board, queue: readonly Colour[], s: ParLoads): ParLoads {
  const kept = works(b, s.waiting);
  const first = kept ? { load: s.waiting, pos: s.pos } : parLoad(b, queue, s.pos);
  const next = parLoad(b, queue, first.pos);
  return { load: first.load, waiting: next.load, pos: next.pos, dropped: !kept && s.waiting !== 'rainbow' };
}

/** What an aim does, as one key: aims with the same key leave the same board. */
const outcomeKey = (s: Shot) =>
  s.drifted ? 'drift' : s.cell ? `${s.cell.r},${s.cell.c},${s.colour}` : 'burst';

export interface Outcome {
  /** The sampled aim at the middle of the stretch. */
  aim: number;
  width: number;
  shot: Shot;
}

/** Every stretch of aims at least PAR_FLOOR wide that gives one outcome that pops something, with its middle aim. */
export function wideOutcomes(b: Board, load: Load): Outcome[] {
  const shots = AIMS.map((a) => shoot(b, load, a));
  const out: Outcome[] = [];
  let i = 0;
  while (i < shots.length) {
    let j = i;
    const k = outcomeKey(shots[i]);
    while (j + 1 < shots.length && outcomeKey(shots[j + 1]) === k) j++;
    const width = (j - i + 1) * AIM_STEP;
    const mid = i + Math.floor((j - i) / 2);
    if (width >= PAR_FLOOR && shots[i].popped.length) out.push({ aim: AIMS[mid], width, shot: shots[mid] });
    i = j + 1;
  }
  return out;
}

/**
 * The reference player's aim: among outcomes reachable over at least PAR_FLOOR degrees, the most friends down, then the
 * most bubbles, then the fewest bounces (`solve`'s order), then the widest stretch, then the smallest aim. Null when no
 * stretch that wide pops anything (the board filter rejects such boards).
 */
export function parAim(b: Board, load: Load): number | null {
  let best: Outcome | null = null;
  for (const o of wideOutcomes(b, load))
    if (
      !best ||
      score(o.shot) > score(best.shot) ||
      (score(o.shot) === score(best.shot) && o.width > best.width)
    )
      best = o;
  return best ? best.aim : null;
}

/** A bank entry: rows in `parseBoard`'s form and twelve queue letters (R B Y G). */
export interface ParEntry {
  rows: string[];
  queue: string;
}

const QUEUE_COLOUR: Record<string, Colour> = { R: 'red', B: 'blue', Y: 'yellow', G: 'green' };
export const parQueue = (e: ParEntry): Colour[] => [...e.queue].map((ch) => QUEUE_COLOUR[ch]);

/** The reference player's aims through a board, or null when it needs an aim narrower than the floor or passes PAR_CAP. */
export function parPlay(e: ParEntry): number[] | null {
  const queue = parQueue(e);
  let b = parseBoard(e.rows);
  let s = parStart(b, queue);
  const aims: number[] = [];
  while (friendsOn(b).length) {
    if (aims.length >= PAR_CAP) return null;
    const a = parAim(b, s.load);
    if (a === null) return null;
    aims.push(a);
    b = shoot(b, s.load, a).board;
    if (friendsOn(b).length) s = parStep(b, queue, s);
  }
  return aims;
}

/** Par: how many shots the reference player takes. */
export const parShots = (e: ParEntry): number | null => parPlay(e)?.length ?? null;

/** Every bubble hangs from the beam, four colours, four friends of different kinds, rows 0–4 only. */
export function parWellFormed(e: ParEntry): boolean {
  const b = parseBoard(e.rows);
  const held = anchored(b);
  const friends = friendsOn(b);
  return (
    e.rows.length <= ROWS - 1 &&
    e.queue.length === 12 &&
    bubbles(b).every((x) => held.has(key(x)) && x.r < ROWS - 1) &&
    coloursOn(b).length === 4 &&
    friends.length === 4 &&
    new Set(friends.map((f) => f.friend)).size === 4
  );
}

/** The bank's filter: well formed, the first load is a colour, and par is in range with every shot at least 6° wide. */
export function meetsPar(e: ParEntry): boolean {
  if (!parWellFormed(e)) return false;
  if (parStart(parseBoard(e.rows), parQueue(e)).load === 'rainbow') return false;
  const par = parShots(e);
  return par !== null && par >= PAR_RANGE.min && par <= PAR_RANGE.max;
}

// ---- Levels ----

export interface Plan {
  level: number;
  name: string;
  kind: 'match' | 'post' | 'bunch' | 'par' | 'stone';
  /**
   * Rows the board may fill: full rows for match and post boards, the deepest bunch row + 1 for bunch and stone boards
   * (a stone board's shelf may sit one row lower).
   */
  rows: number;
  colours: number;
  /** Narrowest working interval the board's intended shot must have (the precision floor). */
  floor: number;
  /** The solver brings every friend down within this many shots (rule test). */
  cap: number;
  /** Shots count as misses (level 1 never does). */
  counts: boolean;
  /** Friends on each board. */
  friends: number;
  /** Level 5: the aiming path stops at the first post, and the landing ghost hides on a bounced aim. */
  shortPath?: boolean;
  /** The voice line the corner pet repeats. */
  instruct:
    | 'bubble-cannon.instruct-match'
    | 'bubble-cannon.instruct-post'
    | 'bubble-cannon.instruct-bunch'
    | 'bubble-cannon.instruct-bounce'
    | 'bubble-cannon.instruct-par'
    | 'bubble-cannon.instruct-stone';
}

export const PLANS: readonly Plan[] = [
  {
    level: 1,
    name: 'Same colours pop',
    kind: 'match',
    rows: 3,
    colours: 2,
    floor: 15,
    cap: 4,
    counts: false,
    friends: 3,
    instruct: 'bubble-cannon.instruct-match',
  },
  {
    level: 2,
    name: 'Three colours',
    kind: 'match',
    rows: 4,
    colours: 3,
    floor: 15,
    cap: 8,
    counts: true,
    friends: 3,
    instruct: 'bubble-cannon.instruct-match',
  },
  {
    level: 3,
    name: 'Off the post',
    kind: 'post',
    rows: 4,
    colours: 3,
    floor: 6,
    cap: 10,
    counts: true,
    friends: 3,
    instruct: 'bubble-cannon.instruct-post',
  },
  {
    level: 4,
    name: 'Drop the bunch',
    kind: 'bunch',
    rows: 5,
    colours: 3,
    floor: 10,
    cap: 6,
    counts: true,
    friends: 2,
    instruct: 'bubble-cannon.instruct-bunch',
  },
  {
    level: 5,
    name: 'Guess the bounce',
    kind: 'post',
    rows: 4,
    colours: 4,
    floor: 6,
    cap: 10,
    counts: true,
    friends: 3,
    shortPath: true,
    instruct: 'bubble-cannon.instruct-bounce',
  },
  {
    level: 6,
    name: 'Fewest shots',
    kind: 'par',
    rows: 5,
    colours: 4,
    floor: PAR_FLOOR,
    cap: PAR_CAP,
    counts: true,
    friends: 4,
    instruct: 'bubble-cannon.instruct-par',
  },
  {
    level: 7,
    name: 'Stone bubbles',
    kind: 'stone',
    rows: 5,
    colours: 3,
    floor: 10,
    cap: 6,
    counts: true,
    friends: 2,
    instruct: 'bubble-cannon.instruct-stone',
  },
];

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 2 },
  prek: { min: 1, max: 4 },
  // Stones come straight after Drop the bunch, which they deepen; Guess the bounce stays the school top.
  school: { min: 2, max: 7, order: [2, 3, 4, 7, 5] },
  grownup: { min: 5, max: 6 },
};

export const planFor = (level: number): Plan => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];
export const describeLevel = (level: number) => planFor(level).name;

export const BOARDS_PER_ROUND = 2;

export interface Round {
  board: Board;
  /** The first colour the cannon holds. */
  first: Colour;
  /** Levels 3 and 5: the friend reachable only off the far post. */
  pocket?: Cell;
  /** Levels 4 and 7: the two row-1 bubbles that each hold a bunch. */
  necks?: Cell[];
  /** True when every seeded try failed and the authored board stood in (a test asserts this never happens). */
  fallback?: boolean;
  /** Level 6: the bank board drawn, its colour queue and its par. */
  par?: { index: number; queue: Colour[]; par: number };
}

/**
 * Parse rows like `"R R B B. Y"`: R B Y G a colour, a lowercase friend initial after it (`Rd` a duck in red), S a stone,
 * `.` empty.
 */
export function parseBoard(rows: string[]): Board {
  const b = emptyBoard();
  const fillOf: Record<string, Fill> = { R: 'red', B: 'blue', Y: 'yellow', G: 'green', S: STONE };
  const friendOf: Record<string, FriendKind> = { d: 'duck', b: 'bunny', c: 'cat', m: 'mouse', h: 'hen' };
  rows.forEach((row, r) =>
    row
      .trim()
      .split(/\s+/)
      .forEach((tok, c) => {
        if (tok === '.') return;
        b.cells[r][c] = { colour: fillOf[tok[0]], ...(tok[1] ? { friend: friendOf[tok[1]] } : {}) };
      }),
  );
  return b;
}

/** The first board of each level, authored (docs/definitions/bubble-cannon.md#first-rounds). */
export const AUTHORED: Record<number, Round> = {
  1: {
    board: parseBoard(['R R B B B R R', 'B B R R B B', 'B R Rd B Bb R Rc']),
    first: 'red',
  },
  2: {
    board: parseBoard(['R R B B Y Y R', 'B Y Y R R B', 'Y R Y B B B R', 'Bc B Rd R Y Yb']),
    first: 'yellow',
  },
  3: {
    board: parseBoard(['Y R R B B Y R', 'Bc B Y Y R B', '. . B R Y Y B', '. R Rd B B Rh']),
    first: 'blue',
    pocket: { r: 1, c: 0 },
  },
  4: {
    board: parseBoard(['R Y B R Y B Y', '. B . . . B', 'R Y . . . R Y', 'B Y . . . B', '. Bm . . B Yd .']),
    first: 'blue',
    necks: [
      { r: 1, c: 1 },
      { r: 1, c: 5 },
    ],
  },
  5: {
    board: parseBoard(['Y R G B B Y R', 'Bc B Y G R B', '. . B R Y G B', '. R Rd G B Rh']),
    first: 'blue',
    pocket: { r: 1, c: 0 },
  },
  // Level 4's board with a stone shelf under each friend and a stone beside each: neither friend pops directly.
  7: {
    board: parseBoard([
      'R Y B R Y B Y',
      '. B . . . B',
      'R Y . . . R Y',
      'S S . . S S',
      '. Bm . . B Yd .',
      'S S . . S S',
    ]),
    first: 'blue',
    necks: [
      { r: 1, c: 1 },
      { r: 1, c: 5 },
    ],
  },
};

/** Can a straight (no-bounce) shot land in a cell next to `cell`? */
export function straightReach(b: Board, cell: Cell): boolean {
  const next = new Set(neighbours(cell.r, cell.c, ROWS).map(key));
  return AIMS.some((a) => {
    const p = trace(b, a);
    if (p.bounces) return false;
    const s = snap(b, p.contact);
    return !!s && next.has(key(s));
  });
}

/** Aims for `load` that bring the friend at `cell` down, split by how many bounces they take. */
export function friendAims(b: Board, load: Load, cell: Cell): { straight: number[]; bounced: number[] } {
  const straight: number[] = [],
    bounced: number[] = [];
  for (const a of AIMS) {
    const s = shoot(b, load, a);
    if (!s.friendsDown.some((f) => f.r === cell.r && f.c === cell.c)) continue;
    (s.path.bounces ? bounced : straight).push(a);
  }
  return { straight, bounced };
}

/** The widest contiguous run among sorted sampled aims. */
export function widestRun(aims: number[]): number {
  const set = new Set(aims);
  return widest(runs((a) => set.has(a)));
}

/** Aims for `load` that pop one of `necks` and bring down at least four bubbles with a friend (level 4's intended shot). */
export function neckAims(b: Board, load: Load, necks: Cell[]): number[] {
  return AIMS.filter((a) => {
    const s = shoot(b, load, a);
    return (
      s.popped.some((x) => necks.some((n) => n.r === x.r && n.c === x.c)) &&
      s.dropped.length >= 4 &&
      s.dropped.some((x) => x.friend)
    );
  });
}

/** Level 5's aiming path: the path up to where it first meets a post (the whole path when it meets none). */
export function pathToPost(path: Path): Pt[] {
  return path.bounces ? path.points.slice(0, 2) : path.points;
}

/** Does a round meet its plan's filter (the precision floor and, at levels 3–5, the pocket or the necks)? */
export function meetsPlan(plan: Plan, round: Round): boolean {
  const b = round.board;
  const friends = friendsOn(b);
  if (friends.length !== plan.friends) return false;
  if (plan.kind === 'bunch' || plan.kind === 'stone') {
    const necks = round.necks;
    if (!necks || necks.length !== 2 || !necks.some((n) => at(b, n)?.colour === round.first)) return false;
    if (widestRun(neckAims(b, round.first, necks)) < plan.floor) return false;
    if (plan.kind === 'bunch') return true;
    return friends.every((f) => dropOnly(b, f)) && solverShots(b, round.first, plan.cap) <= plan.cap;
  }
  if (plan.kind === 'post') {
    const p = round.pocket;
    if (!p || !at(b, p)?.friend || at(b, p)!.colour !== round.first) return false;
    const aims = friendAims(b, round.first, p);
    if (aims.straight.length || widestRun(aims.bounced) < plan.floor) return false;
    return friends.filter((f) => f.r !== p.r || f.c !== p.c).every((f) => straightReach(b, f));
  }
  if (widest(windows(b, round.first)) < plan.floor) return false;
  return plan.level !== 1 || friends.every((f) => straightReach(b, f));
}

const pick = <T>(rng: Rng, xs: readonly T[]) => xs[Math.floor(rng.next() * xs.length)];

/**
 * Level 4 (definition, sampled estimates): row 0 full; two necks in row 1, each the only bubble holding a bunch of five
 * below it (grown at random through rows 2 to `plan.rows - 1`, never touching the other neck or bunch), with a friend in
 * the bunch's lowest row. Each neck takes the colour of one of its two row-0 parents, so a bubble of that colour sent
 * beside it pops three and the bunch comes down. Null when a bunch cannot grow to five (a failed try).
 */
function seededBunch(plan: Plan, rng: Rng): Round | null {
  const palette = rng.shuffle([...COLOURS]).slice(0, plan.colours);
  const kinds = rng.shuffle([...FRIENDS]);
  const b = emptyBoard();
  for (let c = 0; c < rowLength(0); c++) b.cells[0][c] = { colour: pick(rng, palette) };
  const pairs: [number, number][] = [];
  for (let u = 0; u < rowLength(1); u++) for (let v = u + 3; v < rowLength(1); v++) pairs.push([u, v]);
  const necks = pick(rng, pairs).map((c) => ({ r: 1, c }));
  const bunches: Cell[][] = [[], []];
  const touches = (cell: Cell, cells: Cell[]) =>
    neighbours(cell.r, cell.c, ROWS).some((n) => cells.some((x) => x.r === n.r && x.c === n.c));
  for (const [i, neck] of necks.entries()) {
    const other = necks[1 - i];
    const ok = (cell: Cell) =>
      cell.r >= 2 &&
      cell.r < plan.rows &&
      !bunches[i].some((x) => x.r === cell.r && x.c === cell.c) &&
      !touches(cell, [other, ...bunches[1 - i]]);
    let frontier = neighbours(neck.r, neck.c).filter(ok);
    while (bunches[i].length < 5) {
      if (!frontier.length) return null;
      const next = pick(rng, frontier);
      bunches[i].push(next);
      frontier = bunches[i].flatMap((x) => neighbours(x.r, x.c, ROWS).filter(ok));
    }
  }
  for (const [i, neck] of necks.entries()) {
    const parents = neighbours(neck.r, neck.c).filter((n) => n.r === 0);
    b.cells[neck.r][neck.c] = { colour: at(b, pick(rng, parents))!.colour };
    for (const x of bunches[i]) b.cells[x.r][x.c] = { colour: pick(rng, palette) };
    const low = Math.max(...bunches[i].map((x) => x.r));
    const f = pick(
      rng,
      bunches[i].filter((x) => x.r === low),
    );
    b.cells[f.r][f.c] = { ...at(b, f)!, friend: kinds[i] };
  }
  // The first load is a neck's colour: the neck with the wider drop window.
  return { board: b, first: neckFirst(b, necks), necks };
}

/** The first load at levels 4 and 7: the colour of the neck with the wider drop window. */
function neckFirst(b: Board, necks: Cell[]): Colour {
  return necks
    .map((n) => colourAt(b, n)!)
    .map((k) => ({ k, w: widestRun(neckAims(b, k, necks)) }))
    .sort((u, v) => v.w - u.w)[0].k;
}

/**
 * Level 7 (stone-bubbles definition, the generator): level 4's board, then for each friend every empty cell in the row
 * below that touches it becomes a stone (the shelf, which may sit one row below `plan.rows`), and up to two non-friend
 * bunch bubbles touching the friend, in its own row or above and at row 2 or lower, become stones.
 */
function seededStone(plan: Plan, rng: Rng): Round | null {
  const round = seededBunch(plan, rng);
  if (!round) return null;
  const b = round.board;
  for (const f of friendsOn(b)) {
    const around = neighbours(f.r, f.c);
    for (const n of around) if (n.r === f.r + 1 && !at(b, n)) b.cells[n.r][n.c] = { colour: STONE };
    const beside = around.filter(
      (n) => n.r >= 2 && n.r <= f.r && at(b, n) && !at(b, n)!.friend && !isStone(at(b, n)),
    );
    for (const n of rng.shuffle(beside).slice(0, 2)) b.cells[n.r][n.c] = { colour: STONE };
  }
  return { ...round, first: neckFirst(b, round.necks!) };
}

/** No single shot of a colour on the board pops the friend at `cell` itself: it can only come down in a drop. */
export function dropOnly(b: Board, cell: Cell): boolean {
  return coloursOn(b).every((k) =>
    AIMS.every((a) => !shoot(b, k, a).popped.some((x) => x.r === cell.r && x.c === cell.c)),
  );
}

/**
 * The shots the solver takes to bring every friend down from `first` (Infinity past `cap`): each later load is the colour
 * on the board whose solved shot brings the most friends down, then pops or drops the most (the cannon loads at random,
 * so this is the board's best case; the rule tests also play it with random loads).
 */
export function solverShots(board: Board, first: Load, cap: number): number {
  let b = board;
  for (let n = 1; n <= cap; n++) {
    const loads: Load[] = n === 1 ? [first] : coloursOn(b).filter((k) => AIMS.some((a) => useful(b, k, a)));
    if (!loads.length) loads.push('rainbow');
    let best: Shot | null = null;
    for (const load of loads) {
      const a = solve(b, load);
      if (a === null) continue;
      const s = shoot(b, load, a);
      if (!best || score(s) > score(best)) best = s;
    }
    if (!best) return Infinity;
    b = best.board;
    if (!friendsOn(b).length) return n;
  }
  return Infinity;
}

function seeded(plan: Plan, rng: Rng): Round | null {
  if (plan.kind === 'bunch') return seededBunch(plan, rng);
  if (plan.kind === 'stone') return seededStone(plan, rng);
  const palette = rng.shuffle([...COLOURS]).slice(0, plan.colours);
  const kinds = rng.shuffle([...FRIENDS]);
  const b = emptyBoard();
  for (let r = 0; r < plan.rows; r++)
    for (let c = 0; c < rowLength(r); c++) b.cells[r][c] = { colour: pick(rng, palette) };
  if (plan.kind === 'post') {
    // The pocket (definition, sampled estimates): on one side the wall cell of row 3 and the wall and next cells of
    // row 2 are empty; a friend rides in the wall cell of row 1 with exactly one neighbour of its own colour.
    const left = rng.next() < 0.5;
    const wall = (r: number) => (left ? 0 : rowLength(r) - 1);
    const inward = left ? 1 : -1;
    b.cells[3][wall(3)] = null;
    b.cells[2][wall(2)] = null;
    b.cells[2][wall(2) + inward] = null;
    const pocket = { r: 1, c: wall(1) };
    const colour = pick(rng, palette);
    b.cells[1][pocket.c] = { colour, friend: kinds[0] };
    const around = neighbours(1, pocket.c).filter((n) => at(b, n));
    const buddy = pick(rng, around);
    const others = palette.filter((k) => k !== colour);
    for (const n of around) b.cells[n.r][n.c] = { colour: n === buddy ? colour : pick(rng, others) };
    const spots = bubbles(b).filter((x) => x.r >= 2 && !x.friend);
    const chosen = spreadPick(rng, spots, 2);
    chosen.forEach((x, i) => (b.cells[x.r][x.c] = { colour: x.colour, friend: kinds[i + 1] }));
    return { board: b, first: colour, pocket };
  }
  const spots = bubbles(b).filter((x) => x.r >= (plan.level === 1 ? 2 : 2));
  const chosen = spreadPick(rng, plan.level === 1 ? spots.filter((x) => x.r === 2) : spots, 3);
  chosen.forEach((x, i) => (b.cells[x.r][x.c] = { colour: x.colour, friend: kinds[i] }));
  // The first load is the colour with the widest working interval.
  const first = coloursOn(b)
    .map((k) => ({ k, w: widest(windows(b, k)) }))
    .sort((u, v) => v.w - u.w)[0].k;
  return { board: b, first };
}

/** `n` cells at least two columns (200 units) apart, or as spread as the board allows. */
function spreadPick<T extends Cell>(rng: Rng, spots: T[], n: number): T[] {
  for (let tries = 0; tries < 40; tries++) {
    const xs = rng.shuffle([...spots]).slice(0, n);
    if (xs.every((u, i) => xs.slice(i + 1).every((v) => Math.abs(cellX(u.r, u.c) - cellX(v.r, v.c)) >= 200)))
      return xs;
  }
  return rng.shuffle([...spots]).slice(0, n);
}

/** One board: the authored first board, then seeded ones that meet the plan (at most 50 tries, then the authored one). */
export function makeBoard(level: number, index: number, rng: Rng): Round {
  const plan = planFor(level);
  if (plan.kind === 'par') return bankRound(rng.int(0, PAR_BANK.boards.length - 1));
  const authored = AUTHORED[plan.level];
  if (index === 0) return { ...authored, board: cloneBoard(authored.board) };
  for (let t = 0; t < 50; t++) {
    const round = seeded(plan, rng);
    if (round && meetsPlan(plan, round)) return round;
  }
  return { ...authored, board: cloneBoard(authored.board), fallback: true };
}

/** Level 6: bank board `index` as drawn, with its queue and par (the reference player's count, worked out here). */
export function bankRound(index: number): Round {
  const e = PAR_BANK.boards[index];
  const board = parseBoard(e.rows);
  const queue = parQueue(e);
  const first = parStart(board, queue).load as Colour;
  return { board, first, par: { index, queue, par: parShots(e) ?? PAR_CAP } };
}

export function roundBoards(level: number, rng: Rng): Round[] {
  if (planFor(level).kind === 'par')
    return rng
      .shuffle(PAR_BANK.boards.map((_, i) => i))
      .slice(0, BOARDS_PER_ROUND)
      .map(bankRound);
  return Array.from({ length: BOARDS_PER_ROUND }, (_, i) => makeBoard(level, i, rng));
}

// ---- Layout ----

export interface Layout {
  /** The board's top-left on screen; the board is never scaled. */
  x: number;
  y: number;
}

/**
 * Upright (a view taller than wide): the board spans x 34–734 of the 768-wide view, its top below the Home and "?"
 * column and centred in what is left above the guide's corner. Sideways: centred, beside the Home column.
 */
export function boardLayout(v: Pick<View, 'w' | 'h'>): Layout {
  if (v.h > v.w) {
    const top = 220,
      bottom = v.h - 170;
    return {
      x: Math.round((v.w - BOARD_W) / 2),
      y: Math.round(Math.max(top, top + (bottom - top - BOARD_H) / 2)),
    };
  }
  const x = Math.max(162, Math.round((v.w - BOARD_W) / 2));
  return { x, y: Math.max(24, Math.round((v.h - BOARD_H) / 2)) };
}

/** Level 6's restart button (the grown-up size, at least 64 across). */
export const RESTART = { w: 140, h: 96 } as const;

export interface ParControls {
  /** The tally's centre, in view units. */
  tally: Pt;
  /** The Start this board again button's centre. */
  button: Pt;
  /** Sideways the left column is narrow, so the tally takes two lines. */
  stacked: boolean;
}

/**
 * Level 6's tally and restart button. Upright: in the strip above the board, right of the Home and "?" column, the button
 * at the board's right edge. Sideways: in the left column, below the Home and "?" buttons and above the pet's corner.
 */
export function parControls(v: Pick<View, 'w' | 'h'>): ParControls {
  const o = boardLayout(v);
  if (v.h > v.w) {
    const y = o.y - RESTART.h / 2 - 16;
    const button = { x: o.x + BOARD_W - RESTART.w / 2, y };
    return { tally: { x: (130 + button.x - RESTART.w / 2) / 2, y }, button, stacked: false };
  }
  const x = Math.round(o.x / 2);
  return { tally: { x, y: 270 }, button: { x, y: 400 }, stacked: true };
}
