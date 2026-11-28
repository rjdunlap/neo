import type { ColorName } from '../../art/palette';
import type { ShapeKind } from '../../art/shapes';
import type { CritterName } from '../../art/critter';
import type { PropKind } from '../../art/props';
import type { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor, type BandLevels } from '../../progress/difficulty';
import type { Band } from '../../progress/bands';

export interface PatternPlan {
  /** The repeating unit, as symbol slots (0, 1, 2). */
  pattern: number[];
  kind: 'shape' | 'animal' | 'bell' | 'pair' | 'number' | 'stack';
  /** The empty car is in the first repeat (a missing middle) rather than at the end. */
  missing?: boolean;
  /** Two empty cars at the end. */
  two?: boolean;
  /** The train rolls into a tunnel after two repeats; the car that comes out is the empty one. */
  tunnel?: boolean;
  /** The question is which car is wrong, not what comes next: one extra car crept in (`extra`), or one car was swapped (`swap`, then she picks the piece that belongs). */
  odd?: 'extra' | 'swap';
  /** The question is about the structure of the pattern, shown as a model above the answer: pick the row that repeats the same way (`row`), or build the same pattern in other pieces (`build`). */
  match?: 'row' | 'build';
  /** A numbered train counts by one of these amounts. */
  numberSteps?: readonly number[];
  /** Level 20, "Start anywhere": a numbered train that may start at any number, not only a multiple of the step, with a gap after the first car. */
  startAnywhere?: boolean;
  /** Level 17, "Make your own": she picks a unit of one to three pieces and the train runs it round (`makeTrain`); nothing is wrong. */
  make?: boolean;
  /** Level 18, "Stairs": cars hold 1, 2, 3, 4 counters and the empty car holds one more; the pieces are counts (1–9), not pieces 0–2. */
  stairs?: boolean;
  /** Level 19, "Up and down": the steps a stair train may take (positive up, negative down), so stacks may go down and by two. */
  stackSteps?: readonly number[];
  /** Level 21, *Add three, add four*: she names the step first (`rule`), then fills the last car. */
  addRule?: boolean;
  name: string;
}

/** Level 20's steps: the amounts the numbered cars count by when the first car is any number. */
const START_STEPS = [2, 3, 4, 5, 10] as const;

/** Level 21's steps: the rule is "add 3" or "add 4". */
export const ADD_STEPS = [3, 4] as const;
/** Level 21's third rule chip: a near miss beside 3 and 4. */
export const ADD_NEAR = [2, 5] as const;
/** Level 21's starts: any number from 1 to 20, so the cars stay under 41. */
export const ADD_START = { min: 1, max: 20 } as const;

/** Level 19's steps: one or two, up or down. */
const STACK_STEPS = [-2, -1, 1, 2] as const;

export const PATTERN_PLANS: PatternPlan[] = [
  { pattern: [0, 1], kind: 'shape', name: 'AB: alternate two shapes' },
  { pattern: [0, 0, 1], kind: 'shape', name: 'AAB: two of one, then another' },
  { pattern: [0, 1, 1], kind: 'shape', name: 'ABB: one, then two of another' },
  { pattern: [0, 1, 2], kind: 'shape', name: 'ABC: repeat three shapes' },
  { pattern: [0, 1], kind: 'animal', name: 'Continue a pattern of animals' },
  { pattern: [0, 1, 2], kind: 'animal', missing: true, name: 'Find the missing car in the middle' },
  { pattern: [0, 1], kind: 'bell', name: 'Listen and continue two bell notes' },
  { pattern: [0, 1, 2], kind: 'bell', name: 'Listen and continue three bell notes' },
  { pattern: [0, 0, 1], kind: 'shape', two: true, name: 'Fill two cars in an AAB pattern' },
  { pattern: [0, 1, 2], kind: 'shape', tunnel: true, name: 'Count the cars in the tunnel' },
  { pattern: [0, 1, 2, 3], kind: 'pair', name: 'Color and shape on their own cycles' },
  { pattern: [], kind: 'number', numberSteps: [2, 5, 10], name: 'Count numbered cars by 2, 5, or 10' },
  { pattern: [0, 1], kind: 'shape', odd: 'extra', name: 'Find the car that does not belong' },
  { pattern: [0, 1, 2], kind: 'shape', odd: 'swap', name: 'Find the wrong car and fix the train' },
  {
    pattern: [0, 0, 1],
    kind: 'shape',
    match: 'row',
    name: 'Find the row with the same pattern in new pieces',
  },
  { pattern: [0, 0, 1], kind: 'shape', match: 'build', name: 'Build the same pattern in new pieces' },
  // Her own unit, so `pattern` is empty: the unit is whatever she makes.
  { pattern: [], kind: 'shape', make: true, name: 'Make your own pattern and watch it go round' },
  { pattern: [], kind: 'stack', stairs: true, name: 'Stairs: stacks that grow by one' },
  {
    pattern: [],
    kind: 'stack',
    stairs: true,
    stackSteps: STACK_STEPS,
    name: 'Up and down: stacks that step by one or two',
  },
  {
    pattern: [],
    kind: 'number',
    numberSteps: START_STEPS,
    startAnywhere: true,
    name: 'Start anywhere: numbered cars that do not start at the step',
  },
  {
    pattern: [],
    kind: 'number',
    numberSteps: ADD_STEPS,
    addRule: true,
    name: 'Add three, add four: find the rule, then the next number',
  },
];

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 1 },
  toddler: { min: 1, max: 1 },
  preschool: { min: 1, max: 6 },
  prek: { min: 3, max: 9 },
  school: { min: 8, max: PATTERN_PLANS.length },
};

