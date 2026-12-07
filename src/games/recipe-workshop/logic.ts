import type { CritterName } from '../../art/critter';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Recipe Workshop: pots of pretend fruit mash and a white base, a bowl and a spoon. A tap on a pot adds a dollop that sits as
 * its own layer; the spoon swirls everything loose (and any topper on top) into one blend. Level 1 serves any bowl; level 2
 * serves the bowl on the card (one of each, in either order, mixed after the last); level 3 makes two friends' bowls, each
 * mixed before its own topper goes on; level 4 mends a friend's bowl that does not match the card yet, its steps shown as
 * a strip of pictures; level 5 makes two bowls from the same three pots, one to each picture card (stirred, striped or half
 * and half). Only a Serve that does not match counts as a miss.
 */

export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 1 },
  preschool: { min: 1, max: 2 },
  prek: { min: 2, max: 3 },
  school: { min: 3, max: 5 },
};

export type LevelId = 1 | 2 | 3 | 4 | 5;
export interface Plan {
  id: LevelId;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { id: 1, name: 'My bowl: any bowl is right' },
  { id: 2, name: 'Follow the picture: one of each, then mix' },
  { id: 3, name: "Bowls for two: mix, then each friend's topping" },
  { id: 4, name: 'Mend the bowl: fix it from what was done' },
  { id: 5, name: 'Same pots, different bowls: stripes or stirred' },
];
export const planFor = (level: number): Plan =>
  PLANS[Math.max(0, Math.min(PLANS.length - 1, Math.round(level) - 1))];

export type Fruit = 'berries' | 'apple' | 'orange';
export type Ingredient = Fruit | 'base';
export type Topper = 'star' | 'leaf';
export const FRUITS: readonly Fruit[] = ['berries', 'apple', 'orange'];
export const INGREDIENTS: readonly Ingredient[] = ['berries', 'apple', 'orange', 'base'];
export const TOPPERS: readonly Topper[] = ['star', 'leaf'];

/** At most four portions in a bowl, and at most three of one thing. */
export const MAX_PORTIONS = 4;
export const MAX_ONE = 3;

/** The mash colours: a blend is a weighted mix of these, so the drawing, the test and the bot agree. */
export const MASH: Record<Ingredient, number> = {
  berries: 0x7a5cc8,
  apple: 0xff8fb4,
  orange: 0xff9a3c,
  base: 0xffffff,
};

/* The bowl --------------------------------------------------------------------------------------------- */

export interface Bowl {
  /** Portions stirred together, per ingredient (zeros omitted). */
  mixed: Partial<Record<Ingredient, number>>;
  /** Portions added since the last mix, in order, each drawn as its own layer. */
  loose: Ingredient[];
  top: Topper | null;
  /** Toppers stirred in, drawn as specks: a set, kept sorted. */
  folded: Topper[];
}

export const emptyBowl = (): Bowl => ({ mixed: {}, loose: [], top: null, folded: [] });
const copy = (b: Bowl): Bowl => ({
  mixed: { ...b.mixed },
  loose: [...b.loose],
  top: b.top,
  folded: [...b.folded],
});

export function countOf(b: Bowl, i: Ingredient): number {
  return (b.mixed[i] ?? 0) + b.loose.filter((x) => x === i).length;
}
export const portions = (b: Bowl) => INGREDIENTS.reduce((n, i) => n + (b.mixed[i] ?? 0), 0) + b.loose.length;
export const isEmpty = (b: Bowl) => portions(b) === 0 && b.top === null && b.folded.length === 0;

/** A stable key for a bowl state. */
export function keyOf(b: Bowl): string {
  return `${INGREDIENTS.map((i) => b.mixed[i] ?? 0).join('')}|${b.loose.join(',')}|${b.top ?? ''}|${b.folded.join(',')}`;
}

export type Action = { kind: 'add'; ing: Ingredient } | { kind: 'mix' } | { kind: 'topper'; topper: Topper };

/** The bowl after an action, or null when the action leaves it as it is (a full pot, an empty stir, the same topper). */
export function act(b: Bowl, a: Action): Bowl | null {
  if (a.kind === 'add') {
    if (portions(b) >= MAX_PORTIONS || countOf(b, a.ing) >= MAX_ONE) return null;
    const n = copy(b);
    n.loose.push(a.ing);
    return n;
  }
  if (a.kind === 'mix') {
    if (b.loose.length === 0 && b.top === null) return null;
    const n = copy(b);
    for (const i of n.loose) n.mixed[i] = (n.mixed[i] ?? 0) + 1;
    n.loose = [];
    if (n.top) {
      if (!n.folded.includes(n.top)) n.folded = [...n.folded, n.top].sort();
      n.top = null;
    }
    return n;
  }
  if (b.top === a.topper) return null;
  const n = copy(b);
  n.top = a.topper;
  return n;
}

