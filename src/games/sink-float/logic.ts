import type { swatch } from '../../art/palette';
import type { LineId } from '../../content/voice-script';
import type { Rng } from '../../engine/random';
import { spread } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Things to drop in the water. `obvious` ones behave the way a toddler expects; the others
 * (a floating apple, a big floating log, a sinking coin) are the surprises for older children.
 * Only things whose behaviour in plain tap water is never in doubt: no crayons, buttons, soaking sponges, open cups
 * or fruit that varies.
 */
export const THINGS = {
  duck: { floats: true, obvious: true },
  boat: { floats: true, obvious: true },
  ball: { floats: true, obvious: true },
  feather: { floats: true, obvious: true },
  leaf: { floats: true, obvious: false },
  apple: { floats: true, obvious: false },
  log: { floats: true, obvious: false },
  ice: { floats: true, obvious: false },
  rock: { floats: false, obvious: true },
  key: { floats: false, obvious: true },
  marble: { floats: false, obvious: true },
  coin: { floats: false, obvious: false },
  spoon: { floats: false, obvious: false },
  paperclip: { floats: false, obvious: false },
} as const;
export type Thing = keyof typeof THINGS;
export const ALL_THINGS = Object.keys(THINGS) as Thing[];
export const floats = (t: Thing) => THINGS[t].floats;

/** What the voice and the journal call a thing, where its key is not already the word. */
const WORDS: Partial<Record<Thing, string>> = { ice: 'ice cube', paperclip: 'paper clip' };
export const thingWord = (t: Thing) => WORDS[t] ?? t;

/** The basket or button that is right for a thing (the how-to card's ghost finger sorts and guesses with it). */
export const rightBasket = (t: Thing): 'float' | 'sink' => (floats(t) ? 'float' : 'sink');

export type SinkMode =
  'hold' | 'drop' | 'say' | 'guess' | 'sort' | 'shape' | 'pair' | 'salt' | 'raft' | 'boat' | 'magnet';

export interface SinkPlan {
  mode: SinkMode;
  /** Things in the round, experiments in shape mode, pairs in pair mode, or part 2's questions in salt mode. */
  count: number;
  /** Include the surprising things. */
  surprises: boolean;
  name: string;
}

/**
 * The plans by level ID. Level 9 sits between 5 and 6 (pre-K) and between 6 and 7 (school), and Garden Raft (8) between 7
 * and 11 (Build a Boat) then 10, through the bands' `order` in `SINK_LEVELS`.
 */
export const SINK_PLANS: Record<number, SinkPlan> = {
  1: { mode: 'drop', count: 5, surprises: false, name: 'Tap things to drop them in the water and watch' },
  2: { mode: 'say', count: 5, surprises: false, name: 'Drop things in and hear whether they float or sink' },
  3: {
    mode: 'guess',
    count: 5,
    surprises: false,
    name: 'Guess float or sink, then test it (guesses are never wrong answers)',
  },
  4: { mode: 'sort', count: 5, surprises: false, name: 'Sort familiar things into float and sink baskets' },
  5: {
    mode: 'sort',
    count: 6,
    surprises: true,
    name: 'Sort things including surprises, like a floating apple',
  },
  6: { mode: 'guess', count: 6, surprises: true, name: 'Guess and test surprising things' },
  7: { mode: 'shape', count: 2, surprises: false, name: 'Make the clay float: change its shape and test it' },
  8: {
    mode: 'raft',
    count: 3,
    surprises: false,
    name: 'Garden Raft: put floats under the pots so the raft crosses the pond',
  },
  9: {
    mode: 'pair',
    count: 3,
    surprises: false,
    name: 'Big and small: watch the big one, guess the small one of the same stuff, then test it',
  },
  10: {
    mode: 'salt',
    count: 4,
    surprises: false,
    name: 'Salty or fresh: compare two tanks, then test to find the salty one',
  },
  11: {
    mode: 'boat',
    count: 3,
    surprises: false,
    name: 'How much can it carry? Load the boats and pick one for the pile',
  },
  12: {
    mode: 'hold',
    count: 5,
    surprises: false,
    name: 'One big thing over the water: touch anywhere to drop it in',
  },
  13: {
    mode: 'magnet',
    count: 3,
    surprises: false,
    name: 'Magnet fishing: guess whether the magnet picks it up, then try it',
  },
};