export const patternPlan = (level: number) =>
  PATTERN_PLANS[Math.max(0, Math.min(PATTERN_PLANS.length - 1, level - 1))];

/**
 * The pet's lesson (docs/definitions/pet-lessons.md) opens the level preschool starts on (1, AB) and the one pre-K starts on
 * (3, ABB), on the round's own train: the pet reads it aloud and shows the part that repeats, then she reads the first two
 * repeats with the pet. School starts on the bell trains and has no lesson here.
 */
export const LESSONS: readonly number[] = [1, 3];

/** The level a band starts on: where the lesson opens a round by itself. */
export const opensBand = (band: Band, level: number) => levelsInOrder(rangeFor(LEVELS, band))[0] === level;

/** The cars the lesson reads, left to right: every car but the empty one(s) she fills afterwards. */
export const lessonCars = (sequence: readonly number[], targets: readonly number[]) =>
  sequence.map((_, i) => i).filter((i) => !targets.includes(i));

/** Choices under the train: one of each symbol, so every answer is on offer. */
export const CHOICES = 3;
/** What a round's three pieces are made of, so the same pattern comes in different things. Shape levels draw one of these. */
export const SHAPE_FAMILIES = ['shapes', 'fruit', 'flowers'] as const;
export type ShapeFamily = (typeof SHAPE_FAMILIES)[number];
/** Animal levels draw one of these trios; each trio is three different animals with their own voices. */
export const ANIMAL_TRIOS: readonly (readonly [CritterName, CritterName, CritterName])[] = [
  ['cat', 'cow', 'duck'],
  ['pig', 'dog', 'bunny'],
  ['bear', 'cat', 'pig'],
  ['duck', 'dog', 'cow'],
];

/** The fruit family's three pieces, in piece order. */
export const FRUITS: readonly (readonly [PropKind, ColorName])[] = [
  ['apple', 'red'],
  ['pear', 'green'],
  ['grapes', 'purple'],
];
/** The flower family's three colors, in piece order. */
export const FLOWERS: readonly ColorName[] = ['red', 'blue', 'yellow'];
/** The plain shape family's pieces as `symbol()` in `../shared` draws them: piece n is the nth color in the nth shape. */
const PLAIN_SHAPES = ['red circle', 'blue triangle', 'yellow square'] as const;
/** Bells are named by their pitch: piece 0 rings lowest (`sfx.bell(4 + piece * 3)`). */
const BELLS = ['low', 'middle', 'high'] as const;

/** What one piece is called when the train is said back: "cat", "apple", "red flower", "blue triangle", "high". */
export function pieceName(kind: PatternPlan['kind'], family: number | undefined, piece: number): string {
  const p = piece % 3;
  if (kind === 'bell') return BELLS[p];
  if (kind === 'animal')
    return (family === undefined ? (['cat', 'cow', 'duck'] as const) : ANIMAL_TRIOS[family])[p];
  if (family === 1) return FRUITS[p][0];
  if (family === 2) return `${FLOWERS[p]} flower`;
  return PLAIN_SHAPES[p];
}

