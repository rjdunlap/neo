import type { Rng } from '../../engine/random';
import { spread } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Egg Catch, after the Atari 2600's Big Bird's Egg Catch (made for preschoolers) and Kaboom!:
 * hens lay eggs that roll gently down to a basket. Missed eggs land in soft hay and hatch,
 * so nothing breaks. Later levels route eggs through chutes with flip gates.
 */
export type EggMode =
  | 'tap'
  | 'lane'
  | 'catch'
  | 'brown'
  | 'route'
  | 'sort'
  | 'predict'
  | 'pair'
  | 'repair'
  | 'flipflop'
  | 'sorter';

export interface EggPlan {
  mode: EggMode;
  /** A single fork before the full routing tree. */
  singleGate?: boolean;
  /** Lap's level: one big hen lays at a touch anywhere, and the other hens come to the shelf as her eggs are caught. */
  oneHen?: boolean;
  /** Eggs to catch (or route) to finish. */
  eggs: number;
  /** Seconds for an egg to fall the whole way (catch levels). */
  fall: number;
  name: string;
}

export const PLANS: EggPlan[] = [
  { mode: 'tap', eggs: 5, fall: 2.4, name: 'Tap a hen; her egg rolls into the basket' },
  { mode: 'catch', eggs: 6, fall: 3.6, name: 'Slide the basket under falling eggs' },
  { mode: 'brown', eggs: 5, fall: 3.2, name: 'Catch only the brown eggs; white ones hatch in the hay' },
  { mode: 'route', eggs: 4, fall: 0, name: 'Flip the gates so the egg rolls into the basket' },
  { mode: 'sort', eggs: 5, fall: 0, name: 'Route brown eggs to the basket and white eggs to the nest' },
  {
    mode: 'predict',
    eggs: 5,
    fall: 0,
    name: 'The gates are set: tap where the egg will land, then watch it roll',
  },
  {
    mode: 'pair',
    eggs: 3,
    fall: 0,
    name: 'Set the gates once for two eggs: brown to the basket, white to the nest',
  },
  { mode: 'lane', eggs: 5, fall: 1.2, name: 'Under the hen: tap a lane to hop under the clucking hen' },
  {
    mode: 'route',
    singleGate: true,
    eggs: 4,
    fall: 0,
    name: 'One gate: point it toward the basket, then tap the green arrow',
  },
  {
    mode: 'repair',
    eggs: 4,
    fall: 0,
    name: 'Fix the run: follow the dotted trace, repair one gate and roll again',
  },
  {
    mode: 'flipflop',
    eggs: 3,
    fall: 0,
    name: 'Flip-flop gate: set a spring gate for brown then white with one arrangement',
  },
  {
    mode: 'tap',
    oneHen: true,
    eggs: 5,
    fall: 1.8,
    name: 'One big hen: a touch anywhere and she lays an egg into the basket',
  },
  {
    mode: 'sorter',
    eggs: 3,
    fall: 0,
    name: 'Sorting gate: put the gate that reads shells where brown and white part, then four eggs roll with no touches between',
  },
];

export const LEVELS: BandLevels = {
  // Level 12 (one big hen) is the easiest, so lap plays it first and then 1 (see `order`).
  lap: { min: 1, max: 12, order: [12, 1] },
  toddler: { min: 1, max: 8, order: [1, 8, 2] },
  preschool: { min: 2, max: 9, order: [2, 3, 9, 4] },
  prek: { min: 3, max: 9, order: [3, 9, 4, 5] },
  school: { min: 4, max: 13, order: [4, 5, 6, 7, 10, 11, 13] },
};

/** Predict levels: gate settings for each egg, never landing in the same place twice running. */
export function predictGates(rng: Rng, count: number): [boolean, boolean, boolean][] {
  const out: [boolean, boolean, boolean][] = [];
  while (out.length < count) {
    const g: [boolean, boolean, boolean] = [rng.chance(0.5), rng.chance(0.5), rng.chance(0.5)];
    if (out.length && exitFor(g) === exitFor(out[out.length - 1])) continue;
    out.push(g);
  }
  return out;
}

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

