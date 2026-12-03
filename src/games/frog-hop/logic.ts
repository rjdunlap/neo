import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Frog Hop: a number line of lily pads. Find a number, then one more and one less, then adding
 * and taking away as hops along the line, then how many hops lie between two numbers, then a
 * longer line to 20, then splits a sum at ten, forward and back. Nine pads show at a time; on the long line the
 * view slides to fit. At the top of school the pads sit at quarters of a whole (Fraction Landings): hops of a quarter,
 * a half or a whole, then two hop sizes that reach the same lily. Last, count up to take away: `13 − 9` as the hops from 9 to
 * the flag on 13. Then over ten, your way: `8 + 5` with no cards, where a stop on 10 is hers to choose. Last, hop by tens:
 * the pads count 0, 10, 20 … 100 and `30 + 20` is two hops of ten. At the top, Big hops and little hops: no pads at all, two
 * lilies that hop ten and one, from a number to a flag.
 */
export type HopMode =
  | 'find'
  | 'next'
  | 'add'
  | 'back'
  | 'gap'
  | 'big'
  | 'make-ten'
  | 'back-ten'
  | 'frac-hop'
  | 'frac-match'
  | 'count-up'
  | 'your-way'
  | 'tens'
  | 'hops'
  | 'estimate'
  | 'along'
  | 'dots'
  | 'missing'
  | 'further'
  | 'hundreds'
  | 'two';

/** Fraction Landings: the pads are quarter ticks, 0 to 2. */
export const isFrac = (mode: HopMode) => mode === 'frac-hop' || mode === 'frac-match';

/** The two levels that split a trip at ten: a card for the hops to ten, then a pad for where the rest land. */
/** The levels whose whole answer is a number card for the hops between two pads. */
export const countsHops = (mode: HopMode) => mode === 'gap' || mode === 'count-up';

/** The levels drawn by a scene of their own: Big hops and little hops, Where does it go?, Hop along, Hop to the dots, and Two frogs. */
export const ownScene = (mode: HopMode) =>
  mode === 'hops' || mode === 'estimate' || mode === 'along' || mode === 'dots' || mode === 'two';

export const splitsAtTen = (mode: HopMode) => mode === 'make-ten' || mode === 'back-ten';

/** Over ten, your way: the pad she may stop on first. A tap there is never wrong. */
export const TEN = 10;

export interface HopPlan {
  mode: HopMode;
  /** Highest number on the line. */
  top: number;
  questions: number;
  name: string;
  /** Ticks per whole on the fraction levels (4: quarters); whole-number plans leave it out. */
  unit?: number;
  /**
   * What one pad is worth on the tens line (10); other plans leave it out. Questions, windows and slots stay counted in
   * pads (pad `i` reads `i × stride`), so only what is shown or said is multiplied.
   */
  stride?: number;
}

export const PLANS: HopPlan[] = [
  { mode: 'find', top: 8, questions: 5, name: 'Hop to a number on the line, 0 to 8' },
  { mode: 'next', top: 8, questions: 5, name: 'One more or one less: hop to the next number up or back' },
  {
    mode: 'add',
    top: 8,
    questions: 5,
    name: 'Start at a number and hop 1 to 4 more: where does the frog land?',
  },
  { mode: 'back', top: 8, questions: 5, name: 'Hop back 1 to 4: taking away on the line' },
  {
    mode: 'gap',
    top: 10,
    questions: 5,
    name: 'How many hops from one number to another? Choose a number card',
  },
  { mode: 'big', top: 20, questions: 5, name: 'A longer line to 20: hop on or back up to 6' },
  {
    mode: 'make-ten',
    top: 20,
    questions: 5,
    name: 'Hop to 10 first, then hop the rest of a sum that crosses 10',
  },
  {
    mode: 'back-ten',
    top: 20,
    questions: 5,
    name: 'Hop back to 10 first, then hop the rest of a take-away that crosses 10',
  },
  {
    mode: 'frac-hop',
    top: 8,
    unit: 4,
    questions: 5,
    name: 'Quarter and half hops along one whole: where does the frog land?',
  },
  {
    mode: 'frac-match',
    top: 8,
    unit: 4,
    questions: 5,
    name: 'Two hop sizes, one lily: how many hops of the other size reach the same place?',
  },
  {
    mode: 'count-up',
    top: 20,
    questions: 5,
    name: 'Count up to take away: 13 − 9 is the hops from 9 to 13. Choose a number card',
  },
  {
    mode: 'your-way',
    top: 20,
    questions: 5,
    name: 'Over ten, your way: a sum or take-away across 10, with a stop at 10 if she chooses',
  },
  {
    mode: 'tens',
    top: 10,
    stride: 10,
    questions: 5,
    name: 'Hop by tens: pads 0, 10, 20 … 100, start at 10 to 70 and hop 1 to 4 tens on or back',
  },
  {
    mode: 'hops',
    top: 100,
    questions: 4,
    name: 'Big hops and little hops: tens and ones from one number to another, on a line with no pads',
  },
  {
    mode: 'estimate',
    top: 100,
    questions: 4,
    name: 'Where does it go?: guess where a number sits on a line from 0 to 100, then place one on a line marked in tens',
  },
  {
    mode: 'along',
    top: 5,
    questions: 6,
    name: 'Hop along: tap the pond and the frog hops pad by pad, 1 to 5, saying each number',
  },
  {
    mode: 'dots',
    top: 5,
    questions: 5,
    name: 'Hop to the dots: the sign shows dots, she taps the pad with that many, 1 to 5',
  },
  {
    mode: 'missing',
    top: 9,
    questions: 5,
    name: 'Which pad lost its number?: a leaf hides one numeral on a short run; choose its number card',
  },
  {
    mode: 'further',
    top: 8,
    questions: 5,
    name: 'Who is further along?: two frogs on the line; tap the one that has hopped further',
  },
  {
    mode: 'hundreds',
    top: 10,
    stride: 100,
    questions: 5,
    name: 'Hops of a hundred: a line of hundreds to 1000; start at a number and hop 1 to 4 hundreds on or back',
  },
  {
    mode: 'two',
    top: 24,
    questions: 5,
    name: 'Two frogs: one hops by 3, one by 4, from 0; tap the first pad both will land on',
  },
];

/**
 * The number a pad shows and the frog says: its place on the line times the plan's stride. With a question whose start
 * is off the pads (Hops of a hundred, 340), it is the pad's column for that question: the hundreds plus the offset.
 */
export const padValue = (plan: HopPlan, n: number, q?: Pick<HopQuestion, 'offset'>) =>
  n * (plan.stride ?? 1) + (q?.offset ?? 0);

/** Hop along (level 16): an entry below level 1, for lap and toddler. */
export const ALONG_LEVEL = 16;
/** Hop to the dots (level 17): the toddler's second entry, after Hop along. */
export const DOTS_LEVEL = 17;
/** Which pad lost its number? (level 18): pre-K's entry between levels 2 and 3. */
export const MISSING_LEVEL = 18;
/** Who is further along? (level 19): pre-K's second entry, after level 18. */
export const FURTHER_LEVEL = 19;
/** Hops of a hundred (level 20, G1): the grown-ups' level, after the school ladder's top levels. */
export const HUNDREDS_LEVEL = 20;
/** Two frogs (level 21, NS3): common multiples on a 0–24 path, at the top of school and in grown-up. */
export const TWO_LEVEL = 21;