/** The spoken reason after the answer that ends a round (TotoLogic P7): a line id and its slots. */
export interface PatternSaid {
  key:
    | 'pattern.why'
    | 'pattern.whyBells'
    | 'pattern.whyStack'
    | 'pattern.whyStep'
    | 'pattern.whyNumber'
    | 'pattern.whyAdd'
    | 'pattern.whyPair'
    | 'pattern.oddWhy';
  vars: Record<string, string | number>;
}

/**
 * What the train says back once its last car is right: the repeating unit once, "over and over" ("cat, cow, over and
 * over"), so a lucky tap becomes the rule and an ABC train of two-word pieces stays one short line. A numbered train names its step and its first four numbers; a color-and-shape train says each cycle on
 * its own; the extra-car level names the car that hopped off first. Built from the finished train (`sequence`), so the
 * extra car is left out and a swapped car is the piece that belongs.
 */
export function patternSaid(
  plan: PatternPlan,
  train: { sequence: readonly number[]; targets: readonly number[]; family?: number; look?: PairLook },
): PatternSaid {
  const { sequence } = train;
  if (plan.kind === 'stack') {
    if (!plan.stackSteps) return { key: 'pattern.whyStack', vars: { list: sequence.join(', ') } };
    const step = sequence[1] - sequence[0];
    return { key: 'pattern.whyStep', vars: { how: stepWords(step), list: sequence.join(', ') } };
  }
  if (plan.addRule)
    return { key: 'pattern.whyAdd', vars: { step: sequence[1] - sequence[0], list: sequence.join(', ') } };
  if (plan.kind === 'number') {
    return {
      key: 'pattern.whyNumber',
      vars: { step: sequence[1] - sequence[0], list: sequence.slice(0, 4).join(', ') },
    };
  }
  if (plan.kind === 'pair' && train.look) {
    const look = train.look;
    // Start where the shape pair starts, so the shapes are heard as a rule (circle, circle, triangle, triangle).
    const from = sequence[0] % 2;
    const four = sequence.slice(from, from + 4);
    return {
      key: 'pattern.whyPair',
      vars: {
        colors: four.map((p) => look.colors[pieceColor(p)]).join(', '),
        shapes: four.map((p) => look.shapes[pieceShape(p)]).join(', '),
      },
    };
  }
  const extra = plan.odd === 'extra' ? train.targets[0] : -1;
  const clean = sequence.filter((_, i) => i !== extra);
  const unit = clean.slice(0, plan.pattern.length);
  const list = unit.map((p) => pieceName(plan.kind, train.family, p)).join(', ');
  if (extra >= 0)
    return {
      key: 'pattern.oddWhy',
      vars: { piece: pieceName(plan.kind, train.family, sequence[extra]), list },
    };
  return { key: plan.kind === 'bell' ? 'pattern.whyBells' : 'pattern.why', vars: { list } };
}

/** The tunnel hides this many cars, so the car that comes out is `hidden mod unit` places on from the first. */
export const TUNNEL_HIDDEN = { min: 4, max: 7 } as const;
/** The tunnel arch she taps to hear the count again: a target like any car, so never under 100 units either way. */
export const TUNNEL_SIZE = { w: 100, h: 140 } as const;

/** Level 18: four cars show 1 more counter each, and the fifth is the empty car. */
export const STAIR_CARS = 5;
/** Level 19's most counters in a stack: the five-frame's two full rows. */
export const STACK_TOP = 10;

/** A stack step said aloud: "one more", "two fewer". */
export function stepWords(step: number): string {
  return `${Math.abs(step) === 1 ? 'one' : 'two'} ${step > 0 ? 'more' : 'fewer'}`;
}

/** The most counters a stack holds: the five-frame is two rows of five, the answer's "one too many" included. */
export const STACK_MAX = 9;
/** A stair train may start at 1 to 4, so the answer is 5 to 8 and its "too many" neighbour is at most 9. */
export const STAIR_START = { min: 1, max: 4 } as const;

/**
 * A stair train: four cars of start, start + 1, …, then the empty car with one more. The three stacks on offer are the
 * answer, the same as the last car (no growth) and one too many, in a shuffled order, so the answer is as often in the
 * middle as at either end and is found by seeing the stack grow.
 */