export const LANES = 4;
export type Shell = 'brown' | 'white' | 'speckled' | 'blue';
/** Shells belong to hens; the early levels catch every colour, never a near-white shell. */
export const HEN_SHELLS: readonly Shell[] = ['brown', 'speckled', 'blue', 'brown'];
export const SHELL = {
  brown: { fill: 0xd9a066, line: 0x9c6b3c },
  white: { fill: 0xfffdf6, line: 0xc9bfae },
  speckled: { fill: 0xd9a066, line: 0x9c6b3c },
  blue: { fill: 0x77bcb1, line: 0x397e77 },
};
/** sfx.pop reads these as steps in notes.ts's pentatonic scale. */
export const HEN_NOTES = [5, 6, 7, 8] as const;

export interface Egg {
  /** The hen (lane) it comes from. */
  lane: number;
  shell: Shell;
}

/** A stream of eggs. Brown levels mix in white eggs (never more than two whites in a row). */
export function makeEggs(plan: EggPlan, rng: Rng, count = 30): Egg[] {
  const out: Egg[] = [];
  for (let i = 0; i < count; i++) {
    let lane = rng.int(0, LANES - 1);
    if (lane === out[i - 1]?.lane) lane = (lane + rng.int(1, LANES - 1)) % LANES;
    let shell: Shell =
      plan.mode === 'brown' || plan.mode === 'sort'
        ? rng.chance(0.55)
          ? 'brown'
          : 'white'
        : plan.mode === 'tap' || plan.mode === 'lane' || plan.mode === 'catch'
          ? HEN_SHELLS[lane]
          : 'brown';
    if (shell === 'white' && out.slice(-2).length === 2 && out.slice(-2).every((e) => e.shell === 'white'))
      shell = 'brown';
    out.push({ lane, shell });
  }
  return out;
}

/** Level 12: how many hens sit on the shelf once `caught` eggs are in the basket. The big hen alone at first, then one more
 * for each egg caught, until all four are there. */
export const shelfHens = (caught: number) => Math.min(LANES, 1 + Math.max(0, caught));

/** Catching: is the egg over the basket? Generous: the basket is wide and eggs are forgiving. */
export const caught = (eggX: number, basketX: number, reach = 95) => Math.abs(eggX - basketX) <= reach;

/**
 * Chutes: one entry splits at gate 0 into a left and right chute; gate 1 splits the left one
 * and gate 2 the right one, giving four exits. A gate is true when it points right.
 */
export function exitFor(gates: [boolean, boolean, boolean]): number {
  return gates[0] ? (gates[2] ? 3 : 2) : gates[1] ? 1 : 0;
}

/** The gate settings that send an egg to `exit` (the gate on the other branch doesn't matter). */
export function gatesFor(exit: number, singleGate = false): { gate: number; right: boolean }[] {
  if (singleGate) return [{ gate: 0, right: exit === 1 }];
  const right = exit >= 2;
  return [
    { gate: 0, right },
    { gate: right ? 2 : 1, right: exit % 2 === 1 },
  ];
}

/** Route levels: where the basket (and the nest, for sorting) wait for each egg. */
export function targetsFor(plan: EggPlan, rng: Rng): { basket: number; nest: number }[] {
  const out: { basket: number; nest: number }[] = [];
  for (let i = 0; i < plan.eggs * 3; i++) {
    let basket = rng.int(0, plan.singleGate ? 1 : 3);
    if (plan.singleGate) {
      if (out.length >= 2 && out.at(-1)!.basket === basket && out.at(-2)!.basket === basket)
        basket = 1 - basket;
      out.push({ basket, nest: 1 - basket });
      continue;
    }
    if (basket === out[i - 1]?.basket) basket = (basket + 1 + rng.int(0, 2)) % 4;
    const nest = (basket + 1 + rng.int(0, 2)) % 4;
    out.push({ basket, nest });
  }
  if (plan.singleGate && out.length >= 3) {
    // Retries can wrap the stream: keep the same variety across that seam too.
    const last = out.length - 1;
    const basket = 1 - out[0].basket;
    out[last] = { basket, nest: 1 - basket };
    if (out[last - 1].basket === basket && out[last - 2].basket === basket)
      out[last - 1] = { basket: 1 - basket, nest: basket };
  }
  return out;
}