/** Whether an add was refused because the bowl is full. */
export const isFull = (b: Bowl, i: Ingredient) => portions(b) >= MAX_PORTIONS || countOf(b, i) >= MAX_ONE;

/** The blend's colour from the mixed counts alone, or null when nothing is mixed yet. */
export function blendColor(b: Bowl): number | null {
  let n = 0,
    r = 0,
    g = 0,
    bl = 0;
  for (const i of INGREDIENTS) {
    const c = b.mixed[i] ?? 0;
    if (!c) continue;
    n += c;
    r += ((MASH[i] >> 16) & 255) * c;
    g += ((MASH[i] >> 8) & 255) * c;
    bl += (MASH[i] & 255) * c;
  }
  if (!n) return null;
  return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(bl / n);
}

/* A bowl in play: its state, its undo stack and its own accounting -------------------------------------- */

export interface Request {
  fruit: Fruit;
  topper?: Topper;
  /** Level 5: the finished bowl's picture, which replaces the one-of-each card. */
  picture?: Picture;
}

export interface Slot {
  bowl: Bowl;
  /** Earlier states, oldest first; never holds a repeat. */
  stack: Bowl[];
  request: Request | null;
  misses: number;
  /** The glow on this bowl's next step is showing. */
  glow: boolean;
  /** This bowl has counted its one hint. */
  hintCounted: boolean;
  served: boolean;
}

export function newSlot(request: Request | null): Slot {
  return { bowl: emptyBowl(), stack: [], request, misses: 0, glow: false, hintCounted: false, served: false };
}

/** Do an action on a slot's bowl; returns false when nothing changed (nothing is pushed). */
export function doAction(s: Slot, a: Action): boolean {
  const next = act(s.bowl, a);
  if (!next) return false;
  const k = keyOf(next),
    at = s.stack.findIndex((x) => keyOf(x) === k);
  // Coming back to a state already on the stack cuts the loop out, so the stack never holds a repeat or the bowl itself.
  if (at >= 0) s.stack = s.stack.slice(0, at);
  else s.stack.push(s.bowl);
  s.bowl = next;
  return true;
}

export function undo(s: Slot): boolean {
  const prev = s.stack.pop();
  if (!prev) return false;
  s.bowl = prev;
  return true;
}

/** The one action that takes bowl `a` to bowl `b`, or null when none does. */
export function stepBetween(a: Bowl, b: Bowl): Action | null {
  const k = keyOf(b);
  const tries: Action[] = [
    ...INGREDIENTS.map((ing): Action => ({ kind: 'add', ing })),
    { kind: 'mix' },
    ...TOPPERS.map((topper): Action => ({ kind: 'topper', topper })),
  ];
  for (const t of tries) {
    const n = act(a, t);
    if (n && keyOf(n) === k) return t;
  }
  return null;
}

/**
 * The history strip: the steps that made the bowl, oldest first, read from the undo stack and the bowl (each step is the
 * difference between two neighbouring states), so Undo always takes back the last one.
 */
export function stepsOf(s: Slot): Action[] {
  const chain = [...s.stack, s.bowl],
    out: Action[] = [];
  for (let i = 1; i < chain.length; i++) {
    const a = stepBetween(chain[i - 1], chain[i]);
    if (a) out.push(a);
  }
  return out;
}

/* Checking a bowl -------------------------------------------------------------------------------------- */

export type Verdict =
  | { kind: 'ok' }
  | { kind: 'empty' }
  | { kind: 'extra'; ing: Ingredient }
  | { kind: 'missing'; ing: Ingredient }
  | { kind: 'notMixed' }
  | { kind: 'noTopper'; topper: Topper }
  | { kind: 'wrongTopper'; topper: Topper }
  /** Level 5: a pot the picture wants as its own layer got stirred in. */
  | { kind: 'stirred' }
  /** Level 5: the picture's stirred bottom is still partly loose with a layer already over it, so the spoon alone cannot fix it. */
  | { kind: 'mixFirst' }
  /** Level 5: the layers are all there, unstirred, in a different order. */
  | { kind: 'order' };

/** What the card wants of each ingredient. */
export const wants = (r: Request, i: Ingredient) => (i === r.fruit || i === 'base' ? 1 : 0);