function stairsTrain(
  rng: Rng,
  steps?: readonly number[],
): { sequence: number[]; targets: number[]; choices: number[][] } {
  if (steps) return stepStairs(steps, rng);
  const start = rng.int(STAIR_START.min, STAIR_START.max);
  const sequence = Array.from({ length: STAIR_CARS }, (_, i) => start + i);
  const answer = sequence[STAIR_CARS - 1];
  return {
    sequence,
    targets: [STAIR_CARS - 1],
    choices: [rng.shuffle([answer - 1, answer, answer + 1])],
  };
}

/**
 * An up-and-down stair train: four cars that step by one or two, up or down, all stacks 1 to 10, then the empty car.
 * The stacks on offer are the answer, "the step the other way" (the car before the last) and one off the answer, in a
 * shuffled order, so the step is found by seeing it, not by where the answer sits.
 */
function stepStairs(
  steps: readonly number[],
  rng: Rng,
): { sequence: number[]; targets: number[]; choices: number[][] } {
  const step = rng.pick(steps);
  const run = (STAIR_CARS - 1) * Math.abs(step);
  // The whole train, answer included, stays within 1 to STACK_TOP.
  const low = step > 0 ? 1 : 1 + run;
  const high = step > 0 ? STACK_TOP - run : STACK_TOP;
  const start = rng.int(low, high);
  const sequence = Array.from({ length: STAIR_CARS }, (_, i) => start + i * step);
  const answer = sequence[STAIR_CARS - 1];
  const otherWay = sequence[STAIR_CARS - 3];
  const near = [answer - 1, answer + 1].filter((n) => n >= 1 && n <= STACK_TOP && n !== otherWay);
  return {
    sequence,
    targets: [STAIR_CARS - 1],
    choices: [rng.shuffle([answer, otherWay, rng.pick(near)])],
  };
}

/**
 * Level 20: a numbered train whose first car is any number from 1 up that is not a multiple of the step (13, 15, 17, 19
 * by twos), so the step is found from the gaps between cars, not from where they start. The empty car is any car after
 * the first. The wrong numbers are the previous car, the previous car plus one (the common error), the answer one too big or too small, and the car after (skipping one), two
 * of them drawn at random, so the answer is sometimes the smallest and sometimes the largest.
 */
function startAnywhereTrain(
  steps: readonly number[],
  rng: Rng,
): { sequence: number[]; targets: number[]; choices: number[][] } {
  const step = rng.pick(steps);
  const last = NUMBER_TOP - step * (START_CARS - 1);
  const starts = Array.from({ length: last }, (_, i) => i + 1).filter((n) => n % step !== 0);
  const start = rng.pick(starts);
  const sequence = Array.from({ length: START_CARS }, (_, i) => start + step * i);
  const target = rng.int(1, START_CARS - 1);
  const answer = sequence[target];
  const before = sequence[target - 1];
  const near = [
    ...new Set([before, before + 1, before + step + 1, before + step - 1, before + 2 * step]),
  ].filter((n) => n > 0 && n <= NUMBER_TOP && n !== answer);
  const wrong = rng.shuffle(near).slice(0, CHOICES - 1);
  return { sequence, targets: [target], choices: [rng.shuffle([answer, ...wrong])] };
}

/** Level 21's train: six cars, the same as level 20, so the numbers stay large on a phone. */
export const ADD_CARS = 6;

/** Level 21's rule question: the step the cars add, and the three jump chips on offer (+3 and +4 always among them). */
export interface AddRule {
  step: number;
  choices: number[];
}

/**
 * Level 21: six numbered cars that add 3 or 4 each time from a start of 1 to 20, the last car empty. Before the number,
 * she names the rule on one of three jump chips: 3 and 4 are always offered (so the chips never give it away) and the
 * third is 2 or 5. With steps of 3 and 4, "the last car plus the other step" is always the answer one off, so it is
 * always a wrong number on offer; the second is the car before, one step too far, or one off the other way.
 */
