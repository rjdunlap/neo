import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';
/**
 * Stop and Go: a traffic light and friendly cars. First the light is a toy (tap it and the car
 * stops or goes). Then the light changes by itself and the child sends a car only on green: the
 * skill is waiting. Then "red light, green light" with the pet, and finally a crossing with two
 * roads where the child lets one road go at a time.
 *
 * Nothing is timed: the light keeps cycling as long as she likes, and waiting is never wrong.
 */
export type GoMode = 'lamps' | 'wait' | 'toy' | 'send' | 'walk' | 'cross' | 'lanes' | 'busy' | 'smart';

export interface GoPlan {
  mode: GoMode;
  /** Cars to send, steps to the flag, or cars to let through. */
  goal: number;
  name: string;
}

export const PLANS: GoPlan[] = [
  { mode: 'toy', goal: 8, name: 'Tap the traffic light: red stops the car, green makes it go' },
  { mode: 'send', goal: 5, name: 'The light changes by itself: tap a car only when the light is green' },
  { mode: 'walk', goal: 8, name: 'Red light, green light: step toward the flag on green, freeze on red' },
  { mode: 'cross', goal: 6, name: 'Traffic helper: let one road go at a time at the crossing' },
  {
    mode: 'lanes',
    goal: 6,
    name: 'Whose light? A car lane and a bike lane each have their own light: send the front one whose own light is green',
  },
  {
    mode: 'busy',
    goal: 8,
    name: 'Busy crossing: cars arrive one at a time on both roads; hand over one road at a time',
  },
];

export const LEVELS: BandLevels = {
  // Level 9 is the easiest, so lap plays it first and then 1 (see `order`).
  lap: { min: 1, max: 9, order: [9, 1] },
  // Level 10 (Wait for green) sits between 1 and 2, so toddler plays 1, 10, then 2.
  toddler: { min: 1, max: 10, order: [1, 10, 2] },
  preschool: { min: 2, max: 5 },
  prek: { min: 3, max: 6 },
  // Level 7 (Smart light) is the school window's one level: the crossing runs itself and she picks its rule.
  school: { min: 7, max: 7 },
};

/** The two crossing levels: the preset crossing (4) and the busy one where cars arrive (6). */
export const isCross = (mode: GoMode) => mode === 'cross' || mode === 'busy';

/** Lap's first level, 9 (the easiest, so it sits outside PLANS): one big lamp, a looping car, nothing to get wrong. */
export const LAMPS_LEVEL = 9;
export const LAMPS_PLAN: GoPlan = {
  mode: 'lamps',
  goal: 8,
  name: "Go car, stop car: one big lamp, and a touch anywhere turns it: green, the car goes round; red, it stops (lap's first level)",
};

/** Toddler's bridge between the toy light and the self-changing one (level 10): a two-lamp light, one car, and a red tap is only a nudge. */
export const WAIT_LEVEL = 10;
export const WAIT_PLAN: GoPlan = {
  mode: 'wait',
  goal: 3,
  name: 'Wait for green: a red and green light changes by itself; tap the car when it is green (a tap on red is only a "wait!", never a miss)',
};

/** The school window's level (7, Smart light): three little crossings, each with a rule card to choose. */
export const SMART_LEVEL = 7;
export const SMART_PLAN: GoPlan = {
  mode: 'smart',
  goal: 3,
  name: 'Smart light: the crossing runs itself; choose the rule card that lets every car through',
};

export const planFor = (level: number) =>
  level === LAMPS_LEVEL
    ? LAMPS_PLAN
    : level === WAIT_LEVEL
      ? WAIT_PLAN
      : level === SMART_LEVEL
        ? SMART_PLAN
        : PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

export type Light = 'green' | 'yellow' | 'red';

export type Cycle = { light: Light; seconds: number }[];

/** The light's own cycle, in seconds: long greens and reds, a short yellow. The middle of `cycleFor`'s range. */
export const CYCLE: Cycle = [
  { light: 'green', seconds: 3.5 },
  { light: 'yellow', seconds: 1.4 },
  { light: 'red', seconds: 3.5 },
];