/** The first reason a bowl does not match its request, in the order the companion explains them. */
export function check(b: Bowl, r: Request): Verdict {
  if (r.picture) return check5(b, r.picture);
  if (portions(b) === 0) return { kind: 'empty' };
  const order: Ingredient[] = [r.fruit, 'base', ...INGREDIENTS.filter((i) => i !== r.fruit && i !== 'base')];
  for (const i of order) if (countOf(b, i) > wants(r, i)) return { kind: 'extra', ing: i };
  for (const i of [r.fruit, 'base'] as const) if (countOf(b, i) < 1) return { kind: 'missing', ing: i };
  if (b.loose.length > 0) return { kind: 'notMixed' };
  if (r.topper && b.top === null) return { kind: 'noTopper', topper: r.topper };
  if (r.topper && b.top !== r.topper) return { kind: 'wrongTopper', topper: r.topper };
  return { kind: 'ok' };
}

export type Hint =
  | { kind: 'undo' }
  | { kind: 'add'; ing: Ingredient }
  | { kind: 'mix' }
  | { kind: 'topper'; topper: Topper }
  | { kind: 'serve' };

/** One next step from the bowl's current state; following it always reaches a bowl that passes. */
export function hintFor(b: Bowl, r: Request): Hint {
  if (r.picture) return hint5(b, r.picture);
  const order: Ingredient[] = [r.fruit, 'base', ...INGREDIENTS.filter((i) => i !== r.fruit && i !== 'base')];
  if (order.some((i) => countOf(b, i) > wants(r, i))) return { kind: 'undo' };
  for (const i of [r.fruit, 'base'] as const) if (countOf(b, i) < 1) return { kind: 'add', ing: i };
  if (b.loose.length > 0) return { kind: 'mix' };
  if (r.topper && b.top !== r.topper) return { kind: 'topper', topper: r.topper };
  return { kind: 'serve' };
}

/* Level 5: pictures of finished bowls ------------------------------------------------------------------ */

/**
 * A level-5 picture: the finished bowl's bands, bottom to top, using each of its three pots once. A band of one pot is a
 * layer; a band of several is stirred together, and only the bottom band can be (a mix stirs everything in the bowl).
 * S is stirred (one band of all three), Y striped (three layers), H half and half (two stirred, one layer on top).
 */
export type Shape = 'S' | 'Y' | 'H';
export interface Picture {
  shape: Shape;
  bands: Ingredient[][];
}
export const picturePots = (p: Picture): Ingredient[] => p.bands.flat();

/** A bowl's bands, bottom to top: its blend (if anything is mixed), then each loose portion. A one-portion blend is a layer. */
export function bandsOf(b: Bowl): Ingredient[][] {
  const blend: Ingredient[] = [];
  for (const i of INGREDIENTS) for (let k = 0; k < (b.mixed[i] ?? 0); k++) blend.push(i);
  return [...(blend.length ? [blend] : []), ...b.loose.map((i) => [i])];
}

const bandKey = (bands: Ingredient[][]) => bands.map((x) => [...x].sort().join('+')).join('|');
/** Whether the bowl looks like the picture: the same bands in the same order (a stirred band's pots in any order). */
export const matches = (b: Bowl, p: Picture) => bandKey(bandsOf(b)) === bandKey(p.bands);
const mixedCount = (b: Bowl) => INGREDIENTS.reduce((n, i) => n + (b.mixed[i] ?? 0), 0);

/** The fewest adds and mixes from this bowl to one that matches the picture, or Infinity when only Undo can get there. */
export function distance5(b: Bowl, p: Picture): number {
  const seen = new Set([keyOf(b)]);
  let frontier = [b];
  for (let d = 0; frontier.length; d++) {
    const next: Bowl[] = [];
    for (const x of frontier) {
      if (matches(x, p)) return d;
      for (const a of forward5(p)) {
        const n = act(x, a);
        if (!n || seen.has(keyOf(n))) continue;
        seen.add(keyOf(n));
        next.push(n);
      }
    }
    frontier = next;
  }
  return Infinity;
}

/** The forward steps in the order the hint prefers them: the stirred band's pots in card order, the spoon, then the layers. */
function forward5(p: Picture): Action[] {
  const [bottom, ...layers] = p.bands;
  const add = (ing: Ingredient): Action => ({ kind: 'add', ing });
  return bottom.length > 1
    ? [...bottom.map(add), { kind: 'mix' }, ...layers.flat().map(add)]
    : [...p.bands.flat().map(add), { kind: 'mix' }];
}

/**
 * The first reason a level-5 bowl does not look like its picture: empty, an extra pot, a missing pot, then the shape. A pot
 * the picture wants as a layer stirred into a blend is `stirred`; a stirred bottom still partly loose is `notMixed` when the
 * spoon would finish the picture and `mixFirst` when a layer already sits over it; otherwise the layers are in another `order`.
 */
