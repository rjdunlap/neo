import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Puddle Gobble's rules: a puddle soaks up beach things that fit inside it and grows, so what fits depends on what she
 * has already soaked. Levels 1–5 compare pictured sizes (tiers 1–4, with dots); 6–10 compare numbers (10 with dots to count).
 */

export type Mode = 'grow' | 'order' | 'plus' | 'add' | 'pail';

export interface Plan {
  id: number;
  name: string;
  mode: Mode;
  /** Soaks per growth step at the picture levels (0: the puddle stays its size). */
  grow: number;
  /** Numerals on alike things rather than pictured tiers (the `order` mode at level 9). */
  numbers?: true;
  /** Dots under each numeral and on the puddle (level 10), to count or to read. */
  dots?: true;
  /** Level 12: two pails, each with its own number, poured into by leading the puddle onto one. */
  twoPails?: true;
  /** Level 13 (the lap entry): a touch anywhere hops the puddle there in a splash; three big shells, no growth, nothing refused. */
  splash?: true;
}

const PLANS: Plan[] = [
  { id: 1, name: 'Soak it up', mode: 'grow', grow: 0 },
  { id: 2, name: 'Too big yet', mode: 'grow', grow: 2 },
  { id: 3, name: 'Bigger and bigger', mode: 'grow', grow: 2 },
  { id: 4, name: 'Count to grow', mode: 'grow', grow: 3 },
  { id: 5, name: 'Smallest first', mode: 'order', grow: 0 },
  { id: 6, name: 'Bigger number', mode: 'plus', grow: 0 },
  { id: 7, name: 'Add to grow', mode: 'add', grow: 0 },
  { id: 8, name: 'Just right', mode: 'pail', grow: 0 },
  { id: 9, name: 'Smallest number first', mode: 'order', grow: 0, numbers: true },
  { id: 10, name: 'Count the dots', mode: 'plus', grow: 0, dots: true },
  { id: 11, name: 'Too full', mode: 'pail', grow: 0 },
  { id: 12, name: 'Two pails', mode: 'pail', grow: 0, twoPails: true },
  { id: 13, name: 'Splash', mode: 'grow', grow: 0, splash: true },
];

export const LEVELS: BandLevels = {
  // Level 13 is the lap entry: an easy level appended above the ladder (`entryLevels`), so no saved level is renumbered.
  lap: { min: 13, max: 13 },
  toddler: { min: 1, max: 2 },
  preschool: { min: 2, max: 4 },
  // Level 10 sits between pictured order (5) and bare numerals (6).
  prek: { min: 3, max: 10, order: [3, 4, 5, 10, 6] },
  school: { min: 5, max: 12, order: [5, 10, 6, 7, 8, 9, 11, 12] },
};

export const LEVEL_COUNT = PLANS.length;

export function planFor(level: number): Plan {
  return PLANS[Math.max(1, Math.min(PLANS.length, Math.round(level))) - 1];
}

/** True where numbers decide (levels 6–10) rather than pictured tiers. */
export const numeric = (plan: Plan) =>
  plan.numbers === true || plan.mode === 'plus' || plan.mode === 'add' || plan.mode === 'pail';

/**
 * Where n dots sit (1–9) on a three-by-three grid of unit steps, as on a die: 5 is four corners and the middle, 6 two
 * columns of three, 7 those six and the middle.
 */
