import { spread } from '../../engine/view';
import { swatch, type Swatch } from '../../art/palette';
import type { BandLevels } from '../../progress/difficulty';

export interface SizePlan {
  count: number;
  order: 'big' | 'small';
  mode: 'pick' | 'line' | 'cycle' | 'fit' | 'insert' | 'hidden' | 'ribbon' | 'dino';
  name: string;
  /** *Darkest first*: the ranks are shades of one colour (rank 0 the darkest), every friend one size, and a second line runs lightest first. */
  shade?: boolean;
  /** Some questions ask for the middle one. */
  middle?: boolean;
  /** *Big one, little one*: the big one, then the little one, then the big one again, in plain words. */
  bigLittle?: boolean;
  /** *Nose to tail* only: which painted pack the round uses (`DINO_PACKS`); level 18's first pack when absent. */
  dinoPack?: 1 | 2;
  /** *All in one yard* only: each round deals four from both painted packs (`MIX_DEALS`) at one scale (`MIX_SPAN_M`). */
  dinoMix?: true;
}
export const SIZE_PLANS: readonly SizePlan[] = [
  { count: 2, order: 'big', mode: 'pick', name: 'Find the bigger of two friends' },
  { count: 2, order: 'small', mode: 'pick', name: 'Find the smaller of two friends' },
  { count: 3, order: 'big', mode: 'pick', name: 'Find the biggest of three friends' },
  { count: 4, order: 'small', mode: 'pick', name: 'Find the smallest of four friends' },
  { count: 3, order: 'small', mode: 'line', name: 'Line up three friends, smallest first' },
  { count: 3, order: 'big', mode: 'line', name: 'Line up three friends, biggest first' },
  { count: 5, order: 'small', mode: 'line', name: 'Line up five friends, smallest first' },
  { count: 5, order: 'big', mode: 'line', name: 'Line up five friends, biggest first' },
];
/**
 * Levels with high IDs, placed among the first eight by a band's `order`: 17 *Two in a line*, 10 *Big, middle, little*,
 * 9 *Big one, little one* (lap second, toddler first) and 16 *Big duck, little duck* (lap first).
 */
export const TWO_IN_A_LINE: SizePlan = {
  count: 2,
  order: 'small',
  mode: 'line',
  name: 'Line up two friends, smaller first',
};
export const MIDDLE_ONE: SizePlan = {
  count: 3,
  order: 'big',
  mode: 'pick',
  middle: true,
  name: 'Find the middle-sized friend of three',
};
export const BIG_LITTLE: SizePlan = {
  count: 2,
  order: 'big',
  mode: 'pick',
  bigLittle: true,
  name: 'Tap the big one, then the little one',
};
export const SIZE_CYCLE: SizePlan = {
  count: 1,
  order: 'big',
  mode: 'cycle',
  name: 'Tap one friend to make it bigger, then smaller',
};
/** 11 *Who fits?* (preschool top and pre-K, after 6): a bed, a chair, a bowl and a door, each fitting exactly one of three friends. */
export const WHO_FITS: SizePlan = {
  count: 3,
  order: 'big',
  mode: 'fit',
  name: 'Tap the friend who fits the bed, chair, bowl and door',
};
/** 12 *Where does this one go?* (pre-K top, school first): a fifth friend dragged into its gap in an ordered line of four. */
export const WHERE_DOES_IT_GO: SizePlan = {
  count: 5,
  order: 'small',
  mode: 'insert',
  name: 'Put a fifth friend into its place in a line of four',
};
/** 15 *Darkest first* (pre-K top and school, after 8): five friends of one size in five shades, darkest first, then lightest first. */
export const DARKEST_FIRST: SizePlan = {
  count: 5,
  order: 'small',
  mode: 'line',
  shade: true,
  name: 'Line up five friends by shade, darkest first, then lightest first',
};
/** 13 *Hidden heights* (school, after 12): friends behind a fence, only their boots showing, sorted littlest first by pair tests; four friends, then five. */
export const HIDDEN_HEIGHTS: SizePlan = {
  count: 4,
  order: 'small',
  mode: 'hidden',
  name: 'Behind a fence, tap pairs to swap them into order, four friends then five, littlest first',
};
/** 14 *The measuring ribbon* (school, after 13): two friends on different footing, compared with a ribbon carried from one to the other; four pairs. */
export const MEASURING_RIBBON: SizePlan = {
  count: 2,
  order: 'big',
  mode: 'ribbon',
  name: 'Measure two friends on a bank and a stump with a ribbon, then tap the taller',
};
/** 18 *Nose to tail* (school, after 15): painted dinosaur cutouts on stands, rolled nose to a start post by length (`dinos.ts`). */
export const NOSE_TO_TAIL: SizePlan = {
  count: 3,
  order: 'small',
  mode: 'dino',
  name: 'Line up painted dinosaurs by length, nose to tail, shortest first then longest first',
};
/** 19 *Little claws to long necks* (school, after 18): level 18's yard with a second painted pack (`DINOS_2`). */
export const LITTLE_TO_LONG: SizePlan = {
  count: 3,
  order: 'small',
  mode: 'dino',
  name: 'Line up a second set of painted dinosaurs by length, nose to tail, shortest first then longest first',
  dinoPack: 1,
};
/** 20 *A swan in the parade* (school, after 19): a flying mute swan with three painted dinosaurs (`DINOS_3`). */
export const SWAN_PARADE: SizePlan = {
  count: 3,
  order: 'small',
  mode: 'dino',
  name: 'Line up a flying swan with painted dinosaurs by length, nose to tail, shortest first then longest first',
  dinoPack: 2,
};
/** 21 *All in one yard* (school, after 20): levels 18 and 19's packs mixed, a new four each round, drawn to one 26 m scale. */
export const ALL_IN_ONE_YARD: SizePlan = {
  count: 3,
  order: 'small',
  mode: 'dino',
  name: 'Line up four painted dinosaurs from both sets, drawn to one scale, by length, nose to tail, shortest first then longest first',
  dinoMix: true,
};
const HIGH_LEVELS: Record<number, SizePlan> = {
  9: BIG_LITTLE,
  10: MIDDLE_ONE,
  11: WHO_FITS,
  12: WHERE_DOES_IT_GO,
  13: HIDDEN_HEIGHTS,
  14: MEASURING_RIBBON,
  15: DARKEST_FIRST,
  16: SIZE_CYCLE,
  17: TWO_IN_A_LINE,
  18: NOSE_TO_TAIL,
  19: LITTLE_TO_LONG,
  20: SWAN_PARADE,
  21: ALL_IN_ONE_YARD,
};
export const sizePlan = (level: number): SizePlan =>
  HIGH_LEVELS[level] ?? SIZE_PLANS[Math.max(0, Math.min(SIZE_PLANS.length - 1, level - 1))];
