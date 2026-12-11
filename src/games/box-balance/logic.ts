import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';
import { LEVEL_4_POOL, LEVEL_5_POOL, LEVEL_6_POOL, LEVEL_7_POOL } from './pool';

// Box Balance's rules (docs/definitions/box-balance.md): lettered boxes and blocks on level seesaws, the three moves that
// keep every seesaw level, found letters, the fewest moves by breadth-first search, hints, the seeded generator and
// the level 4, 5 and 6 pools. Level 5 adds Double (docs/definitions/box-balance-double.md); level 6 adds a fourth letter
// (docs/definitions/box-balance-6.md); level 7 adds Put, the same blocks on both trays
// (docs/definitions/box-balance-same-on-both.md).

export const LEVELS: BandLevels = { grownup: { min: 1, max: 7 } };
const DESCRIPTIONS = [
  'One box: take the same off both trays and share until the lettered box stands alone.',
  'Pass the tag: find one letter, then swap it into the second seesaw to find the other.',
  'Swap what balances: neither seesaw solves alone, so swap a group with a box in it first.',
  'Three boxes: three seesaws and three letters—find one, pass its tag, and swap groups.',
  'Double: put the same again on both trays so a group fits, then swap and share.',
  'A fourth letter: four seesaws and four letters—find one, then pass each tag along.',
  'Same on both: put the same blocks on both trays so a group fits, then swap and share.',
];
export const describeLevel = (level: number) => DESCRIPTIONS[Math.min(Math.max(level, 1), 7) - 1];

export const LETTERS = ['A', 'B', 'C', 'D'] as const;
export const MAX_BLOCKS = 24;
export const MAX_BOXES = 5;

/** A tray: a stack of blocks and a pile of boxes for each letter in the case. */
export interface Tray {
  blocks: number;
  boxes: number[];
}
export type Side = 0 | 1;
/** Two trays of equal weight. */
export type Seesaw = [Tray, Tray];
/** The hidden weights (one per letter, 2–9, all different) and the seesaws the round starts with. */
export interface Case {
  weights: number[];
  seesaws: Seesaw[];
}
/** What the player can change: the seesaws, and which letters have their tag. */
export interface Position {
  seesaws: Seesaw[];
  found: boolean[];
}
/** A pile on a tray: the blocks, or the boxes of one letter (its index). */
export type Pile = 'blocks' | number;

export type Move =
  | { kind: 'same'; seesaw: number; pile: Pile; count: number }
  | { kind: 'share'; seesaw: number; by: number }
  | { kind: 'double'; seesaw: number }
  | { kind: 'put'; seesaw: number; n: number }
  | { kind: 'swap'; from: number; side: Side; into: number; intoSide: Side; times: number };

/**
 * Which moves a level offers. `double` is on at level 5 only, `put` at level 7 only. `unlimited` lifts the 24-block and 5-box limits; only the
 * pool check uses it (with a depth bound), to show a case needs Double because groups do not fit, not because of limits.
 */
export interface MoveOptions {
  double?: boolean;
  put?: boolean;
  unlimited?: boolean;
}
export const optionsFor = (level: number): MoveOptions => ({ double: level === 5, put: level === 7 });

/** A hint: the first move of a shortest finish, or Back from a position with no finish. */
export type Hint = Move | { kind: 'back' };

const copyTray = (t: Tray): Tray => ({ blocks: t.blocks, boxes: [...t.boxes] });
const copySeesaw = (s: Seesaw): Seesaw => [copyTray(s[0]), copyTray(s[1])];

export const pileCount = (t: Tray, pile: Pile) => (pile === 'blocks' ? t.blocks : t.boxes[pile]);
export const boxCount = (t: Tray) => t.boxes.reduce((a, b) => a + b, 0);
export const isEmpty = (t: Tray) => t.blocks === 0 && boxCount(t) === 0;
export const trayWeight = (t: Tray, weights: readonly number[]) =>
  t.blocks + t.boxes.reduce((sum, n, i) => sum + n * weights[i], 0);
const withinLimits = (t: Tray) => t.blocks <= MAX_BLOCKS && t.boxes.every((n) => n <= MAX_BOXES);
const sameTray = (a: Tray, b: Tray) => a.blocks === b.blocks && a.boxes.every((n, i) => n === b.boxes[i]);

/** The piles a tray shows, blocks first, then letters in order. */
export const piles = (t: Tray): Pile[] => [
  ...(t.blocks ? (['blocks'] as Pile[]) : []),
  ...t.boxes.flatMap((n, i) => (n ? [i] : [])),
];