export function dotSpots(n: number): [number, number][] {
  const c: [number, number][] = [
    [-1, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
  ];
  const sides: [number, number][] = [
    [-1, 0],
    [1, 0],
  ];
  const mid: [number, number] = [0, 0];
  switch (Math.max(1, Math.min(9, Math.round(n)))) {
    case 1:
      return [mid];
    case 2:
      return c.slice(0, 2);
    case 3:
      return [c[0], mid, c[1]];
    case 4:
      return c;
    case 5:
      return [...c, mid];
    case 6:
      return [...c, ...sides];
    case 7:
      return [...c, ...sides, mid];
    case 8:
      return [...c, ...sides, [0, -1], [0, 1]];
    default:
      return [...c, ...sides, [0, -1], [0, 1], mid];
  }
}

/* Things ---------------------------------------------------------------------------------------- */

export const KINDS_BY_TIER = {
  1: ['shell', 'pebble', 'leaf', 'feather'],
  2: ['pinecone', 'boat', 'seaweed', 'starfish'],
  3: ['ball', 'driftwood', 'bucket', 'hat', 'spade'],
  4: ['ring', 'kite', 'umbrella', 'towel'],
} as const;
/** Kinds drawn only with a number on them, never at the picture levels. */
const NUMBER_ONLY = ['seaglass', 'button'] as const;
export type Kind = (typeof KINDS_BY_TIER)[keyof typeof KINDS_BY_TIER][number] | (typeof NUMBER_ONLY)[number];
/** Numbered things are drawn alike at tier 2's size, so only the number decides. */
export const NUMBER_KINDS: Kind[] = ['pebble', 'shell', 'starfish', ...NUMBER_ONLY];

/** What the voice calls each kind ("The {thing} is smaller."). Never a critter or a friend's belonging. */
export const NAMES: Record<Kind, string> = {
  shell: 'shell',
  pebble: 'pebble',
  leaf: 'leaf',
  feather: 'feather',
  pinecone: 'pinecone',
  boat: 'toy boat',
  seaweed: 'seaweed',
  starfish: 'starfish',
  ball: 'beach ball',
  driftwood: 'driftwood stick',
  bucket: 'bucket',
  hat: 'sun hat',
  spade: 'sand spade',
  ring: 'floaty ring',
  kite: 'kite',
  umbrella: 'beach umbrella',
  towel: 'rolled towel',
  seaglass: 'sea glass',
  button: 'button',
};

/* Beach moods ----------------------------------------------------------------------------------- */

export type Mood = 'morning' | 'midday' | 'evening';
export const MOODS: readonly Mood[] = ['morning', 'midday', 'evening'];

/** A round's look, drawn from its own stream after the board and layout, so it never changes what is on the sand. */
export function moodFor(rng: Rng): Mood {
  return rng.pick(MOODS);
}

export interface Thing {
  id: number;
  kind: Kind;
  /** Its tier (1–4) at the picture levels, its number at 6–9. */
  size: number;
}

/** Drawn widths: a thing of tier k is 70, 120, 170 or 220 across, and a puddle of tier k is that plus 30. */
export const THING_D = [0, 70, 120, 170, 220];
export const PUDDLE_D = [0, 100, 150, 200, 250];
export const MAX_PUDDLE_D = 250;

export function thingDiameter(plan: Plan, t: Thing) {
  // Splash's shells are drawn at tier 2's width so a first touch lands near one.
  return numeric(plan) || plan.splash ? THING_D[2] : THING_D[t.size];
}

/** The puddle's drawn width: by tier, or stepped with its number and capped (the rule reads only the number). */
export function puddleDiameter(plan: Plan, puddle: number) {
  if (!numeric(plan)) return PUDDLE_D[Math.max(1, Math.min(4, puddle))];
  return Math.min(MAX_PUDDLE_D, 130 + 10 * Math.floor(puddle / 2) * 2);
}

/* State ----------------------------------------------------------------------------------------- */

export interface Board {
  plan: Plan;
  /** The puddle's starting tier or number. */
  start: number;
  /** The pail's number (levels 8 and 11). */
  pail?: number;
  /** Level 12: the two pails' numbers, left first (distinct, 8–16, at least 2 apart), in place of `pail`. */
  pails?: [number, number];
  /**
   * Level 11: ids already in the puddle at the start, so it begins too full. Everything on the sand came out of the
   * puddle, so a soak back is never too big; only the pail can refuse it.
   */
  held?: number[];
  things: Thing[];
}

export interface State {
  /** The puddle's tier (1–4) or number now. */
  puddle: number;
  /** Drops filled on the growth meter. */
  drops: number;
  /** Soaked ids, in order. */
  soaked: number[];
  /** Ids still on the sand. */
  left: number[];
  /** Level 12: per pail, the ids poured into it, or null while it is open (empty elsewhere). */
  filled: (number[] | null)[];
}

export function startState(board: Board): State {
  const held = board.held ?? [];
  const puddle = board.start + held.reduce((sum, id) => sum + thingOf(board, id).size, 0);
  return {
    puddle,
    drops: 0,
    soaked: [...held],
    left: board.things.map((t) => t.id).filter((id) => !held.includes(id)),
    filled: board.pails ? [null, null] : [],
  };
}

export const thingOf = (board: Board, id: number) => board.things.find((t) => t.id === id)!;

export function fits(puddle: number, thing: Thing) {
  return thing.size <= puddle;
}

export type Refusal = 'too-big' | 'order' | 'too-much';

/** Level 12: the pails still open, by index. */
export function openPails(board: Board, s: State): number[] {
  return board.pails ? [0, 1].filter((i) => s.filled[i] === null) : [];
}

/** The number the puddle may not pass: the pail, or at level 12 the bigger open pail. */
export function capOf(board: Board, s: State): number {
  if (!board.pails) return board.pail!;
  return Math.max(0, ...openPails(board, s).map((i) => board.pails![i]));
}

/** Why soaking `id` now is refused, or null when it slides in. */
export function refusal(board: Board, s: State, id: number): Refusal | null {
  const t = thingOf(board, id);
  if (!board.held && !fits(s.puddle, t)) return 'too-big';
  if (board.plan.mode === 'order' && s.left.some((o) => thingOf(board, o).size < t.size)) return 'order';
  if (board.plan.mode === 'pail' && s.puddle + t.size > capOf(board, s)) return 'too-much';
  return null;
}

export type SoakResult = { ok: true; state: State; grew: boolean } | { ok: false; reason: Refusal };

export function soak(board: Board, s: State, id: number): SoakResult {
  if (!s.left.includes(id)) throw new Error(`thing ${id} is not on the sand`);
  const why = refusal(board, s, id);
  if (why) return { ok: false, reason: why };
  const t = thingOf(board, id);
  const next: State = { ...s, soaked: [...s.soaked, id], left: s.left.filter((o) => o !== id) };
  const { mode, grow } = board.plan;
  let grew = false;
  if (mode === 'grow' && grow > 0) {
    next.drops = s.drops + 1;
    if (next.drops >= grow) {
      next.drops = 0;
      grew = s.puddle < 4;
      next.puddle = Math.min(4, s.puddle + 1);
    }
  } else if (mode === 'plus') {
    next.puddle = s.puddle + 1;
    grew = true;
  } else if (mode === 'add' || mode === 'pail') {
    next.puddle = s.puddle + t.size;
    grew = true;
  }
  return { ok: true, state: next, grew };
}

/** Levels 8 and 11: a soaked thing hops back onto the sand and the puddle shrinks by its number. Free, never a miss. */
export function letGo(board: Board, s: State, id: number): State {
  if (board.plan.mode !== 'pail' || !s.soaked.includes(id)) throw new Error(`cannot let ${id} go`);
  return {
    ...s,
    puddle: s.puddle - thingOf(board, id).size,
    soaked: s.soaked.filter((o) => o !== id),
    left: [...s.left, id],
  };
}

/**
 * Level 12: leading the puddle onto open pail i pours it in when the numbers match: the pail keeps what was soaked and
 * the puddle drops back to its start, empty. A mismatch (or a full pail) leaves the state alone and is never a miss.
 */
export function pour(board: Board, s: State, i: number): { ok: true; state: State } | { ok: false } {
  if (!board.pails || s.filled[i] !== null || s.puddle !== board.pails[i]) return { ok: false };
  const filled = [...s.filled];
  filled[i] = [...s.soaked];
  return { ok: true, state: { ...s, puddle: board.start, soaked: [], filled } };
}

/** Level 12: tapping a full pail tips its things back to their places on the sand and reopens it. Free, never a miss. */
export function tip(board: Board, s: State, i: number): State {
  const ids = s.filled[i];
  if (!board.pails || !ids) throw new Error(`pail ${i} is not full`);
  const filled = [...s.filled];
  filled[i] = null;
  return { ...s, left: [...s.left, ...ids], filled };
}

export function done(board: Board, s: State) {
  if (board.pails) return s.filled.every((f) => f !== null);
  return board.plan.mode === 'pail' ? s.puddle === board.pail : s.left.length === 0;
}

/** What may slide in now. */
export function soakable(board: Board, s: State) {
  return s.left.filter((id) => refusal(board, s, id) === null);
}

/** From here, does soaking whatever fits (smallest first) clear the beach? Growth only ever helps, so this is the whole test (levels 1–7). */
export function greedyClears(board: Board, s: State = startState(board)) {
  let st = s;
  while (!done(board, st)) {
    const can = soakable(board, st).sort((a, b) => thingOf(board, a).size - thingOf(board, b).size);
    if (!can.length) return false;
    const r = soak(board, st, can[0]);
    if (!r.ok) return false;
    st = r.state;
  }
  return true;
}

/**
 * Level 8: every set of things on the sand that would bring the puddle exactly to the pail, soaked in some order that
 * fits each one when it goes in (smallest first is always the best order). Each is listed smallest first, by id.
 */
export function exactSolutions(
  board: Board,
  s: State = startState(board),
  target: number = board.pail!,
): number[][] {
  const left = [...s.left].sort((a, b) => thingOf(board, a).size - thingOf(board, b).size || a - b);
  const need = target - s.puddle;
  const out: number[][] = [];
  if (need === 0) return [[]];
  if (need < 0) return out;
  for (let mask = 1; mask < 1 << left.length; mask++) {
    const ids = left.filter((_, i) => mask & (1 << i));
    if (ids.reduce((sum, id) => sum + thingOf(board, id).size, 0) !== need) continue;
    let p = s.puddle;
    let ok = true;
    for (const id of ids) {
      const v = thingOf(board, id).size;
      if (v > p && !board.held) {
        ok = false;
        break;
      }
      p += v;
    }
    if (ok) out.push(ids);
  }
  return out;
}

export type Hint = { soak: number } | { letGo: number } | { pour: number } | { tip: number };

/**
 * Level 12: each way to finish from here. The puddle's pail is an open pail it can still reach exactly (soaking `ids`,
 * smallest first, then pouring); the other open pail, if any, must then fill from the start with what is left.
 */
export function finishes(board: Board, s: State): { pail: number; ids: number[] }[] {
  const open = openPails(board, s);
  const out: { pail: number; ids: number[] }[] = [];
  for (const j of open) {
    for (const ids of exactSolutions(board, s, board.pails![j])) {
      const other = open.find((k) => k !== j);
      if (other === undefined) {
        out.push({ pail: j, ids });
        continue;
      }
      const rest: State = {
        ...s,
        puddle: board.start,
        soaked: [],
        left: s.left.filter((id) => !ids.includes(id)),
      };
      if (exactSolutions(board, rest, board.pails![other]).length) out.push({ pail: j, ids });
    }
  }
  return out;
}

/** Level 12's split count: unordered ways to fill both pails from the start (left pail's set, right pail's set). */
export function splits(board: Board): [number[], number[]][] {
  const s0 = startState(board);
  const out: [number[], number[]][] = [];
  for (const a of exactSolutions(board, s0, board.pails![0])) {
    const rest: State = { ...s0, left: s0.left.filter((id) => !a.includes(id)) };
    for (const b of exactSolutions(board, rest, board.pails![1])) out.push([a, b]);
  }
  return out;
}

/** Level 12: some way to fill one pail from the start leaves the other impossible. */
export function pailDeadEnd(board: Board): boolean {
  const s0 = startState(board);
  return [0, 1].some((i) =>
    exactSolutions(board, s0, board.pails![i]).some(
      (ids) =>
        exactSolutions(board, { ...s0, left: s0.left.filter((id) => !ids.includes(id)) }, board.pails![1 - i])
          .length === 0,
    ),
  );
}

/** Level 12's hint: pour, then soak towards a finish, then the fewest let-gos, then tip a full pail back. */
function twoPailHint(board: Board, s: State, nearest: (ids: number[]) => number | null): Hint | null {
  const ways = finishes(board, s);
  const pourNow = ways.find((w) => w.ids.length === 0);
  if (pourNow) return { pour: pourNow.pail };
  if (ways.length) return { soak: nearest([...new Set(ways.map((w) => w.ids[0]))])! };
  for (let k = 1; k <= s.soaked.length; k++) {
    for (const drop of subsets([...s.soaked].reverse(), k)) {
      let st = s;
      for (const id of drop) st = letGo(board, st, id);
      if (finishes(board, st).length) return { letGo: drop[0] };
    }
  }
  const full = [0, 1].filter((i) => s.filled[i] !== null);
  // Tip back the pail whose tipping leaves a finish with the fewest let-gos; any full pail otherwise.
  for (let k = 0; k <= s.soaked.length; k++)
    for (const i of full)
      for (const drop of subsets([...s.soaked].reverse(), k)) {
        let st = tip(board, s, i);
        for (const id of drop) st = letGo(board, st, id);
        if (finishes(board, st).length) return { tip: i };
      }
  return full.length ? { tip: full[0] } : null;
}

/**
 * The next good move: the nearest thing that fits (1–4, 6–7); the smallest left (5, 9); at level 8 a soak on some exact
 * solution, or the strip token to let go that reopens one with the fewest let-gos. `near` ranks ties by distance.
 */
export function hintTarget(board: Board, s: State, near: (id: number) => number = () => 0): Hint | null {
  if (done(board, s)) return null;
  const nearest = (ids: number[]) => (ids.length ? ids.reduce((a, b) => (near(b) < near(a) ? b : a)) : null);
  if (board.pails) return twoPailHint(board, s, nearest);
  if (board.plan.mode === 'pail') {
    const sols = exactSolutions(board, s);
    if (sols.length) {
      // The first thing of any solution fits now; prefer the nearest of those.
      const firsts = [...new Set(sols.map((ids) => ids[0]))];
      return { soak: nearest(firsts)! };
    }
    for (let k = 1; k <= s.soaked.length; k++) {
      // The latest soaks first: letting go what she just did is the plainest undo.
      for (const drop of subsets([...s.soaked].reverse(), k)) {
        let st = s;
        for (const id of drop) st = letGo(board, st, id);
        if (exactSolutions(board, st).length) return { letGo: drop[0] };
      }
    }
    return null;
  }
  const can = soakable(board, s);
  const id = nearest(can);
  return id === null ? null : { soak: id };
}

function subsets<T>(xs: T[], k: number): T[][] {
  if (k === 0) return [[]];
  const out: T[][] = [];
  xs.forEach((x, i) => {
    for (const rest of subsets(xs.slice(i + 1), k - 1)) out.push([x, ...rest]);
  });
  return out;
}

/** Level 8's plan filter: from some state she can reach, a soak that fits leaves no exact total without letting go. */
export function deadEndReachable(board: Board) {
  const seen = new Set<string>();
  const walk = (s: State): boolean => {
    const key = [...s.soaked].sort((a, b) => a - b).join(',');
    if (seen.has(key)) return false;
    seen.add(key);
    for (const id of soakable(board, s)) {
      const r = soak(board, s, id);
      if (!r.ok) continue;
      if (!done(board, r.state) && exactSolutions(board, r.state).length === 0) return true;
      if (walk(r.state)) return true;
    }
    return false;
  };
  return walk(startState(board));
}

/* Boards ---------------------------------------------------------------------------------------- */

function picture(rng: Rng, tiers: number[]): Thing[] {
  return rng
    .shuffle(tiers)
    .map((size, id) => ({ id, size, kind: rng.pick(KINDS_BY_TIER[size as 1 | 2 | 3 | 4]) }));
}

function numbered(rng: Rng, values: number[]): Thing[] {
  return rng.shuffle(values).map((size, id) => ({ id, size, kind: rng.pick(NUMBER_KINDS) }));
}

function distinct(rng: Rng, n: number, lo: number, hi: number) {
  return rng.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, n);
}