/** How many questions a pick level asks: three at *Big one, little one*, otherwise four (one per prop at *Who fits?*). */
export const pickRounds = (plan: SizePlan): number => (plan.bigLittle ? 3 : 4);

export type SizeAsk = 'big' | 'middle' | 'small';
/** The four questions of *Big, middle, little*: at least two ask for the middle, so it is not the only answer. */
export function middleAsks(rng: { shuffle<T>(a: T[]): T[]; pick<T>(a: readonly T[]): T }): SizeAsk[] {
  const extra = rng.pick(['big', 'small'] as const),
    other = rng.pick(['big', 'middle', 'small'] as const);
  return rng.shuffle<SizeAsk>(['middle', 'middle', extra, other]);
}
/**
 * *Who fits?*: the four props in the order they are asked, each sized as a fixed multiple of the friend who fits it (its main
 * measure over that friend's height): a bed as long as the friend lying down, a chair whose back reaches its shoulders, a bowl it
 * sits in, a door it walks through. Goldilocks without the house.
 */
export type FitProp = 'bed' | 'chair' | 'bowl' | 'door';
export const FIT_PROPS: readonly { kind: FitProp; ratio: number }[] = [
  { kind: 'bed', ratio: 1.35 },
  { kind: 'chair', ratio: 0.8 },
  { kind: 'bowl', ratio: 0.9 },
  { kind: 'door', ratio: 1.2 },
];
/** A prop's main measure (the bed's length, the chair's and door's height, the bowl's width) for the friend `height` tall who fits it. */
export const propSize = (kind: FitProp, height: number): number =>
  FIT_PROPS.find((p) => p.kind === kind)!.ratio * height;
/**
 * Which of the three friends fits each of the four props: one rank per prop, never the same twice running, so "always the
 * biggest" fails, and every rank fits at least once.
 */
export function fitAsks(rng: { shuffle<T>(a: T[]): T[]; pick<T>(a: readonly T[]): T }): SizeAsk[] {
  const all: SizeAsk[] = ['big', 'middle', 'small'];
  const asks = rng.shuffle([...all]);
  asks.push(rng.pick(all.filter((a) => a !== asks[asks.length - 1])));
  return asks;
}
/** How a friend fares at a prop: it fits, or hangs over the end (too big), or vanishes into it (too little). */
export const fitTry = (rank: number, fitting: number): 'fits' | 'big' | 'little' =>
  rank === fitting ? 'fits' : rank > fitting ? 'big' : 'little';

/**
 * *Where does this one go?*: four questions, each a newcomer's rank among five friends of the five steps and the line's order.
 * Two lines run smallest first and two biggest first, and in at least two the newcomer belongs inside the line, not at an end.
 */
export interface InsertAsk {
  rank: number;
  order: 'big' | 'small';
}
export function insertAsks(rng: { shuffle<T>(a: T[]): T[]; pick<T>(a: readonly T[]): T }): InsertAsk[] {
  const inner = [1, 2, 3] as const,
    any = [0, 1, 2, 3, 4] as const;
  const ranks = rng.shuffle([rng.pick(inner), rng.pick(inner), rng.pick(any), rng.pick(any)]);
  const orders = rng.shuffle<'big' | 'small'>(['small', 'small', 'big', 'big']);
  return ranks.map((rank, i) => ({ rank, order: orders[i] }));
}
/** The four friends already in the line, in line order: every rank of five but the newcomer's. */
export const insertLine = (ask: InsertAsk): number[] => sizeOrder(5, ask.order).filter((r) => r !== ask.rank);
/** The gap the newcomer belongs in (0 before the first friend of the line, 4 after the last): the one between the one smaller and the one bigger. */
export const insertGapFor = (ask: InsertAsk): number =>
  insertLine(ask).filter((r) => (ask.order === 'small' ? r < ask.rank : r > ask.rank)).length;
