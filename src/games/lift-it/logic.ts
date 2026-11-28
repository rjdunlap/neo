import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/*
 * Lift It's rules: an ideal pulley stated as a toy. Ropes and wheels weigh nothing and nothing rubs; the pull a crate needs
 * is its weight over the strands that hold it, and the rope comes that many times as far. See docs/definitions/lift-it.md.
 */

export type Rig = 'direct' | 'fixed' | 'movable' | 'both' | 'three';
export const RIGS: readonly Rig[] = ['direct', 'fixed', 'movable', 'both'];
export type HookId = 'branch' | 'crate';
export interface Hooks {
  branch: boolean;
  crate: boolean;
}

export type Friend = 'bunny' | 'duck' | 'mouse' | 'bear' | 'frog' | 'cat' | 'dog' | 'pig';
export const FRIENDS: readonly Friend[] = ['bunny', 'duck', 'mouse', 'bear', 'frog', 'cat', 'dog', 'pig'];

/** What the friend is waiting for. The picture agrees with the stones: light things on 1–2 stones, heavy things on 3–6. */
export type Parcel = 'apples' | 'kite' | 'cake' | 'pumpkin' | 'books' | 'teapot';
export const LIGHT: readonly Parcel[] = ['apples', 'kite', 'cake'];
export const HEAVY: readonly Parcel[] = ['pumpkin', 'books', 'teapot'];
export const PARCELS: readonly Parcel[] = [...LIGHT, ...HEAVY];
export const parcelsFor = (w: number): readonly Parcel[] => (w <= 2 ? LIGHT : HEAVY);

/** The round's look; the rules never change with it. `meadow` is the game's first look. */
export type Look = 'meadow' | 'spring' | 'autumn' | 'evening';
export const LOOKS: readonly Look[] = ['meadow', 'spring', 'autumn', 'evening'];

/** Who a request at levels 5–6 names to do the pulling. */
export type Ask = 'ground' | 'ledge';

/** Drag units per knot of rope. */
export const KNOT = 120;

export function rigOf(hooks: Hooks, tiedToCrate = false): Rig {
  if (hooks.branch && hooks.crate) return tiedToCrate ? 'three' : 'both';
  if (hooks.crate) return 'movable';
  if (hooks.branch) return 'fixed';
  return 'direct';
}

export function hooksOf(rig: Rig): Hooks {
  const both = rig === 'both' || rig === 'three';
  return { branch: rig === 'fixed' || both, crate: rig === 'movable' || both };
}

export function wheels(rig: Rig): number {
  const h = hooksOf(rig);
  return Number(h.branch) + Number(h.crate);
}

/** Strands holding the crate; tying the end to the crate adds a third. */
export function ratio(rig: Rig): 1 | 2 | 3 {
  if (rig === 'three') return 3;
  return rig === 'movable' || rig === 'both' ? 2 : 1;
}

/** Which way the hand moves: up on the crate or at the ledge, down at the ground. */
export function pullDirection(rig: Rig): 'up' | 'down' {
  return rig === 'direct' || pullersAt(rig) === 'ledge' ? 'up' : 'down';
}

/** Where the rope's end is, and so who pulls it. */
export function pullersAt(rig: Rig): Ask {
  return rig === 'movable' || rig === 'three' ? 'ledge' : 'ground';
}

export interface Line {
  /** Weight in stones, 1–6. */
  w: number;
  /** Ledge height in rungs, 1–3. */
  h: number;
  /** Friends on the ground and on the ledge (beside the one waiting). */
  g: number;
  l: number;
  /** The friend waiting on the ledge, and the kind of friend who pulls. */
  waiting: Friend;
  puller: Friend;
  /** Levels 5–6: who the request says pulls. */
  ask?: Ask;
  /** What rides up on the crate; every line a round makes has one (see `parcelOf`). */
  parcel?: Parcel;
}

/** The line's parcel, or the first of its weight group when none was set. */
export const parcelOf = (line: Line): Parcel => line.parcel ?? parcelsFor(line.w)[0];