/** Each plan's authored first round (and the fallback the tests show is never needed). */
export function authoredBoard(plan: Plan): Board {
  const things = (kinds: [Kind, number][]): Thing[] => kinds.map(([kind, size], id) => ({ id, kind, size }));
  switch (plan.id) {
    case 1:
      return {
        plan,
        start: 2,
        things: things([
          ['shell', 1],
          ['shell', 1],
          ['shell', 1],
          ['shell', 1],
          ['shell', 1],
        ]),
      };
    case 13:
      return {
        plan,
        start: 4,
        things: things([
          ['shell', 1],
          ['shell', 1],
          ['shell', 1],
        ]),
      };
    case 2:
      return {
        plan,
        start: 1,
        things: things([
          ['pebble', 1],
          ['pebble', 1],
          ['boat', 2],
          ['pebble', 1],
          ['pebble', 1],
        ]),
      };
    case 3:
      return {
        plan,
        start: 1,
        things: things([
          ['leaf', 1],
          ['pinecone', 2],
          ['ball', 3],
          ['leaf', 1],
          ['pinecone', 2],
        ]),
      };
    case 4:
      return {
        plan,
        start: 1,
        things: things([
          ['shell', 1],
          ['pinecone', 2],
          ['shell', 1],
          ['driftwood', 3],
          ['pinecone', 2],
          ['shell', 1],
          ['pinecone', 2],
        ]),
      };
    case 5:
      return {
        plan,
        start: 4,
        things: things([
          ['feather', 1],
          ['seaweed', 2],
          ['ball', 3],
          ['seaweed', 2],
          ['ring', 4],
        ]),
      };
    case 6:
      return {
        plan,
        start: 3,
        things: things([
          ['pebble', 1],
          ['pebble', 2],
          ['pebble', 4],
          ['pebble', 5],
          ['pebble', 7],
          ['pebble', 3],
        ]),
      };
    case 7:
      return {
        plan,
        start: 5,
        things: things([
          ['pebble', 2],
          ['shell', 3],
          ['pebble', 6],
          ['starfish', 9],
          ['pebble', 15],
          ['shell', 4],
        ]),
      };
    case 10:
      return {
        plan,
        start: 2,
        things: things([
          ['pebble', 3],
          ['pebble', 1],
          ['pebble', 6],
          ['pebble', 2],
          ['pebble', 4],
        ]),
      };
    case 11:
      return {
        plan,
        start: 2,
        pail: 14,
        held: [0, 1, 2, 3],
        things: things([
          ['pebble', 4],
          ['shell', 9],
          ['pebble', 3],
          ['starfish', 6],
        ]),
      };
    case 12:
      return {
        plan,
        start: 3,
        pails: [9, 11],
        things: things([
          ['pebble', 1],
          ['shell', 2],
          ['pebble', 3],
          ['shell', 4],
          ['pebble', 5],
          ['starfish', 7],
        ]),
      };
    case 9:
      return {
        plan,
        start: 20,
        things: things([
          ['pebble', 11],
          ['shell', 3],
          ['pebble', 17],
          ['starfish', 8],
          ['pebble', 19],
          ['shell', 14],
        ]),
      };
    default:
      return {
        plan,
        start: 4,
        pail: 15,
        things: things([
          ['pebble', 2],
          ['pebble', 3],
          ['shell', 5],
          ['pebble', 6],
          ['starfish', 8],
          ['pebble', 9],
        ]),
      };
  }
}