function addRuleTrain(
  steps: readonly number[],
  rng: Rng,
): { sequence: number[]; targets: number[]; choices: number[][]; rule: AddRule } {
  const step = rng.pick(steps);
  const start = rng.int(ADD_START.min, ADD_START.max);
  const sequence = Array.from({ length: ADD_CARS }, (_, i) => start + step * i);
  const answer = sequence[ADD_CARS - 1];
  const last = sequence[ADD_CARS - 2];
  const otherStep = ADD_STEPS[0] + ADD_STEPS[1] - step;
  const wrongStep = last + otherStep;
  const second = rng.pick([last, answer + step, 2 * answer - wrongStep]);
  const rule = { step, choices: rng.shuffle([ADD_STEPS[0], ADD_STEPS[1], rng.pick(ADD_NEAR)]) };
  return { sequence, targets: [ADD_CARS - 1], choices: [rng.shuffle([answer, wrongStep, second])], rule };
}

/** The rule hint counts on across the first gap: from the first car, each number up to the second ("5, 6, 7"). */
export const countOn = (from: number, step: number): number[] =>
  Array.from({ length: step }, (_, i) => from + i + 1);

/** A color-and-shape train offers all four pieces of its two colors and two shapes. */
export const PAIR_CHOICES = 4;
/** A color-and-shape train's cars: two full repeats of four and the car to fill. */
export const PAIR_CARS = 9;

const PAIR_COLORS: readonly ColorName[] = ['red', 'blue', 'yellow', 'green', 'purple'];
const PAIR_SHAPES: readonly ShapeKind[] = ['circle', 'triangle', 'square'];

/** A color-and-shape piece is 0–3: the color is `piece % 2` (a cycle of two), the shape `floor(piece / 2)` (a cycle of two, held for two cars). */
export const pieceColor = (piece: number) => piece % 2;
export const pieceShape = (piece: number) => Math.floor(piece / 2);
/** What a color-and-shape train looks like this round. */
export interface PairLook {
  colors: [ColorName, ColorName];
  shapes: [ShapeKind, ShapeKind];
}

/** The highest number a numbered train shows, so every car reads as a number she counts with. */
export const NUMBER_TOP = 100;
/** A numbered train's length. */
export const NUMBER_CARS = 7;
/** Level 20's train is one car shorter, so the numbers stay large on a phone. */
export const START_CARS = 6;

/**
 * A numbered train: it starts at a multiple of the step that is not the step itself (12, 14, 16… by twos), the empty car
 * can sit anywhere after the first two, and the two wrong numbers are drawn from the near misses (one step back, one step
 * on, one off), so the answer is not always the smallest choice and is found by counting.
 */
function numberTrain(
  steps: readonly number[],
  rng: Rng,
  anywhere = false,
): { sequence: number[]; targets: number[]; choices: number[][] } {
  if (anywhere) return startAnywhereTrain(steps, rng);
  const step = rng.pick(steps);
  const highest = Math.floor((NUMBER_TOP - step * (NUMBER_CARS - 1)) / step);
  const start = step * rng.int(2, highest);
  const sequence = Array.from({ length: NUMBER_CARS }, (_, i) => start + step * i);
  const target = rng.int(2, NUMBER_CARS - 1);
  const answer = sequence[target];
  const near = [answer - step, answer + step, answer - 1, answer + 1].filter((n) => n > 0 && n <= NUMBER_TOP);
  const wrong = rng.shuffle(near).slice(0, CHOICES - 1);
  return { sequence, targets: [target], choices: [rng.shuffle([answer, ...wrong])] };
}

/**
 * A color-and-shape train: the color alternates (a cycle of two) while the shape changes every second car (a cycle of two
 * held for two), so the pair repeats every four cars and neither attribute explains the other. Eight cars show and the ninth
 * place can be anywhere after the first, so a car four places away always shows the answer. The four choices are every
 * combination of the two colors and two shapes: the answer, the right color in the wrong shape, the right shape in the wrong
 * color, and neither, in a shuffled order.
 */
function pairTrain(rng: Rng): { sequence: number[]; targets: number[]; choices: number[][]; look: PairLook } {
  const start = rng.int(0, 3);
  const sequence = Array.from({ length: PAIR_CARS }, (_, i) => (start + i) % 4);
  const look: PairLook = {
    colors: rng.shuffle([...PAIR_COLORS]).slice(0, 2) as [ColorName, ColorName],
    shapes: rng.shuffle([...PAIR_SHAPES]).slice(0, 2) as [ShapeKind, ShapeKind],
  };
  return { sequence, targets: [rng.int(1, PAIR_CARS - 1)], choices: [rng.shuffle([0, 1, 2, 3])], look };
}