/**
 * The lap entry level: one big thing held over the water at a time, and a touch anywhere drops it. A stable ID above the
 * ladder that the lap band plays first (`order`), so no saved level is renumbered.
 */
export const HOLD_LEVEL = 12;
export const SINK_IDS = Object.keys(SINK_PLANS).map(Number);

export const SINK_LEVELS: BandLevels = {
  lap: { min: 1, max: HOLD_LEVEL, order: [HOLD_LEVEL, 1, 2] },
  toddler: { min: 2, max: 4 },
  preschool: { min: 3, max: 5 },
  prek: { min: 4, max: 13, order: [4, 5, 9, 6, 13] },
  school: { min: 5, max: 13, order: [5, 6, 9, 13, 7, 8, 11, 10] },
};

/** A built level's plan; an unbuilt ID or one above the top falls to the nearest built ID below it. */
export const sinkPlan = (level: number): SinkPlan => {
  const below = SINK_IDS.filter((id) => id <= level);
  return SINK_PLANS[below.length ? below[below.length - 1] : SINK_IDS[0]];
};

/**
 * The pet's lessons (docs/definitions/pet-lessons.md). Level 3 is where she first guesses before a test, and level 9 is where
 * size first stops deciding it; each lesson opens the level with the pet predicting, trying and saying what happened.
 * - Level 3 (toddler `show`, preschool `guided`): `show` drops one floater and one sinker; `watch` is the pet's own guess
 *   with its reason, and `together` the thing she guesses with the pet.
 * - Level 9 (pre-K `guided`, school `explain`): two pairs of one stuff at two sizes, kept apart from the round's `PAIRS`
 *   so the lesson never spoils one of her own guesses.
 */
export const SINK_LESSONS = [3, 9] as const;
export const GUESS_LESSON = {
  show: ['duck', 'rock'],
  watch: { thing: 'rock', line: 'sinklesson.why-rock' },
  together: { thing: 'ball', line: 'sinklesson.why-ball' },
} as const satisfies {
  show: readonly [Thing, Thing];
  watch: { thing: Thing; line: LineId };
  together: { thing: Thing; line: LineId };
};
export interface LessonPair {
  thing: Thing;
  /** The big and the little one's scales. */
  big: number;
  small: number;
  /** The stuff's rule, said after the little one is tested. */
  line: LineId;
}
export const PAIR_LESSON = {
  watch: { thing: 'key', big: 1.5, small: 0.7, line: 'sinklesson.pair-metal' },
  together: { thing: 'apple', big: 1.5, small: 0.7, line: 'sinklesson.pair-apple' },
} as const satisfies Record<'watch' | 'together', LessonPair>;

/**
 * Big and small (level 9): two things of one stuff at two sizes. The big one is shown going in; she guesses the small one.
 * Size never changes it. The small members are kept out of `THINGS` so the seeded pools of levels 1 to 6 and the journal
 * stay as they were. `size` is the scale each is drawn at.
 */
export const PAIRS = {
  wood: {
    floats: true,
    big: { thing: 'log', word: 'log', size: 1.3 },
    small: { art: 'twig', word: 'twig', size: 0.75 },
    line: 'sink.pair-wood',
  },
  stone: {
    floats: false,
    big: { thing: 'rock', word: 'rock', size: 1.3 },
    small: { art: 'pebble', word: 'pebble', size: 0.75 },
    line: 'sink.pair-stone',
  },
  ball: {
    floats: true,
    big: { thing: 'ball', word: 'ball', size: 1.4 },
    small: { art: 'little-ball', word: 'ball', size: 0.6 },
    line: 'sink.pair-ball',
  },
} as const satisfies Record<
  string,
  {
    floats: boolean;
    big: { thing: Thing; word: string; size: number };
    small: { art: string; word: string; size: number };
    line: LineId;
  }
>;
export type PairKind = keyof typeof PAIRS;
export type SmallArt = (typeof PAIRS)[PairKind]['small']['art'];
export const ALL_PAIRS = Object.keys(PAIRS) as PairKind[];