/** The plan filter from the definition's level table. */
export function passesFilter(board: Board): boolean {
  const { plan, things, start } = board;
  const s0 = startState(board);
  const tooBig = things.filter((t) => !fits(start, t));
  switch (plan.id) {
    case 1:
      return tooBig.length === 0 && things.length === 5;
    // Splash: the puddle is already the biggest tier, so every shell fits and three soaks finish.
    case 13:
      return (
        start === 4 && tooBig.length === 0 && things.length === 3 && things.every((t) => t.kind === 'shell')
      );
    case 2: {
      if (tooBig.length !== 1) return false;
      // It fits after exactly two soaks.
      let st = s0;
      for (let i = 0; i < 2; i++) {
        const r = soak(
          board,
          st,
          soakable(board, st).find((id) => id !== tooBig[0].id)!,
        );
        if (!r.ok) return false;
        st = r.state;
      }
      return fits(st.puddle, tooBig[0]) && greedyClears(board);
    }
    case 3:
    case 4: {
      if (!greedyClears(board)) return false;
      // The biggest thing waits for the most growth: no tier-3 thing fits before (grow × 2) soaks.
      const needs = plan.grow * 2;
      let st = s0;
      for (let i = 0; i < needs - 1; i++) {
        const can = soakable(board, st).filter((id) => thingOf(board, id).size < 3);
        if (!can.length) return false;
        const r = soak(board, st, can[0]);
        if (!r.ok) return false;
        st = r.state;
      }
      return st.puddle < 3;
    }
    case 5:
      return tooBig.length === 0 && new Set(things.map((t) => t.size)).size === 4 && things.length === 5;
    // Everything fits from the start, so the only refusal is the order; the numbers are distinct, so "smallest" is never a tie.
    case 9:
      return tooBig.length === 0 && new Set(things.map((t) => t.size)).size === 6 && things.length === 6;
    case 6:
      return tooBig.length >= 2 && greedyClears(board);
    // Five distinct numbers 1–6, each small enough to count as dots; at least two wait for the puddle to grow.
    case 10:
      return (
        things.length === 5 &&
        new Set(things.map((t) => t.size)).size === 5 &&
        things.every((t) => t.size >= 1 && t.size <= 6) &&
        tooBig.length >= 2 &&
        greedyClears(board)
      );
    case 7: {
      const smallest = Math.min(...things.map((t) => t.size));
      const total = start + things.reduce((sum, t) => sum + t.size, 0);
      return things.some((t) => t.size > start + smallest) && greedyClears(board) && total <= 60;
    }
    case 12: {
      // Two distinct pails 8–16 at least 2 apart; one or two splits; and a way to fill one pail that strands the other.
      const [a, b] = board.pails!;
      if (a < 8 || b < 8 || a > 16 || b > 16 || Math.abs(a - b) < 2) return false;
      if (things.length < 6 || things.length > 7 || new Set(things.map((t) => t.size)).size !== things.length)
        return false;
      const n = splits(board).length;
      return n >= 1 && n <= 2 && pailDeadEnd(board);
    }
    case 11: {
      // Every thing starts in the puddle and the total is over the pail; letting go some set of two or more (never one) makes it.
      const held = board.held ?? [];
      const s = startState(board);
      if (held.length !== things.length || s.puddle > 40 || s.puddle <= board.pail!) return false;
      const over = s.puddle - board.pail!;
      if (things.some((t) => t.size === over)) return false;
      const ways = letGoWays(board).length;
      return ways >= 1 && ways <= 3;
    }
    default: {
      const n = exactSolutions(board).length;
      return n >= 1 && n <= 6 && deadEndReachable(board);
    }
  }
}