export function check5(b: Bowl, p: Picture): Verdict {
  if (portions(b) === 0) return { kind: 'empty' };
  const pots = picturePots(p);
  const order: Ingredient[] = [...pots, ...INGREDIENTS.filter((i) => !pots.includes(i))];
  for (const i of order) if (countOf(b, i) > (pots.includes(i) ? 1 : 0)) return { kind: 'extra', ing: i };
  for (const i of pots) if (countOf(b, i) < 1) return { kind: 'missing', ing: i };
  if (matches(b, p)) return { kind: 'ok' };
  const layers = p.bands.filter((x) => x.length === 1).map((x) => x[0]);
  if (mixedCount(b) > 1 && layers.some((i) => (b.mixed[i] ?? 0) > 0)) return { kind: 'stirred' };
  const bottom = p.bands[0];
  if (bottom.length > 1 && bottom.some((i) => b.loose.includes(i)))
    return distance5(b, p) < Infinity ? { kind: 'notMixed' } : { kind: 'mixFirst' };
  return { kind: 'order' };
}

/** One next step toward the picture: Undo while only Undo can get there, else the first preferred step that gets closer. */
export function hint5(b: Bowl, p: Picture): Hint {
  if (matches(b, p)) return { kind: 'serve' };
  const d = distance5(b, p);
  if (d === Infinity) return { kind: 'undo' };
  for (const a of forward5(p)) {
    const n = act(b, a);
    if (n && distance5(n, p) === d - 1)
      return a.kind === 'add' ? { kind: 'add', ing: a.ing } : { kind: 'mix' };
  }
  return { kind: 'undo' };
}

/** Level 5's requests: S with Y, S with H, or Y with H, over two fruits and the base (18 + 9 + 54 = 81 rounds). */
export function fivePairs(): [Picture, Picture][] {
  const out: [Picture, Picture][] = [];
  const perms = <T>(xs: T[]): T[][] =>
    xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms(xs.filter((_, k) => k !== i)).map((r) => [x, ...r]));
  for (let a = 0; a < FRUITS.length; a++)
    for (let c = a + 1; c < FRUITS.length; c++) {
      const pots: Ingredient[] = [FRUITS[a], 'base', FRUITS[c]];
      const S: Picture = { shape: 'S', bands: [pots] };
      const Ys: Picture[] = perms(pots).map((o) => ({ shape: 'Y', bands: o.map((i) => [i]) }));
      const Hs: Picture[] = pots.map((top) => ({
        shape: 'H',
        bands: [pots.filter((i) => i !== top), [top]],
      }));
      for (const y of Ys) out.push([S, y]);
      for (const h of Hs) out.push([S, h]);
      for (const y of Ys) for (const h of Hs) out.push([y, h]);
    }
  return out;
}
export const pairKey = (pair: readonly Picture[]) => pair.map((p) => bandKey(p.bands)).join('/');

/* The round -------------------------------------------------------------------------------------------- */

export interface Round {
  level: LevelId;
  /** The pots on the counter, left to right. */
  pots: Ingredient[];
  /** Toppers in the tray (level 3 only). */
  toppers: Topper[];
  /** The friend beside the companion at level 3, or who made the bowl at level 4. */
  friend: CritterName | null;
  /** Level 4: the friend's steps already in the bowl when the round opens, and which case they are. */
  history: Action[];
  mend: MendCase | null;
}

export interface RoundState {
  level: LevelId;
  slots: Slot[];
  active: number;
  misses: number;
  hints: number;
  done: boolean;
}

export const FRIENDS: readonly CritterName[] = ['duck', 'bunny', 'cat', 'pig', 'bear', 'dog'];
/** How a friend is named aloud (level 4's instruction names who made the bowl). */
export const FRIEND_NAMES: Partial<Record<CritterName, string>> = {
  duck: 'Duck',
  bunny: 'Bunny',
  cat: 'Cat',
  pig: 'Pig',
  bear: 'Bear',
  dog: 'Dog',
};

/**
 * Level 4's five friend's bowls, as steps over the round's fruit `F`, the card's topper `T` and the other topper `T'`:
 * A forgot the fruit, B stirred too soon, C topping before stirring, D one spoon too many, E base twice and no fruit.
 */
export type MendCase = 'A' | 'B' | 'C' | 'D' | 'E';
export const MEND_CASES: readonly MendCase[] = ['A', 'B', 'C', 'D', 'E'];
export function mendSteps(c: MendCase, fruit: Fruit, topper: Topper): Action[] {
  const F: Action = { kind: 'add', ing: fruit },
    B: Action = { kind: 'add', ing: 'base' },
    M: Action = { kind: 'mix' },
    T: Action = { kind: 'topper', topper },
    O: Action = { kind: 'topper', topper: topper === 'star' ? 'leaf' : 'star' };
  switch (c) {
    case 'A':
      return [B, M, T];
    case 'B':
      return [F, M, B, T];
    case 'C':
      return [F, B, O];
    case 'D':
      return [F, B, F, M, T];
    case 'E':
      return [B, B, M, T];
  }
}