export const LEVELS: BandLevels = {
  lap: { min: ALONG_LEVEL, max: ALONG_LEVEL },
  toddler: { min: ALONG_LEVEL, max: DOTS_LEVEL },
  preschool: { min: 1, max: 2 },
  prek: { min: 1, max: FURTHER_LEVEL, order: [1, 2, MISSING_LEVEL, FURTHER_LEVEL, 3, 4] },
  // School holds the school ladder (3–15) plus Two frogs (21), leaving 16–20 out without renumbering.
  school: { min: 3, max: TWO_LEVEL, order: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, TWO_LEVEL] },
  grownup: { min: 13, max: TWO_LEVEL, order: [13, 14, 15, HUNDREDS_LEVEL, TWO_LEVEL] },
};

/** The easy levels with high IDs, appended above the ladder (`GameModule.entryLevels`). */
export const ENTRY_LEVELS = [ALONG_LEVEL, DOTS_LEVEL, MISSING_LEVEL, FURTHER_LEVEL] as const;

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** Pads visible at once. */
export const WINDOW = 9;

export interface HopQuestion {
  /** Where the frog starts. */
  start: number;
  /** The pad that answers it (for 'gap', where the frog ends up). */
  target: number;
  /** Signed hops from start to target. */
  hops: number;
  /** For 'next': whether it asks for one more or one less. */
  ask?: 'more' | 'less';
  /** First pad in view. */
  lo: number;
  /** On split-at-ten questions, the hops from `start` to ten. */
  toTen?: number;
  /** On split-at-ten questions, the hops after reaching ten. */
  remaining?: number;
  /** Fraction levels: ticks per hop (1 a quarter, 2 a half, 4 a whole) and how many hops. */
  jump?: number;
  count?: number;
  /** Fraction Match: the second hop size, and the card that answers it (`answer2 × jump2 = target`). */
  jump2?: number;
  answer2?: number;
  /** Big hops and little hops: the fewest-hops route, `bigs` hops of ten and `smalls` of one (`hops = 10 bigs + smalls`). */
  bigs?: number;
  smalls?: number;
  /** Where does it go?: an unscored guess on a bare line, or the counted placement on a line marked in tens. */
  place?: 'guess' | 'ticks';
  /** Which pad lost its number?: how many pads the run shows (from `start`), and the three number cards in their order. */
  run?: number;
  cards?: number[];
  /** Who is further along?: which frog (0 the green one, 1 the orange one) sits on `target`, the further pad; the other sits on `start`. */
  ahead?: 0 | 1;
  /**
   * Hops of a hundred: the start's tens and ones (40 for 340), so pad `n`'s column answers `n × 100 + offset` and the
   * frog stands on the 340 marker under the 300 pad. Left out (0) when the start is on a hundred.
   */
  offset?: number;
  /** Two frogs (level 21): green frog's hop size, orange frog's hop size, and whether question 1 watches first. */
  hopA?: number;
  hopB?: number;
  watch?: true;
}

/** The answer a child gives: a pad, for 'gap' the number of hops, for Fraction Match the hops of the second size. */
export const answerOf = (mode: HopMode, q: HopQuestion) =>
  countsHops(mode) ? Math.abs(q.hops) : mode === 'frac-match' ? q.answer2! : q.target;

/** Number cards offered on 'gap' levels. */
export const GAP_CARDS = [1, 2, 3, 4, 5, 6];

/**
 * Which spot answers a question, for the couch bot and the how-to card's ghost finger: a lily pad counted from the first one
 * in view, or on 'gap' levels (and Fraction Match's second stage) a number card by its place in `GAP_CARDS`. -1 when the
 * answer is not on screen.
 */
export function answerSlot(mode: HopMode, q: HopQuestion, lo: number, secondStage = false): number {
  if (mode === 'missing') return q.cards!.indexOf(q.target);
  const card = countsHops(mode) || (mode === 'frac-match' && secondStage);
  const slot = card ? GAP_CARDS.indexOf(answerOf(mode, q)) : q.target - lo;
  return slot >= 0 && slot < (card ? GAP_CARDS.length : WINDOW) ? slot : -1;
}

/** A pad's name on the fraction line, by tick: mixed numbers past one. */
const FRAC_NAMES = ['0', '¼', '½', '¾', '1', '1¼', '1½', '1¾', '2'];
const FRAC_WORDS = [
  'zero',
  'one quarter',
  'one half',
  'three quarters',
  'one',
  'one and a quarter',
  'one and a half',
  'one and three quarters',
  'two',
];
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const fracName = (t: number) => FRAC_NAMES[t];
export const fracWords = (t: number) => FRAC_WORDS[t];
/** The landing counted in quarters ("two quarters"), offered only where it differs from the plain name (ticks 2, 4, 6, 8). */
export const quarterName = (t: number) => (t > 0 && t % 2 === 0 ? `${NUMBER_WORDS[t]} quarters` : undefined);
/** Counting quarter hops says "one quarter, two quarters…"; bigger hops say the plain landing name. */
export const hopWords = (t: number, jump: number) =>
  jump === 1 ? `${NUMBER_WORDS[t]} ${t === 1 ? 'quarter' : 'quarters'}` : fracWords(t);
/** A hop size: its glyph on the sign and its spoken word. */
export const sizeName = (jump: number) => (jump === 1 ? '¼' : jump === 2 ? '½' : '1');
export const sizeWord = (jump: number) => (jump === 1 ? 'quarter' : jump === 2 ? 'half' : 'whole');
/** "two halves", "one whole", "four quarters". */
export const hopsWords = (jump: number, count: number) =>
  `${NUMBER_WORDS[count]} ${count === 1 ? sizeWord(jump) : jump === 2 ? 'halves' : `${sizeWord(jump)}s`}`;
/** The spoken hops on a sign: "one half", or "one quarter, three times". */
export const hopPhrase = (jump: number, count: number) =>
  count === 1 ? `one ${sizeWord(jump)}` : `one ${sizeWord(jump)}, ${NUMBER_WORDS[count]} times`;

/** Fraction Hop cases: start tick, ticks per hop, hops. Every landing is inside 0 to 1. */
const FRAC_HOP_CASES: [number, number, number][] = [
  [0, 2, 1],
  [0, 1, 1],
  [0, 1, 2],
  [0, 1, 3],
  [0, 1, 4],
  [0, 2, 2],
  [1, 1, 1],
  [1, 1, 2],
  [1, 1, 3],
  [1, 2, 1],
  [2, 1, 1],
  [2, 1, 2],
  [2, 2, 1],
];
/** Fraction Match cases from 0: first size, hops, then the second size (the card is `target / jump2`). */
const FRAC_MATCH_CASES: [number, number, number][] = [
  [2, 2, 1],
  [2, 3, 1],
  [1, 4, 2],
  [4, 2, 2],
  [2, 4, 4],
  [1, 2, 2],
  [4, 1, 1],
  [2, 1, 1],
];

function fracQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const match = plan.mode === 'frac-match';
  const cases = match ? FRAC_MATCH_CASES : FRAC_HOP_CASES;
  const make = ([a, b, c]: [number, number, number]): HopQuestion => {
    if (match) {
      const target = a * b;
      return { start: 0, target, hops: target, lo: 0, jump: a, count: b, jump2: c, answer2: target / c };
    }
    return { start: a, target: a + b * c, hops: b * c, lo: 0, jump: b, count: c };
  };
  // Both open on the easiest case: one half hop from zero, or two halves then quarters.
  const [first, ...rest] = cases;
  for (;;) {
    const qs = [first, ...rng.shuffle([...rest]).slice(0, plan.questions - 1)].map(make);
    const repeats = qs.some(
      (q, i) =>
        i > 0 && (q.target === qs[i - 1].target || answerOf(plan.mode, q) === answerOf(plan.mode, qs[i - 1])),
    );
    const fair = match
      ? qs.some((q) => q.target > 4)
      : qs.filter((q) => q.jump === 2).length >= 2 && qs.some((q) => q.start > 0);
    if (!repeats && fair) return qs;
  }
}