/** The middle of each of the five gaps of a closed line of four friends standing at `rest`, both ends included. */
export function gapMids(rest: number[]): number[] {
  const step = rest[1] - rest[0];
  return [
    rest[0] - step / 2,
    ...rest.slice(1).map((x, i) => (rest[i] + x) / 2),
    rest[rest.length - 1] + step / 2,
  ];
}
/**
 * The gap a carried friend at (x, y) (its feet, as `draggable` reports it) is over: the nearest middle of the closed line's
 * gaps, so a gap opening under the finger never changes which gap is nearest; null when it is not beside the line.
 */
export function insertGap(x: number, y: number, rest: number[], lineY: number): number | null {
  if (y < lineY - 230 || y > lineY + 80) return null;
  const mids = gapMids(rest),
    half = (rest[1] - rest[0]) / 2;
  if (x < mids[0] - half || x > mids[mids.length - 1] + half) return null;
  let best = 0;
  mids.forEach((m, i) => {
    if (Math.abs(x - m) < Math.abs(x - mids[best])) best = i;
  });
  return best;
}
/**
 * Where the friends of the line stand: at `rest` with no gap open, otherwise on five evenly spread places with `gap` left empty.
 * Returns the four line friends' x and the open gap's middle.
 */
export function insertLayout(w: number, gap: number | null) {
  const five = spread(5, 165, w - 40, 175),
    rest = spread(4, 165, w - 40, 175);
  return {
    rest,
    five,
    xs: gap === null ? rest : rest.map((_, i) => five[i < gap ? i : i + 1]),
    openW: five[1] - five[0],
  };
}
/**
 * Why a wrong gap is wrong, said of the one friend beside it that shows it: dropped too early, the friend after the gap comes
 * before the newcomer; too late, the friend before the gap comes after it. `friend` is that friend's place in the line, `cmp`
 * how the newcomer compares with it, and `side` where it goes, so the words point to the right gap.
 */
export function insertWhy(
  ask: InsertAsk,
  gap: number,
): { friend: number; cmp: 'bigger' | 'smaller'; side: 'after' | 'before' } | null {
  const right = insertGapFor(ask);
  if (gap === right) return null;
  const line = insertLine(ask),
    friend = gap < right ? gap : gap - 1;
  return {
    friend,
    cmp: ask.rank > line[friend] ? 'bigger' : 'smaller',
    side: gap < right ? 'after' : 'before',
  };
}

/**
 * *Hidden heights*: the lines of a round (four friends, then five) and the boots' colours. A line is the friends' ranks in
 * place order, left to right; the friends are sorted when it reads littlest first. The boots are one size for everyone, so
 * nothing but a pair test tells their heights.
 */
export const HIDDEN_LINES = [4, 5] as const;
export const BOOT_COLORS = ['red', 'blue', 'yellow', 'green', 'purple'] as const;
export const isSorted = (line: readonly number[]): boolean =>
  line.every((r, i) => i === 0 || line[i - 1] < r);
/** How many pairs stand the wrong way round: each swap of mixed-up neighbours mends exactly one. */
export function inversions(line: readonly number[]): number {
  let n = 0;
  for (let i = 0; i < line.length; i++) for (let j = i + 1; j < line.length; j++) if (line[i] > line[j]) n++;
  return n;
}
/** A line's seeded start: a shuffle at least two swaps from sorted, so the gate never opens on a lucky first look. */
export function hiddenStart(rng: { shuffle<T>(a: T[]): T[] }, count: number): number[] {
  for (;;) {
    const line = rng.shuffle(Array.from({ length: count }, (_, i) => i));
    if (inversions(line) >= 2) return line;
  }
}
/**
 * The pair test, the only thing the fence lets through: the friends at places `a` and `b` swap iff the left one is the
 * bigger, so a test never makes the line worse and says nothing about heights but which of the two is bigger.
 */
export function pairTest(
  line: readonly number[],
  a: number,
  b: number,
): { line: number[]; swapped: boolean } {
  const [l, r] = a < b ? [a, b] : [b, a],
    next = [...line];
  if (line[l] < line[r]) return { line: next, swapped: false };
  [next[l], next[r]] = [next[r], next[l]];
  return { line: next, swapped: true };
}
/** The hint after a second wrong gate: the first two neighbours that are still mixed up (the left place), or null when sorted. */
export function mixedPair(line: readonly number[]): number | null {
  const i = line.findIndex((r, i) => i + 1 < line.length && r > line[i + 1]);
  return i < 0 ? null : i;
}
/**
 * The ghost finger's plan, a bubble sort by pair tests: pass `pass` tests neighbours from the left up to the last place not yet
 * settled; a pass without a swap, or the last pass, ends at the gate. It never looks behind the fence, only at what swapped,
 * and needs at most n(n−1)/2 tests.
 */
export interface Sweep {
  pass: number;
  pos: number;
  swapped: boolean;
  done: boolean;
}
export const SWEEP_START: Sweep = { pass: 0, pos: 0, swapped: false, done: false };
export const sweepNext = (s: Sweep): [number, number] | 'gate' => (s.done ? 'gate' : [s.pos, s.pos + 1]);
export function sweepAfter(s: Sweep, count: number, swapped: boolean): Sweep {
  const next = { ...s, pos: s.pos + 1, swapped: s.swapped || swapped };
  if (next.pos <= count - 2 - s.pass) return next;
  if (!next.swapped || s.pass + 1 >= count - 1) return { ...next, done: true };
  return { pass: s.pass + 1, pos: 0, swapped: false, done: false };
}