/** A slot holding the friend's bowl: the history replayed from empty, so the bowl and its stack are what those steps make. */
export function replayInto(s: Slot, history: readonly Action[]) {
  s.bowl = emptyBowl();
  s.stack = [];
  for (const a of history) doAction(s, a);
}

/**
 * The authored first round opens on berries and the base (level 4: case A, berries, the star, the duck); later rounds are
 * seeded within the level's variation, and level 4 never repeats `lastCase`.
 */
export function makeRound(
  level: LevelId,
  rng: Rng,
  authored: boolean,
  lastCase: MendCase | null = null,
  lastPair: string | null = null,
): { round: Round; requests: (Request | null)[] } {
  if (level === 1) {
    const pots: Ingredient[] = authored
      ? ['berries', 'base']
      : (() => {
          const a = rng.pick(INGREDIENTS);
          const b = rng.pick(INGREDIENTS.filter((i) => i !== a));
          return [a, b];
        })();
    return { round: { level, pots, toppers: [], friend: null, history: [], mend: null }, requests: [null] };
  }
  if (level === 5) {
    // Authored: berries, base and orange, the companion's bowl stirred and the friend's striped berries, base, orange.
    const all = fivePairs();
    const pair: Picture[] = authored
      ? [...all.find((x) => pairKey(x) === 'base+berries+orange/berries|base|orange')!]
      : (() => {
          const p = [
            ...rng.pick(all.filter((x) => pairKey(x) !== lastPair && pairKey([...x].reverse()) !== lastPair)),
          ];
          return rng.next() < 0.5 ? p : p.reverse();
        })();
    const fruits = FRUITS.filter((f) => pair[0].bands.flat().includes(f));
    return {
      round: {
        level,
        pots: [fruits[0], 'base', fruits[1]],
        toppers: [],
        friend: authored ? 'duck' : rng.pick(FRIENDS),
        history: [],
        mend: null,
      },
      requests: pair.map((picture) => ({ fruit: fruits[0], picture })),
    };
  }
  const fruit: Fruit = authored ? 'berries' : rng.pick(FRUITS);
  const pots: Ingredient[] = [fruit, 'base'];
  if (level === 2)
    return {
      round: { level, pots, toppers: [], friend: null, history: [], mend: null },
      requests: [{ fruit }],
    };
  const friend: CritterName = authored ? 'duck' : rng.pick(FRIENDS);
  if (level === 4) {
    const mend: MendCase = authored ? 'A' : rng.pick(MEND_CASES.filter((c) => c !== lastCase));
    const topper: Topper = authored ? 'star' : rng.pick(TOPPERS);
    return {
      round: {
        level,
        pots,
        toppers: ['star', 'leaf'],
        friend,
        history: mendSteps(mend, fruit, topper),
        mend,
      },
      requests: [{ fruit, topper }],
    };
  }
  const starLeft = authored ? true : rng.next() < 0.5;
  const [a, b]: Topper[] = starLeft ? ['star', 'leaf'] : ['leaf', 'star'];
  return {
    round: { level, pots, toppers: ['star', 'leaf'], friend, history: [], mend: null },
    requests: [
      { fruit, topper: a },
      { fruit, topper: b },
    ],
  };
}

/** The round's bowls: empty, or at level 4 the friend's bowl with its steps on the stack. */
export function roundState(
  level: LevelId,
  requests: (Request | null)[],
  history: readonly Action[] = [],
): RoundState {
  const slots = requests.map(newSlot);
  for (const slot of slots) replayInto(slot, history);
  return { level, slots, active: 0, misses: 0, hints: 0, done: false };
}

/** Start again: the bowls as the round opened (empty, or the friend's bowl), the same requests, keeping misses and hints. */
export function restartState(s: RoundState, history: readonly Action[] = []) {
  for (const slot of s.slots) {
    replayInto(slot, history);
    slot.served = false;
  }
  s.active = 0;
}

export type ServeResult =
  { kind: 'empty' } | { kind: 'served' } | { kind: 'miss'; verdict: Verdict; newHint: boolean };