function windowFor(top: number, a: number, b: number, rng: Rng): number {
  const min = Math.max(0, Math.max(a, b) - (WINDOW - 1));
  const max = Math.min(Math.min(a, b), top - (WINDOW - 1));
  return rng.int(min, Math.max(min, max));
}

/** Rounds of Count up that cross ten (the frog starts below 10 and the flag is past it); the rest stay in the teens. */
export const COUNT_UP_CROSSINGS = 3;
export const crossesTen = (q: HopQuestion) => q.start < 10 && q.target > 10;

export function makeQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  if (isFrac(plan.mode)) return fracQuestions(plan, rng);
  if (plan.mode === 'count-up') return countUpQuestions(plan, rng);
  if (plan.mode === 'your-way') return yourWayQuestions(plan, rng);
  if (plan.mode === 'tens') return tensQuestions(plan, rng);
  if (plan.mode === 'hundreds') return hundredsQuestions(plan, rng);
  if (plan.mode === 'hops') return hopsQuestions(plan, rng);
  if (plan.mode === 'estimate') return estimateQuestions(plan, rng);
  // Hop along asks nothing: six free taps.
  if (plan.mode === 'along') return [];
  if (plan.mode === 'dots') return dotsQuestions(plan, rng);
  if (plan.mode === 'missing') return missingQuestions(plan, rng);
  if (plan.mode === 'further') return furtherQuestions(plan, rng);
  if (plan.mode === 'two') return twoQuestions(rng);
  const out: HopQuestion[] = [];
  let frog = 0;
  for (let i = 0; i < plan.questions; i++) {
    let q: HopQuestion;
    for (;;) {
      const top = plan.top;
      if (plan.mode === 'find') {
        const target = rng.int(0, top);
        q = { start: frog, target, hops: target - frog, lo: 0 };
      } else if (plan.mode === 'next') {
        const ask = rng.chance(0.5) ? 'more' : 'less';
        const start = ask === 'more' ? rng.int(0, top - 1) : rng.int(1, top);
        q = { start, target: start + (ask === 'more' ? 1 : -1), hops: ask === 'more' ? 1 : -1, ask, lo: 0 };
      } else if (plan.mode === 'add' || plan.mode === 'back') {
        const k = rng.int(1, 4);
        const start = plan.mode === 'add' ? rng.int(0, top - k) : rng.int(k, top);
        const hops = plan.mode === 'add' ? k : -k;
        q = { start, target: start + hops, hops, lo: 0 };
      } else if (plan.mode === 'gap') {
        const k = rng.int(1, 5);
        const start = rng.int(0, top - k);
        q = { start, target: start + k, hops: k, lo: 0 };
      } else if (plan.mode === 'big') {
        const k = rng.int(2, 6) * (rng.chance(0.6) ? 1 : -1);
        const start = k > 0 ? rng.int(0, top - k) : rng.int(-k, top);
        q = { start, target: start + k, hops: k, lo: 0 };
      } else if (plan.mode === 'back-ten') {
        // Mirror of make-ten: from 11–16 back 4–8, so the trip crosses 10 and stays inside nine pads.
        const start = rng.int(11, 16);
        const toTen = start - 10;
        const take = rng.int(Math.max(4, toTen + 1), 8);
        const remaining = take - toTen;
        q = { start, target: 10 - remaining, hops: -take, lo: 0, toTen, remaining };
      } else {
        // Keep the whole trip within the nine pads: first bridge to 10, then take 1–4 more.
        const start = rng.int(6, 9);
        const toTen = 10 - start;
        const remaining = rng.int(1, 4);
        q = { start, target: 10 + remaining, hops: toTen + remaining, lo: 0, toTen, remaining };
      }
      q.lo = windowFor(plan.top, q.start, q.target, rng);
      const prev = out[i - 1];
      // Never the same answer twice running, and the frog must actually move.
      if (q.target === q.start || (prev && answerOf(plan.mode, prev) === answerOf(plan.mode, q))) continue;
      break;
    }
    out.push(q);
    frog = q.target;
  }
  return out;
}

/**
 * Count up to take away (dive slice 4): `big − small` with big 11–20 and a difference of 1–6, so a card answers it and
 * both pads fit in view. The frog stands on the smaller number and a flag marks the bigger; the answer is the hops
 * between. Three of the five cross ten (where counting up beats counting back); never the same difference twice running.
 */
function countUpQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const cross = new Set(rng.shuffle([0, 1, 2, 3, 4]).slice(0, COUNT_UP_CROSSINGS));
  const out: HopQuestion[] = [];
  for (let i = 0; i < plan.questions; i++) {
    for (;;) {
      const k = rng.int(1, 6);
      // A crossing needs at least 2 hops (9 to 11).
      if (cross.has(i) && k < 2) continue;
      // Crossing: the frog starts at 9 or below and the flag is past 10. Otherwise both sit at 10 or above.
      const target = cross.has(i) ? rng.int(11, Math.min(plan.top, 9 + k)) : rng.int(10 + k, plan.top);
      const start = target - k;
      const q: HopQuestion = { start, target, hops: k, lo: 0 };
      q.lo = windowFor(plan.top, start, target, rng);
      const prev = out[i - 1];
      if (prev && (prev.hops === k || prev.target === target)) continue;
      out.push(q);
      break;
    }
  }
  return out;
}

/** Over ten, your way: how many of the five go back (take away); the rest go on. */
export const YOUR_WAY_BACKS = 2;

/**
 * Over ten, your way (dive slice 5): every trip crosses 10, forward from 5–9 by 4–8 or back from 11–15 by 4–8, so 10 lies
 * strictly between the start and the landing and is always in view as a stop she may choose. Two of the five go back,
 * the first goes on; never the same landing or the same split twice running.
 */
function yourWayQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const backs = new Set(rng.shuffle([1, 2, 3, 4]).slice(0, YOUR_WAY_BACKS));
  const out: HopQuestion[] = [];
  for (let i = 0; i < plan.questions; i++) {
    for (;;) {
      const back = backs.has(i);
      const start = back ? rng.int(11, 15) : rng.int(5, 9);
      const toTen = Math.abs(start - TEN);
      const k = rng.int(Math.max(4, toTen + 1), 8);
      const remaining = k - toTen;
      const hops = back ? -k : k;
      const q: HopQuestion = { start, target: start + hops, hops, lo: 0, toTen, remaining };
      q.lo = windowFor(plan.top, start, q.target, rng);
      const prev = out[i - 1];
      if (prev && (prev.target === q.target || (prev.toTen === toTen && prev.remaining === remaining)))
        continue;
      out.push(q);
      break;
    }
  }
  return out;
}

/** Hop by tens: how many of the five go back; the first goes on. */
export const TENS_BACKS = 2;

/**
 * Hop by tens (dive slice 7), in pads of ten: start on 10–70 (pads 1–7), hop 1–4 tens on or back, landing on 0–100. Two of
 * the five go back, the first goes on; never the same landing twice running, and at least one question slides the line
 * to show 100, so the end of the line is always seen.
 */
function tensQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  for (;;) {
    const backs = new Set(rng.shuffle([1, 2, 3, 4]).slice(0, TENS_BACKS));
    const out: HopQuestion[] = [];
    for (let i = 0; i < plan.questions; i++) {
      for (;;) {
        const back = backs.has(i);
        const k = rng.int(1, 4);
        const start = back ? rng.int(Math.max(1, k), 7) : rng.int(1, Math.min(7, plan.top - k));
        const hops = back ? -k : k;
        const q: HopQuestion = { start, target: start + hops, hops, lo: 0 };
        q.lo = windowFor(plan.top, start, q.target, rng);
        const prev = out[i - 1];
        if (prev && prev.target === q.target) continue;
        out.push(q);
        break;
      }
    }
    if (out.some((q) => q.lo + WINDOW - 1 >= plan.top)) return out;
  }
}