export function paws(rig: Rig, line: Line): number {
  return Math.ceil(line.w / ratio(rig));
}

export function pullers(rig: Rig, line: Line): number {
  return pullersAt(rig) === 'ledge' ? line.l : line.g;
}

export function works(rig: Rig, line: Line): boolean {
  return pullers(rig, line) >= paws(rig, line);
}

/** Knots of rope that pass the hand for the whole haul. */
export function travel(rig: Rig, line: Line): number {
  return line.h * ratio(rig);
}

export function workingRigs(line: Line, among: readonly Rig[] = RIGS): Rig[] {
  return among.filter((r) => works(r, line));
}

/** Does a rig end at the friends a request names (always true without a request)? */
export function endsRight(rig: Rig, line: Line): boolean {
  if (!line.ask) return true;
  return pullersAt(rig) === line.ask && rig !== 'direct';
}

/**
 * The rig the hint shows and the bot builds: a working rig among `among` that ends at the asked pullers, with the fewest
 * wheels; pushing by hand only when nothing else works, and ties go to the branch wheel.
 */
export function bestRig(line: Line, among: readonly Rig[] = RIGS): Rig | null {
  const ok = among.filter((r) => works(r, line) && endsRight(r, line));
  const order: Rig[] = ['fixed', 'movable', 'both', 'three', 'direct'];
  ok.sort(
    (a, b) =>
      (a === 'direct' ? 9 : wheels(a)) - (b === 'direct' ? 9 : wheels(b)) ||
      order.indexOf(a) - order.indexOf(b),
  );
  return ok[0] ?? null;
}

/* Hauling ----------------------------------------------------------------------------------------- */

export interface Haul {
  /** Rungs the crate has risen, 0 to h. */
  rung: number;
  /** Knots of rope pulled so far. */
  knots: number;
}

/**
 * A pull of `along` drag units in the rig's pull direction (negative is the wrong way). A working rig raises the crate
 * `along / KNOT / ratio` rungs, never past the ledge and never down; anything else changes nothing.
 */
export function applyPull(haul: Haul, rig: Rig, line: Line, along: number): Haul {
  if (along <= 0 || !works(rig, line) || haul.rung >= line.h) return haul;
  const rung = Math.min(line.h, haul.rung + along / KNOT / ratio(rig));
  return { rung, knots: rung * ratio(rig) };
}

/* Plans ------------------------------------------------------------------------------------------- */

export interface Plan {
  id: number;
  name: string;
  /** Hooks a wheel can hang on, and wheels in the tray. */
  hooks: readonly HookId[];
  tray: number;
  /** Level 1: the rig is built and stays. */
  prebuilt?: Rig;
  /** Knots tick past a counter (levels 4–6). */
  counter: boolean;
  /** Questions before the haul: a free knots guess (4), a paws card (9), or paws and knots cards (6). */
  ask: 'none' | 'knots' | 'paws' | 'numbers';
  /** Levels 5–6: a request names the pullers, and misses count. */
  request: boolean;
  /** Both wheels let her move the standing end from the branch to the crate. */
  movableKnot?: true;
  lines: number;
}