function draw(plan: Plan, rng: Rng): Board {
  switch (plan.id) {
    case 1:
      return { plan, start: 2, things: picture(rng, [1, 1, 1, 1, 1]) };
    case 13:
      return {
        plan,
        start: 4,
        things: picture(rng, [1, 1, 1]).map((t) => ({ ...t, kind: 'shell' as const })),
      };
    case 2:
      return { plan, start: 1, things: picture(rng, [1, 1, 1, 1, 2]) };
    case 3:
      return { plan, start: 1, things: picture(rng, [1, 1, 2, 2, 3, ...(rng.chance(0.5) ? [1] : [])]) };
    case 4:
      return { plan, start: 1, things: picture(rng, [1, 1, 1, 2, 2, 2, 3]) };
    case 5:
      return { plan, start: 4, things: picture(rng, [1, 2, 3, 4, rng.int(1, 4)]) };
    case 6:
      return { plan, start: 3, things: numbered(rng, distinct(rng, 6, 1, 10)) };
    case 7:
      return { plan, start: rng.int(4, 6), things: numbered(rng, distinct(rng, 6, 1, 20)) };
    case 9:
      return { plan, start: 20, things: numbered(rng, distinct(rng, 6, 1, 20)) };
    case 11: {
      const things = numbered(rng, distinct(rng, rng.int(4, MAX_HELD), 1, 9));
      return { plan, start: 2, pail: rng.int(10, 20), held: things.map((t) => t.id), things };
    }
    case 10:
      return { plan, start: 2, things: numbered(rng, distinct(rng, 5, 1, 6)) };
    case 12: {
      const start = rng.int(3, 4);
      const things = numbered(rng, distinct(rng, rng.int(6, 7), 1, 9));
      const [a, b] = distinct(rng, 2, 8, 16);
      return { plan, start, pails: [a, b], things };
    }
    default:
      return {
        plan,
        start: rng.int(3, 5),
        pail: rng.int(12, 20),
        things: numbered(rng, distinct(rng, 6, 1, 9)),
      };
  }
}