/**
 * *The measuring ribbon*: four pairs of two friends who cannot stand together, one on the bank (left) and one on a stump across
 * the stream (right). Heights are what shows, feet to the top of the head (ears included), in logical units; footing is how far
 * a friend's feet stand above the meadow. In two of the four pairs the friend standing higher is the shorter one and its head
 * shows higher on screen too, so the eye lies; in the other two the taller one also stands higher. Which side is taller is seeded.
 */
export const RIBBON_PAIRS = 4;
/** The friends named in the pairs: not Pip, who is a name rather than "the pip". */
export const RIBBON_FRIENDS = ['duck', 'bunny', 'cat', 'cow', 'pig', 'bear', 'dog'] as const;
export type RibbonFriend = (typeof RIBBON_FRIENDS)[number];
/** A ribbon dropped within this many units of the head snaps to it: precision is not the test. */
export const RIBBON_SNAP = 12;
/** The ribbon pulls out between these lengths. */
export const RIBBON_MIN = 36;
export const RIBBON_MAX = 230;
/** The lowest footing: the bank and the stump always stand a little above the meadow. */
export const FOOT_BASE = 24;
export interface RibbonPair {
  /** Left (the bank) and right (the stump), each with its animal, visible height and footing. */
  friends: [RibbonSide, RibbonSide];
  /** Whether the friend standing higher is the shorter one (its head shows higher, too). */
  tricky: boolean;
}
export interface RibbonSide {
  animal: RibbonFriend;
  height: number;
  foot: number;
}
export function ribbonPairs(rng: {
  int(min: number, max: number): number;
  shuffle<T>(a: T[]): T[];
  chance(p: number): boolean;
}): RibbonPair[] {
  const tricks = rng.shuffle([true, true, false, false]);
  const animals = rng.shuffle([...RIBBON_FRIENDS]);
  return tricks.map((tricky, i) => {
    const tall = rng.int(118, 150),
      gap = rng.int(14, 30),
      short = tall - gap;
    // A tricky pair lifts the shorter friend so its head shows 22 to 40 units above the taller one's; an honest pair lifts the taller.
    const lift = tricky ? gap + rng.int(22, 40) : rng.int(30, 60);
    const tallSide: RibbonSide = {
      animal: animals[(2 * i) % animals.length],
      height: tall,
      foot: FOOT_BASE + (tricky ? 0 : lift),
    };
    const shortSide: RibbonSide = {
      animal: animals[(2 * i + 1) % animals.length],
      height: short,
      foot: FOOT_BASE + (tricky ? lift : 0),
    };
    return { friends: rng.chance(0.5) ? [tallSide, shortSide] : [shortSide, tallSide], tricky };
  });
}
/** The taller friend of a pair (0 on the bank, 1 on the stump), by true height, never by where its head shows. */
export const ribbonTaller = (pair: RibbonPair): 0 | 1 =>
  pair.friends[0].height > pair.friends[1].height ? 0 : 1;
/** How high a friend's head shows above the meadow: its footing and its height. */
export const headTop = (side: RibbonSide): number => side.foot + side.height;
/** The ribbon pulled out to `length` beside a friend `height` tall: snapped to the head within `RIBBON_SNAP`, otherwise as pulled (within its limits). */
export function ribbonPull(length: number, height: number): { length: number; snapped: boolean } {
  if (Math.abs(length - height) <= RIBBON_SNAP) return { length: height, snapped: true };
  return { length: Math.max(RIBBON_MIN, Math.min(RIBBON_MAX, length)), snapped: false };
}
/** Where the two friends stand across a view `w` wide, and the ribbon's lane beside each, on its right (stream side for the bank friend). */
export const RIBBON_LANE = 125;
export function ribbonLayout(w: number) {
  const left = Math.max(230, Math.round(w * 0.27)),
    right = Math.min(w - 260, Math.round(w * 0.66));
  return {
    xs: [left, right] as [number, number],
    lanes: [left + RIBBON_LANE, right + RIBBON_LANE] as [number, number],
  };
}
/** Whether a carried ribbon dropped at x is beside a friend's lane: generous, and the nearest lane wins. */
export function ribbonLaneAt(x: number, lanes: readonly number[]): number | null {
  let best: number | null = null;
  lanes.forEach((l, i) => {
    if (Math.abs(x - l) <= 130 && (best === null || Math.abs(x - l) < Math.abs(x - lanes[best]))) best = i;
  });
  return best;
}

/**
 * *Darkest first*: five shades of one palette colour, darkest first, made by setting the colour's lightness to five evenly
 * spaced values; each shade's outline is the same hue darker, so a pale friend still has an edge.
 */