/** The round's pairs: distinct, in a seeded order. */
export const pairsFor = (plan: SinkPlan, rng: Rng): PairKind[] =>
  rng.shuffle([...ALL_PAIRS]).slice(0, Math.min(plan.count, ALL_PAIRS.length));

/** The things for a round: always some floaters and some sinkers, surprises included when asked for. */
export function thingsFor(plan: SinkPlan, rng: Rng): Thing[] {
  const pool = ALL_THINGS.filter((t) => plan.surprises || THINGS[t].obvious);
  for (;;) {
    const pick = rng.shuffle([...pool]).slice(0, Math.min(plan.count, pool.length));
    const f = pick.filter(floats).length;
    const surprising = pick.some((t) => !THINGS[t].obvious);
    if (f > 0 && f < pick.length && (!plan.surprises || surprising)) return pick;
  }
}

/**
 * Make it float (level 7): the same lump of clay pressed into a new shape. A hollow boat pushes away lots of water while
 * weighing the same, so the water holds it up; a flat pancake is still solid clay, and a boat with a hole lets the water in.
 * Clay is kept out of `THINGS` so the seeded pools of levels 1 to 6 and the journal stay as they were.
 */
export const CLAY_SHAPES = {
  flat: { floats: false, line: 'sink.clay-flat' },
  boat: { floats: true, line: 'sink.clay-boat' },
  leaky: { floats: false, line: 'sink.clay-leaky' },
} as const satisfies Record<string, { floats: boolean; line: LineId }>;
export type ClayShape = keyof typeof CLAY_SHAPES;
export const ALL_SHAPES = Object.keys(CLAY_SHAPES) as ClayShape[];

/** Clay colors from the palette; the two experiments of a round never share one. */
export const CLAY_COLORS = [
  'orange',
  'purple',
  'pink',
  'green',
  'red',
] as const satisfies readonly (keyof typeof swatch)[];
export type ClayColor = (typeof CLAY_COLORS)[number];

export interface ClayExperiment {
  /** The three shape tiles, left to right. */
  order: ClayShape[];
  color: ClayColor;
}

/** The round's experiments: every shape on offer each time, in a seeded order, each in its own clay color. */
export function shapesFor(plan: SinkPlan, rng: Rng): ClayExperiment[] {
  const colors = rng.shuffle([...CLAY_COLORS]);
  return Array.from({ length: plan.count }, (_, i) => ({
    order: rng.shuffle([...ALL_SHAPES]),
    color: colors[i % colors.length],
  }));
}

/**
 * Salty or fresh (level 10): the same thing in two waters. Salt mixed into water makes the same amount of water heavier, so
 * it pushes up harder: a duck sits higher, and an egg that sinks in plain water floats. The egg and the shaker are kept out
 * of `THINGS` so the seeded pools of levels 1 to 6 and the journal stay as they were.
 */
export type Water = 'fresh' | 'salty';
export type SaltTest = 'duck' | 'egg';
export type Side = 'left' | 'right';

/** How far each thing sits under the surface in logical units, or null where it sinks. The duck's rise is drawn bigger than life. */
export const SALT_DEPTHS: Record<SaltTest, Record<Water, number | null>> = {
  duck: { fresh: 26, salty: 6 },
  egg: { fresh: null, salty: 40 },
};
export const floatsIn = (test: SaltTest, water: Water) => SALT_DEPTHS[test][water] !== null;

export interface SaltQuestion {
  salty: Side;
  test: SaltTest;
}
export interface SaltRound {
  /** Part 1: the tank the shaker stands beside. */
  shown: Side;
  /** Part 2: the egg first, the duck last. */
  questions: SaltQuestion[];
}

/** A round: both sides salty at least once in part 2, never three of the same side in a row. */
export function saltRoundFor(plan: SinkPlan, rng: Rng): SaltRound {
  const shown: Side = rng.pick(['left', 'right'] as Side[]);
  for (;;) {
    const sides = Array.from({ length: plan.count }, () => rng.pick(['left', 'right'] as Side[]));
    if (new Set(sides).size < 2 && plan.count > 1) continue;
    if (sides.some((s, i) => i >= 2 && s === sides[i - 1] && s === sides[i - 2])) continue;
    return {
      shown,
      questions: sides.map((salty, i) => ({ salty, test: i === plan.count - 1 ? 'duck' : 'egg' })),
    };
  }
}