export const PLANS: readonly Plan[] = [
  {
    id: 1,
    name: 'Pull!',
    hooks: [],
    tray: 0,
    prebuilt: 'fixed',
    counter: false,
    ask: 'none',
    request: false,
    lines: 3,
  },
  {
    // The toddler entry: level 1's tree with a one-rung ledge, so a single stroke lands the parcel.
    id: 10,
    name: 'One big pull',
    hooks: [],
    tray: 0,
    prebuilt: 'fixed',
    counter: false,
    ask: 'none',
    request: false,
    lines: 3,
  },
  {
    id: 2,
    name: 'Push or pull',
    hooks: ['branch'],
    tray: 1,
    counter: false,
    ask: 'none',
    request: false,
    lines: 3,
  },
  {
    id: 3,
    name: 'Too heavy',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: false,
    ask: 'none',
    request: false,
    lines: 3,
  },
  {
    id: 4,
    name: 'Twice the rope',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: true,
    ask: 'knots',
    request: false,
    lines: 3,
  },
  {
    // Placed between 4 and 5 in the school order: level 4's lines (even weights only), and a paws card before every haul.
    id: 9,
    name: 'How many paws?',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: false,
    ask: 'paws',
    request: false,
    lines: 3,
  },
  {
    id: 5,
    name: 'Who pulls?',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: false,
    ask: 'none',
    request: true,
    lines: 3,
  },
  {
    id: 6,
    name: 'By the numbers',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: true,
    ask: 'numbers',
    request: true,
    lines: 3,
  },
  {
    id: 7,
    name: 'Three ropes',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: true,
    ask: 'none',
    request: false,
    movableKnot: true,
    lines: 3,
  },
  {
    id: 8,
    name: 'Three ropes by the numbers',
    hooks: ['branch', 'crate'],
    tray: 2,
    counter: true,
    ask: 'numbers',
    request: true,
    movableKnot: true,
    lines: 3,
  },
];

/**
 * The pet's lesson (docs/definitions/pet-lessons.md) opens level 3, where a crate is first too heavy for the friends there:
 * a wheel hung on the crate makes two ropes hold it, so each pull needs half the paws (and twice the rope goes by). Two
 * one-rung parcels with the branch wheel already up and only ground friends: `watch` (2 stones, 1 friend; the pet hangs
 * the crate wheel) and `together` (4 stones, 2 friends; she hangs it). With one rope neither can lift; with both wheels
 * each can.
 */
export const LIFT_LESSONS = [3] as const;
export const LIFT_LESSON = {
  watch: { w: 2, h: 1, g: 1, l: 0, waiting: 'bunny', puller: 'duck', parcel: 'kite' },
  together: { w: 4, h: 1, g: 2, l: 0, waiting: 'frog', puller: 'bear', parcel: 'books' },
} as const satisfies Record<'watch' | 'together', Line>;

export const LEVELS: BandLevels = {
  // Level 10 is the toddler entry: easy, with a high ID so saves and pins keep their numbers (`entryLevels`).
  toddler: { min: 10, max: 10 },
  preschool: { min: 1, max: 2 },
  prek: { min: 2, max: 4 },
  school: { min: 3, max: 9, order: [3, 4, 9, 5, 6, 7, 8] },
};

/** Levels where the pet's paw can pull a stroke with her and a tug is never a miss to glow about (1, 2 and the toddler's 10). */
export const strokeLevel = (plan: Plan) => plan.id <= 2 || plan.id === 10;

export function planFor(level: number): Plan {
  return PLANS.find((p) => p.id === level) ?? PLANS[0];
}

/** Whether a tug can be a miss. Level 9 counts only its cards. */
export const countsMisses = (plan: Plan) => plan.request || plan.movableKnot === true;

/** The rigs she can make at a plan: the prebuilt one, or what its hooks allow; no hands-only push once a request names a rope. */
export function rigsFor(plan: Plan): Rig[] {
  if (plan.prebuilt) return [plan.prebuilt];
  const all = RIGS.filter((r) => {
    const h = hooksOf(r);
    return (!h.branch || plan.hooks.includes('branch')) && (!h.crate || plan.hooks.includes('crate'));
  });
  if (plan.movableKnot && all.includes('both')) all.push('three');
  return plan.request ? all.filter((r) => r !== 'direct') : all;
}