/**
 * A tunnel train: two full repeats, then the tunnel hides 4 to 7 more cars, then the empty car rolls out. The car is the
 * repeat's place `(6 + hidden) mod unit`, so she counts the hidden cars and jumps whole units; it is the car just before
 * the tunnel in only one round of four. The cars shown are the first six; the tunnel is not a car in `sequence`.
 */
function tunnelTrain(
  plan: PatternPlan,
  rng: Rng,
): { sequence: number[]; targets: number[]; choices: number[][]; hidden: number } {
  const tokens = rng.shuffle([0, 1, 2]);
  const unit = plan.pattern.length;
  const hidden = rng.int(TUNNEL_HIDDEN.min, TUNNEL_HIDDEN.max);
  const sequence = Array.from(
    { length: unit * 2 + 1 },
    (_, i) => tokens[plan.pattern[(i < unit * 2 ? i : unit * 2 + hidden) % unit]],
  );
  return { sequence, targets: [sequence.length - 1], choices: [[0, 1, 2]], hidden };
}

/**
 * A train for one round: the symbols on each car, and which cars start empty. The pattern shows two full repeats, then
 * the train runs on part of the way into the next one (`phase` cars) before the empty car, so the car to fill can be any
 * place in the repeat rather than always a copy of the first car. Level 6's gap sits anywhere but the very start of a
 * repeat. The tunnel level (10) shows six cars, then the tunnel, then the empty car. Choices are the three pieces in a fixed order (the bells sound by their place), so every
 * piece on the train is on offer, the near misses included.
 */
export function buildTrain(
  plan: PatternPlan,
  rng: Rng,
): {
  sequence: number[];
  targets: number[];
  choices: number[][];
  look?: PairLook;
  hidden?: number;
  family?: number;
  shown?: number[];
  rule?: AddRule;
} {
  if (plan.addRule && plan.numberSteps) return addRuleTrain(plan.numberSteps, rng);
  if (plan.numberSteps) return numberTrain(plan.numberSteps, rng, plan.startAnywhere);
  if (plan.stairs) return stairsTrain(rng, plan.stackSteps);
  if (plan.kind === 'pair') return pairTrain(rng);
  const train = plan.odd ? oddTrain(plan, rng) : plan.tunnel ? tunnelTrain(plan, rng) : plainTrain(plan, rng);
  // Drawn last, so the cars and gaps of a seed do not depend on what they are made of.
  const family =
    plan.kind === 'shape'
      ? rng.int(0, SHAPE_FAMILIES.length - 1)
      : plan.kind === 'animal'
        ? rng.int(0, ANIMAL_TRIOS.length - 1)
        : undefined;
  return { ...train, family };
}

/** A spot-the-mistake train's length: three repeats of an ABC unit fill nine cars. */
export const ODD_CARS = { extra: 7, swap: 9 } as const;

/**
 * A train with a mistake in it. `extra`: three repeats of AB with the third piece slipped in somewhere in the middle (seven
 * cars); it shows once, so it is the only car that does not belong, and taking it out leaves a perfect pattern. `swap`: nine
 * cars of ABC with one car showing a wrong piece (`shown`), while `sequence` keeps the car that belongs there; the other
 * eight cars show each place of the unit at least twice, so the fix is certain. `targets` is the car to find.
 */
function oddTrain(
  plan: PatternPlan,
  rng: Rng,
): { sequence: number[]; targets: number[]; choices: number[][]; shown?: number[] } {
  const tokens = rng.shuffle([0, 1, 2]);
  const unit = plan.pattern.length;
  if (plan.odd === 'extra') {
    const sequence = Array.from({ length: unit * 3 }, (_, i) => tokens[plan.pattern[i % unit]]);
    const at = rng.int(1, sequence.length - 1);
    sequence.splice(at, 0, tokens[2]);
    return { sequence, targets: [at], choices: [[0, 1, 2]] };
  }
  const sequence = Array.from({ length: ODD_CARS.swap }, (_, i) => tokens[plan.pattern[i % unit]]);
  const at = rng.int(0, sequence.length - 1);
  const shown = sequence.slice();
  shown[at] = rng.pick([0, 1, 2].filter((p) => p !== sequence[at]));
  return { sequence, targets: [at], choices: [[0, 1, 2]], shown };
}