/**
 * Garden Raft (level 8): put floats under a pallet of pots so it crosses the pond. Two rules, each one line she hears:
 * each float holds up two stones, so too much weight and the raft sits low; and the raft tips toward the side that has too
 * much weight to be held up, so the balance point must sit strictly between the outermost floats. All integers, so every
 * comparison is exact. Pots and floats are kept out of `THINGS` so the pools of levels 1 to 6 and the journal stay as they were.
 */
export const RAFT_SLOTS = 6;
/** Stones one float holds up. */
export const RAFT_HOLD = 2;

/** Whether `holders` floats (or boat cells) hold up `load` stones (or marbles): each holds `RAFT_HOLD`. Shared by levels 8 and 11. */
export const holdsLoad = (holders: number, load: number): boolean => holders * RAFT_HOLD >= load;

export interface RaftPot {
  /** Where it sits on the pallet, 0 (left) to 5 (right). */
  slot: number;
  /** Its weight, shown as stones in its basket. */
  stones: 1 | 2 | 3;
}
export type RaftResult = { kind: 'ok' } | { kind: 'low' } | { kind: 'tip'; side: Side };

/**
 * How a launch goes. Sitting low is checked first, so a raft with both faults reports one thing at a time. A single float
 * (or none) tips, and so does a balance point on or outside the outermost float's slot, as in Block Tower.
 */
export function raftVerdict(pots: readonly RaftPot[], floatSlots: ReadonlySet<number>): RaftResult {
  const weight = pots.reduce((n, p) => n + p.stones, 0);
  if (!holdsLoad(floatSlots.size, weight)) return { kind: 'low' };
  const moment = pots.reduce((n, p) => n + p.stones * p.slot, 0);
  const slots = [...floatSlots];
  const lo = slots.length ? Math.min(...slots) : 0;
  const hi = slots.length ? Math.max(...slots) : RAFT_SLOTS - 1;
  if (moment <= lo * weight) return { kind: 'tip', side: 'left' };
  if (moment >= hi * weight) return { kind: 'tip', side: 'right' };
  return { kind: 'ok' };
}

export interface RaftRound {
  name: string;
  /** Every pot of the round, including a late arrival. */
  pots: RaftPot[];
  /** The pot that arrives after the first raft has crossed (round 3's pumpkin), or null. */
  late: RaftPot | null;
  /** Float slots already in the water when the round begins. */
  start: number[];
  /** Floats she has in all, in the water and on the tray. */
  floats: number;
}

/** The three pallets, in order: a small load, a heavy pot that pulls the balance point, and a revision. */
export const RAFT_ROUNDS: RaftRound[] = [
  {
    name: 'herb tubs',
    pots: [1, 2, 3, 4].map((slot) => ({ slot, stones: 1 as const })),
    late: null,
    start: [],
    floats: 4,
  },
  {
    name: 'big pumpkin',
    pots: [
      { slot: 1, stones: 1 },
      { slot: 2, stones: 1 },
      { slot: 4, stones: 3 },
    ],
    late: null,
    start: [],
    floats: 4,
  },
  {
    name: 'new pumpkin',
    pots: [
      { slot: 0, stones: 1 },
      { slot: 1, stones: 1 },
      { slot: 2, stones: 1 },
      { slot: 5, stones: 3 },
    ],
    late: { slot: 5, stones: 3 },
    start: [0, 2],
    floats: 4,
  },
];

const mirrorSlot = (slot: number) => RAFT_SLOTS - 1 - slot;

/** The rounds, each mirrored left to right by the seed so the pattern is not memorised. The verdict is symmetric. */
export function raftRoundFor(plan: SinkPlan, rng: Rng): RaftRound[] {
  return RAFT_ROUNDS.slice(0, plan.count).map((r) => {
    if (!rng.chance(0.5)) return { ...r, pots: r.pots.map((p) => ({ ...p })), start: [...r.start] };
    const flip = (p: RaftPot): RaftPot => ({ ...p, slot: mirrorSlot(p.slot) });
    return { ...r, pots: r.pots.map(flip), late: r.late && flip(r.late), start: r.start.map(mirrorSlot) };
  });
}