/** Does one line meet its plan's filter (the definition's table)? */
export function lineFits(plan: Plan, line: Line): boolean {
  const { w, h, g, l } = line;
  if (line.waiting === line.puller) return false;
  if (w < 1 || w > 6 || h < 1 || h > 3 || g < 0 || g > 3 || l < 0 || l > 2) return false;
  if (!!line.ask !== plan.request) return false;
  if (line.parcel && !parcelsFor(w).includes(line.parcel)) return false;
  const among = rigsFor(plan);
  if (!bestRig(line, among)) return false;
  switch (plan.id) {
    case 1:
      return w === 1 && g === 1 && h >= 2 && l === 0 && works('fixed', line);
    case 10:
      // One stroke of one knot always suffices: a one-rung ledge, one stone, one friend, nothing else on offer.
      return w === 1 && g === 1 && h === 1 && l === 0 && works('fixed', line) && travel('fixed', line) === 1;
    case 2:
      return (
        w <= 2 &&
        g === w &&
        h === 2 &&
        l === 0 &&
        works('direct', line) &&
        works('fixed', line) &&
        paws('direct', line) === paws('fixed', line)
      );
    case 3:
      return (
        w >= 3 &&
        w <= 4 &&
        g === 2 &&
        l === 2 &&
        !works('direct', line) &&
        !works('fixed', line) &&
        works('movable', line) &&
        works('both', line) &&
        l >= paws('movable', line)
      );
    case 4:
      return w >= 2 && w <= 4 && h <= 2 && g >= 1;
    case 9:
      // Even weights, so the paws card is exact for every rig on offer.
      return (w === 2 || w === 4) && h <= 2 && g >= 1;
    case 7:
      return w >= 3 && g <= 2;
    case 8:
      return (
        h >= 2 && g <= 2 && among.every((r) => !works(r, line) || !endsRight(r, line) || w % ratio(r) === 0)
      );
    case 5:
    case 6: {
      if (plan.id === 6 && (w < 3 || h < 2)) return false;
      if (line.ask === 'ground' && (works('fixed', line) || !works('both', line))) return false;
      if (line.ask === 'ledge' && (!works('movable', line) || works('both', line))) return false;
      // Level 6's paws card is exact: every rig that answers the request divides the weight evenly.
      if (plan.id === 6 && among.some((r) => works(r, line) && endsRight(r, line) && w % ratio(r) !== 0))
        return false;
      return true;
    }
  }
  return false;
}

/** Does a whole round meet its plan's filter? */
export function roundFits(plan: Plan, lines: readonly Line[]): boolean {
  if (lines.length !== plan.lines || !lines.every((l) => lineFits(plan, l))) return false;
  if (plan.id === 4 || plan.id === 9) {
    // At least one line a one-strand rig can lift, and one only two strands can.
    const among = rigsFor(plan);
    if (!lines.some((l) => workingRigs(l, among).some((r) => ratio(r) === 1))) return false;
    if (!lines.some((l) => !workingRigs(l, among).some((r) => ratio(r) === 1))) return false;
  }
  if (plan.movableKnot) {
    const among = rigsFor(plan);
    // Every round needs a parcel that cannot be delivered without moving the knot.
    if (!lines.some((l) => bestRig(l, among) === 'three')) return false;
  }
  if ((plan.id === 5 || plan.id === 6) && !lines.some((l) => l.ask === 'ground')) return false;
  if (plan.id === 6 && !lines.some((l) => l.w === 6 && l.g === 3)) return false;
  return true;
}

/** Each level's authored first lines, from the definition's first rounds. */
export function authored(plan: Plan): Line[] {
  switch (plan.id) {
    case 1:
      return [{ w: 1, h: 2, g: 1, l: 0, waiting: 'bunny', puller: 'duck', parcel: 'apples' }];
    case 2:
      return [{ w: 2, h: 2, g: 2, l: 0, waiting: 'frog', puller: 'mouse', parcel: 'kite' }];
    case 10:
      return [{ w: 1, h: 1, g: 1, l: 0, waiting: 'bunny', puller: 'duck', parcel: 'apples' }];
    case 3:
      return [{ w: 4, h: 2, g: 2, l: 2, waiting: 'bunny', puller: 'bear', parcel: 'pumpkin' }];
    case 4:
      return [{ w: 4, h: 1, g: 2, l: 2, waiting: 'duck', puller: 'bear', parcel: 'books' }];
    case 9:
      return [{ w: 4, h: 1, g: 2, l: 2, waiting: 'cat', puller: 'pig', parcel: 'teapot' }];
    case 7:
      return [{ w: 6, h: 2, g: 2, l: 2, waiting: 'bunny', puller: 'bear', parcel: 'books' }];
    case 8:
      return [{ w: 6, h: 3, g: 0, l: 2, waiting: 'frog', puller: 'bear', ask: 'ledge', parcel: 'pumpkin' }];
    case 5:
      return [
        { w: 4, h: 2, g: 3, l: 0, waiting: 'bunny', puller: 'mouse', ask: 'ground', parcel: 'teapot' },
        { w: 2, h: 2, g: 0, l: 2, waiting: 'duck', puller: 'frog', ask: 'ledge', parcel: 'cake' },
      ];
    default:
      return [{ w: 6, h: 3, g: 3, l: 0, waiting: 'frog', puller: 'bear', ask: 'ground', parcel: 'pumpkin' }];
  }
}