function plainTrain(
  plan: PatternPlan,
  rng: Rng,
): { sequence: number[]; targets: number[]; choices: number[][] } {
  const tokens = rng.shuffle([0, 1, 2]);
  const unit = plan.pattern.length;
  // Two empty cars may start at slot 0 or 1 (nine cars at most); a missing-middle train shows no extra cars.
  const phase = plan.missing ? 0 : rng.int(0, plan.two ? 1 : unit - 1);
  const length = unit * 2 + phase + (plan.two ? 2 : 1);
  const sequence = Array.from({ length }, (_, i) => tokens[plan.pattern[i % unit]]);
  let targets: number[];
  if (plan.two) targets = [length - 2, length - 1];
  else if (plan.missing) targets = [rng.int(0, 1) * unit + rng.int(1, unit - 1)];
  else targets = [length - 1];
  return { sequence, targets, choices: targets.map(() => [0, 1, 2]) };
}

/**
 * The choice that fills the car being asked for (the couch bot and the how-to card's ghost finger): the symbol the pattern
 * puts there. Always one of the `CHOICES` on offer.
 */
export const wantedChoice = (
  sequence: readonly number[],
  targets: readonly number[],
  choices: readonly (readonly number[])[],
  target: number,
): number => choices[target].indexOf(sequence[targets[target]]);

/** The model's cars and every row's cars in the same-pattern levels. */
export const MATCH_CARS = 6;
/** The units a model can repeat (each divides six cars); a row shares its model's unit only when it is the answer. */
export const MATCH_UNITS: readonly (readonly number[])[] = [
  [0, 1],
  [0, 0, 1],
  [0, 1, 1],
  [0, 1, 2],
];

/** A train's structure with the pieces forgotten: each piece renamed by when it first shows (so cat, cat, cow and A, A, B agree). */
export function structure(cars: readonly number[]): string {
  const seen: number[] = [];
  return cars
    .map((c) => {
      if (!seen.includes(c)) seen.push(c);
      return seen.indexOf(c);
    })
    .join('');
}

/**
 * Which pieces may go in the next car of a build: one that is the same as an earlier car exactly where the model's cars are
 * the same, and different exactly where they differ. Any animals that keep the model's structure are right, not one fixed
 * assignment, and some piece always fits (at most three roles, three pieces).
 */
export function validPieces(model: readonly number[], placed: readonly number[]): number[] {
  const k = placed.length;
  return [0, 1, 2].filter((p) => placed.every((q, j) => (model[j] === model[k]) === (q === p)));
}

export interface MatchRound {
  /** The model's cars, as pieces 0–2 of the model's own kind (shapes). */
  model: number[];
  /** Level 15: three rows of animal pieces (0–2); `answer` is the row that repeats the model's way. */
  rows: number[][];
  answer: number;
  /** Which animal trio the rows and the tray use. */
  trio: number;
}

/** One train of a unit, its pieces renamed by a shuffle so no two rows or the model share their assignment. */
const cars = (unit: readonly number[], rng: Rng): number[] => {
  const names = rng.shuffle([0, 1, 2]);
  return Array.from({ length: MATCH_CARS }, (_, i) => names[unit[i % unit.length]]);
};

/**
 * The same-pattern levels: a model (shapes) and, for the row level, three rows of animals of which exactly one repeats the
 * model's way; the others repeat other units, so each is a near miss in structure.
 */
export function buildMatch(rng: Rng): MatchRound {
  const unit = rng.pick(MATCH_UNITS);
  const others = rng.shuffle(MATCH_UNITS.filter((u) => u !== unit)).slice(0, 2);
  const options = rng.shuffle([unit, ...others]);
  return {
    model: cars(unit, rng),
    rows: options.map((u) => cars(u, rng)),
    answer: options.indexOf(unit),
    trio: rng.int(0, ANIMAL_TRIOS.length - 1),
  };
}

/** Level 17: a unit is one to three of the round's three pieces, in the order she chose them. */
export const MAKE_UNIT_MAX = 3;
/** Level 17: the train runs her unit round this many times (at most nine cars, what a row holds). */
export const MAKE_REPEATS = 3;