/** The exit an egg should reach: the basket, or for a white egg on a sorting level, the nest. */
export const exitWanted = (mode: EggMode, shell: Shell, target: { basket: number; nest: number }) =>
  mode === 'sort' && shell === 'white' ? target.nest : target.basket;

/**
 * Routing: the next gate a capable child flips so that an egg bound for `exit` gets there, or null once the gates it still
 * has to pass already send it. `passed` is how many gates (0 to 2) the egg has already gone by: those are read and done with.
 */
export function gateToFlip(
  gates: readonly boolean[],
  exit: number,
  passed: number,
  singleGate = false,
): number | null {
  const need = gatesFor(exit, singleGate);
  for (let i = passed; i < need.length; i++) if (gates[need[i].gate] !== need[i].right) return need[i].gate;
  return null;
}

/**
 * Routing at levels 4–5, where the egg waits at the top until the green arrow: the ghost finger's next touch. A gate still
 * set the wrong way for `exit`, else 'go' once every gate the egg will meet sends it there. The arrow never comes first.
 */
export function routeTouch(gates: readonly boolean[], exit: number, singleGate = false): number | 'go' {
  return gateToFlip(gates, exit, 0, singleGate) ?? 'go';
}

/** An egg in the air, as a child watching sees it: the lane it will land in, and its shell. */
export interface EggInAir {
  x: number;
  shell: Shell;
}

/**
 * Catching: where to slide the basket next, or null to leave it. `air` is the eggs still falling, the one that lands first
 * first. A catchable egg wants the basket right under it, a white one wants it out of the way. The basket only moves when that
 * keeps the eggs ahead of this one right too (it waits under one catchable egg until it lands, then goes to the next) and the
 * slide does not pass through the lane of a white egg about to land (a basket caught crossing it would take the egg in).
 * A white egg is dodged to the lane of the next catchable egg when there is one, else the nearest lane that is clear.
 */
export function basketMove(
  air: readonly EggInAir[],
  basketX: number,
  lanes: readonly number[],
  reach = 95,
): number | null {
  const clear = reach + 30;
  const fits = (x: number, e: EggInAir) =>
    e.shell !== 'white' ? Math.abs(x - e.x) <= reach * 0.4 : Math.abs(x - e.x) > clear;
  const k = air.findIndex((e) => !fits(basketX, e));
  if (k < 0) return null;
  const crossing = (x: number, e: EggInAir) =>
    e.shell === 'white' && Math.min(basketX, x) < e.x + clear && Math.max(basketX, x) > e.x - clear;
  const spots =
    air[k].shell !== 'white'
      ? [air[k].x]
      : [
          ...air
            .slice(k + 1)
            .filter((e) => e.shell !== 'white')
            .map((e) => e.x),
          ...[...lanes].sort((a, b) => Math.abs(a - basketX) - Math.abs(b - basketX)),
        ];
  return (
    spots.find(
      (x) => air.slice(0, k + 1).every((e) => fits(x, e)) && !air.slice(0, k).some((e) => crossing(x, e)),
    ) ?? null
  );
}

/** Brown enters above the shared fork; white enters the other branch from its own hen.
 * Both paths must work with one frozen arrangement. Three gates matter, without a timer. */