/** Hops of a hundred: the authored first question, 340 + 300 (pads of a hundred, offset 40). */
export const HUNDREDS_FIRST: HopQuestion = { start: 3, target: 6, hops: 3, lo: 0, offset: 40 };

/**
 * Hops of a hundred (level 20, G1), in pads of a hundred with the start's tens and ones as `offset`. The first is
 * 340 + 300. The others start on a multiple of ten from 110 to 790, not on a hundred, and hop 1 to 4 hundreds on or
 * back, landing on 10 to 990; two of the five go back. One of the last four starts on a hundred instead, its line slid
 * to the end so 1000 is shown (and can be the landing). Never the same landing twice running.
 */
function hundredsQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const backs = new Set(rng.shuffle([1, 2, 3, 4]).slice(0, TENS_BACKS));
  const even = rng.int(1, 4);
  const last = plan.top - (WINDOW - 1);
  // Its window stops short of 1000, as every offset question's does: the 1000 pad's column would be past the line's end.
  const out: HopQuestion[] = [{ ...HUNDREDS_FIRST, lo: windowFor(plan.top - 1, 3, 6, rng) }];
  for (let i = 1; i < plan.questions; i++) {
    for (;;) {
      const back = backs.has(i);
      const k = rng.int(1, 4);
      let q: HopQuestion;
      if (i === even) {
        // On a hundred, with the whole of the slid line's 200 to 1000 to hop in.
        const start = back ? rng.int(last + k, 7) : rng.int(last, Math.min(7, plan.top - k));
        q = { start, target: start + (back ? -k : k), hops: back ? -k : k, lo: last };
      } else {
        const start = back ? rng.int(Math.max(1, k), 7) : rng.int(1, Math.min(7, plan.top - 1 - k));
        const target = start + (back ? -k : k);
        q = { start, target, hops: back ? -k : k, lo: 0, offset: rng.int(1, 9) * 10 };
        q.lo = windowFor(plan.top - 1, start, target, rng);
      }
      // A different pad, so a different landing (the offset is under a hundred).
      if (q.target === out[i - 1].target) continue;
      out.push(q);
      break;
    }
  }
  return out;
}

/** Hops of a hundred's miss line: "one hop" or "3 hops". */
export const hundredHops = (k: number) => (k === 1 ? 'one hop' : `${k} hops`);

/** The open line's first question: the frog on 47, a flag on 72 (two big hops and five little ones). */
export const HOPS_FIRST = { start: 47, hops: 25 };

/**
 * Big hops and little hops (dive slice 10): start 12–58 and hops 11–45, neither a multiple of ten, so the fewest-hops route
 * needs both sizes; the flag is at most 100. The first question is authored (47 to 72), the rest seeded with distinct
 * distances, never the previous question's tens, and at least one whose ones pass the next ten (47 + 18 crosses 50 and 60).
 */
function hopsQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const make = (start: number, hops: number): HopQuestion => ({
    start,
    target: start + hops,
    hops,
    lo: openLine({ start, target: start + hops }).lo,
    bigs: Math.floor(hops / 10),
    smalls: hops % 10,
  });
  for (;;) {
    const out = [make(HOPS_FIRST.start, HOPS_FIRST.hops)];
    while (out.length < plan.questions) {
      const start = rng.int(12, 58);
      const hops = rng.int(11, 45);
      if (start % 10 === 0 || hops % 10 === 0 || start + hops > plan.top) continue;
      const prev = out[out.length - 1];
      if (out.some((q) => q.hops === hops) || make(start, hops).bigs === prev.bigs) continue;
      out.push(make(start, hops));
    }
    // At least one question whose ones carry past the next ten.
    if (out.some((q) => (q.start % 10) + q.smalls! > 10)) return out;
  }
}

/** The landing after an ordered route of hops (`10` a big hop, `1` a little one). */
export const routeLanding = (start: number, route: readonly number[]) =>
  route.reduce((at, hop) => at + hop, start);

/** How many hops in the route land above the flag. */
export function overshoots(start: number, target: number, route: readonly number[]): number {
  let at = start;
  let over = 0;
  for (const hop of route) {
    at += hop;
    if (at > target) over++;
  }
  return over;
}

/** The fewest-hops route for a distance: all the tens, then the ones. */
export const shortestRoute = (hops: number) => ({ bigs: Math.floor(hops / 10), smalls: hops % 10 });

/** "Two big hops and five little hops" (one is "one big hop"; none leaves that size out), for the closing line. */
export function routeWords(bigs: number, smalls: number): string {
  const part = (n: number, size: string) => `${NUMBER_WORDS_100[n] ?? n} ${size} hop${n === 1 ? '' : 's'}`;
  const parts = [bigs > 0 ? part(bigs, 'big') : '', smalls > 0 ? part(smalls, 'little') : ''].filter(Boolean);
  const text = parts.join(' and ');
  return text[0].toUpperCase() + text.slice(1);
}
const NUMBER_WORDS_100 = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

/** Units a number takes on the open line when the board is wide enough, and a lily's frog never leaves the window. */
export const OPEN_UNIT = 12;

/**
 * The window of the open line for a question: from the ten at or below the start to ten above the flag's ten, and a ten
 * more, so a hop past the flag still lands on the line. At most 70 numbers; `scale` shrinks it to fit `width` units.
 */
export function openLine(q: Pick<HopQuestion, 'start' | 'target'>, width = OPEN_UNIT * 70) {
  const lo = Math.floor(q.start / 10) * 10;
  const hi = Math.min(110, (Math.floor(q.target / 10) + 2) * 10);
  return { lo, hi, scale: Math.min(OPEN_UNIT, width / (hi - lo)) };
}

/** Where the open line's pieces sit in a view: the line's span and height, then the two lilies and back. */
export function hopsLayout(view: { w: number; h: number; upright?: true }, corner = 200) {
  const upright = !!view.upright && view.h > view.w * 1.1;
  const left = corner + 16;
  const right = view.w - 24;
  const y = view.h - (upright ? 90 : 100);
  const gap = 24;
  // Big 140, small 140, back 110, in one row right of the guide's corner.
  const row = 140 + gap + 140 + gap + 110;
  const x0 = (left + right) / 2 - row / 2;
  const big = { x: x0 + 70, y, w: 140, h: 140 };
  const small = { x: big.x + 70 + gap + 70, y, w: 140, h: 140 };
  const back = { x: small.x + 70 + gap + 55, y, w: 110, h: 110 };
  return {
    line: { x0: 40, x1: view.w - 40, y: view.h * (upright ? 0.4 : 0.44) },
    big,
    small,
    back,
    sign: { x: view.w / 2, y: upright ? 150 : 110 },
  };
}

/** Distinguish a direction mistake from counting the starting pad as a hop. */
export type HopMiss = 'correct' | 'forward' | 'backward' | 'one-more' | 'one-less' | 'count';
export function missKind(start: number, answer: number, chosen: number, card: boolean): HopMiss {
  if (chosen === answer) return 'correct';
  if (!card && (chosen - start) * (answer - start) <= 0) return answer > start ? 'forward' : 'backward';
  const direction = card ? 1 : Math.sign(answer - start);
  if (chosen === answer + direction) return 'one-more';
  if (chosen === answer - direction) return 'one-less';
  return 'count';
}

/**
 * A wrong pad on a fraction question, most telling first: behind the start; hops of the wrong size (one-tick hops for a
 * half or whole, half hops for a quarter); whole hops; one tick off (counting pads, not gaps); otherwise a miscount.
 */