/** The unit after she taps `piece` in the tray: it joins the end, unless the unit is already full (then nothing changes). */
export const addToUnit = (unit: readonly number[], piece: number): number[] =>
  unit.length < MAKE_UNIT_MAX && piece >= 0 && piece < CHOICES ? [...unit, piece] : [...unit];

/** The unit after she taps the car at `at` in it: that car comes out and the rest close up. */
export const removeFromUnit = (unit: readonly number[], at: number): number[] =>
  unit.filter((_, i) => i !== at);

/** Go works for any unit of one to three pieces; an empty unit has nothing to run. */
export const canGo = (unit: readonly number[]): boolean => unit.length >= 1 && unit.length <= MAKE_UNIT_MAX;

/** The cars of the train that runs her unit round `MAKE_REPEATS` times. */
export const makeTrain = (unit: readonly number[]): number[] =>
  Array.from({ length: unit.length * MAKE_REPEATS }, (_, i) => unit[i % unit.length]);

/** What the pet says once the train has run: her unit by name, then "again!" (a slotted line, so it stays on device speech). */
export const madeList = (family: number, unit: readonly number[]): string =>
  unit.map((p) => pieceName('shape', family, p)).join(', ');

/** At most this many cars stand in one row of an upright train; a longer train wraps onto rows below. */
export const UPRIGHT_ROW = 5;
const ROW_PITCH = 210;

export interface TrainLayout {
  /** Each slot's centre (cars in order, the tunnel taking a slot of its own). */
  slots: { x: number; y: number }[];
  /** A track under each row of cars. */
  tracks: { y: number; x0: number; x1: number }[];
  choices: { x: number; y: number }[];
  replay: { x: number; y: number };
  confirm: { x: number; y: number };
}

/**
 * Where the classic train scene puts its cars, choices and buttons (pure, so a test reads it at every view). Sideways the
 * cars share one track across the width. On a phone held upright (768 wide) a long train wraps onto rows of up to five
 * cars, starting right of Home and help, each 120 units apart, and level 7's confirm button stands under the choices.
 * `wrap` is false where hop arcs join the cars (level 21), which stay on one track.
 */
export function trainLayout(
  v: { w: number; h: number },
  slots: number,
  choices: number,
  wrap = true,
): TrainLayout {
  const upright = v.h > v.w && v.w < 900;
  const choiceAt = Array.from({ length: choices }, (_, i) => ({
    x: v.w / 2 + (i - (choices - 1) / 2) * 170,
    y: v.h * 0.76,
  }));
  const replay = { x: v.w - 70, y: 70 };
  if (!upright || !wrap || slots <= UPRIGHT_ROW) {
    const y = v.h * 0.4;
    // Upright, a single row reaches nearer the edges so six cars (level 21) stay 118 apart.
    const m = upright ? 30 : 55;
    return {
      slots: Array.from({ length: slots }, (_, i) => ({ x: m + ((i + 0.5) * (v.w - 2 * m)) / slots, y })),
      tracks: [{ y: y + 80, x0: 35, x1: v.w - 35 }],
      choices: choiceAt,
      replay,
      confirm: upright ? { x: v.w / 2, y: v.h * 0.76 + 150 } : { x: v.w - 90, y: v.h * 0.76 },
    };
  }
  const rows = Math.ceil(slots / UPRIGHT_ROW);
  const perRow = Math.ceil(slots / rows);
  const x0 = 130,
    x1 = v.w - 40;
  const pitch = Math.min((x1 - x0) / UPRIGHT_ROW, 150);
  const last = v.h * 0.58 - 110;
  const rowY = (r: number) => last - (rows - 1 - r) * ROW_PITCH;
  return {
    slots: Array.from({ length: slots }, (_, i) => {
      const r = Math.floor(i / perRow),
        k = i % perRow;
      return { x: x0 + (x1 - x0 - perRow * pitch) / 2 + (k + 0.5) * pitch, y: rowY(r) };
    }),
    tracks: Array.from({ length: rows }, (_, r) => ({ y: rowY(r) + 80, x0: x0 - 10, x1: x1 + 10 })),
    choices: choiceAt,
    replay,
    confirm: { x: v.w / 2, y: v.h * 0.76 + 150 },
  };
}