/** Level 11: at most this many things start in the puddle, so the strip fits. */
export const MAX_HELD = 5;

/** Level 11: each set of held things whose letting go leaves exactly the pail (ids by size). */
export function letGoWays(board: Board): number[][] {
  const s = startState(board);
  const held = [...(board.held ?? [])].sort(
    (a, b) => thingOf(board, a).size - thingOf(board, b).size || a - b,
  );
  const over = s.puddle - board.pail!;
  const out: number[][] = [];
  for (let mask = 1; mask < 1 << held.length; mask++) {
    const ids = held.filter((_, i) => mask & (1 << i));
    if (ids.reduce((sum, id) => sum + thingOf(board, id).size, 0) === over) out.push(ids);
  }
  return out;
}

/** A seeded board that passes the plan's filter (at most 50 tries, then the authored one). */
export function makeBoard(plan: Plan, rng: Rng): Board & { fallback?: true } {
  for (let i = 0; i < 50; i++) {
    const b = draw(plan, rng);
    if (passesFilter(b)) return b;
  }
  return { ...authoredBoard(plan), fallback: true };
}

/* Layout ---------------------------------------------------------------------------------------- */

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface View2 {
  w: number;
  h: number;
}

/** The pet's bottom-left corner and the pail's top-right corner (level 8), kept clear of things. */
export const PET_CORNER = 240;
export const PAIL_BOX = 170;