/** The pots on the pallet now: the whole load, or without the late arrival before it comes. */
export const raftLoad = (round: RaftRound, arrived: boolean): RaftPot[] =>
  arrived || !round.late ? round.pots : round.pots.filter((p) => p.slot !== round.late?.slot);

/** Every set of slots that crosses with at most `round.floats` floats. */
export function raftAccepted(pots: readonly RaftPot[], max: number): number[][] {
  const out: number[][] = [];
  for (let mask = 1; mask < 1 << RAFT_SLOTS; mask++) {
    const slots = Array.from({ length: RAFT_SLOTS }, (_, i) => i).filter((i) => mask & (1 << i));
    if (slots.length <= max && raftVerdict(pots, new Set(slots)).kind === 'ok') out.push(slots);
  }
  return out;
}

export interface RaftChange {
  /** The design it reaches. */
  target: number[];
  add: number[];
  remove: number[];
}

/**
 * The fewest float changes to a design that crosses, keeping the floats she placed where it can (fewest removals next, then
 * the leftmost). Empty when the raft already crosses. It feeds the hint's glow and the bot.
 */
export function raftFix(pots: readonly RaftPot[], placed: readonly number[], max: number): RaftChange {
  const have = new Set(placed);
  if (raftVerdict(pots, have).kind === 'ok') return { target: [...placed], add: [], remove: [] };
  let best: RaftChange | null = null;
  let bestCost: [number, number] = [Infinity, Infinity];
  for (const target of raftAccepted(pots, max)) {
    const add = target.filter((s) => !have.has(s));
    const remove = placed.filter((s) => !target.includes(s));
    const cost: [number, number] = [add.length + remove.length, remove.length];
    if (cost[0] < bestCost[0] || (cost[0] === bestCost[0] && cost[1] < bestCost[1])) {
      best = { target, add, remove };
      bestCost = cost;
    }
  }
  if (!best) throw new Error('no raft design crosses');
  return best;
}

/**
 * Build a Boat (level 11): a boat is one row of cells, each as wide as a float and holding up two marbles, so a wider boat
 * carries more. Every boat has the same wall height, and the marbles pile in the middle, so there is no tipping here (balance
 * is Garden Raft's lesson). All integers. Boats and the bowl are kept out of `THINGS` so the pools of levels 1 to 6 and the
 * journal stay as they were.
 */
export const HULL_CELLS = [1, 2, 3, 4] as const;
export const hullCapacity = (cells: number): number => cells * RAFT_HOLD;

export type HullVerdict = { kind: 'ok'; freeboard: number } | { kind: 'over' };

/** A boat carries a load when the marbles do not outnumber its capacity; `freeboard` 0 is "at the rim". */
export function hullVerdict(cells: number, marbles: number): HullVerdict {
  return holdsLoad(cells, marbles)
    ? { kind: 'ok', freeboard: hullCapacity(cells) - marbles }
    : { kind: 'over' };
}

export interface BoatRound {
  name: string;
  /** The boats' widths in cells, left to right. */
  boats: number[];
  /** The pile she must carry, or null in round 1 (a measured comparison with no load to meet). */
  pile: number | null;
}

/** The three rounds: wide and narrow, a pile of four (two boats carry it), a pile of seven (only the widest does). */
export const BOAT_ROUNDS: BoatRound[] = [
  { name: 'wide and narrow', boats: [4, 2], pile: null },
  { name: 'a pile of four', boats: [1, 2, 3], pile: 4 },
  { name: 'a pile of seven', boats: [2, 3, 4], pile: 7 },
];

/** The rounds, each mirrored left to right by the seed so a position is not memorised. Capacities follow the boats. */
export function boatRoundFor(plan: SinkPlan, rng: Rng): BoatRound[] {
  return BOAT_ROUNDS.slice(0, plan.count).map((r) => ({
    ...r,
    boats: rng.chance(0.5) ? [...r.boats].reverse() : [...r.boats],
  }));
}

/** The index of the narrowest boat that carries the pile (the hint's glow and the bot's pick), or null with no pile. */
export function boatAccepted(round: BoatRound): number | null {
  const pile = round.pile;
  if (pile === null) return null;
  let best: number | null = null;
  round.boats.forEach((cells, i) => {
    if (holdsLoad(cells, pile) && (best === null || cells < round.boats[best])) best = i;
  });
  return best;
}