/** Colours whose five shades step at least 1.35 apart in contrast (green's and teal's pale steps are nearer 1.2). */
export const SHADE_COLORS = ['blue', 'purple', 'red'] as const;
export const SHADE_LIGHTNESS = [0.3, 0.42, 0.54, 0.66, 0.78] as const;
/** The friends' one size step at *Darkest first*: large enough that the colour reads. */
export const SHADE_STEP = 3;
function hsl(color: number): [number, number, number] {
  const r = ((color >> 16) & 255) / 255,
    g = ((color >> 8) & 255) / 255,
    b = (color & 255) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    l = (max + min) / 2,
    d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function fromHsl(h: number, s: number, l: number): number {
  const c = (1 - Math.abs(2 * l - 1)) * s,
    x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
    m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return (Math.round((r + m) * 255) << 16) | (Math.round((g + m) * 255) << 8) | Math.round((b + m) * 255);
}
export function shades(color: (typeof SHADE_COLORS)[number]): Swatch[] {
  const [h, s] = hsl(swatch[color].fill),
    sat = Math.min(0.75, s);
  return SHADE_LIGHTNESS.map((l) => ({
    fill: fromHsl(h, sat, l),
    line: fromHsl(h, sat, Math.max(0.12, l - 0.2)),
    light: fromHsl(h, sat, Math.min(0.92, l + 0.12)),
  }));
}
/** WCAG relative luminance of a colour, for the shade steps' rule test. */
export function luminance(color: number): number {
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((color >> 16) & 255) + 0.7152 * ch((color >> 8) & 255) + 0.0722 * ch(color & 255);
}

/** The three asks of *Big one, little one*: big and little alternate, the big one first. */
export const BIG_LITTLE_ASKS: readonly SizeAsk[] = ['big', 'small', 'big'];
/** The rank an ask names among `count` friends (the middle one is always of three). */
export const askRank = (ask: SizeAsk, count = 3): number =>
  ask === 'small' ? 0 : ask === 'middle' ? 1 : count - 1;

/** Ranks describe size only; shuffling position or changing the animal cannot change the answer. */
export function sizeOrder(count: number, order: 'big' | 'small'): number[] {
  const ranks = Array.from({ length: count }, (_, i) => i);
  return order === 'small' ? ranks : ranks.reverse();
}
/** The five-step size scale every friend is drawn from: step 0 is the littlest, step 4 the biggest (2.4 times it). */
export const STEPS = 5;
export const stepScale = (step: number): number => 0.42 + (0.58 * step) / (STEPS - 1);
/** `count` friends spread evenly over the scale: the ends are always dealt, so two friends differ 2.4 times. */
export const evenSteps = (count: number): number[] =>
  Array.from({ length: count }, (_, rank) => Math.round(((STEPS - 1) * rank) / Math.max(1, count - 1)));
export function sizeScale(rank: number, count: number): number {
  return stepScale(evenSteps(count)[rank]);
}
/** The asked friend is at least this much bigger or smaller than its neighbour in a dealt row, so a varied row is never a near call. */
export const MIN_RATIO = 1.3;
/** Every way to choose `count` of the five steps, littlest first. */
function combos(count: number, from = 0): number[][] {
  if (count === 0) return [[]];
  const out: number[][] = [];
  for (let s = from; s <= STEPS - count; s++)
    for (const rest of combos(count - 1, s + 1)) out.push([s, ...rest]);
  return out;
}
/**
 * The steps dealt to a row's ranks, littlest first. The line levels and a pick level's first row use the even spread, so the
 * first right answer needs no adult; later pick rows draw from the scale (two friends at least two steps apart; three or four
 * friends any distinct steps that keep the asked rank at least `MIN_RATIO` from each neighbour), so the picture changes while
 * the question stays the same.
 */
export function dealSteps(
  rng: { int(min: number, max: number): number; pick<T>(a: readonly T[]): T },
  plan: SizePlan,
  row: number,
  asked = plan.order === 'small' ? 0 : plan.count - 1,
): number[] {
  if ((plan.mode !== 'pick' && plan.mode !== 'fit') || row === 0 || plan.bigLittle)
    return evenSteps(plan.count);
  if (plan.count === 2) {
    const lo = rng.int(0, STEPS - 3);
    return [lo, rng.int(lo + 2, STEPS - 1)];
  }
  const fair = combos(plan.count).filter((steps) =>
    [asked - 1, asked + 1].every(
      (n) =>
        steps[n] === undefined ||
        Math.max(stepScale(steps[n]), stepScale(steps[asked])) /
          Math.min(stepScale(steps[n]), stepScale(steps[asked])) >=
          MIN_RATIO,
    ),
  );
  return rng.pick(fair);
}

/** The eight friends who join the parade; a round's rows share one of them. */
export const FRIENDS = ['duck', 'bunny', 'cat', 'pip', 'cow', 'pig', 'bear', 'dog'] as const;
export type Friend = (typeof FRIENDS)[number];
/** The flag's and the bunting's colours, by seed. */
export const FLAG_COLORS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'] as const;

/**
 * *Big duck, little duck*: one friend grows a step on each tap, then shrinks, in a cycle of three sizes (littlest, middle,
 * biggest, middle), with the size word for each step. Three cycles end the round; nothing is asked and nothing is wrong.
 */
export const CYCLE: readonly { step: number; word: 'bigger' | 'biggest' | 'smaller' | 'littlest' }[] = [
  { step: 2, word: 'bigger' },
  { step: 4, word: 'biggest' },
  { step: 2, word: 'smaller' },
  { step: 0, word: 'littlest' },
];
export const CYCLE_TAPS = CYCLE.length * 3;
/** The size after `taps` taps (tap 0 is the start, the littlest). */
export const cycleAt = (taps: number): { step: number; word: (typeof CYCLE)[number]['word'] | null } =>
  taps <= 0 ? { step: 0, word: null } : CYCLE[(taps - 1) % CYCLE.length];
/** The one friend of the cycle stands larger than a row's friends: its biggest size still fits a portrait view with the pet clear. */
export const CYCLE_SCALE = 2.6;

/**
 * What a capable child touches next: the friend whose size is the next answer (the biggest or smallest in the pick levels,
 * the next one in the line in the line-up levels), by its place among the friends on the ground. Friends already in the line
 * are not touched again, and a wrong friend never is.
 */
export function sizeTouch(
  order: number[],
  step: number,
  friends: { rank: number; placed: boolean }[],
): number | null {
  const i = friends.findIndex((f) => f.rank === order[step] && !f.placed);
  return i < 0 ? null : i;
}

/** A friend is a `Critter` drawn at this scale times its size; a critter's body is 250 tall at scale 1 (`bodyPath`). */
export const FRIEND_SCALE = 0.59;
export const CRITTER_H = 250;
/** Every friend's tap rectangle, whatever its size: the smallest is as easy to touch as the biggest. */
export const TARGET = { w: 154, h: 190 };

/** The size word asked for: comparative between two friends (bigger, smaller), superlative among more. */
export function sizeWord(
  plan: { count: number; order: 'big' | 'small'; bigLittle?: boolean },
  ask?: SizeAsk,
): string {
  if (ask === 'middle') return 'middle-sized';
  if (plan.bigLittle) return ask === 'small' ? 'little' : 'big';
  if (ask) return ask === 'big' ? 'biggest' : 'smallest';
  if (plan.count === 2) return plan.order === 'big' ? 'bigger' : 'smaller';
  return plan.order === 'big' ? 'biggest' : 'smallest';
}

/** The chime for a friend: a pentatonic step by its place on the five-step size scale, the biggest lowest. */
export function sizeBell(rank: number, count: number): number {
  return stepBell(evenSteps(count)[rank]);
}
export const stepBell = (step: number): number => 9 - step;

/** Where the friends stand and the line's spots sit across a view `w` wide, and how wide a friend's target may be without overlapping its neighbour. */
export function paradeLayout(friends: number, spots: number, w: number, gap = 175) {
  const xs = spread(friends, 165, w - 40, gap);
  const step = xs.length > 1 ? xs[1] - xs[0] : Infinity;
  return { friends: xs, targetW: Math.min(TARGET.w, step), spots: spread(spots, 130, w - 70, 165) };
}

/**
 * Which spot a dropped friend lands on: the glowing spot when the drop is within reach of it (as generous as ever), otherwise
 * the nearest other spot within half a spot's spacing, or null for a drop away from the line.
 */
export function dropSpot(
  x: number,
  y: number,
  spots: number[],
  spotY: number,
  glowing: number,
): number | null {
  if (Math.abs(y - spotY) > 95) return null;
  if (spots[glowing] !== undefined && Math.abs(x - spots[glowing]) <= 82) return glowing;
  const half = spots.length > 1 ? (spots[1] - spots[0]) / 2 : 82;
  let best: number | null = null;
  spots.forEach((s, i) => {
    if (Math.abs(x - s) <= half && (best === null || Math.abs(x - s) < Math.abs(x - spots[best]))) best = i;
  });
  return best;
}

export const LEVELS: BandLevels = {
  lap: { min: 9, max: 16, order: [16, 9] },
  toddler: { min: 1, max: 17, order: [9, 1, 2, 3, 4, 17] },
  preschool: { min: 3, max: 17, order: [3, 4, 17, 10, 5, 6, 11] },
  prek: { min: 5, max: 15, order: [5, 6, 11, 7, 8, 12, 15] },
  school: { min: 7, max: 21, order: [7, 8, 12, 13, 14, 15, 18, 19, 20, 21] },
};

/**
 * The pet's lesson on a line (levels 17, 5 and 7; docs/definitions/pet-lessons.md): how many friends the pet lines up before
 * her step, and whether she has one. `show` (toddler): the pet lines them all up. `guided`: the pet places the littlest, she
 * places the littlest one left, and the pet finishes (with two friends she places the first). `explain`: the pet places all but two, thinking aloud, and she places the
 * next to last (a faded example: the last step with a choice in it).
 */
export function lessonTurns(
  count: number,
  style: 'show' | 'guided' | 'explain' | 'none',
): { before: number; hers: boolean } {
  if (style === 'show' || style === 'none') return { before: count, hers: false };
  // Two friends: the pet says how it chooses, and she makes the one choice there is.
  if (style === 'guided') return { before: count > 2 ? 1 : 0, hers: true };
  return { before: Math.max(1, count - 2), hers: true };
}

// ----- level 18 *Nose to tail* (docs/definitions/size-parade-dinosaur-lengths.md) -----

export type Dino =
  | 'pachycephalosaurus'
  | 'stegosaurus'
  | 'tyrannosaurus'
  | 'diplodocus'
  | 'velociraptor'
  | 'triceratops'
  | 'edmontosaurus'
  | 'brachiosaurus'
  | 'archaeopteryx'
  | 'swan'
  | 'deinonychus'
  | 'iguanodon';
export type DinoPack = readonly { id: Dino; name: string; m: number; low: number; high: number }[];
/**
 * The pack, shortest first. `m` is the length drawn (the Natural History Museum's Dino Directory); `low` and `high` are the
 * smallest and largest figures among the sources opened (NHM and a second reputable page each, listed in the definition).
 */
export const DINOS: DinoPack = [
  { id: 'pachycephalosaurus', name: 'Pachycephalosaurus', m: 3, low: 3, high: 4.6 },
  { id: 'stegosaurus', name: 'Stegosaurus', m: 9, low: 7.9, high: 9.1 },
  { id: 'tyrannosaurus', name: 'Tyrannosaurus', m: 12, low: 12, high: 14 },
  { id: 'diplodocus', name: 'Diplodocus', m: 26, low: 24.3, high: 28 },
];
/**
 * Level 19's pack (docs/definitions/size-parade-second-dino-pack.md), shortest first: NHM Dino Directory lengths, with a
 * second source each (AMNH, Britannica, The Canadian Encyclopedia, Britannica Kids). Edmontosaurus's second source gives
 * only a floor ("in excess of 13 m"), so its `high` stays 13. Level 21's source check (size-parade-mixed-line.md) widened
 * Velociraptor (Carleton University's Hooper Museum, 1.5–2.0 m), Triceratops (PBS, 30 ft) and Brachiosaurus (Store norske
 * leksikon, 18–21 m); the drawn lengths did not move.
 */
export const DINOS_2: DinoPack = [
  { id: 'velociraptor', name: 'Velociraptor', m: 1.8, low: 1.5, high: 2 },
  { id: 'triceratops', name: 'Triceratops', m: 9, low: 9, high: 9.1 },
  { id: 'edmontosaurus', name: 'Edmontosaurus', m: 13, low: 13, high: 13 },
  { id: 'brachiosaurus', name: 'Brachiosaurus', m: 22, low: 18, high: 23 },
];
/**
 * Level 20's pack (docs/definitions/size-parade-living-bird.md), shortest first: a living mute swan (bill tip to tail tip,
 * neck stretched, as bird lengths are measured; it flies that way) with three dinosaurs. NHM Dino Directory lengths drawn,
 * `low`/`high` widened by The Wildlife Trusts and Audubon (swan), Britannica Kids (Archaeopteryx), Museums Victoria
 * (Deinonychus) and the Royal Belgian Institute of Natural Sciences (Iguanodon). Museums Victoria's 4–6 m Gallimimus broke
 * the margin with its 3–4 m Deinonychus, so the definition's fallback, Iguanodon, closes the line.
 */
export const DINOS_3: DinoPack = [
  { id: 'archaeopteryx', name: 'Archaeopteryx', m: 0.5, low: 0.5, high: 0.6 },
  { id: 'swan', name: 'swan', m: 1.5, low: 1.4, high: 1.6 },
  { id: 'deinonychus', name: 'Deinonychus', m: 3.4, low: 3, high: 4 },
  { id: 'iguanodon', name: 'Iguanodon', m: 10, low: 9, high: 11 },
];
export const DINO_PACKS: readonly DinoPack[] = [DINOS, DINOS_2, DINOS_3];
/** The pack a dinosaur level uses (level 21 deals its own each round from `MIX_DEALS`). */
export const dinoPackOf = (plan: SizePlan): DinoPack => DINO_PACKS[plan.dinoPack ?? 0];
/** Each pack's end line, by `DINO_PACKS` index: the swan's pack names the swan as the living dinosaur. */
export const DINO_PACK_ENDS = ['sizedino.birds', 'sizedino.birds', 'sizedino.birdsSwan'] as const;
/** The pet's line after the second line. */
export const dinoEndLine = (plan: SizePlan): (typeof DINO_PACK_ENDS)[number] =>
  DINO_PACK_ENDS[plan.dinoPack ?? 0];
/** The order is only taught where a fifth more than one animal's largest figure stays below the next one's smallest. */
export const DINO_MARGIN = 1.2;
/** Two animals can share a line only where a fifth more than the shorter one's largest figure stays below the longer one's smallest. */
export function dinoPairFits(a: DinoPack[number], b: DinoPack[number]): boolean {
  const [short, long] = a.m <= b.m ? [a, b] : [b, a];
  return short.high * DINO_MARGIN < long.low;
}
/** Level 21's animals: packs one and two, shortest first, the same entries (a figure lives in one place). */
export const MIX_DINOS: DinoPack = [...DINOS, ...DINOS_2].sort((a, b) => a.m - b.m);
/** Level 21's yard span in metres, the longest of the mix, in every round whether or not it is dealt. */
export const MIX_SPAN_M = Math.max(...MIX_DINOS.map((d) => d.m));
/**
 * Every four from `MIX_DINOS` where each pair fits, with an animal from each pack and not exactly either whole pack
 * (levels 18 and 19), each shortest first. Computed from the figures, so a widened source removes exactly what it breaks.
 */
export const MIX_DEALS: readonly DinoPack[] = (() => {
  const deals: DinoPack[] = [],
    n = MIX_DINOS.length,
    from = (d: DinoPack[number]) => (DINOS.includes(d) ? 1 : 2);
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++) {
          const four = [a, b, c, d].map((i) => MIX_DINOS[i]);
          if (!four.every((x, i) => four.every((y, j) => i >= j || dinoPairFits(x, y)))) continue;
          const packs = new Set(four.map(from));
          if (packs.size === 2) deals.push(four);
        }
  return deals;
})();
/** The metres a dinosaur level's yard spans: 26 for the mix, otherwise the pack's longest. */
export const dinoSpanM = (plan: SizePlan, pack: DinoPack): number =>
  plan.dinoMix ? MIX_SPAN_M : pack[pack.length - 1].m;