/** Where things may sit: the view less 40-unit margins and the top band (taller where the sum strip lives). */
export function fieldFor(plan: Plan, v: View2, upright = false): Rect {
  const strip = plan.mode === 'add' || plan.mode === 'pail';
  // Upright (chunk 31) the field starts under Home and help, and under the sum strip, which moves down below them.
  const top = upright ? (strip ? UPRIGHT_STRIP_Y + 70 : 220) : strip ? 150 : 130;
  return { x0: 40, y0: top, x1: v.w - 40, y1: v.h - 40 };
}

/** The puddle's first spot: the field's lower middle, as a fraction of the design field so bigger views only spread it. */
export function puddleStart(plan: Plan, f: Rect, design: View2 = DESIGN, upright = false) {
  const d = fieldFor(plan, design, upright);
  return placeOn(f, { fx: 0.5, fy: (d.y1 - MAX_PUDDLE_D / 2 - 10 - d.y0) / (d.y1 - d.y0) });
}

export function inPetCorner(v: View2, x: number, y: number, r: number) {
  return x - r < 40 + PET_CORNER && y + r > v.h - 40 - PET_CORNER;
}

export function inPailBox(plan: Plan, f: Rect, x: number, y: number, r: number) {
  const across = plan.twoPails ? 2 * PAIL_BOX : PAIL_BOX;
  return plan.mode === 'pail' && x + r > f.x1 - across && y - r < f.y0 + PAIL_BOX;
}

/** Each pail's centre (level 12: the left pail is index 0, a box left of the right one, where levels 8 and 11 keep theirs). */
export function pailSpots(plan: Plan, f: Rect): { x: number; y: number }[] {
  if (plan.mode !== 'pail') return [];
  const right = { x: f.x1 - PAIL_BOX / 2, y: f.y0 + PAIL_BOX / 2 + 10 };
  return plan.twoPails ? [{ x: right.x - PAIL_BOX, y: right.y }, right] : [right];
}