export type FracMiss = 'correct' | 'backward' | 'size' | 'whole' | 'one-more' | 'one-less' | 'count';
export function fracMiss(start: number, jump: number, count: number, chosen: number): FracMiss {
  const target = start + jump * count;
  if (chosen === target) return 'correct';
  if (chosen <= start) return 'backward';
  if (chosen === start + (jump === 1 ? 2 : 1) * count) return 'size';
  if (jump < 4 && chosen === start + 4 * count) return 'whole';
  if (chosen === target + 1) return 'one-more';
  if (chosen === target - 1) return 'one-less';
  return 'count';
}

/** A wrong card at Fraction Match's second stage: the first stage's hop count is the telling slip. */
export function matchMiss(q: HopQuestion, chosen: number): 'correct' | 'same' | HopMiss {
  if (chosen === q.answer2) return 'correct';
  if (chosen === q.count) return 'same';
  return missKind(0, q.answer2!, chosen, true);
}

/** Both stages can show help; only the first demonstration charges a hint. */
export function hintCharge(wrongs: number, glowing: boolean, helped: boolean): number {
  return wrongs >= 2 && !glowing && !helped ? 1 : 0;
}

/** Keep the original seeded sticker draw separate from round content. */
export const stickerNumber = (rng: Rng) => rng.int(1, 9);

/**
 * Say the numbers (dive fresh 1): on the plain add and take-away levels (3, 4, 6 and the tens line, 13) a counted hop says the pad it lands
 * on ("5… 6… 7") and a tally dot rises over the frog for each hop. The levels whose answer is a count of hops (5, 7, 8 and
 * the fraction levels) keep counting "1, 2, 3".
 */
export const saysNumbers = (mode: HopMode) =>
  mode === 'add' || mode === 'back' || mode === 'big' || mode === 'tens' || mode === 'hundreds';

/** The numerals a counted hop says, in order: every pad after the start, ending on the target. */
export function landingNumbers(start: number, target: number): number[] {
  const dir = Math.sign(target - start);
  return Array.from({ length: Math.abs(target - start) }, (_, i) => start + dir * (i + 1));
}

/** Dots under the numerals (dive fresh 6): levels 1 and 2, for a child who matches dots before she reads "6". */
export const showsDots = (mode: HopMode) => mode === 'find' || mode === 'next';

/** Dot spacing and radius under a pad, in pad units. */
export const DOT_GAP = 17;
export const DOT_R = 6;

/**
 * Where a numeral's dots sit, relative to the dot row's centre: fives grouped in a top row of five, the rest in a row
 * below starting at the left, like a five frame. 0 has no dots.
 */
export function dotLayout(n: number): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => ({
    x: ((i % 5) - 2) * DOT_GAP,
    y: Math.floor(i / 5) * DOT_GAP,
  }));
}

/**
 * Landmark flowers (dive fresh 7) on the benchmarks 5, 10, 15 and 20, from level 3, so 8 is "three after the flower".
 * Never on 0, the dot levels or the fraction line, where a pad is a quarter tick.
 */
export const flowerOn = (mode: HopMode, n: number) =>
  !showsDots(mode) && !isFrac(mode) && !ownScene(mode) && mode !== 'missing' && n > 0 && n % 5 === 0;

/**
 * Scenes (dive slice 6): each round draws one place for the line. The lily pond, stepping stones in a brook, a flower path
 * (the frog hops from bloom to bloom) and an evening pond with a moon and fireflies. Only the art changes: the pads, their
 * numerals, hit areas and the layout are the same in every scene (`hopLayout` takes no scene), and the sticker stays the lily pad.
 */
export const SCENES = ['pond', 'brook', 'flowers', 'evening'] as const;
export type HopScene = (typeof SCENES)[number];

/** The round's scene, drawn after its questions so the questions a seed makes never change. */
export const sceneFor = (rng: Rng): HopScene => rng.pick(SCENES);

/** A pad's step along the line, and its tap box: the step wide, 140 tall round its centre. */
export const PAD_STEP = 104;
export const PAD_HIT = { w: PAD_STEP, h: 140 };
/**
 * Hops of a hundred: the pad's tap box moved down to take in the offset marker under its numeral (top 46 over the pad's
 * centre, the same 140 tall, so upright rows at their 140 pitch still tile without overlapping).
 */
export const HUNDREDS_HIT = { up: 46, h: PAD_HIT.h };
/** A number card's tap box. */
export const CARD_HIT = { w: 112, h: 116 };
/** The sign's widest board (it widens to its sum) and its height. */
export const SIGN = { w: 720, h: 92, y: 150 };

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HopLayout {
  /** The centre of the pad at each place in view, left to right. */
  pads: { x: number; y: number }[];
  /** The sign at its widest. */
  sign: Box;
  /** The number cards' centres, on the levels that use them. */
  cards: { x: number; y: number }[];
}

/** Held upright (768 wide) the nine pads cannot sit in one row at 100 units: they take a row of five and a row of four. */
export const UPRIGHT_PAD_ROW = 5;
export const UPRIGHT_PAD_PITCH = 140;
/** Upright, the row of pads and the next one are this far apart, room for the fraction line's "one whole" bracket between. */
const UPRIGHT_ROW_GAP = 250;

/**
 * Where the line, the sign and the number cards sit in a view. The card row starts right of the guide's corner
 * (`corner`, the bottom-left square the pet stands in) and keeps its 124-unit step while it fits. Held upright the line
 * folds into two rows (pads 0–4, then 5–8, reading like text) and the cards into two rows of three beside the guide; the
 * cards, the rows and the sign hang up from the bottom edge, so a tall phone's spare height is sky at the top.
 */
export function hopLayout(
  view: { w: number; h: number; upright?: true },
  mode: HopMode,
  corner = 200,
  run = 0,
): HopLayout {
  const usesCards = countsHops(mode) || splitsAtTen(mode) || mode === 'frac-match' || mode === 'missing';
  const n = mode === 'missing' ? MISSING_CARDS : usesCards ? GAP_CARDS.length : 0;
  if (mode === 'missing' && run > 0) return missingLayout(view, corner, run);
  if (view.upright && view.h > view.w * 1.1) {
    const cardsTop = view.h - (usesCards ? 248 : corner);
    const rowB = cardsTop - 24 - PAD_HIT.h / 2;
    const rowA = rowB - UPRIGHT_ROW_GAP;
    const x0 = view.w / 2 - 2 * UPRIGHT_PAD_PITCH;
    const pads = Array.from({ length: WINDOW }, (_, i) => ({
      x: x0 + (i % UPRIGHT_PAD_ROW) * UPRIGHT_PAD_PITCH,
      y: i < UPRIGHT_PAD_ROW ? rowA : rowB,
    }));
    const sign = { x: view.w / 2 - SIGN.w / 2, y: rowA - PAD_HIT.h / 2 - 30 - SIGN.h, w: SIGN.w, h: SIGN.h };
    const mid = (corner + 16 + CARD_HIT.w / 2 + view.w - 24 - CARD_HIT.w / 2) / 2;
    const cards = Array.from({ length: n }, (_, i) => ({
      x: mid + ((i % 3) - 1) * 124,
      y: view.h - (i < 3 ? 190 : 66),
    }));
    return { pads, sign, cards };
  }
  const y = view.h * (countsHops(mode) ? 0.56 : 0.62);
  const x0 = (view.w - (WINDOW - 1) * PAD_STEP) / 2;
  const pads = Array.from({ length: WINDOW }, (_, i) => ({ x: x0 + i * PAD_STEP, y }));
  const sign = { x: view.w / 2 - SIGN.w / 2, y: SIGN.y - SIGN.h / 2, w: SIGN.w, h: SIGN.h };
  const left = corner + 16 + CARD_HIT.w / 2;
  const right = view.w - 24 - CARD_HIT.w / 2;
  const step = Math.min(124, (right - left) / Math.max(1, n - 1));
  const mid = (left + right) / 2;
  const cards = Array.from({ length: n }, (_, i) => ({ x: mid + (i - (n - 1) / 2) * step, y: view.h - 90 }));
  return { pads, sign, cards };
}