/** The bounds of a seeded green or red: never shorter than 3 s, and a yellow plus the longest red stays under the hand's 6 s. */
export const PHASE = { min: 3, max: 4.2, yellow: 1.4 } as const;

/** One round's cycle, seeded: green and red each 3–4.2 s, so a round cannot be tapped by a rhythm learned in the last one. */
export const cycleFor = (rng: { range(min: number, max: number): number }): Cycle => [
  { light: 'green', seconds: rng.range(PHASE.min, PHASE.max) },
  { light: 'yellow', seconds: PHASE.yellow },
  { light: 'red', seconds: rng.range(PHASE.min, PHASE.max) },
];

/** Level 10's cycle: no yellow (a zero-length phase), each colour long and seeded, so waiting is easy to see. */
export const waitCycleFor = (rng: { range(min: number, max: number): number }): Cycle => [
  { light: 'green', seconds: rng.range(WAIT_PHASE.min, WAIT_PHASE.max) },
  { light: 'red', seconds: rng.range(WAIT_PHASE.min, WAIT_PHASE.max) },
];
export const WAIT_PHASE = { min: 4, max: 5 } as const;

/** Which light shows `t` seconds into the cycle. */
export function lightAt(t: number, cycle: Cycle = CYCLE): Light {
  const total = cycle.reduce((a, c) => a + c.seconds, 0);
  let x = ((t % total) + total) % total;
  for (const c of cycle) {
    if (x < c.seconds) return c.light;
    x -= c.seconds;
  }
  return 'red';
}

/** The vehicles that wait at the light, drawn per vehicle from the round's seed; each has the same face, headlamp and hit area. */
export const VEHICLES = ['car', 'bus', 'bike', 'tractor', 'van', 'digger'] as const;
export type Vehicle = (typeof VEHICLES)[number];

/** The toy light's order when tapped. */
export const nextLight = (l: Light): Light => (l === 'green' ? 'yellow' : l === 'yellow' ? 'red' : 'green');

/** Going is only right on green; yellow is "slow down", so a tap then is a nudge, never a miss. */
export function judgeGo(light: Light): 'go' | 'wait' | 'stop' {
  return light === 'green' ? 'go' : light === 'yellow' ? 'wait' : 'stop';
}

/** The crossing: which road may go. Both roads green is the one mistake; a car only drives on its own green. */
export interface Crossing {
  ns: Light;
  ew: Light;
}

export const safe = (c: Crossing) => !(c.ns === 'green' && c.ew === 'green');

/** What a capable child touches at each level but the crossing: the toy light, the car at the front, or the step button. */
export const GO_TARGET = {
  lamps: 'lamp',
  wait: 'car',
  toy: 'light',
  send: 'car',
  walk: 'step',
  lanes: 'car',
  smart: 'card',
} as const;

/**
 * Whether a tap that lands now is right: the toy light answers every tap, but a car or a step is only right on green
 * (yellow is a nudge and red the one miss). The demonstration's hand waits over its target until this is true.
 */
export const rightNow = (mode: GoMode, light: Light) =>
  mode === 'lamps' || mode === 'toy' || judgeGo(light) === 'go';

export type Road = 'ew' | 'ns';

/**
 * At the crossing, which road's light to tap next, or null to wait. Never turns a road green while the other is green
 * (the one mistake): a green road with nobody left waiting is turned red first, and only then the other road goes.
 * `waiting` counts the cars that have not begun to roll on each road.
 */
export function crossTouch(lights: Crossing, waiting: Record<Road, number>): Road | null {
  const other = (r: Road): Road => (r === 'ew' ? 'ns' : 'ew');
  for (const road of ['ew', 'ns'] as Road[]) {
    if (lights[road] !== 'green') continue;
    // Both green should never happen; if it does, give the road with fewer cars waiting its red.
    if (lights[other(road)] === 'green') return waiting[road] <= waiting[other(road)] ? road : other(road);
    return waiting[road] === 0 && waiting[other(road)] > 0 ? road : null;
  }
  // Nobody is green: let the road with more cars waiting go (the first road when level).
  if (waiting.ew === 0 && waiting.ns === 0) return null;
  return waiting.ns > waiting.ew ? 'ns' : 'ew';
}