function seededLine(plan: Plan, rng: Rng, want?: Ask): Line {
  const [waiting, puller] = rng.shuffle([...FRIENDS]);
  const base = { waiting, puller };
  switch (plan.id) {
    case 1:
      return { ...base, w: 1, h: rng.int(2, 3), g: 1, l: 0 };
    case 10:
      return { ...base, w: 1, h: 1, g: 1, l: 0 };
    case 2: {
      const w = rng.int(1, 2);
      return { ...base, w, h: 2, g: w, l: 0 };
    }
    case 3:
      return { ...base, w: rng.int(3, 4), h: rng.int(1, 3), g: 2, l: 2 };
    case 4:
      return { ...base, w: rng.int(2, 4), h: rng.int(1, 2), g: rng.int(1, 3), l: rng.int(0, 2) };
    case 9:
      return { ...base, w: rng.pick([2, 4]), h: rng.int(1, 2), g: rng.int(1, 3), l: rng.int(0, 2) };
    case 7:
      return { ...base, w: rng.int(3, 6), h: rng.int(1, 3), g: rng.int(1, 2), l: rng.int(1, 2) };
    case 8: {
      const ask = want ?? 'ledge';
      const w = ask === 'ground' ? 4 : rng.pick([3, 6]);
      return {
        ...base,
        w,
        h: rng.int(2, 3),
        g: ask === 'ground' ? 2 : rng.int(0, 2),
        l: w === 3 ? 1 : 2,
        ask,
      };
    }
    default: {
      const ask = want ?? (rng.chance(0.5) ? 'ground' : 'ledge');
      const w = plan.id === 6 ? rng.int(3, 6) : rng.int(2, 5);
      const h = plan.id === 6 ? rng.int(2, 3) : rng.int(1, 3);
      return { ...base, w, h, g: rng.int(0, 3), l: rng.int(0, 2), ask };
    }
  }
}