// Where does it go? (level 15, dive slice 11) -------------------------------------------------------

/** The first guess every session asks for, as in the dive's first round. */
export const ESTIMATE_FIRST = 37;
/** Guesses at least this far apart, so three in a row each ask about a different part of the line. */
export const ESTIMATE_SPREAD = 15;

/**
 * Three unscored guesses on a bare 0–100 line (never 0, 100 or 50, and never a multiple of ten, which the ticks would
 * give away afterwards anyway), then one counted placement of a multiple of ten on the line marked in tens.
 */
function estimateQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const guess = (target: number): HopQuestion => ({ start: 0, target, hops: target, lo: 0, place: 'guess' });
  const out = [guess(ESTIMATE_FIRST)];
  while (out.length < plan.questions - 1) {
    const n = rng.int(3, 97);
    if (n % 10 === 0 || out.some((q) => Math.abs(q.target - n) < ESTIMATE_SPREAD)) continue;
    out.push(guess(n));
  }
  const tens = rng.pick([20, 30, 40, 60, 70, 80]);
  out.push({ start: 0, target: tens, hops: tens, lo: 0, place: 'ticks' });
  return out;
}

/** The number at a place on the line, from its two ends: linear, rounded, clamped to 0–100. */
export function valueAt(x: number, x0: number, x1: number): number {
  return Math.max(0, Math.min(100, Math.round(((x - x0) / (x1 - x0)) * 100)));
}

/** The place on the line of a number. */
export const placeOf = (n: number, x0: number, x1: number) => x0 + ((x1 - x0) * n) / 100;

/** The nearest tick (a multiple of ten) to a number, for the marked line. */
export const nearestTen = (n: number) => Math.max(0, Math.min(100, Math.round(n / 10) * 10));

export type Closeness = 'spot' | 'close' | 'near' | 'far';

/** How close a guess was, in the words the frog says. Symmetric, and defined for every guess on the line. */
export function closeness(guess: number, target: number): Closeness {
  const d = Math.abs(guess - target);
  return d <= 3 ? 'spot' : d <= 8 ? 'close' : d <= 18 ? 'near' : 'far';
}

/** Where the line and the band she touches sit: across the middle, clear of the guide's corner and the sign. */
export function estimateLayout(view: { w: number; h: number; upright?: true }) {
  const upright = view.h > view.w * 1.1;
  const x0 = 70;
  const x1 = view.w - 70;
  const y = view.h * (upright ? 0.5 : 0.52);
  return {
    line: { x0, x1, y },
    /** Touches anywhere in this band count as a place on the line. */
    band: { x: x0 - 40, y: y - 110, w: x1 - x0 + 80, h: 190 },
    sign: { x: view.w / 2, y: upright ? 150 : 110 },
  };
}

// Hop along (level 16, entries slice 16): lap and toddler ----------------------------------------------

/** Five pads, 1 to 5, and the bank (pad 0) left of pad 1. */
export const ALONG_PADS = 5;
/** Taps in a round: the sixth tap's hops end it. */
export const ALONG_TAPS = 6;
/** Pads sit this far apart, and every pad's own tap box is at least this square (bigger than the 100 floor on purpose). */
export const ALONG_PITCH = 150;
export const ALONG_HIT = 120;
/** Upright, the second row (pads 4 and 5) sits this far below the first. */
export const ALONG_ROW_GAP = 200;
/** The pads the ghost finger taps, in order. */
export const ALONG_BOT = [1, 3, 5, 2, 4, 5] as const;

export interface AlongLayout {
  /** The bank's centre (the frog's home), then pads 1 to 5: `spots[k]` is pad `k`. */
  spots: { x: number; y: number }[];
  /** The bank's own tap box, which takes a touch before the pond does. */
  bank: Box;
  /** The whole pond: a touch anywhere here goes to the nearest pad. */
  pond: Box;
}

/**
 * Where the bank and the five pads sit. In one row if the bank and five pads fit at the 150 pitch with a margin; otherwise
 * (an upright phone, 768 wide) two rows reading like text: the bank and pads 1–3, then pads 4–5 under 1 and 2. The rows
 * hang clear of the guide's bottom-left corner (`corner`).
 */
export function alongLayout(view: { w: number; h: number }, corner = 200, count = ALONG_PADS): AlongLayout {
  const oneRow = view.w >= (count + 1) * ALONG_PITCH + 120;
  const half = ALONG_PITCH / 2;
  let spots: { x: number; y: number }[];
  if (oneRow) {
    const x0 = (view.w - count * ALONG_PITCH) / 2;
    const y = view.h * 0.6;
    spots = Array.from({ length: count + 1 }, (_, k) => ({ x: x0 + k * ALONG_PITCH, y }));
  } else {
    const x0 = (view.w - 3 * ALONG_PITCH) / 2;
    const yB = Math.min(view.h * 0.5 + ALONG_ROW_GAP, view.h - corner - half);
    const yA = yB - ALONG_ROW_GAP;
    spots = Array.from({ length: count + 1 }, (_, k) =>
      k <= 3 ? { x: x0 + k * ALONG_PITCH, y: yA } : { x: x0 + (k - 3) * ALONG_PITCH, y: yB },
    );
  }
  const bank = { x: spots[0].x - half, y: spots[0].y - 90, w: ALONG_PITCH, h: 180 };
  const top = Math.min(...spots.map((s) => s.y)) - 130;
  const bottom = Math.max(...spots.map((s) => s.y)) + 130;
  const pond = { x: 0, y: Math.max(0, top), w: view.w, h: Math.min(view.h, bottom) - Math.max(0, top) };
  return { spots, bank, pond };
}

/** The five pads' centres, pad 1 first. */
export const alongPads = (view: { w: number; h: number }) => alongLayout(view).spots.slice(1);