/**
 * What a tap on a car does. Every touch answers: at the toy level the car toots, and on green drives round (both count
 * as one of the round's touches, as a light tap does); at the send level a car behind the front one toots and is
 * neither a send nor a miss, and the front car goes on green, gets a nudge on yellow and is the one miss on red.
 */
export type CarAnswer = 'drive' | 'toot' | 'send' | 'nudge' | 'miss';

export function carTap(mode: GoMode, light: Light, front: boolean): CarAnswer {
  if (mode === 'lamps') return 'toot';
  if (mode === 'toy') return light === 'green' ? 'drive' : 'toot';
  if ((mode !== 'send' && mode !== 'lanes' && mode !== 'wait') || !front) return 'toot';
  const j = judgeGo(light);
  // Wait for green: red is the nudge, never the miss.
  if (mode === 'wait') return j === 'go' ? 'send' : 'nudge';
  return j === 'go' ? 'send' : j === 'wait' ? 'nudge' : 'miss';
}

/** At the toy level a touch on the light or a car counts toward the round; elsewhere only a send or a step does. */
export const touchCounts = (mode: GoMode, answer: CarAnswer | 'light') =>
  (mode === 'toy' || mode === 'lamps') && (answer === 'light' || answer === 'drive' || answer === 'toot');

/**
 * The lap level's one big lamp: green sets the looping car going, red brakes it. A touch anywhere turns it to the colour
 * the car is not obeying (`nextLamp`), and a touch on the car toots, so every touch answers and there is no miss.
 */
export type Lamp = 'green' | 'red';
export const lampRolls = (lamp: Lamp) => lamp === 'green';
/** What a touch anywhere turns the lamp to: the colour the car is not already obeying, so green and red take turns. */
export const nextLamp = (rolling: boolean): Lamp => (rolling ? 'red' : 'green');

/**
 * Where the hint glow sits once two misses have turned it on: on the thing to touch, and only while touching it is
 * right (green), so the glow leads to the action. The crossing's glow is on a light instead (`null` here).
 */
export const hintOn = (mode: GoMode, light: Light): 'car' | 'step' | null =>
  (mode === 'send' || mode === 'lanes') && light === 'green'
    ? 'car'
    : mode === 'walk' && light === 'green'
      ? 'step'
      : null;

/** The line said when the round is done: the walk ends at the flag, the other levels with the cars. */
export const doneLine = (mode: GoMode) => (mode === 'walk' ? 'go.done.walk' : 'go.done');

// Whose light? ------------------------------------------------------------------------------------

export type Lane = 'car' | 'bike';
export const LANES: Lane[] = ['car', 'bike'];

/**
 * The two lanes' own cycles, seeded. The lights take turns: the car light is green, then yellow, then both are red for a
 * moment, then the bike light, so one light is always green or about to be, and both are red at some moment of every cycle.
 */
export function laneCycles(rng: { range(min: number, max: number): number }): Record<Lane, Cycle> {
  const a = rng.range(PHASE.min, PHASE.max);
  const b = rng.range(PHASE.min, PHASE.max);
  const gap = rng.range(1, 1.8);
  const y = PHASE.yellow;
  return {
    car: [
      { light: 'green', seconds: a },
      { light: 'yellow', seconds: y },
      { light: 'red', seconds: gap + b + y + gap },
    ],
    bike: [
      { light: 'red', seconds: a + y + gap },
      { light: 'green', seconds: b },
      { light: 'yellow', seconds: y },
      { light: 'red', seconds: gap },
    ],
  };
}

/** The lane to send next at time `t`: the one whose light is green, else the one that turns green first. */
export function nextGreenLane(cycles: Record<Lane, Cycle>, t: number): Lane {
  for (let s = 0; s < 40; s += 0.05)
    for (const lane of LANES) if (lightAt(t + s, cycles[lane]) === 'green') return lane;
  return 'car';
}