/** The two lines of a round, as indices into `DINOS`: three each, leaving out different animals, so all four show. */
export function dinoLines(rng: { pick<T>(a: readonly T[]): T }): [number[], number[]] {
  const all = [0, 1, 2, 3],
    outA = rng.pick(all),
    outB = rng.pick(all.filter((i) => i !== outA));
  return [all.filter((i) => i !== outA), all.filter((i) => i !== outB)];
}
/** Line one is shortest first, line two longest first: the answer order of a line's cutouts. */
export const dinoOrder = (line: readonly number[], lineNo: number): number[] =>
  lineNo === 0 ? [...line].sort((a, b) => a - b) : [...line].sort((a, b) => b - a);

export interface DinoLayout {
  /** The start post's x, where every nose meets in a lane. */
  post: number;
  /** Units for the longest animal (the yard's span). */
  span: number;
  /** Centre lines (the stands' wheels) of the three waiting rows and of the three lanes. */
  rows: number[];
  lanes: number[];
  /** A row's or lane's height. */
  band: number;
  /** The right edge nothing is drawn past. */
  right: number;
  header: number;
}
/** The corner guide's bottom-left clearance. */
export const DINO_PET_CORNER = { w: 160, h: 170 };
/** Upright (768 wide): post at 70, 600 units for 26 m, rows and lanes of 120; landscape: post at 90, 820 units, rows of 100. */
export function dinoLayout(v: { w: number; h: number; upright?: true }): DinoLayout {
  const up = v.upright || v.w < v.h,
    band = up ? 120 : 100,
    gap = up ? 40 : 20,
    header = up ? 150 : 110,
    right = v.w - 30,
    used = header + 6 * band + gap,
    top = Math.max(0, (v.h - used) / 2),
    // Where the yard is low enough to reach the pet's bottom-left corner, the posts stand to its right.
    clear = top + used > v.h - DINO_PET_CORNER.h,
    post = clear ? DINO_PET_CORNER.w + 10 : up ? 70 : 90,
    span = Math.min(up ? 600 : 820, right - post);
  // Wheels sit near the bottom of each band, so a cutout's body fills it.
  const at = (i: number, from: number) => top + from + i * band + band * 0.82;
  return {
    post,
    span,
    band,
    right,
    header: top + header,
    rows: [0, 1, 2].map((i) => at(i, header)),
    lanes: [0, 1, 2].map((i) => at(i, header + 3 * band + gap)),
  };
}
/** A cutout's drawn length (nose to tail tip) in units. */
export const dinoLen = (
  dino: number,
  lay: Pick<DinoLayout, 'span'>,
  pack: DinoPack = DINOS,
  spanM = pack[pack.length - 1].m,
): number => (pack[dino].m / spanM) * lay.span;
/** Waiting noses at least this far apart. */
export const NOSE_GAP = 60;
/** Tail tips, given noses: the order of reach is not the order of length. */
export function tailsMisleading(
  line: readonly number[],
  noses: readonly number[],
  lay: DinoLayout,
  pack: DinoPack = DINOS,
  spanM?: number,
): boolean {
  for (let a = 0; a < line.length; a++)
    for (let b = 0; b < line.length; b++)
      if (
        line[a] < line[b] &&
        noses[a] + dinoLen(line[a], lay, pack, spanM) > noses[b] + dinoLen(line[b], lay, pack, spanM)
      )
        return true;
  return false;
}
export const nosesApart = (noses: readonly number[]): boolean =>
  noses.every((n, i) => noses.every((m, j) => i === j || Math.abs(n - m) >= NOSE_GAP));