/** The pad (1 to 5) nearest a touch; a tie goes to the lower pad, so every point has exactly one. */
export function nearestPad(
  point: { x: number; y: number },
  pads: readonly { x: number; y: number }[],
): number {
  let best = 0;
  let bestD = Infinity;
  pads.forEach((p, i) => {
    const d = (p.x - point.x) ** 2 + (p.y - point.y) ** 2;
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best + 1;
}

/** The pads a trip crosses, one hop each, in order, ending on `to` and never saying the start (0 is the bank). */
export function alongRoute(from: number, to: number): number[] {
  return landingNumbers(from, to);
}

/** The note a landing plays: `sfx.pop`'s step, rising with the pad; the bank (0) is the lowest. */
export const alongNote = (pad: number) => 5 + pad;

// Hop to the dots (level 17, entries slice 17): toddler ----------------------------------------------

/** Questions 1 and 2 use the short line, pads 1 to 3; the rest use all five. */
export const DOTS_SHORT = 2;
export const DOTS_SHORT_PADS = 3;
/** Each dot on the sign is this wide (the definition's floor is 36), and this far from the next, centre to centre. */
export const SIGN_DOT_R = 20;
export const SIGN_DOT_GAP = 52;

/** How many pads question `i` (0-based) shows. */
export const dotsPadsFor = (i: number) => (i < DOTS_SHORT ? DOTS_SHORT_PADS : ALONG_PADS);

/**
 * Five targets: 1 to 3 on the short line, then 1 to 5, never the previous question's number, and at least one 4 or 5 on
 * the long line. The frog starts on the bank (0) every question.
 */
export function dotsQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  for (;;) {
    const out: HopQuestion[] = [];
    let last = 0;
    for (let i = 0; i < plan.questions; i++) {
      let target: number;
      do target = rng.int(1, dotsPadsFor(i));
      while (target === last);
      last = target;
      out.push({ start: 0, target, hops: target, lo: 0 });
    }
    if (out.slice(DOTS_SHORT).some((q) => q.target >= 4)) return out;
  }
}

/** The sign's dots for `n`, in the pads' five-frame grouping (`dotLayout`) scaled up, relative to the sign's centre. */
export const signDots = (n: number) =>
  dotLayout(n).map((d) => ({ x: (d.x / DOT_GAP) * SIGN_DOT_GAP, y: (d.y / DOT_GAP) * SIGN_DOT_GAP }));

/** The sign's box for the dot levels: centred at the top, clear of the pause button. */
export function dotsSign(view: { w: number; h: number }) {
  const w = 5 * SIGN_DOT_GAP + 60;
  const h = 2 * SIGN_DOT_R + 48;
  const y = view.h > view.w * 1.1 ? 150 : 110;
  return { x: view.w / 2 - w / 2, y: y - h / 2, w, h };
}

/** The pads' own dots on the dot level: bigger than the main line's (radius about 10), on a row this far below a pad's centre. */
export const PAD_DOT_SCALE = 1.6;
export const PAD_DOT_Y = 100;
/** Each pad's tap box: 140 wide, from 70 above its centre to 120 below, so it covers the pad, its numeral and its dots. */
export const DOTS_HIT_W = 140;
export const DOTS_HIT_UP = 70;
export const DOTS_HIT_DOWN = 120;
/** The water panel reaches this far below the lowest pad's centre, so the dot row sits inside it. */
export const DOTS_PANEL_DOWN = 140;

/** A pad's tap box on screen. */
export const dotsPadBox = (s: { x: number; y: number }): Box => ({
  x: s.x - DOTS_HIT_W / 2,
  y: s.y - DOTS_HIT_UP,
  w: DOTS_HIT_W,
  h: DOTS_HIT_UP + DOTS_HIT_DOWN,
});

/** Where a pad's dots sit on screen: `dotLayout` scaled by `PAD_DOT_SCALE`, centred under the pad. */
export const padDots = (n: number, s: { x: number; y: number }) =>
  dotLayout(n).map((d) => ({ x: s.x + d.x * PAD_DOT_SCALE, y: s.y + PAD_DOT_Y + d.y * PAD_DOT_SCALE }));

/** The water panel for the dot level: the pond's, reaching deeper under the lowest row. */
export function dotsPanel(L: AlongLayout): Box {
  const top = L.pond.y + 20;
  const bottom = Math.max(...L.spots.map((s) => s.y)) + DOTS_PANEL_DOWN;
  return { x: L.pond.x + 20, y: top, w: L.pond.w - 40, h: bottom - top };
}

/** A wrong pad on the dot level: the target is further along (forward) or back this way. */
export const dotsMissLine = (target: number, tapped: number) =>
  target > tapped ? 'hop.wrong.dots-forward' : 'hop.wrong.dots-back';

// Which pad lost its number? (level 18, entries slice 18): pre-K ---------------------------------------

/** The run's length, and the three number cards under it. */
export const MISSING_RUN = { min: 4, max: 6 } as const;
export const MISSING_CARDS = 3;

/** The numbers a question's run shows, the hidden one included. */
export const runNumbers = (q: Pick<HopQuestion, 'start' | 'run'>) =>
  Array.from({ length: q.run! }, (_, i) => q.start + i);

/** The numbers she can see on the run: every one but the number under the leaf. */
export const shownOnRun = (q: HopQuestion) => runNumbers(q).filter((n) => n !== q.target);

/**
 * Five questions: a run of 4 to 6 pads starting at 0 to 4 and ending at most 9, one interior numeral hidden. Never the
 * same run twice running, and the five hidden numbers are distinct. The cards are the answer, one of its two neighbours
 * (both are on the run, so "the number next to it" is a real slip) and one other number 0 to 9 that is not an end of the
 * run, shuffled.
 */
export function missingQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const out: HopQuestion[] = [];
  const hidden = new Set<number>();
  for (let i = 0; i < plan.questions; i++) {
    for (;;) {
      const run = rng.int(MISSING_RUN.min, MISSING_RUN.max);
      const start = rng.int(0, Math.min(4, plan.top - run + 1));
      const target = start + rng.int(1, run - 2);
      const prev = out[i - 1];
      if (hidden.has(target) || (prev && prev.start === start && prev.run === run)) continue;
      const neighbour = target + (rng.chance(0.5) ? 1 : -1);
      const ends = [start, start + run - 1];
      const others = Array.from({ length: 10 }, (_, k) => k).filter(
        (k) => k !== target && k !== neighbour && !ends.includes(k),
      );
      const cards = rng.shuffle([target, neighbour, rng.pick(others)]);
      out.push({ start, target, hops: target - start, lo: start, run, cards });
      hidden.add(target);
      break;
    }
  }
  return out;
}

/**
 * The run of pads centred in the view, the sign above it and the three cards below, clear of the guide's corner. Sideways
 * the run is one row; upright a run of up to five is one row and a run of six folds into two rows of three.
 */
export function missingLayout(
  view: { w: number; h: number; upright?: true },
  corner: number,
  run: number,
): HopLayout {
  const upright = view.h > view.w * 1.1;
  const left = corner + 16 + CARD_HIT.w / 2;
  const right = view.w - 24 - CARD_HIT.w / 2;
  const mid = (left + right) / 2;
  const cardY = view.h - (upright ? 150 : 90);
  const cards = Array.from({ length: MISSING_CARDS }, (_, i) => ({ x: mid + (i - 1) * 124, y: cardY }));
  const rows = upright && run > UPRIGHT_PAD_ROW ? [Math.ceil(run / 2), Math.floor(run / 2)] : [run];
  const pitch = upright ? UPRIGHT_PAD_PITCH : PAD_STEP;
  // The lower row's numerals (y + 44 on the pad) keep well clear of the cards.
  const lowY = cardY - CARD_HIT.h / 2 - 40 - PAD_HIT.h / 2;
  const rowGap = 200;
  const pads: { x: number; y: number }[] = [];
  rows.forEach((count, r) => {
    const y = lowY - (rows.length - 1 - r) * rowGap;
    const x0 = view.w / 2 - ((count - 1) * pitch) / 2;
    for (let k = 0; k < count; k++) pads.push({ x: x0 + k * pitch, y });
  });
  // Hidden slots past the run sit on its last pad, so a stray position never lands off screen.
  while (pads.length < WINDOW) pads.push({ ...pads[pads.length - 1] });
  const topY = Math.min(...pads.map((p) => p.y));
  const signY = Math.min(upright ? 150 : SIGN.y, topY - PAD_HIT.h / 2 - 130) - SIGN.h / 2;
  const sign = { x: view.w / 2 - SIGN.w / 2, y: Math.max(16, signY), w: SIGN.w, h: SIGN.h };
  return { pads, sign, cards };
}

// Who is further along? (level 19, entries slice 19): pre-K ---------------------------------------

/** The first question every round asks, and how far apart the two frogs may sit. */
export const FURTHER_FIRST = { start: 3, target: 7 } as const;
export const FURTHER_APART = { min: 1, max: 6 } as const;
/**
 * A frog's tap box on this level: its pad's column, grown up over the frog so a tap on the frog or its pad answers. The
 * box runs from `up` above the pad's centre to the bottom of the pad's own box.
 */