/** The fallback round, used only if every seeded try misses the filter (a test asserts it never happens over 500 seeds). */
export function fallbackRound(plan: Plan): Line[] {
  const first = authored(plan);
  const more: Record<number, Line[]> = {
    10: [
      { w: 1, h: 1, g: 1, l: 0, waiting: 'frog', puller: 'bear' },
      { w: 1, h: 1, g: 1, l: 0, waiting: 'mouse', puller: 'bunny' },
    ],
    1: [
      { w: 1, h: 2, g: 1, l: 0, waiting: 'frog', puller: 'bear' },
      { w: 1, h: 2, g: 1, l: 0, waiting: 'mouse', puller: 'bunny' },
    ],
    2: [
      { w: 2, h: 2, g: 2, l: 0, waiting: 'bear', puller: 'duck' },
      { w: 2, h: 2, g: 2, l: 0, waiting: 'bunny', puller: 'frog' },
    ],
    3: [
      { w: 4, h: 2, g: 2, l: 2, waiting: 'mouse', puller: 'frog' },
      { w: 4, h: 2, g: 2, l: 2, waiting: 'duck', puller: 'bunny' },
    ],
    4: [
      { w: 2, h: 2, g: 2, l: 1, waiting: 'mouse', puller: 'frog' },
      { w: 3, h: 2, g: 3, l: 2, waiting: 'bear', puller: 'bunny' },
    ],
    9: [
      { w: 2, h: 2, g: 2, l: 0, waiting: 'dog', puller: 'duck' },
      { w: 4, h: 2, g: 3, l: 2, waiting: 'mouse', puller: 'bunny' },
    ],
    5: [{ w: 3, h: 3, g: 2, l: 1, waiting: 'frog', puller: 'bear', ask: 'ground' }],
    7: [
      { w: 4, h: 1, g: 2, l: 2, waiting: 'dog', puller: 'duck' },
      { w: 3, h: 3, g: 1, l: 1, waiting: 'mouse', puller: 'bunny' },
    ],
    8: [
      { w: 4, h: 2, g: 2, l: 2, waiting: 'mouse', puller: 'duck', ask: 'ground' },
      { w: 3, h: 3, g: 0, l: 1, waiting: 'bunny', puller: 'frog', ask: 'ledge' },
    ],
    6: [
      { w: 4, h: 2, g: 0, l: 2, waiting: 'mouse', puller: 'duck', ask: 'ledge' },
      { w: 4, h: 3, g: 2, l: 0, waiting: 'bunny', puller: 'frog', ask: 'ground' },
    ],
  };
  return [...first, ...more[plan.id]].slice(0, plan.lines).map((l) => ({ ...l, parcel: parcelOf(l) }));
}

/**
 * A round from the plan, seeded. `first` leads with the level's authored lines (each level's first round of a session).
 * Each line gets up to 50 seeded tries against its filter, the round up to 50 tries against the round's, then the fallback.
 */
export function makeRound(plan: Plan, rng: Rng, first: boolean): { lines: Line[]; fellBack: boolean } {
  for (let attempt = 0; attempt < 50; attempt++) {
    const lines: Line[] = first ? authored(plan).slice(0, plan.lines) : [];
    // Request levels: one ground line at least, then a mix.
    const wants: (Ask | undefined)[] = plan.request
      ? rng.shuffle<Ask>(['ground', 'ledge', rng.chance(0.5) ? 'ground' : 'ledge'])
      : [];
    for (let i = lines.length; i < plan.lines; i++) {
      let line: Line | null = null;
      for (let t = 0; t < 50 && !line; t++) {
        const want = wants[i];
        const c = seededLine(plan, rng, want);
        if (plan.id === 6 && i === plan.lines - 1 && !lines.some((l) => l.w === 6 && l.g === 3))
          Object.assign(c, { w: 6, g: 3, ask: 'ground' });
        if (
          plan.movableKnot &&
          i === plan.lines - 1 &&
          !lines.some((l) => bestRig(l, rigsFor(plan)) === 'three')
        )
          Object.assign(c, { w: 6, l: 2, ...(plan.request ? { ask: 'ledge' } : {}) });
        if (lineFits(plan, c)) line = { ...c, parcel: rng.pick(parcelsFor(c.w)) };
      }
      if (!line) break;
      lines.push(line);
    }
    if (roundFits(plan, lines)) return { lines, fellBack: false };
  }
  return { lines: fallbackRound(plan), fellBack: true };
}

/* Number cards (levels 4, 6 and 9) --------------------------------------------------------------------- */

/** The knots cards: one, two and three times the height, so the two ratios always give different right cards. */
export function knotsCards(line: Line): number[] {
  return [line.h, 2 * line.h, 3 * line.h];
}

/** Level 4's guess: the travel of a one-strand and a two-strand rig. */
export function guessCards(line: Line): number[] {
  return [line.h, 2 * line.h];
}

/** The paws cards for a rig: the right count and two others (the crate's whole weight, half, one fewer, one more). */
export function pawsCards(rig: Rig, line: Line): number[] {
  const a = paws(rig, line);
  const out = [a];
  for (const c of [line.w, line.w / 2, a - 1, a + 1, a + 2]) {
    if (out.length >= 3) break;
    if (Number.isInteger(c) && c >= 1 && !out.includes(c)) out.push(c);
  }
  return out.sort((x, y) => x - y);
}