/**
 * Where each waiting cutout's nose sits (row i holds line[i]): seeded within the room its length leaves, every pair of
 * noses at least `NOSE_GAP` apart, and some shorter tail reaching past a longer one, so the eye can lie until the noses meet.
 */
export function waitingNoses(
  rng: { next(): number },
  line: readonly number[],
  lay: DinoLayout,
  pack: DinoPack = DINOS,
  spanM?: number,
): number[] {
  const room = (d: number) => Math.max(0, lay.right - dinoLen(d, lay, pack, spanM) - lay.post);
  for (let tries = 0; tries < 400; tries++) {
    const noses = line.map((d) => lay.post + rng.next() * room(d));
    if (nosesApart(noses) && tailsMisleading(line, noses, lay, pack, spanM)) return noses;
  }
  // Fallback: the longest at the post, the rest pushed right from the shortest, so the shortest reaches furthest.
  const long = Math.max(...line);
  return line.map((d) => {
    if (d === long) return lay.post;
    const rank = line.filter((o) => o < d).length;
    return lay.post + room(d) - rank * NOSE_GAP * 1.2;
  });
}
/**
 * Which lane a cutout dropped with its wheels at (x, y) lands in: the glowing lane within its band, otherwise the nearest
 * lane within half a band, or none (a drop away from the yard, or past its right side).
 */
export function laneDrop(x: number, y: number, lay: DinoLayout, glowing: number): number | null {
  if (x < lay.post - lay.band || x > lay.right) return null;
  if (lay.lanes[glowing] !== undefined && Math.abs(y - lay.lanes[glowing]) <= lay.band / 2) return glowing;
  let best: number | null = null;
  lay.lanes.forEach((l, i) => {
    if (Math.abs(y - l) <= lay.band / 2 && (best === null || Math.abs(y - l) < Math.abs(y - lay.lanes[best])))
      best = i;
  });
  return best;
}
/** The pet's word for a wrong cutout: in a shortest-first line it is longer than one still waiting, and the other way round. */
export const dinoWrongWord = (lineNo: number): 'longer' | 'shorter' => (lineNo === 0 ? 'longer' : 'shorter');
/** A waiting cutout's touch area: its row's full height and its drawing's width, never less than 140 wide, centred on it. */
export function dinoHit(len: number, band: number): { x: number; y: number; w: number; h: number } {
  const w = Math.max(140, len);
  return { x: len / 2 - w / 2, y: -band + 8, w, h: Math.max(100, band) };
}