export const FURTHER_HIT = { w: PAD_STEP, h: PAD_HIT.h / 2 + 120, up: 120 } as const;

/**
 * Five questions: two frogs on different pads 1 to 8, 1 to 6 apart, `target` the further. The first is 3 and 7; one of the
 * other four (seeded) has them one apart. Which frog is ahead is seeded, and the answer pad never repeats two running.
 */
export function furtherQuestions(plan: HopPlan, rng: Rng): HopQuestion[] {
  const ask = (start: number, target: number): HopQuestion => ({
    start,
    target,
    hops: target - start,
    lo: 0,
    ahead: rng.chance(0.5) ? 0 : 1,
  });
  const out = [ask(FURTHER_FIRST.start, FURTHER_FIRST.target)];
  const close = rng.int(1, plan.questions - 1);
  while (out.length < plan.questions) {
    const prev = out[out.length - 1];
    const apart = out.length === close ? 1 : rng.int(FURTHER_APART.min, FURTHER_APART.max);
    const start = rng.int(1, plan.top - apart);
    const target = start + apart;
    if (target === prev.target) continue;
    out.push(ask(start, target));
  }
  return out;
}

/**
 * The levels that open with the pet's lesson (docs/definitions/pet-lessons.md): Hop along (16, lap and toddler), where
 * the pet taps the pond once and the frog hops, and the first adding level (3, pre-K and school), where hopping on along
 * the line is adding.
 */
export const ADD_LESSON_LEVEL = 3;
export const LESSON_LEVELS = [ALONG_LEVEL, ADD_LESSON_LEVEL] as const;
/** Hop along's lesson: the pad the pet's one tap sends the frog to. */
export const ALONG_LESSON_PAD = 3;
/** Level 3's lesson: the pet's worked example, then the one she hops with it (guided) or finishes (explain). */
export const ADD_LESSON = { watch: { start: 2, hops: 3 }, together: { start: 4, hops: 2 } } as const;
/** "1 hop", "3 hops". */
export const hopsSaid = (n: number) => `${n} ${n === 1 ? 'hop' : 'hops'}`;

// Two frogs (level 21, NS3): school top and grown-up -------------------------------------------------

/** Highest pad on the Two frogs winding path (0 to 24, 25 pads in all). */
export const TWO_TOP = 24;

/**
 * Every pair of hop sizes from 2 to 6 whose least common multiple is at most 12 and where neither divides the other, so
 * the answer is never just the bigger hop's first landing and every pair meets a second time on 0–24.
 */
export const TWO_PAIRS: readonly (readonly [number, number])[] = [
  [2, 3],
  [2, 5],
  [3, 4],
  [4, 6],
];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** The first pad past 0 that frogs hopping by `a` and `b` both land on (their least common multiple). */
export const firstMeet = (a: number, b: number): number => (a * b) / gcd(a, b);

/** Every landing of `hop` from `hop` up to `upTo`. */
export function landings(hop: number, upTo = TWO_TOP): number[] {
  const out: number[] = [];
  for (let n = hop; n <= upTo; n += hop) out.push(n);
  return out;
}

/** Every pad from 1 to `upTo` that frogs hopping by `a` and `b` both land on. */
export const meetings = (a: number, b: number, upTo = TWO_TOP): number[] => landings(firstMeet(a, b), upTo);

/**
 * Five questions: question 1 watches `[2, 3]` hop the whole path first; question 2 predicts `[2, 3]`; questions 3–5
 * cover `[2, 5]`, `[3, 4]` and `[4, 6]` in a seeded order with `[3, 4]` always before `[4, 6]`. Which colour takes the
 * smaller hop is seeded per question.
 */
export function twoQuestions(rng: Rng): HopQuestion[] {
  const build = (pair: readonly [number, number], watch?: true): HopQuestion => {
    const swap = rng.chance(0.5);
    const hopA = swap ? pair[1] : pair[0];
    const hopB = swap ? pair[0] : pair[1];
    const target = firstMeet(hopA, hopB);
    return { start: 0, target, hops: target, lo: 0, hopA, hopB, ...(watch ? { watch } : {}) };
  };
  const slot = rng.int(0, 2);
  const rest: (readonly [number, number])[] = [
    [3, 4],
    [4, 6],
  ];
  rest.splice(slot, 0, [2, 5]);
  return [build([2, 3], true), build([2, 3]), ...rest.map((p) => build(p))];
}

export type TwoMiss = 'correct' | 'zero' | 'later' | 'green' | 'orange' | 'none';

/** Classify a tap on pad `pad` (0–24) for a Two frogs question. */
export function twoMiss(q: Pick<HopQuestion, 'hopA' | 'hopB' | 'target'>, pad: number): TwoMiss {
  if (pad === 0) return 'zero';
  if (pad === q.target) return 'correct';
  const a = pad % q.hopA! === 0;
  const b = pad % q.hopB! === 0;
  if (a && b) return 'later';
  if (a) return 'green';
  if (b) return 'orange';
  return 'none';
}

export interface TwoLayout {
  /** Centres of the 25 pads `0..24` in snake order. */
  pads: { x: number; y: number }[];
  /** Tap box for every pad. */
  hit: { w: number; h: number };
  /** Wooden sign at the top showing the two frog faces and their hop sizes. */
  sign: Box;
}

/**
 * Winding 0–24 path layout. Upright: five rows of five (`0–4`, `5–9` R→L, `10–14`, `15–19` R→L, `20–24`) at 140 pitch
 * (`130 × 130` hits) above the guide corner. Sideways: three rows (`0–8`, `9–17` R→L, `18–24`) at `PAD_STEP` (`104 × 140`
 * hits), 145 apart so pad 18 clears the guide corner.
 */
export function twoLayout(view: { w: number; h: number; upright?: true }, corner = 200): TwoLayout {
  const signW = 460;
  if (view.h > view.w * 1.1) {
    const pitch = UPRIGHT_PAD_PITCH;
    const hit = { w: 130, h: 130 };
    const x0 = view.w / 2 - 2 * pitch;
    const y4 = view.h - corner - 70;
    const minTop = view.h > 1150 ? 280 : 190;
    const rowGap = Math.min(200, Math.floor((y4 - minTop) / 4));
    const y0 = y4 - 4 * rowGap;
    const pads = Array.from({ length: TWO_TOP + 1 }, (_, i) => {
      const row = Math.floor(i / 5);
      const col = row % 2 === 0 ? i % 5 : 4 - (i % 5);
      return { x: x0 + col * pitch, y: y0 + row * rowGap };
    });
    const signY = Math.max(20, Math.min(220, y0 - hit.h / 2 - 24 - SIGN.h));
    return { pads, hit, sign: { x: view.w / 2 - signW / 2, y: signY, w: signW, h: SIGN.h } };
  }
  const pitch = PAD_STEP;
  const hit = { w: PAD_HIT.w, h: PAD_HIT.h };
  const x0 = (view.w - 8 * pitch) / 2;
  const rowGap = 145;
  const y2 = Math.min(490, view.h - corner - hit.h / 2 - 8);
  const y0 = y2 - 2 * rowGap;
  const pads = Array.from({ length: TWO_TOP + 1 }, (_, i) => {
    const row = Math.floor(i / 9);
    const pos = i % 9;
    const col = row === 1 ? 8 - pos : pos;
    return { x: x0 + col * pitch, y: y0 + row * rowGap };
  });
  const signY = Math.max(16, y0 - hit.h / 2 - 18 - SIGN.h);
  return { pads, hit, sign: { x: view.w / 2 - signW / 2, y: signY, w: signW, h: SIGN.h } };
}