/** Serve a bowl: only a non-empty bowl that fails its card counts a miss, and two on one bowl light its next step as a hint. */
export function serve(s: RoundState, i: number): ServeResult {
  const slot = s.slots[i];
  if (slot.served || s.done) return { kind: 'empty' };
  if (portions(slot.bowl) === 0) return { kind: 'empty' };
  const v = slot.request ? check(slot.bowl, slot.request) : { kind: 'ok' as const };
  if (v.kind === 'ok') {
    slot.served = true;
    slot.glow = false;
    s.done = s.slots.every((x) => x.served);
    if (!s.done) {
      const next = s.slots.findIndex((x) => !x.served);
      if (next >= 0) s.active = next;
    }
    return { kind: 'served' };
  }
  slot.misses++;
  s.misses++;
  let newHint = false;
  if (slot.misses >= 2 && !slot.glow) {
    slot.glow = true;
    newHint = countHint(s, slot);
  }
  return { kind: 'miss', verdict: v, newHint };
}

function countHint(s: RoundState, slot: Slot): boolean {
  if (slot.hintCounted || s.level === 1) return false;
  slot.hintCounted = true;
  s.hints++;
  return true;
}

/** Show a hint: the unserved bowl with the most misses (else the active one) glows; each bowl counts at most one hint. Returns that bowl. */
export function askHint(s: RoundState): number {
  let best = -1;
  s.slots.forEach((x, i) => {
    if (!x.served && x.misses > 0 && (best < 0 || x.misses > s.slots[best].misses)) best = i;
  });
  if (best < 0) best = s.slots[s.active]?.served ? s.slots.findIndex((x) => !x.served) : s.active;
  if (best < 0) return -1;
  const slot = s.slots[best];
  slot.glow = true;
  countHint(s, slot);
  return best;
}

/** Level 1's hint: a pot while the bowl is empty, then Serve. */
export function stepFor(slot: Slot, pots: readonly Ingredient[]): Hint {
  if (slot.request) return hintFor(slot.bowl, slot.request);
  return portions(slot.bowl) === 0 ? { kind: 'add', ing: pots[0] } : { kind: 'serve' };
}

/* Layout ----------------------------------------------------------------------------------------------- */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface WorkshopLayout {
  card: Box | null;
  bubbles: Box[];
  pots: Box[];
  toppers: Box[];
  bowls: Box[];
  spoon: Box;
  undo: Box | null;
  serves: Box[];
  /** Where the companion's and the friend's feet stand, just behind each bowl's rim (level 4: the friend first). */
  friends: { x: number; y: number }[];
  /** Level 4's history strip, between the item row and the bowl: pictures only, not a touch target. */
  strip: Box | null;
  /** Level 5: each bowl's picture card, over its bowl (a tap reads the card again). */
  pictures: Box[];
  /** Level 5: where each bowl's history strip plays back once both are served (pictures only, shown after play). */
  replay: Box[];
}

/** The history strip's pictures: at least 56 across, with a small gap. */
export const STRIP_STEP = 56;
export const STRIP_GAP = 8;
/** How many pictures fit in a strip box; older steps are shown as a lead-in mark. */
export const stripFits = (b: Box) => Math.floor((b.w + STRIP_GAP) / (STRIP_STEP + STRIP_GAP));

/** The home and help buttons (top-left) and the guide's corner (bottom-left) stay clear. */
export const HOME_BOX: Box = { x: 0, y: 0, w: 130, h: 210 };
export const PET_CORNER = 240;
const GAP = 40;