/**
 * Magnet fishing (level 13, docs/definitions/magnet-fishing.md): samples named by material lie on the bottom of the tank,
 * and a magnet on a line is lowered onto each. `MATERIALS` is the only place pickup is decided: this magnet picks up steel,
 * and does not pick up aluminum, copper, wood or shell. Samples are kept out of `THINGS` so the pools of levels 1 to 6 and
 * the journal stay as they were (Sink or Float's `spoon` keeps its key; the aluminum one is `alspoon`).
 */
export const MATERIALS = { steel: true, aluminum: false, copper: false, wood: false, shell: false } as const;
export type Material = keyof typeof MATERIALS;

export const SAMPLES = {
  washer: { material: 'steel', word: 'steel washer' },
  nail: { material: 'steel', word: 'steel nail' },
  clip: { material: 'steel', word: 'steel paper clip' },
  alspoon: { material: 'aluminum', word: 'aluminum spoon' },
  foil: { material: 'aluminum', word: 'aluminum foil ball' },
  wire: { material: 'copper', word: 'copper wire' },
  block: { material: 'wood', word: 'wooden block' },
  shell: { material: 'shell', word: 'shell' },
} as const satisfies Record<string, { material: Material; word: string }>;
export type Sample = keyof typeof SAMPLES;
export const ALL_SAMPLES = Object.keys(SAMPLES) as Sample[];
export const pickedUp = (s: Sample): boolean => MATERIALS[SAMPLES[s].material];
export const sampleWord = (s: Sample): string => SAMPLES[s].word;

const ofMaterial = (...m: Material[]) => ALL_SAMPLES.filter((s) => m.includes(SAMPLES[s].material));

export interface MagnetRound {
  name: string;
  /** The samples on the sand, left to right, tested in that order. */
  samples: Sample[];
  /** The evidence question's two samples: exactly one was picked up, and both were tested this round. */
  pair: [Sample, Sample];
  /** Round 2 opens its question with "They are both shiny metal". */
  shiny: boolean;
}

/**
 * The three rounds, a fixed shape (the seed picks which sample fills each slot and the order on the sand): steel and not;
 * two shiny metals; three metals. Every round from the second holds a metal the magnet does not pick up.
 */
export function magnetRoundsFor(rng: Rng): MagnetRound[] {
  const steel = rng.shuffle(ofMaterial('steel'));
  const aluminum = rng.shuffle(ofMaterial('aluminum'));
  const plain = rng.shuffle(ofMaterial('wood', 'shell'));
  const r1Other = rng.pick(plain);
  const r2Steel = steel[1];
  const r2Al = aluminum[0];
  const r3Odd = rng.pick<Sample>(['wire', aluminum[1]]);
  return [
    {
      name: 'steel and not',
      samples: rng.shuffle([steel[0], ...plain]),
      pair: pairOf(steel[0], r1Other, rng),
      shiny: false,
    },
    {
      name: 'two shiny metals',
      samples: rng.shuffle([r2Steel, r2Al, rng.pick(plain)]),
      pair: pairOf(r2Steel, r2Al, rng),
      shiny: true,
    },
    {
      name: 'three metals',
      samples: rng.shuffle([steel[0], steel[2], 'wire', aluminum[1]]),
      pair: pairOf(rng.pick([steel[0], steel[2]]), r3Odd, rng),
      shiny: false,
    },
  ];
}

/** The pair in a seeded left-right order, so the picked-up one is not always on the same side. */
const pairOf = (a: Sample, b: Sample, rng: Rng): [Sample, Sample] => (rng.chance(0.5) ? [a, b] : [b, a]);

/** A float or sink basket's box, by its center. */
export const BASKET_W = 200;
export const BASKET_H = 140;
/** A guess button's touch box, by its center. */
export const BUTTON_W = 170;
export const BUTTON_H = 150;
/** The tray along the bottom: things wait on it this far up from the bottom edge, this far apart at most. */
export const TRAY_UP = 82;
export const TRAY_GAP = 140;
/** A waiting thing's touch box on the tray (they are drawn about 100 across). */
export const THING_HIT = 120;