export interface PairBoard {
  basket: number;
  nest: number;
  whiteBranch: 1 | 2;
  gates: [boolean, boolean, boolean];
}
export function pairExits(gates: [boolean, boolean, boolean], branch: 1 | 2): [number, number] {
  return [exitFor(gates), branch === 1 ? (gates[1] ? 1 : 0) : gates[2] ? 3 : 2];
}
export function pairNeeds(board: PairBoard): { gate: number; right: boolean }[] {
  return [...gatesFor(board.basket), { gate: board.whiteBranch, right: board.nest % 2 === 1 }];
}
export function pairGateToFlip(board: PairBoard, gates: readonly boolean[]): number | null {
  return pairNeeds(board).find(({ gate, right }) => gates[gate] !== right)?.gate ?? null;
}
export function pairBoards(rng: Rng, count: number): PairBoard[] {
  return Array.from({ length: count }, () => {
    const basket = rng.int(0, 3);
    const whiteBranch = (basket < 2 ? 2 : 1) as 1 | 2;
    const nest = (whiteBranch === 1 ? 0 : 2) + rng.int(0, 1);
    const board: PairBoard = { basket, nest, whiteBranch, gates: [false, false, false] };
    for (const { gate, right } of pairNeeds(board)) board.gates[gate] = right;
    // At least one meaningful revision, sometimes all three. Never deal a solved board.
    const bits = rng.int(1, 7);
    board.gates = board.gates.map((g, i) => !!(bits & (1 << i)) !== g) as PairBoard['gates'];
    return board;
  });
}

/**
 * Catching levels (2–3): hens lay only while someone is playing, so a look-away costs nothing. Eggs are numbered as they
 * are laid; `play()` (a touch, a held finger or couch input) marks every egg laid so far as played over. An egg that lands
 * with nobody playing since it was laid settles the hens: no more eggs until the next play, and that landing is no miss.
 * A second egg in the air also waits for play since the last one, so a round left alone lays one egg and stops.
 */
export class HenPace {
  private laid = 0;
  private playedUpTo = 0;
  awake = true;
  play() {
    this.playedUpTo = this.laid;
    this.awake = true;
  }
  /** An egg has been laid since the last play: a bot that is already in place still owes a touch. */
  get owesPlay() {
    return this.playedUpTo < this.laid;
  }
  canLay(inAir: number) {
    return this.awake && (inAir === 0 || this.playedUpTo >= this.laid);
  }
  /** The new egg's number, for `land`. */
  lay() {
    return ++this.laid;
  }
  /** Whether anyone played while egg `k` was in the air; when nobody did, the hens settle. */
  land(k: number) {
    const played = this.playedUpTo >= k;
    if (!played) this.awake = false;
    return played;
  }
}

/**
 * The hint after two misses at levels 2–3: the lane of the next catchable egg, glowing on the hay. That is the catchable egg in the
 * air that lands first (`air` is ordered by how far each has fallen, `t`), else the next catchable one the hens will lay.
 */
export function glowLane(
  air: readonly { lane: number; shell: Shell; t: number }[],
  eggs: readonly Egg[],
  next: number,
): number {
  const falling = [...air].sort((a, b) => b.t - a.t).find((e) => e.shell !== 'white');
  if (falling) return falling.lane;
  for (let i = 0; i < eggs.length; i++) {
    const e = eggs[(next + i) % eggs.length];
    if (e.shell !== 'white') return e.lane;
  }
  return eggs[next % eggs.length].lane;
}

/** A forgiving lane tap, including beyond the outer hens: the nearest lane wins.
 * Only the calling hen lays, once the basket has hopped directly under her. */
export function laneChoice(x: number, lanes: readonly number[], calling: number) {
  const lane = lanes.reduce((best, at, i) => (Math.abs(at - x) < Math.abs(lanes[best] - x) ? i : best), 0);
  return { lane, lay: lane === calling };
}