// Busy crossing ------------------------------------------------------------------------------------

/** Most cars that wait on one road. */
export const MAX_WAITING = 3;

/** The roads the busy crossing's cars arrive on, one at a time, seeded: half on each so both roads need a turn. */
export function arrivalOrder(rng: { shuffle<T>(a: T[]): T[] }, total: number): Road[] {
  const half = Math.floor(total / 2);
  const roads: Road[] = [...Array<Road>(half).fill('ew'), ...Array<Road>(total - half).fill('ns')];
  return rng.shuffle(roads);
}

/** A car arrives only if its road has room; otherwise it waits its turn out of sight. */
export const canArrive = (waiting: Record<Road, number>, road: Road) => waiting[road] < MAX_WAITING;

/** Seconds of both-red with cars waiting before the helper points at the busier road's light. */
export const IDLE_POINT = 6;

// Smart light ----------------------------------------------------------------------------------------

/**
 * The rule cards a smart light can follow. A plate under each road tells the light whether a car waits there:
 * `plate` is green for the road with a car (taking turns when both have one) and is the one that lets every car through;
 * the others each leave a car waiting for good, so a wrong card shows a stuck car and never a crash.
 */
export type RuleCard = 'plate' | 'always-ew' | 'always-ns' | 'empty' | 'both';
export const RIGHT_CARD: RuleCard = 'plate';
export const WRONG_CARDS: readonly RuleCard[] = ['always-ew', 'always-ns', 'empty', 'both'];
/** Cards offered each round: the right one and two wrong ones. */
export const HAND_SIZE = 3;

export type Waiting = Record<Road, number>;

/** The road a card turns green given the cars waiting on each plate and which road went last; null means both stay red. Never both. */
export function greenFor(card: RuleCard, waiting: Waiting, last: Road | null): Road | null {
  const turn = (): Road =>
    last === 'ew' ? 'ns' : last === 'ns' ? 'ew' : waiting.ns > waiting.ew ? 'ns' : 'ew';
  const both = waiting.ew > 0 && waiting.ns > 0;
  switch (card) {
    case 'plate':
      return both ? turn() : waiting.ew > 0 ? 'ew' : waiting.ns > 0 ? 'ns' : null;
    case 'always-ew':
      return 'ew';
    case 'always-ns':
      return 'ns';
    case 'empty':
      return both ? null : waiting.ew === 0 ? 'ew' : 'ns';
    case 'both':
      return both ? turn() : null;
  }
}

/** One second of the smart light: which road is green, which road's front car passed (if any), and who is left. */
export interface SmartStep {
  green: Road | null;
  passed: Road | null;
  left: Waiting;
}

/** Longest a simulation runs: three cars on each road at one a second, with room to spare. */
export const SMART_MAX_TICKS = 12;

/**
 * Runs a card on a starting queue: each second the light picks a road and that road's front car passes. It stops when the
 * crossing is clear or when a second passes nobody (the rule will never change, so someone waits forever).
 */
export function simulate(card: RuleCard, start: Waiting): { steps: SmartStep[]; left: Waiting } {
  const left: Waiting = { ...start };
  const steps: SmartStep[] = [];
  let last: Road | null = null;
  for (let t = 0; t < SMART_MAX_TICKS && left.ew + left.ns > 0; t++) {
    const green = greenFor(card, left, last);
    const passed = green && left[green] > 0 ? green : null;
    if (passed) {
      left[passed]--;
      last = passed;
    }
    steps.push({ green, passed, left: { ...left } });
    if (!passed) break;
  }
  return { steps, left };
}

export const clears = (card: RuleCard, start: Waiting) => {
  const { left } = simulate(card, start);
  return left.ew + left.ns === 0;
};

/** One crossing's cars: one to three on each road and never the same number, so a card that waits for both plates to be full strands someone. */
export function smartQueues(rng: { pick<T>(items: readonly T[]): T }): Waiting {
  const ew = rng.pick([1, 2, 3]);
  const ns = rng.pick([1, 2, 3].filter((n) => n !== ew));
  return { ew, ns };
}