/** Every target for the level, centred in the view; null rather than shrink a target. */
export function workshopLayout(
  v: { w: number; h: number; upright?: true },
  level: number,
): WorkshopLayout | null {
  const lv = planFor(level).id,
    cx = v.w / 2,
    oy = v.upright
      ? // Upright the workshop stacks taller (about 800): centred, its bottom row kept above the guide's corner.
        Math.max(0, Math.min(400, (v.h - 820) / 2, v.h - 1040))
      : Math.max(0, Math.min(300, (v.h - 768) / 2));
  const row = (sizes: number[], y: number): Box[] => {
    const total = sizes.reduce((a, b) => a + b, 0) + GAP * (sizes.length - 1);
    let x = cx - total / 2;
    return sizes.map((s) => {
      const b = { x, y: y + (130 - s) / 2, w: s, h: s };
      x += s + GAP;
      return b;
    });
  };
  let L: WorkshopLayout;
  // Level 4 is level 2's one bowl with level 3's item row (two pots, two toppers), a wider card and the history strip.
  const mend = lv === 4;
  const oneBowl = (bowl: Box) => ({
    card:
      lv === 1
        ? null
        : mend
          ? { x: cx - 180, y: oy + 20, w: 360, h: 140 }
          : { x: cx - 160, y: oy + 20, w: 320, h: 140 },
    items: row(mend ? [130, 130, 110, 110] : [130, 130], oy + 190),
    strip: mend
      ? { x: cx - Math.min(360, v.w / 2 - 24), y: oy + 332, w: Math.min(720, v.w - 48), h: STRIP_STEP }
      : null,
    friends: mend
      ? [
          { x: bowl.x + 70, y: bowl.y + bowl.h * 0.42 + 10 },
          { x: bowl.x + bowl.w - 70, y: bowl.y + bowl.h * 0.42 + 10 },
        ]
      : [{ x: bowl.x + 70, y: bowl.y + bowl.h * 0.42 + 10 }],
  });
  if (v.upright && (lv < 3 || mend)) {
    // A phone held upright (768 wide): Undo, the spoon and Serve in a row under the bowl instead of beside it.
    const bowl = { x: cx - 150, y: oy + 400, w: 300, h: 200 };
    const o = oneBowl(bowl);
    const under = row(lv >= 2 ? [110, 140, 130] : [140, 130], bowl.y + bowl.h + 40);
    const undo = lv >= 2 ? under[0] : null;
    const [spoon, serve] = under.slice(lv >= 2 ? 1 : 0);
    L = {
      card: o.card,
      bubbles: [],
      pots: o.items.slice(0, 2),
      toppers: o.items.slice(2),
      bowls: [bowl],
      spoon,
      undo,
      serves: [serve],
      friends: o.friends,
      strip: o.strip,
      pictures: [],
      replay: [],
    };
  } else if (lv === 5) {
    // Level 5 is level 3's two bowls with three pots and no tray; the shared card becomes a picture card over each bowl.
    // Upright, the pots move to the top (clear of Home) and the cards come under them, a little inward of the bowls.
    // Upright, the cards grow (a phone has the height) and the whole stack, about 730 tall, is centred above the guide.
    const up = !!v.upright,
      top = up ? Math.max(0, Math.min(500, (v.h - 730) / 2, v.h - PET_CORNER - 730)) : oy,
      card = up ? { w: 330, h: 200 } : { w: 220, h: 140 },
      bowlW = 230,
      bowlH = 160,
      apart = 65 + GAP + bowlW / 2,
      bowlY = up ? top + 180 + card.h + 40 : oy + 360;
    const pots = row([130, 130, 130], up ? top + 20 : oy + 190);
    const bowls = [-1, 1].map((d) => ({ x: cx + d * apart - bowlW / 2, y: bowlY, w: bowlW, h: bowlH }));
    const pictures = up
      ? [-1, 1].map((d) => ({ x: d < 0 ? cx - 15 - card.w : cx + 15, y: top + 180, ...card }))
      : bowls.map((b) => ({ x: b.x + b.w / 2 - card.w / 2, y: oy + 20, ...card }));
    const spoon = { x: cx - 65, y: bowlY + 15, w: 130, h: 130 };
    const undo = { x: cx - 55, y: spoon.y + spoon.h + 30, w: 110, h: 110 };
    const serves = bowls.map((b, i) => ({
      x: i === 0 ? b.x + b.w - 120 : b.x,
      y: b.y + b.h + 30,
      w: 120,
      h: 120,
    }));
    // The replay strips sit where nothing is needed any more: the pots row sideways, the cards' row upright.
    const band = up ? pictures[0] : pots[0],
      half = Math.min(400, v.w / 2 - 34);
    const replay = [-1, 1].map((d) => ({
      x: d < 0 ? cx - 10 - half : cx + 10,
      y: band.y + band.h / 2 - STRIP_STEP / 2,
      w: half,
      h: STRIP_STEP,
    }));
    L = {
      card: null,
      bubbles: [],
      pots,
      toppers: [],
      bowls,
      spoon,
      undo,
      serves,
      friends: bowls.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h * 0.42 + 10 })),
      strip: null,
      pictures,
      replay,
    };
  } else if (v.upright) {
    // Upright: each bowl's request bubble moves from beside the card to over its bowl, and the bowls come down to make room.
    const card = { x: cx - 140, y: oy + 20, w: 280, h: 140 };
    const items = row([130, 130, 110, 110], oy + 190);
    const bowlW = 230,
      bowlH = 160,
      apart = 65 + GAP + bowlW / 2;
    const bowls = [-1, 1].map((d) => ({ x: cx + d * apart - bowlW / 2, y: oy + 480, w: bowlW, h: bowlH }));
    const spoon = { x: cx - 65, y: oy + 495, w: 130, h: 130 };
    const bubbles = bowls.map((b) => ({ x: b.x + b.w / 2 - 55, y: oy + 350, w: 110, h: 110 }));
    const undo = { x: cx - 55, y: spoon.y + spoon.h + 30, w: 110, h: 110 };
    const serves = bowls.map((b, i) => ({
      x: i === 0 ? b.x + b.w - 120 : b.x,
      y: b.y + b.h + 30,
      w: 120,
      h: 120,
    }));
    L = {
      card,
      bubbles,
      pots: items.slice(0, 2),
      toppers: items.slice(2),
      bowls,
      spoon,
      undo,
      serves,
      friends: bowls.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h * 0.42 + 10 })),
      strip: null,
      pictures: [],
      replay: [],
    };
  } else if (lv < 3 || mend) {
    const bowl = { x: cx - 150, y: oy + 400, w: 300, h: 200 };
    const o = oneBowl(bowl);
    const undo = lv >= 2 ? { x: bowl.x - GAP - 110, y: bowl.y, w: 110, h: 110 } : null;
    const spoon = { x: bowl.x + bowl.w + GAP, y: bowl.y, w: 140, h: 140 };
    const serve = { x: spoon.x + spoon.w + GAP - 10, y: bowl.y + 10, w: 130, h: 130 };
    L = {
      card: o.card,
      bubbles: [],
      pots: o.items.slice(0, 2),
      toppers: o.items.slice(2),
      bowls: [bowl],
      spoon,
      undo,
      serves: [serve],
      friends: o.friends,
      strip: o.strip,
      pictures: [],
      replay: [],
    };
  } else {
    const card = { x: cx - 140, y: oy + 20, w: 280, h: 140 };
    const items = row([130, 130, 110, 110], oy + 190);
    const spoon = { x: cx - 65, y: oy + 375, w: 130, h: 130 };
    const bowlW = 230,
      bowlH = 160,
      apart = 65 + GAP + bowlW / 2;
    const bowls = [-1, 1].map((d) => ({ x: cx + d * apart - bowlW / 2, y: oy + 360, w: bowlW, h: bowlH }));
    const bubbles = bowls.map((_, i) => ({
      x: i === 0 ? card.x - GAP - 110 : card.x + card.w + GAP,
      y: oy + 40,
      w: 110,
      h: 110,
    }));
    const undo = { x: cx - 55, y: spoon.y + spoon.h + 30, w: 110, h: 110 };
    // Each Serve sits under its bowl's inner half, clear of the guide's corner.
    const serves = bowls.map((b, i) => ({
      x: i === 0 ? b.x + b.w - 120 : b.x,
      y: b.y + b.h + 30,
      w: 120,
      h: 120,
    }));
    L = {
      card,
      bubbles,
      pots: items.slice(0, 2),
      toppers: items.slice(2),
      bowls,
      spoon,
      undo,
      serves,
      friends: bowls.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h * 0.42 + 10 })),
      strip: null,
      pictures: [],
      replay: [],
    };
  }
  for (const b of targets(L)) {
    const inside = b.x >= 0 && b.y >= 0 && b.x + b.w <= v.w && b.y + b.h <= v.h;
    const clearHome = b.x >= HOME_BOX.x + HOME_BOX.w || b.y >= HOME_BOX.y + HOME_BOX.h;
    const clearPet = b.x >= PET_CORNER || b.y + b.h <= v.h - PET_CORNER;
    if (!inside || !clearHome || !clearPet) return null;
  }
  for (const r of L.replay) if (r.x < 0 || r.x + r.w > v.w || stripFits(r) < 4) return null;
  // The strip is pictures, not a target, but it stays in view and off every target.
  const st = L.strip;
  if (st) {
    if (st.x < 0 || st.x + st.w > v.w || stripFits(st) < 5) return null;
    const off = (b: Box) =>
      st.x >= b.x + b.w || b.x >= st.x + st.w || st.y >= b.y + b.h || b.y >= st.y + st.h;
    if (!targets(L).every(off)) return null;
  }
  return L;
}

/** Every touch target in a layout. */
export function targets(L: WorkshopLayout): Box[] {
  return [
    ...(L.card ? [L.card] : []),
    ...L.bubbles,
    ...L.pictures,
    ...L.pots,
    ...L.toppers,
    ...L.bowls,
    L.spoon,
    ...(L.undo ? [L.undo] : []),
    ...L.serves,
  ];
}

/** Grows a box by `m` each way. */
export const grow = (b: Box, m: number): Box => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
export const within = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** The bowl a drop at (x, y) lands in: the nearest one within reach, or null. */
export function bowlAt(L: WorkshopLayout, x: number, y: number): number | null {
  let best: number | null = null,
    bd = Infinity;
  L.bowls.forEach((b, i) => {
    if (!within(grow(b, 50), x, y)) return;
    const c = centre(b),
      d = Math.hypot(c.x - x, c.y - y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