/** A visible failed run, with one and only one single-gate repair on its trace. */
export interface RepairBoard {
  gates: [boolean, boolean, boolean];
  basket: number;
  nest: number;
  shell: 'brown' | 'white';
}
export function repairBoards(rng: Rng, count: number): RepairBoard[] {
  return Array.from({ length: count }, (_, i) => {
    const target = rng.int(0, 3);
    const gates: RepairBoard['gates'] = [rng.chance(0.5), rng.chance(0.5), rng.chance(0.5)];
    const path = gatesFor(target);
    for (const { gate, right } of path) gates[gate] = right;
    const broken = path[rng.int(0, 1)].gate;
    gates[broken] = !gates[broken];
    const others = [0, 1, 2, 3].filter((exit) => exit !== target && exit !== exitFor(gates));
    const other = others[rng.int(0, others.length - 1)];
    const shell = i < 2 ? 'brown' : 'white';
    return {
      gates,
      basket: shell === 'brown' ? target : other,
      nest: shell === 'white' ? target : other,
      shell,
    };
  });
}
export const repairTarget = (board: RepairBoard) => (board.shell === 'white' ? board.nest : board.basket);
/** The first divergence from the needed path, including after an experimental rerun. */
export const repairGate = (gates: readonly boolean[], target: number) => gateToFlip(gates, target, 0);

/** Both eggs enter at the top. Each reads the spring, then flips it for the next egg. */
export function simulateFlipflop(start: readonly boolean[]): {
  exits: [number, number];
  gates: [boolean, boolean, boolean];
} {
  const gates = [...start] as [boolean, boolean, boolean];
  const brown = exitFor(gates);
  gates[0] = !gates[0];
  const white = exitFor(gates);
  gates[0] = !gates[0];
  return { exits: [brown, white], gates };
}
/** Opposite destination branches make all three starting directions matter. */
export const flipflopBoards = (rng: Rng, count: number) => pairBoards(rng, count);

/* Level 13, the sorting gate ---------------------------------------------------------------- */

/**
 * A board for the sorting gate: where the basket and the nest wait, the four eggs in the order they roll, and the plain
 * gates as dealt. A *top* board has the basket and the nest on different branches (the sorting gate belongs at gate 0); a
 * *low* board has both on one branch (it belongs on that branch's lower gate).
 */
export interface SorterBoard {
  basket: number;
  nest: number;
  eggs: ('brown' | 'white')[];
  gates: [boolean, boolean, boolean];
}

/** Where the sorting gate sits (`at`, null on its peg), which way it sends brown, and the plain gates' settings. */
export interface SorterSetup {
  at: 0 | 1 | 2 | null;
  brownRight: boolean;
  gates: [boolean, boolean, boolean];
}

export const isTopBoard = (b: { basket: number; nest: number }) => b.basket < 2 !== b.nest < 2;

/** Boards alternate top, low, then either (seeded), so every round needs both placements. */
export function sorterBoards(rng: Rng, count: number): SorterBoard[] {
  const out: SorterBoard[] = [];
  while (out.length < count) {
    const top = out.length === 0 ? true : out.length === 1 ? false : rng.chance(0.5);
    let basket = rng.int(0, 3);
    if (out.length >= 2 && out.at(-1)!.basket === basket && out.at(-2)!.basket === basket)
      basket = (basket + 1 + rng.int(0, 2)) % 4;
    const nest = top ? (basket < 2 ? 2 : 0) + rng.int(0, 1) : basket % 2 === 0 ? basket + 1 : basket - 1;
    const eggs = rng.shuffle(['brown', 'brown', 'white', 'white'] as ('brown' | 'white')[]);
    const gates: SorterBoard['gates'] = [rng.chance(0.5), rng.chance(0.5), rng.chance(0.5)];
    out.push({ basket, nest, eggs, gates });
  }
  return out;
}

/** Where one egg ends up: as `exitFor`, except that at the sorting gate's junction its shell picks the way. */
export function sorterExit(setup: SorterSetup, shell: 'brown' | 'white'): number {
  const way = (j: number) => (setup.at === j ? (shell === 'brown') === setup.brownRight : setup.gates[j]);
  return way(0) ? (way(2) ? 3 : 2) : way(1) ? 1 : 0;
}

/** Every egg on the board reaches its place: brown the basket, white the nest. */
export const sorts = (board: SorterBoard, setup: SorterSetup) =>
  board.eggs.every((shell) => sorterExit(setup, shell) === (shell === 'brown' ? board.basket : board.nest));