/** The sum strip along the top (levels 7, 8 and 11): a start chip, then a + and a token per soak, then = and the total. */
export const STRIP = { chip: 74, gap: 26, tail: 90, y: 75, left: 150 };
/** Upright the strip runs under Home and help, from near the left edge with tighter gaps, so five tokens fit 768 wide. */
export const UPRIGHT_STRIP_Y = 270;
export const UPRIGHT_STRIP = { ...STRIP, gap: 12, y: UPRIGHT_STRIP_Y, left: 24 };
export const stripLook = (upright = false) => (upright ? UPRIGHT_STRIP : STRIP);
export const stripToken = (plan: Plan) => (plan.mode === 'pail' ? 100 : 86);

/** The strip's left and right edges with n soaked tokens on a view w wide, centred where there is room. */
export function stripSpan(plan: Plan, n: number, w: number, upright = false) {
  const S = stripLook(upright);
  const total = S.chip + n * (stripToken(plan) + S.gap) + S.tail;
  const x0 = Math.max(S.left, w / 2 - total / 2);
  return { x0, x1: x0 + total };
}

/** Each thing's place as fractions of the field, laid out once on the design view so every view shows the same beach. */
export interface Placed {
  id: number;
  fx: number;
  fy: number;
}

const DESIGN: View2 = { w: 1024, h: 768 };

/**
 * Sideways the beach is laid out on the 1024 × 768 design view; upright (`design` the round's own tall view) it is laid
 * out on that, so things spread over a tall beach instead of a wide one stretched.
 */
export function beachLayout(board: Board, rng: Rng, design: View2 = DESIGN, upright = false): Placed[] {
  const f = fieldFor(board.plan, design, upright);
  const start = puddleStart(board.plan, f, design, upright);
  const out: { id: number; x: number; y: number; r: number }[] = [];
  // Biggest first, so the hardest to fit find room.
  const order = [...board.things].sort((a, b) => thingDiameter(board.plan, b) - thingDiameter(board.plan, a));
  for (let attempt = 0; attempt < 40; attempt++) {
    out.length = 0;
    for (const t of order) {
      const r = thingDiameter(board.plan, t) / 2;
      for (let tries = 0; tries < 400; tries++) {
        const x = rng.range(f.x0 + r, f.x1 - r);
        const y = rng.range(f.y0 + r, f.y1 - r);
        if (inPetCorner(design, x, y, r) || inPailBox(board.plan, f, x, y, r)) continue;
        if (Math.hypot(x - start.x, y - start.y) < MAX_PUDDLE_D / 2 + r) continue;
        if (out.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 30)) continue;
        out.push({ id: t.id, x, y, r });
        break;
      }
    }
    if (out.length === board.things.length) break;
  }
  if (out.length !== board.things.length) throw new Error('beach layout failed');
  const W = f.x1 - f.x0,
    H = f.y1 - f.y0;
  return out
    .map((o) => ({ id: o.id, fx: (o.x - f.x0) / W, fy: (o.y - f.y0) / H }))
    .sort((a, b) => a.id - b.id);
}

export function placeOn(f: Rect, p: { fx: number; fy: number }) {
  return { x: f.x0 + (f.x1 - f.x0) * p.fx, y: f.y0 + (f.y1 - f.y0) * p.fy };
}

/* The ghost finger's way ------------------------------------------------------------------------- */

type Pt = { x: number; y: number };
export interface Obstacle extends Pt {
  r: number;
}

/** Distance from p to the segment a–b. */
function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** The first thing in the way when a puddle of radius R glides from a to b. */
export function blocker(a: Pt, b: Pt, R: number, others: Obstacle[]) {
  return others.find((o) => segDist(o, a, b) < R + o.r + 8) ?? null;
}

/**
 * A waypoint beside the thing in the way, so the puddle glides round it (the demonstration never shows a bump), or null
 * when neither side is clear inside the field.
 */
export function detour(a: Pt, b: Pt, R: number, others: Obstacle[], f: Rect): Pt | null {
  const o = blocker(a, b, R, others);
  if (!o) return null;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len,
    ny = dx / len;
  const ways: Pt[] = [];
  for (const k of [1, -1])
    for (const extra of [20, 60, 120]) {
      const d = R + o.r + extra;
      ways.push({ x: o.x + nx * d * k, y: o.y + ny * d * k });
    }
  const inside = (p: Pt) => p.x >= f.x0 && p.x <= f.x1 && p.y >= f.y0 && p.y <= f.y1;
  return ways.find((w) => inside(w) && !blocker(a, w, R, others) && !blocker(w, b, R, others)) ?? null;
}