export interface SinkLayout {
  /** The counter's top edge, where the tank stands. */
  counter: number;
  tank: { l: number; r: number; top: number };
  baskets: Record<'float' | 'sink', { x: number; y: number }>;
  buttons: Record<'float' | 'sink', { x: number; y: number }>;
  /** Where the thing to guess about waits; Big and small's pair, the big one first. */
  guess: { x: number; y: number };
  pair: [{ x: number; y: number }, { x: number; y: number }];
}

/**
 * Where the main scene's tank, baskets, guess buttons and tray go on a `vw` × `vh` view (chunk 31,
 * docs/definitions/phone-portrait.md). Sideways, as always: the tank on the left, the baskets or the thing to guess about
 * on the right. On an upright phone the tank fills the width under Home's column and the counter it stands on holds the
 * rest: the two baskets side by side, or the thing to guess about (Big and small's pair side by side) above the buttons.
 */
export function sinkLayout(vw: number, vh: number, mode: SinkMode, upright = false): SinkLayout {
  const side = mode === 'sort' || mode === 'guess' || mode === 'pair' || mode === 'shape';
  if (!upright) {
    const top = mode === 'hold' ? Math.max(300, vh * 0.4) : 150;
    return {
      counter: vh * 0.74,
      tank: { l: 190, r: side ? vw * 0.72 : vw - 60, top },
      baskets: { float: { x: vw * 0.87, y: vh * 0.3 }, sink: { x: vw * 0.87, y: vh * 0.56 } },
      buttons: { float: { x: vw * 0.36, y: vh - 85 }, sink: { x: vw * 0.62, y: vh - 85 } },
      guess: { x: vw * 0.86, y: vh * 0.38 },
      pair: [
        { x: vw * 0.86, y: vh * 0.3 },
        { x: vw * 0.86, y: vh * 0.5 },
      ],
    };
  }
  const counter = vh * 0.58;
  // The tank's top clears Home and "?" (and the grown-up tip under them); the lap's held thing hangs above it.
  const top = mode === 'hold' ? Math.max(380, vh * 0.3) : Math.max(250, vh * 0.16);
  // The shelf on the counter, halfway down to the tray's two rows (sorting) or the guess buttons.
  const bottom = mode === 'sort' ? vh - 150 - TRAY_GAP : vh - 85 - BUTTON_H / 2;
  const shelf = (counter + bottom) / 2;
  return {
    counter,
    tank: { l: 70, r: vw - 70, top },
    baskets: { float: { x: vw * 0.32, y: shelf }, sink: { x: vw * 0.72, y: shelf } },
    buttons: { float: { x: vw * 0.36, y: vh - 85 }, sink: { x: vw * 0.66, y: vh - 85 } },
    guess: { x: vw / 2, y: shelf },
    pair: [
      { x: vw * 0.36, y: shelf },
      { x: vw * 0.64, y: shelf },
    ],
  };
}

/** The basket a sorted thing was let go over: within its box and a little more, or none. */
export function sinkBasketAt(L: Pick<SinkLayout, 'baskets'>, x: number, y: number): 'float' | 'sink' | null {
  for (const kind of ['float', 'sink'] as const) {
    const b = L.baskets[kind];
    if (Math.abs(x - b.x) <= BASKET_W / 2 + 10 && Math.abs(y - b.y) < 95) return kind;
  }
  return null;
}

/**
 * Where `n` waiting things sit on the tray, and the tray's own box. Sideways, as always: one row along the bottom. On an
 * upright phone a row holds four, so five or six sit in two rows with the tray grown to hold them.
 */
export function trayHomes(
  vw: number,
  vh: number,
  n: number,
  upright = false,
): { homes: { x: number; y: number }[]; box: { x: number; y: number; w: number; h: number } } {
  const left = 180;
  const right = vw - 40;
  const perRow = upright ? 4 : Math.max(1, n);
  const rows = Math.max(1, Math.ceil(n / perRow));
  const per = Math.ceil(n / rows);
  const homes = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / per);
    const xs = spread(Math.min(per, n - row * per), left, right, TRAY_GAP);
    return { x: xs[i % per], y: vh - TRAY_UP - (rows - 1 - row) * TRAY_GAP };
  });
  return {
    homes,
    box: { x: 160, y: vh - 150 - (rows - 1) * TRAY_GAP, w: vw - 190, h: 136 + (rows - 1) * TRAY_GAP },
  };
}