/**
 * The one answer: the junction where the brown road and the white road part, the sorting gate's turn there, and the plain
 * gates an egg passes. The gate no egg passes (on a low board, the other branch's lower gate) is never listed.
 */
export function sorterAnswer(board: SorterBoard): {
  at: 0 | 1 | 2;
  brownRight: boolean;
  needs: { gate: number; right: boolean }[];
} {
  if (isTopBoard(board))
    return {
      at: 0,
      brownRight: board.basket >= 2,
      needs: [
        { gate: board.basket < 2 ? 1 : 2, right: board.basket % 2 === 1 },
        { gate: board.nest < 2 ? 1 : 2, right: board.nest % 2 === 1 },
      ],
    };
  const right = board.basket >= 2;
  return { at: right ? 2 : 1, brownRight: board.basket % 2 === 1, needs: [{ gate: 0, right }] };
}

/**
 * After two misses, one thing glows at a time: where the sorting gate belongs while it is anywhere else, then its turn,
 * then the first plain gate an egg still needs; null once the board sorts.
 */
export function sorterHint(
  board: SorterBoard,
  setup: SorterSetup,
): { place: 0 | 1 | 2 } | { turn: true } | { gate: number } | null {
  if (sorts(board, setup)) return null;
  const answer = sorterAnswer(board);
  if (setup.at !== answer.at) return { place: answer.at };
  if (setup.brownRight !== answer.brownRight) return { turn: true };
  const gate = answer.needs.find((n) => setup.gates[n.gate] !== n.right);
  return gate ? { gate: gate.gate } : null;
}

/* Layout shared with the scene, so the far barn can stay clear of it ----------------------------- */

/** Where the four lanes sit across the view: the lane game's tap columns start at 150, the catching lanes leave room for the hens. */
export const laneXs = (mode: EggMode, w: number, upright = false): number[] =>
  mode === 'lane'
    ? spread(LANES, 150, w - 40, 220)
    : // Upright the 768-wide view has no room for the far barn's strip: the hens spread over the whole shelf instead.
      upright
      ? spread(LANES, 130, w - 20, 190)
      : spread(LANES, 230, w - 110, 190);

/** The routing levels' run: the chute's centre line, and the exits' (and bins') offsets from it. */
export const routeCx = (w: number, upright = false) => (upright ? w / 2 : w / 2 + 40);
export const exitOffsets = (singleGate: boolean): number[] =>
  singleGate ? [-190, 190] : [-285, -95, 95, 285];

export const HORIZON = 0.72;
/** A far barn is this many times as wide as it is tall (the walls), plus 4 units of trim either side. */
export const BARN_ASPECT = 1.1;
/** A chute's drawn half-width, a hay pile's or the basket's half-width, and the lane game's first tap column. */
const CHUTE_HALF = 17;
const PILE_HALF = 85;
const LANE_TOUCH_LEFT = 150;

/**
 * The Barnyard's far barn (visual identity V1): on the horizon at the left, in the strip no lane, egg, chute, bin or
 * tap column reaches, 60 to 80 tall. Null when the strip is too narrow for a 60-unit barn.
 */
export function farBarnAt(
  plan: EggPlan,
  w: number,
  h: number,
  upright = false,
): { x: number; base: number; height: number } | null {
  const routing =
    plan.mode !== 'tap' && plan.mode !== 'lane' && plan.mode !== 'catch' && plan.mode !== 'brown';
  const clear = routing
    ? routeCx(w, upright) + exitOffsets(!!plan.singleGate)[0] - CHUTE_HALF
    : Math.min(
        laneXs(plan.mode, w, upright)[0] - PILE_HALF,
        plan.mode === 'lane' ? LANE_TOUCH_LEFT : Infinity,
      );
  const left = 12,
    right = clear - 10;
  const height = Math.min(80, Math.floor((right - left - 8) / BARN_ASPECT));
  if (height < 60) return null;
  return { x: (left + right) / 2, base: h * HORIZON, height };
}