/** The cards on the table, shuffled: the right one and two different wrong ones. */
export function smartHand(rng: { shuffle<T>(a: T[]): T[] }): RuleCard[] {
  const wrong = rng.shuffle([...WRONG_CARDS]).slice(0, HAND_SIZE - 1);
  return rng.shuffle([RIGHT_CARD, ...wrong]);
}

/** The line that explains why a wrong card left a car waiting. */
export const stuckLine = (card: RuleCard) =>
  card === 'empty'
    ? 'go.smart.stuck.empty'
    : card === 'both'
      ? 'go.smart.stuck.both'
      : 'go.smart.stuck.always';

// Layout -------------------------------------------------------------------------------------------------------------

/** A traffic light's tap box at scale 1, about its foot (`TrafficLight` in art.ts), and a vehicle's about its middle. */
export const LIGHT_HIT = { x: -60, y: -170, w: 120, h: 180 } as const;
export const CAR_HIT = { x: -80, y: -90, w: 160, h: 120 } as const;
/** The step between waiting vehicles in a line. */
export const CAR_PITCH = 170;

/** An upright phone: the view is much taller than wide. */
export const isTall = (v: Pick<View, 'w' | 'h'>) => v.h > v.w * 1.3;

export interface GoLayout {
  /** The road (the crossing's east–west road), and Whose light?'s two lanes. */
  roadY: number;
  laneY: Record<Lane, number>;
  /** The crossing's north–south road. */
  crossX: number;
  /** The light (east–west at the crossing, the car lane's at Whose light?) and the second one, with their scale. */
  light: { x: number; y: number; s: number };
  light2: { x: number; y: number; s: number };
  /** The front of a line: the first vehicle waits this far left of its light. */
  queueGap: number;
}

/**
 * Where the road, the lights and the waiting lines stand on view `v`. Sideways the 1024-wide scene keeps its places. On
 * an upright phone the light stands further right, so the line of three waiting cars fits on the 768-wide road; Whose
 * light?'s two lights stand full size (their tap boxes were 96 wide at 0.8); and the crossing moves right, so its second
 * light still fits.
 */
export function goLayout(v: Pick<View, 'w' | 'h'>, mode: GoMode): GoLayout {
  const tall = isTall(v);
  const roadY = v.h * (tall ? 0.62 : 0.66);
  const laneY = { car: v.h * 0.38, bike: v.h * (tall ? 0.62 : 0.68) };
  const crossX = v.w * (tall ? 0.66 : 0.62);
  const lineX = tall && mode !== 'walk' ? v.w * 0.8 : v.w * 0.55;
  if (mode === 'lanes') {
    const s = tall ? 1 : 0.8;
    return {
      roadY,
      laneY,
      crossX,
      light: { x: lineX, y: laneY.car - 20, s },
      light2: { x: lineX, y: laneY.bike - 20, s },
      queueGap: tall ? 145 : 120,
    };
  }
  const cross = isCross(mode);
  return {
    roadY,
    laneY,
    crossX,
    light: { x: cross ? crossX - 120 : lineX, y: roadY - 80, s: 1 },
    light2: { x: crossX + 130, y: roadY - 80, s: 1 },
    queueGap: tall && !cross ? 145 : 120,
  };
}

/** Smart light's three rule cards: right of the guide's corner, in the bottom third. Centers, width and height. */
export function smartCards(v: Pick<View, 'w' | 'h'>) {
  const left = 150;
  const right = v.w - 24;
  const gap = 20;
  const w = Math.min(300, (right - left - gap * 2) / 3);
  const h = Math.min(230, v.h * 0.3);
  const x0 = (left + right) / 2 - (w * 3 + gap * 2) / 2 + w / 2;
  return {
    w,
    h,
    spots: [0, 1, 2].map((i) => ({ x: x0 + i * (w + gap), y: v.h * 0.66 + (v.h * 0.34) / 2 - 6 })),
  };
}