export const start = (c: Case): Position => {
  const pos = { seesaws: c.seesaws.map(copySeesaw), found: c.weights.map(() => false) };
  markFound(pos);
  return pos;
};

/** The letter a seesaw shows the weight of, when one box stands alone across from blocks alone. */
export function solvedBy(s: Seesaw): { letter: number; weight: number } | null {
  for (const side of [0, 1] as const) {
    const alone = s[side];
    const other = s[1 - side];
    if (alone.blocks || boxCount(alone) !== 1 || boxCount(other) || !other.blocks) continue;
    return { letter: alone.boxes.indexOf(1), weight: other.blocks };
  }
  return null;
}

function markFound(pos: Position): number[] {
  const fresh: number[] = [];
  for (const s of pos.seesaws) {
    const solved = solvedBy(s);
    if (solved && !pos.found[solved.letter]) {
      pos.found[solved.letter] = true;
      fresh.push(solved.letter);
    }
  }
  return fresh;
}

export const finished = (pos: Position) => pos.found.every(Boolean);

/** Take the same off both trays: as many of `pile` as both trays hold. Null when one tray lacks it or it would empty a tray. */
export function takeSame(pos: Position, seesaw: number, pile: Pile): Move | null {
  const [l, r] = pos.seesaws[seesaw];
  const count = Math.min(pileCount(l, pile), pileCount(r, pile));
  if (!count) return null;
  const move: Move = { kind: 'same', seesaw, pile, count };
  const [nl, nr] = apply(pos, move).seesaws[seesaw];
  return isEmpty(nl) || isEmpty(nr) ? null : move;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** The largest number above 1 that every pile on the seesaw is a multiple of, or 0 when there is none. */
export function shareBy(s: Seesaw): number {
  const counts = s.flatMap((t) => [t.blocks, ...t.boxes]).filter((n) => n > 0);
  const g = counts.reduce(gcd, 0);
  return g > 1 ? g : 0;
}

/** How many times `group` fits inside `tray` (0 when it does not). */
function fits(group: Tray, tray: Tray): number {
  let times = Infinity;
  if (group.blocks) times = Math.floor(tray.blocks / group.blocks);
  group.boxes.forEach((n, i) => {
    if (n) times = Math.min(times, Math.floor(tray.boxes[i] / n));
  });
  return times === Infinity ? 0 : times;
}

/** Every tray a swap from `pos.seesaws[from][side]` can go into, with how many times the group comes off. */
export function swapTargets(
  pos: Position,
  from: number,
  side: Side,
  opts: MoveOptions = {},
): Extract<Move, { kind: 'swap' }>[] {
  const group = pos.seesaws[from][side];
  if (!boxCount(group)) return [];
  const out: Extract<Move, { kind: 'swap' }>[] = [];
  pos.seesaws.forEach((s, into) => {
    if (into === from) return;
    for (const intoSide of [0, 1] as const) {
      const times = fits(group, s[intoSide]);
      if (!times) continue;
      const move = { kind: 'swap', from, side, into, intoSide, times } as const;
      if (opts.unlimited || withinLimits(apply(pos, move).seesaws[into][intoSide])) out.push(move);
    }
  });
  return out;
}

/** The position after a move (the move is not checked; take moves from `moves`). New tags are marked. */
export function apply(pos: Position, move: Move): Position {
  const next: Position = { seesaws: pos.seesaws.map(copySeesaw), found: [...pos.found] };
  if (move.kind === 'same') {
    for (const t of next.seesaws[move.seesaw]) {
      if (move.pile === 'blocks') t.blocks -= move.count;
      else t.boxes[move.pile] -= move.count;
    }
  } else if (move.kind === 'share') {
    for (const t of next.seesaws[move.seesaw]) {
      t.blocks /= move.by;
      t.boxes = t.boxes.map((n) => n / move.by);
    }
  } else if (move.kind === 'double') {
    for (const t of next.seesaws[move.seesaw]) {
      t.blocks *= 2;
      t.boxes = t.boxes.map((n) => n * 2);
    }
  } else if (move.kind === 'put') {
    for (const t of next.seesaws[move.seesaw]) t.blocks += move.n;
  } else {
    const group = pos.seesaws[move.from][move.side];
    const swapIn = pos.seesaws[move.from][1 - move.side];
    const t = next.seesaws[move.into][move.intoSide];
    t.blocks += move.times * (swapIn.blocks - group.blocks);
    t.boxes = t.boxes.map((n, i) => n + move.times * (swapIn.boxes[i] - group.boxes[i]));
  }
  markFound(next);
  return next;
}

/** The letters a move finds (their tags hang after it). */
export const newlyFound = (before: Position, after: Position) =>
  after.found.flatMap((f, i) => (f && !before.found[i] ? [i] : []));

/** Double, when every doubled pile on the seesaw stays within the limits (or the limits are lifted). */
export function doubleMove(pos: Position, seesaw: number, opts: MoveOptions = { double: true }): Move | null {
  if (!opts.double) return null;
  const s = pos.seesaws[seesaw];
  const fits =
    opts.unlimited || s.every((t) => 2 * t.blocks <= MAX_BLOCKS && t.boxes.every((n) => 2 * n <= MAX_BOXES));
  return fits ? { kind: 'double', seesaw } : null;
}

/** The most blocks a put offers (the row of number tiles runs 1 to this). */
export const MAX_PUT = 9;

/**
 * Every put on a seesaw: 1 to 9 blocks on both trays, while both stay within 24 blocks (always 1 to 9 when the limits are
 * lifted). Empty unless `opts.put` is on (level 7).
 */
export function putMoves(pos: Position, seesaw: number, opts: MoveOptions = { put: true }): Move[] {
  if (!opts.put) return [];
  const most = Math.max(...pos.seesaws[seesaw].map((t) => t.blocks));
  const room = opts.unlimited ? MAX_PUT : Math.min(MAX_PUT, MAX_BLOCKS - most);
  return Array.from({ length: Math.max(room, 0) }, (_, i) => ({ kind: 'put', seesaw, n: i + 1 }) as const);
}

/** Every move the position offers; Double only when `opts.double` is on (level 5), Put only when `opts.put` is (level 7). */
export function moves(pos: Position, opts: MoveOptions = {}): Move[] {
  const out: Move[] = [];
  pos.seesaws.forEach((s, i) => {
    const kinds: Pile[] = ['blocks', ...s[0].boxes.map((_, letter) => letter)];
    for (const pile of kinds) {
      const move = takeSame(pos, i, pile);
      if (move) out.push(move);
    }
    const by = shareBy(s);
    if (by) out.push({ kind: 'share', seesaw: i, by });
    const double = doubleMove(pos, i, opts);
    if (double) out.push(double);
    out.push(...putMoves(pos, i, opts));
    for (const side of [0, 1] as const) out.push(...swapTargets(pos, i, side, opts));
  });
  return out;
}

const trayKey = (t: Tray) => `${t.blocks}.${t.boxes.join('.')}`;
export const positionKey = (pos: Position) =>
  `${pos.seesaws.map((s) => `${trayKey(s[0])}|${trayKey(s[1])}`).join('/')}#${pos.found.map(Number).join('')}`;

/** A safety stop for the search; levels 1–2 visit far fewer positions. `searchStops` counts stops, which a rule test keeps at 0. */
const SEARCH_CAP = 60_000;
export const searchStops = { count: 0 };

/**
 * The fewest moves from `pos` to every letter found, and the first move of one shortest finish (null when already
 * finished). Null when no finish exists within `maxDepth` moves: a dead end, for the full search.
 */
export function solve(
  pos: Position,
  maxDepth = Infinity,
  opts: MoveOptions = {},
): { depth: number; first: Move | null } | null {
  if (finished(pos)) return { depth: 0, first: null };
  const seen = new Set([positionKey(pos)]);
  let frontier: { pos: Position; first: Move }[] = [];
  for (const move of moves(pos, opts)) {
    const next = apply(pos, move);
    const key = positionKey(next);
    if (seen.has(key)) continue;
    seen.add(key);
    if (finished(next)) return { depth: 1, first: move };
    frontier.push({ pos: next, first: move });
  }
  for (let depth = 2; depth <= maxDepth && frontier.length; depth++) {
    const nextFrontier: typeof frontier = [];
    for (const { pos: p, first } of frontier) {
      for (const move of moves(p, opts)) {
        const next = apply(p, move);
        const key = positionKey(next);
        if (seen.has(key)) continue;
        seen.add(key);
        if (finished(next)) return { depth, first };
        nextFrontier.push({ pos: next, first });
      }
      if (seen.size > SEARCH_CAP) {
        searchStops.count++;
        return null;
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

/** The fewest moves a case can be finished in, from its start. */
export const fewest = (c: Case, maxDepth = Infinity, opts: MoveOptions = {}) =>
  solve(start(c), maxDepth, opts)?.depth ?? null;

/** Help: the first move of a shortest finish, or Back when this position has no finish. Null once finished. */
export function hintFor(pos: Position, opts: MoveOptions = {}): Hint | null {
  if (finished(pos)) return null;
  const found = solve(pos, Infinity, opts);
  return found?.first ?? { kind: 'back' };
}

// Words for the note and the spoken hints.

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const pileWords = (pile: Pile, n: number) =>
  pile === 'blocks' ? plural(n, 'block', 'blocks') : `${n} ${LETTERS[pile]} ${n === 1 ? 'box' : 'boxes'}`;
/** A tray's contents in words: "B and 18 blocks", "6 blocks". */
export function trayWords(t: Tray): string {
  const boxes = t.boxes.flatMap((n, i) => (n ? [n === 1 ? LETTERS[i] : `${n} ${LETTERS[i]}`] : []));
  const parts = [...boxes, ...(t.blocks ? [plural(t.blocks, 'block', 'blocks')] : [])];
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/** The note and the voice line (with its slots) for a hint. */
export function hintWords(
  pos: Position,
  hint: Hint,
): { text: string; line: string; slots: Record<string, string> } {
  switch (hint.kind) {
    case 'same': {
      const thing = pileWords(hint.pile, hint.count);
      return { text: `Take ${thing} off both trays.`, line: 'box-balance.hint.same', slots: { thing } };
    }
    case 'share':
      return {
        text: `Share this seesaw in ${hint.by}.`,
        line: 'box-balance.hint.share',
        slots: { n: String(hint.by) },
      };
    case 'double':
      return { text: 'Double this seesaw.', line: 'box-balance.hint.double', slots: {} };
    case 'put':
      return {
        text: `Put ${plural(hint.n, 'block', 'blocks')} on both trays.`,
        line: 'box-balance.hint.put',
        slots: { n: String(hint.n) },
      };
    case 'swap': {
      const what = trayWords(pos.seesaws[hint.from][1 - hint.side]);
      return {
        text: `This tray balances ${what}. Swap it in here.`,
        line: 'box-balance.hint.swap',
        slots: { what },
      };
    }
    case 'back':
      return { text: 'That way has no finish. Take a move back.', line: 'box-balance.hint.back', slots: {} };
  }
}

/** "A weighs 9, B weighs 4" for the finish. */
export const weightsWords = (c: Case) => c.weights.map((w, i) => `${LETTERS[i]} weighs ${w}`).join(', ');

// The generator.

/** The fewest moves each built level allows. */
export const ROWS: Record<number, { min: number; max: number }> = {
  1: { min: 3, max: 3 },
  2: { min: 4, max: 6 },
  3: { min: 4, max: 7 },
  4: { min: 6, max: 8 },
  5: { min: 6, max: 9 },
  6: { min: 8, max: 10 },
  7: { min: 6, max: 9 },
};

const emptyTray = (letters: number): Tray => ({ blocks: 0, boxes: Array<number>(letters).fill(0) });

/** Balance a seesaw with blocks on its lighter tray, maybe add the same blocks to both, and swap its trays half the time. */
function balance(s: Seesaw, weights: number[], extra: number, rng: Rng): Seesaw {
  const [l, r] = s.map((t) => trayWeight(t, weights));
  if (l < r) s[0].blocks += r - l;
  else s[1].blocks += l - r;
  s[0].blocks += extra;
  s[1].blocks += extra;
  return rng.chance(0.5) ? [s[1], s[0]] : s;
}

/** Each letter left, right, both or neither, 1 to 3 at a time. */
function place(s: Seesaw, letter: number, rng: Rng, allowNeither: boolean) {
  const where = rng.pick(allowNeither ? ['left', 'right', 'both', 'neither'] : ['left', 'right', 'both']);
  if (where === 'left' || where === 'both') s[0].boxes[letter] = rng.int(1, 3);
  if (where === 'right' || where === 'both') s[1].boxes[letter] = rng.int(1, 3);
}

export function drawCase(level: number, rng: Rng): Case {
  const letters = level === 1 ? 1 : level === 4 ? 3 : level === 6 ? 4 : 2;
  const weights = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, letters);
  if (level === 1) {
    const s: Seesaw = [emptyTray(1), emptyTray(1)];
    s[0].boxes[0] = rng.int(2, 4);
    s[1].boxes[0] = rng.int(1, s[0].boxes[0] - 1);
    return { weights, seesaws: [balance(s, weights, rng.int(1, 6), rng)] };
  }
  const extra = () => (rng.chance(0.4) ? rng.int(1, 5) : 0);
  if (level === 6) {
    // One seesaw with one letter; three that hold two letters each, every letter on at least one of the three.
    const solo = rng.int(0, 3);
    const first: Seesaw = [emptyTray(4), emptyTray(4)];
    place(first, solo, rng, false);
    const rest = [0, 1, 2].map(() => {
      const s: Seesaw = [emptyTray(4), emptyTray(4)];
      for (const letter of rng.shuffle([0, 1, 2, 3]).slice(0, 2)) place(s, letter, rng, false);
      return balance(s, weights, extra(), rng);
    });
    return { weights, seesaws: rng.shuffle([balance(first, weights, extra(), rng), ...rest]) };
  }
  if (level === 4) {
    const solo = rng.int(0, 2);
    const first: Seesaw = [emptyTray(3), emptyTray(3)];
    place(first, solo, rng, false);
    const rest = [0, 1].map(() => {
      const s: Seesaw = [emptyTray(3), emptyTray(3)];
      for (let i = 0; i < 3; i++) place(s, i, rng, true);
      return balance(s, weights, extra(), rng);
    });
    return { weights, seesaws: rng.shuffle([balance(first, weights, extra(), rng), ...rest]) };
  }
  const first: Seesaw = [emptyTray(2), emptyTray(2)];
  place(first, 0, rng, false);
  if (level === 3) place(first, 1, rng, false);
  const second: Seesaw = [emptyTray(2), emptyTray(2)];
  place(second, 0, rng, false);
  place(second, 1, rng, false);
  return {
    weights,
    seesaws: [balance(first, weights, extra(), rng), balance(second, weights, extra(), rng)],
  };
}

/** What a case at `level` must be, apart from its fewest moves. */
export function shapeProblems(level: number, c: Case): string[] {
  const out: string[] = [];
  const letters = c.weights.length;
  if (new Set(c.weights).size !== letters || c.weights.some((w) => w < 2 || w > 9)) out.push('weights');
  c.seesaws.forEach((s, i) => {
    if (s.some((t) => isEmpty(t) || !withinLimits(t))) out.push(`seesaw ${i + 1} limits`);
    if (trayWeight(s[0], c.weights) !== trayWeight(s[1], c.weights)) out.push(`seesaw ${i + 1} not level`);
    if (solvedBy(s)) out.push(`seesaw ${i + 1} starts solved`);
    if (sameTray(s[0], s[1])) out.push(`seesaw ${i + 1} the same on both trays`);
  });
  /** How many boxes of each letter stay after taking the same off both trays. */
  const left = (s: Seesaw) => s[0].boxes.map((n, i) => Math.abs(n - s[1].boxes[i]));
  if (level === 1) {
    const [s] = c.seesaws;
    if (c.seesaws.length !== 1 || letters !== 1) out.push('shape');
    else if (!s[0].boxes[0] || !s[1].boxes[0] || !s[0].blocks || !s[1].blocks)
      out.push('A and blocks on both trays');
  }
  if (level === 2) {
    const [a, b] = c.seesaws;
    if (c.seesaws.length !== 2 || letters !== 2) out.push('shape');
    else {
      if (boxCount(a[0]) + boxCount(a[1]) === 0 || a[0].boxes[1] || a[1].boxes[1])
        out.push('first seesaw holds only A');
      if (left(b).some((n) => n === 0)) out.push('second seesaw keeps both letters');
    }
  }
  if (level === 3) {
    if (c.seesaws.length !== 2 || letters !== 2) out.push('shape');
    else if (c.seesaws.some((s) => left(s).some((n) => n === 0))) out.push('each seesaw keeps both letters');
  }
  const canSolveAlone = (s: Seesaw) => {
    const net = left(s);
    return (
      net.filter((n) => n > 0).length === 1 &&
      solve({ seesaws: [s], found: net.map((n) => n === 0) }) !== null
    );
  };
  if (level === 4) {
    if (c.seesaws.length !== 3 || letters !== 3) out.push('shape');
    else {
      const solo = c.seesaws.filter(canSolveAlone);
      const rest = c.seesaws.filter((s) => !canSolveAlone(s));
      if (solo.length !== 1) out.push('exactly one seesaw can be solved alone');
      if (rest.some((s) => left(s).filter((n) => n > 0).length < 2))
        out.push('the other two keep at least two letters');
      for (let i = 0; i < 3; i++) {
        if (c.seesaws.filter((s) => s[0].boxes[i] + s[1].boxes[i] > 0).length < 2)
          out.push(`letter ${LETTERS[i]} on at least two seesaws`);
      }
    }
  }
  if (level === 6) {
    if (c.seesaws.length !== 4 || letters !== 4) out.push('shape');
    else {
      const solo = c.seesaws.filter(canSolveAlone);
      const rest = c.seesaws.filter((s) => !canSolveAlone(s));
      if (solo.length !== 1) out.push('exactly one seesaw can be solved alone');
      if (rest.some((s) => left(s).filter((n) => n > 0).length !== 2))
        out.push('the other three keep exactly two letters');
      for (let i = 0; i < 4; i++) {
        if (!rest.some((s) => s[0].boxes[i] + s[1].boxes[i] > 0))
          out.push(`letter ${LETTERS[i]} on the other three`);
      }
    }
  }
  return out;
}

/**
 * The largest number of piles any tray holds in any position reachable from `start(c)`, or null if the reachable
 * graph exceeds `cap` positions. `stats.size` reports how many positions the graph holds.
 */
export function maxReachablePiles(
  c: Case,
  cap = SEARCH_CAP,
  opts: MoveOptions = {},
  stats?: { size: number },
): number | null {
  const init = start(c);
  const seen = new Set([positionKey(init)]);
  const queue = [init];
  let most = 0;
  for (let head = 0; head < queue.length; head++) {
    const pos = queue[head];
    for (const s of pos.seesaws) for (const t of s) most = Math.max(most, piles(t).length);
    for (const move of moves(pos, opts)) {
      const next = apply(pos, move);
      const key = positionKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size > cap) return null;
      queue.push(next);
    }
  }
  if (stats) stats.size = seen.size;
  return most;
}

/**
 * Whether a level-3-shaped case belongs in level 5's pool: no finish without Double (limits lifted, depth 14, no search
 * stop), and a finish with Double in level 5's row. Returns that fewest, or null.
 */
export function needsDouble(c: Case): number | null {
  if (shapeProblems(3, c).length) return null;
  const row = ROWS[5];
  const withDouble = fewest(c, row.max, optionsFor(5));
  if (withDouble === null || withDouble < row.min) return null;
  const stops = searchStops.count;
  const without = solve(start(c), 14, { unlimited: true });
  if (searchStops.count !== stops) {
    searchStops.count = stops;
    return null;
  }
  return without === null ? withDouble : null;
}

/**
 * Whether a level-3-shaped case belongs in level 7's pool: no finish without Put (Double offered, limits lifted, depth
 * 14, no search stop), and a finish with Put in level 7's row. Returns that fewest, or null. The pool script also bounds
 * the reachable graph with Put.
 */
export function needsPut(c: Case): number | null {
  if (shapeProblems(3, c).length) return null;
  const row = ROWS[7];
  const withPut = fewest(c, row.max, optionsFor(7));
  if (withPut === null || withPut < row.min) return null;
  const stops = searchStops.count;
  const without = solve(start(c), 14, { double: true, unlimited: true });
  if (searchStops.count !== stops) {
    searchStops.count = stops;
    return null;
  }
  return without === null ? withPut : null;
}

/** Level 6's bound on a case's reachable graph, so a hint's search from any position stays small. */
export const LEVEL_6_GRAPH = 20_000;

const POOLS: Record<number, readonly Case[]> = {
  4: LEVEL_4_POOL,
  5: LEVEL_5_POOL,
  6: LEVEL_6_POOL,
  7: LEVEL_7_POOL,
};

/** A valid case for `level`, redrawn until it meets its row; `draws` reports how many it took. Levels 4–7 use their pools. */
export function generate(level: number, rng: Rng, stats?: { draws: number }): Case {
  if (level >= 4) {
    if (stats) stats.draws = 1;
    return rng.pick(POOLS[Math.min(level, 7)]);
  }
  const lvl = level <= 1 ? 1 : level === 2 ? 2 : 3;
  const row = ROWS[lvl];
  for (let draws = 1; ; draws++) {
    const c = drawCase(lvl, rng);
    if (shapeProblems(lvl, c).length) continue;
    const n = fewest(c, row.max);
    if (n === null || n < row.min) continue;
    if (stats) stats.draws = draws;
    return c;
  }
}