/* Layout ------------------------------------------------------------------------------------------- */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}

export const petCorner = (v: View): Rect => ({ x: 0, y: v.h - 205, w: 200, h: 205 });
export const shellButtons = (v: View): Rect[] => [
  { x: 0, y: 0, w: 130, h: 130 },
  { x: v.w - 130, y: 0, w: 130, h: 130 },
];

export const CRATE_W = 150;
export const CRATE_H = 110;
export const WHEEL_R = 50;
/** Hit radii: hooks 120 across, the handle 130, tray wheels 120. Cards are 120 square. */
export const HOOK_HIT = 60;
export const HANDLE_HIT = 65;
export const TIE_HIT = 50;
export const TRAY_HIT = 60;
export const CARD = 120;
/** A friend's box around its feet, at the drawn scale. */
export const FRIEND_HALF = 38;
export const FRIEND_UP = 100;
export const BRANCH_Y = 40;

export interface LiftLayout {
  movableKnot: boolean;
  groundY: number;
  rung: number;
  /** The crate's centre line. */
  cx: number;
  trunkX: number;
  /** The ring the standing end ties to, and the branch wheel's centre. */
  ring: Pt;
  branchHook: Pt;
  groundHandle: Pt;
  tray: Pt[];
  /** The ground friends' feet. */
  ground: Pt[];
}

export function liftLayout(v: View, movableKnot = false): LiftLayout {
  const groundY = v.h - 128;
  // Held upright the view is far taller than wide, so the rungs stretch (up to 330) to use it rather than leave the crate's
  // travel in the bottom third; the knot-moving level sits 53 left so its waiting friend stays inside the 768-wide view.
  // Its top rung's handle (170 above the ledge) stays under the top-right button, so the stretch stops short of it.
  const rung = Math.min(
    v.upright ? 330 : 170,
    (groundY - (BRANCH_Y + 150 + CRATE_H)) / 3,
    v.upright ? (groundY - 365) / 3 : Infinity,
  );
  const cx = v.upright && movableKnot ? 300 : Math.max(290, Math.round(v.w * (movableKnot ? 0.46 : 0.4)));
  return {
    movableKnot,
    groundY,
    rung,
    cx,
    trunkX: v.w - 70,
    ring: { x: cx - WHEEL_R, y: BRANCH_Y + 14 },
    branchHook: { x: cx + (movableKnot ? -2 : 2) * WHEEL_R, y: BRANCH_Y + 60 },
    groundHandle: { x: cx + (movableKnot ? -3 : 3) * WHEEL_R, y: groundY - 190 },
    tray: [
      { x: v.w - 200, y: v.h - 64 },
      { x: v.w - 70, y: v.h - 64 },
    ],
    // The knot-moving level's ground friends stand left of the crate sideways, where the guide would cover them upright.
    ground: [0, 1, 2].map((i) => ({
      x: cx + (movableKnot ? (v.upright ? 170 : -225) : 230) + i * 80,
      y: groundY,
    })),
  };
}

/** The ledge's top for a height. */
export const ledgeY = (L: LiftLayout, h: number) => L.groundY - h * L.rung;
/** The crate's bottom when it has risen `rung` rungs. */
export const crateBottom = (L: LiftLayout, rung: number) => L.groundY - rung * L.rung;
/** The crate wheel's centre (and its hook) when the crate has risen `rung` rungs. */
export const crateHook = (L: LiftLayout, rung: number): Pt => ({
  x: L.cx,
  y: crateBottom(L, rung) - CRATE_H - WHEEL_R,
});
/** The crate's tie ring sits down the left edge, clear of the wheel above it. */
export const crateRing = (L: LiftLayout, rung: number): Pt => ({
  x: L.cx - CRATE_W / 2,
  y: crateBottom(L, rung) - CRATE_H + 40,
});