/* Where things stand, sideways and upright (chunk 31, docs/definitions/phone-portrait.md) ------------------------------ */

export interface Pt {
  x: number;
  y: number;
}

/** A routing board: the chute's entry, its gates, where each exit leaves the board and where each bin waits. */
export interface RouteGeo {
  entry: Pt;
  gate: Pt[];
  exit: Pt[];
  bin: Pt[];
}

/** The hit radius of a gate and of the level 13 sorting gate, the green arrow's, and a predict bin's tap box (centred on the bin). */
export const GATE_HIT = 80;
export const GO_RADIUS = 55;
export const BIN_HIT = { w: 160, h: 140 };

export interface EggLayout {
  /** Where the hens stand on their shelf (their feet), and where a laid egg starts falling. */
  shelfY: number;
  eggTop: number;
  /** The ground line: the basket rides at `floor - 50`, the hay piles sit at `floor + 20`. */
  floor: number;
  /** The routing levels' board (also on the catching levels, unused there). */
  route: RouteGeo;
  /** The top of the routing board: the hen stands at `top - 60`, a pair's second hen at `top + 65`. */
  top: number;
  go: Pt;
  /** Level 13: the sorting gate's peg beside the entry. */
  peg: Pt;
  /** The hens' lanes, and on the tap levels the radius of a hen's tap circle (centred `HEN_HIT_UP` above her feet). */
  lanes: number[];
  henHit: number;
}

/** A hen's tap circle sits this far above her feet (her body, at the shelf hens' scale). */
export const HEN_HIT_UP = 50;

/**
 * The scene's places for a plan on a `w` × `h` view. Sideways the hens stand at the top and the ground is the bottom
 * edge. Upright (768 wide and 1,200 to 1,700 tall) the ground rises clear of the guide corner and the hens come down
 * with it so an egg's fall stays about as long as sideways, and a routing board sits in the middle of the screen,
 * with its bins on the grass above the guide corner and its green arrow beside the hen, instead of at the top.
 */
export function eggLayout(plan: EggPlan, w: number, h: number, upright = false): EggLayout {
  const floor = upright ? h - 230 : h - 70;
  const lanes = laneXs(plan.mode, w, upright);
  const shelfY = upright ? Math.max(152, floor - 880) : 152;
  const cx = routeCx(w, upright);
  const single = !!plan.singleGate;
  // The board runs from the hen's shelf (top - 60) to the bins' hay (bin + 60): about 700 tall upright.
  // Upright the bins stand on the grass just under the horizon, and the board hangs up from them.
  const binY = upright ? Math.min(h - 230, Math.round(h * HORIZON) + 60) : h - 90;
  const top = upright ? Math.max(260, binY - 580) : 210;
  const route: RouteGeo = single
    ? {
        entry: { x: cx, y: top },
        gate: [{ x: cx, y: top + 120 }],
        exit: exitOffsets(true).map((dx) => ({ x: cx + dx, y: top + 280 })),
        bin: exitOffsets(true).map((dx) => ({ x: cx + dx, y: binY })),
      }
    : {
        entry: { x: cx, y: top },
        gate: [
          { x: cx, y: top + 90 },
          { x: cx - 190, y: top + 220 },
          { x: cx + 190, y: top + 220 },
        ],
        exit: exitOffsets(false).map((dx) => ({ x: cx + dx, y: top + 350 })),
        bin: exitOffsets(false).map((dx) => ({ x: cx + dx, y: binY })),
      };
  return {
    shelfY,
    eggTop: shelfY + 48,
    floor,
    route,
    top,
    go: upright ? { x: w - 95, y: top - 95 } : { x: w - 95, y: 95 },
    // Clear of Home and help (x 115) by its whole hit radius.
    peg: { x: Math.max(cx - 250, 115 + GATE_HIT + 5), y: top + 20 },
    lanes,
    // 84 (a 200 circle on a hen drawn at 0.42), or half the lanes' pitch so neighbours never share a touch.
    henHit: Math.min(84, (lanes[1] - lanes[0]) / 2),
  };
}