/** The ledge handle and the two ledge pullers below it; the waiting friend at the ledge's lip. */
export function ledgeSpots(
  L: LiftLayout,
  v: View,
  h: number,
): { handle: Pt; pullers: Pt[]; waiting: Pt; from: number } {
  const y = ledgeY(L, h);
  if (L.movableKnot) {
    // Keep the rising end close to the wheel and the friends to its right, clear of the strand.
    const hx = L.cx + 180;
    return {
      handle: { x: hx, y: y - 170 },
      pullers: [
        { x: hx + 60, y },
        { x: hx + 140, y },
      ],
      waiting: { x: hx + 225, y },
      from: L.cx + 100,
    };
  }
  const hx = Math.min(L.cx + 400, v.w - 110);
  return {
    handle: { x: hx, y: y - 170 },
    pullers: [
      { x: hx - 40, y },
      { x: hx + 40, y },
    ],
    waiting: { x: L.cx + 240, y },
    from: L.cx + 200,
  };
}

/** Where the handle sits for a rig before a stroke (the crate's middle for a push). */
export function handleAt(L: LiftLayout, v: View, rig: Rig, line: Line, rung: number): Pt {
  if (rig === 'direct') return { x: L.cx, y: crateBottom(L, rung) - CRATE_H / 2 };
  if (pullersAt(rig) === 'ledge') return ledgeSpots(L, v, line.h).handle;
  return L.groundHandle;
}

/** The card row, centred in the open sky left of the tree. */
export function cardSpots(v: View, n: number): Pt[] {
  const gap = 30;
  const x0 = v.w / 2 - ((n - 1) * (CARD + gap)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (CARD + gap), y: Math.round(v.h * 0.42) }));
}

/** The replay button (from level 3): in the open sky left of the crate, below the top-left shell button and above the pet. */
export const REPLAY_HIT = 60;
export const replaySpot = (v: View): Pt => ({ x: 75, y: Math.min(440, v.h - 205 - REPLAY_HIT - 20) });
/** The knot counter's box, centred where the game draws it. */
export const counterBox = (L: LiftLayout, upright = false): Rect => ({
  x: Math.max(150, L.cx - 220) - 70,
  // Upright, below the Home and help column (it reaches 210).
  y: BRANCH_Y + (upright ? 190 : 150),
  w: 140,
  h: 100,
});

/** A paw print's box half-size. */
export const PAW_HALF = 14;

/**
 * Where the paw prints sit beside the handle at `H`: right of it, else left, else below its arrow, whichever first stays in
 * the view and clear of everything in `avoid` (the friends and the wheels), so the prints never cover a face.
 */
export function pawSpots(v: View, H: Pt, n: number, avoid: readonly Rect[]): Pt[] {
  const sides: ((i: number) => Pt)[] = [
    (i) => ({ x: H.x + 70 + (i % 3) * 26, y: H.y - 16 + Math.floor(i / 3) * 26 }),
    (i) => ({ x: H.x - 70 - (i % 3) * 26, y: H.y - 16 + Math.floor(i / 3) * 26 }),
    (i) => ({ x: H.x + ((i % 3) - 1) * 26, y: H.y + 92 + Math.floor(i / 3) * 26 }),
  ];
  const fits = (p: Pt) => {
    const r = circleBox(p, PAW_HALF);
    return (
      r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w && r.y + r.h <= v.h && avoid.every((a) => !rectsOverlap(r, a))
    );
  };
  for (const at of sides) {
    const pts = Array.from({ length: n }, (_, i) => at(i));
    if (pts.every(fits)) return pts;
  }
  return Array.from({ length: n }, (_, i) => sides[0](i));
}

export const rectsOverlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const circleBox = (p: Pt, r: number): Rect => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r });
export const friendBox = (p: Pt): Rect => ({
  x: p.x - FRIEND_HALF,
  y: p.y - FRIEND_UP,
  w: FRIEND_HALF * 2,
  h: FRIEND_UP + 4,
});
