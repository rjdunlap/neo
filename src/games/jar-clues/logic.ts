import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Jar Clues (docs/definitions/jar-clues.md): a jar of pebbles nobody has counted, a board of the numbers 1 to 60 and a
 * short list of exact clues about the count. Each clue is applied to the whole board by crossing off what it rules out;
 * the clues stop two or three numbers short, well apart, and the last choice between them is made by eye.
 *
 * Everything here is round state built from the seeded rng: nothing is saved.
 */

/**
 * Levels 1–4, 6 and 7 are the grown-ups'; level 5, *Thirty pebbles*, is the school form (docs/definitions/jar-clues-school.md),
 * which grown-ups skip. Level 6, *Half full?*, reads one clue off the jar (docs/definitions/jar-clues-picture-clue.md).
 * Level 7, *Board to 100*, is the hundred chart with a jar of brim 100 (docs/definitions/jar-clues-board-to-100.md).
 */
export const LEVELS: BandLevels = {
  school: { min: 5, max: 5 },
  grownup: { min: 1, max: 7, order: [1, 2, 3, 4, 6, 7] },
};

/**
 * The grown-up board's numbers, 1 to 60, in six rows of ten (1–10, 11–20 …); a column is a last digit. Level 5's board
 * is 1 to 30 in six rows of five: a plan's `top` and `across` say which.
 */
export const TOP = 60;
/** The numbers 1 to `top`. */
export const numbersTo = (top: number): number[] => Array.from({ length: top }, (_, i) => i + 1);
export const NUMBERS: readonly number[] = numbersTo(TOP);
export const ROWS = 6;
export const rowOf = (n: number, across = 10) => Math.floor((n - 1) / across);
export const colOf = (n: number, across = 10) => (n - 1) % across;

/**
 * A one-digit number has tens digit 0, so 7 is "0 and 7". 100's digits are 1, 0 and 0: its tens and ones digits are
 * both 0 (so neither digit-order clue holds) and they add to 1.
 */
export const tens = (n: number) => (n === 100 ? 0 : Math.floor(n / 10));
export const ones = (n: number) => n % 10;
export const digitSum = (n: number) => (n === 100 ? 1 : tens(n) + ones(n));
/** A number's digits as spoken: "0 and 7", "4 and 3", "1, 0 and 0". */
const digitWords = (n: number) => (n === 100 ? '1, 0 and 0' : `${tens(n)} and ${ones(n)}`);
/** "Its digits are 0 and 7": said whenever an explanation leans on the one-digit convention. */
const digits = (n: number) => `its digits are ${digitWords(n)}`;

// ---- clues ----

export type Kind =
  | 'range'
  | 'parity'
  | 'by'
  | 'ends'
  | 'sum'
  | 'order'
  | 'multiple'
  | 'notmultiple'
  | 'special'
  | 'either'
  | 'picture';

export interface Clue {
  /** Stable id; its spoken line is `jarclues.clue.<id>`. */
  id: string;
  kind: Kind;
  /** "More than" and "Fewer than" are each allowed once on a board. */
  side?: 'more' | 'fewer';
  /** The clue as printed and spoken. */
  words: string;
  test(n: number): boolean;
  /** Why `n` fits it, as a clause ("it is fewer than 40", "it is even", "its digits add to 7"). */
  fits(n: number): string;
  /** Why `n` does not fit it, as a sentence about `n` ("23 is odd"). */
  fails(n: number): string;
  /** Why several numbers do not fit it, given them as a list ("21 to 29 are odd"). */
  failsAll(list: string): string;
  /** A one-of-two clue's two clues, in the order they are printed and spoken. */
  pair?: readonly [Clue, Clue];
}

const FIVES = ['fives', 'tens'] as const;
const lower = (s: string) => s[0].toLowerCase() + s.slice(1);

/** The smallest factor of `n` above 1 (`n` itself for a prime). */
const leastFactor = (n: number) => {
  for (let p = 2; p * p <= n; p++) if (n % p === 0) return p;
  return n;
};
export const isPrime = (n: number) => n > 1 && leastFactor(n) === n;
export const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));

const rangeClues = (a: number): Clue[] => [
  {
    id: `more-${a}`,
    kind: 'range',
    side: 'more',
    words: `More than ${a}`,
    test: (n) => n > a,
    fits: () => `it is more than ${a}`,
    fails: (n) => (n === a ? `${n} is ${a} itself, not more` : `${n} is less than ${a}`),
    failsAll: (list) => `${list} are not more than ${a}`,
  },
  {
    id: `fewer-${a}`,
    kind: 'range',
    side: 'fewer',
    words: `Fewer than ${a}`,
    test: (n) => n < a,
    fits: () => `it is fewer than ${a}`,
    fails: (n) => (n === a ? `${n} is ${a} itself, not fewer` : `${n} is more than ${a}`),
    failsAll: (list) => `${list} are not fewer than ${a}`,
  },
];

const sumClue = (s: number): Clue => ({
  id: `sum-${s}`,
  kind: 'sum',
  words: `The digits add to ${s}`,
  test: (n) => digitSum(n) === s,
  fits: (n) => (n < 10 ? `${digits(n)}, which add to ${s}` : `its digits add to ${s}`),
  fails: (n) => `${n}'s digits are ${digitWords(n)}, which add to ${digitSum(n)}`,
  failsAll: (list) => `the digits of ${list} do not add to ${s}`,
});

function makeClues(): Clue[] {
  const out: Clue[] = [];
  for (let a = 5; a <= 55; a += 5) out.push(...rangeClues(a));
  out.push({
    id: 'odd',
    kind: 'parity',
    words: 'An odd number',
    test: (n) => n % 2 === 1,
    fits: () => 'it is odd',
    fails: (n) => `${n} is even`,
    failsAll: (list) => `${list} are even`,
  });
  out.push({
    id: 'even',
    kind: 'parity',
    words: 'An even number',
    test: (n) => n % 2 === 0,
    fits: () => 'it is even',
    fails: (n) => `${n} is odd`,
    failsAll: (list) => `${list} are odd`,
  });
  for (const [i, m] of [5, 10].entries())
    out.push({
      id: `by-${m}`,
      kind: 'by',
      words: `You say it counting by ${FIVES[i]}`,
      test: (n) => n % m === 0,
      fits: () => `you say it counting by ${FIVES[i]}`,
      fails: (n) => `you do not say ${n} counting by ${FIVES[i]}`,
      failsAll: (list) => `you do not say ${list} counting by ${FIVES[i]}`,
    });
  for (let d = 0; d <= 9; d++)
    out.push({
      id: `ends-${d}`,
      kind: 'ends',
      words: `It ends in ${d}`,
      test: (n) => ones(n) === d,
      fits: () => `it ends in ${d}`,
      fails: (n) => `${n} ends in ${ones(n)}`,
      failsAll: (list) => `${list} do not end in ${d}`,
    });
  for (let s = 3; s <= 12; s++) out.push(sumClue(s));
  out.push({
    id: 'ones-bigger',
    kind: 'order',
    words: 'The ones digit is bigger than the tens digit',
    test: (n) => ones(n) > tens(n),
    fits: (n) => (n < 10 ? `${digits(n)}, so the ones digit is bigger` : 'its ones digit is the bigger one'),
    fails: (n) => `${n}'s digits are ${digitWords(n)}, so the ones digit is not the bigger one`,
    failsAll: (list) => `in ${list} the ones digit is not the bigger one`,
  });
  out.push({
    id: 'tens-bigger',
    kind: 'order',
    words: 'The tens digit is bigger than the ones digit',
    test: (n) => tens(n) > ones(n),
    fits: () => 'its tens digit is the bigger one',
    fails: (n) => `${n}'s digits are ${digitWords(n)}, so the tens digit is not the bigger one`,
    failsAll: (list) => `in ${list} the tens digit is not the bigger one`,
  });
  for (const m of [3, 4, 6, 7, 8, 9])
    out.push({
      id: `mult-${m}`,
      kind: 'multiple',
      words: `A multiple of ${m}`,
      test: (n) => n % m === 0,
      fits: () => `it is a multiple of ${m}`,
      fails: (n) => `${n} is not a multiple of ${m}`,
      failsAll: (list) => `${list} are not multiples of ${m}`,
    });
  for (const m of [3, 4, 5])
    out.push({
      id: `notmult-${m}`,
      kind: 'notmultiple',
      words: `Not a multiple of ${m}`,
      test: (n) => n % m !== 0,
      fits: () => `it is not a multiple of ${m}`,
      fails: (n) => `${n} is ${n / m} times ${m}`,
      failsAll: (list) => `${list} are multiples of ${m}`,
    });
  out.push({
    id: 'prime',
    kind: 'special',
    words: 'A prime number',
    test: isPrime,
    fits: () => 'it is prime',
    fails: (n) =>
      n === 1 ? '1 is not a prime number' : `${n} is ${leastFactor(n)} times ${n / leastFactor(n)}`,
    failsAll: (list) => `${list} are not prime`,
  });
  out.push({
    id: 'square',
    kind: 'special',
    words: 'A square number',
    test: isSquare,
    fits: (n) => `it is ${Math.sqrt(n)} times ${Math.sqrt(n)}`,
    fails: (n) => `${n} is not a whole number times itself`,
    failsAll: (list) => `${list} are not square numbers`,
  });
  return out;
}

/** The 59 plain clues; each has its own spoken line. */
export const CLUES: readonly Clue[] = makeClues();

/**
 * Level 7's 22 clues for the board to 100: "More than" and "Fewer than" 60 to 95 and digit sums 13 to 18. Only a plan
 * whose `top` is 100 draws them, so levels 1–6 keep their boards for fixed seeds. Their lines are under `jarclues7.*`,
 * which stays on device speech until its clips are rendered.
 */
export const HUNDRED_CLUES: readonly Clue[] = [
  ...[60, 65, 70, 75, 80, 85, 90, 95].flatMap(rangeClues),
  ...[13, 14, 15, 16, 17, 18].map(sumClue),
];
const HUNDRED_IDS = new Set(HUNDRED_CLUES.map((c) => c.id));

/** Joins "it is …" clauses into one ("it is fewer than 40 and even"); the rest follow, joined by `sep`. */
function merged(parts: readonly string[], sep: string): string {
  const is = parts.filter((p) => p.startsWith('it is ')).map((p) => p.slice(6));
  const rest = parts.filter((p) => !p.startsWith('it is '));
  return [...(is.length ? [`it is ${andList(is)}`] : []), ...rest].join(sep);
}

/** The kinds a one-of-two clue draws its two clues from, in the order they are printed. */
const PAIR_KINDS: readonly Kind[] = ['range', 'parity', 'by', 'multiple'];

/** "Exactly one of these is true": two clues of different kinds, each a range, parity, counting-by or multiple clue. */
function either(a: Clue, b: Clue): Clue {
  const one = (n: number) => a.test(n) !== b.test(n);
  return {
    id: `either-${a.id}-${b.id}`,
    kind: 'either',
    words: `Exactly one of these is true: ${lower(a.words)}, ${lower(b.words)}`,
    pair: [a, b],
    test: one,
    fits: (n) => {
      const [t, f] = a.test(n) ? [a, b] : [b, a];
      return `exactly one of the pair is true: ${t.fits(n)}, but ${f.fails(n)}`;
    },
    fails: (n) =>
      a.test(n)
        ? `${merged([a.fits(n), b.fits(n)], ' and ')}: both are true, and the clue says exactly one`
        : `${a.fails(n)} and ${b.fails(n)}: neither is true, and the clue says exactly one`,
    failsAll: (list) => `${list}: for each, both are true or neither is`,
  };
}

/** All 248 one-of-two clues. */
export const EITHERS: readonly Clue[] = (() => {
  const plain = CLUES.filter((c) => PAIR_KINDS.includes(c.kind));
  const rank = (c: Clue) => PAIR_KINDS.indexOf(c.kind);
  const out: Clue[] = [];
  for (const a of plain) for (const b of plain) if (rank(a) < rank(b)) out.push(either(a, b));
  return out;
})();

/** The half mark on the level 6 jar stands for this: half of the brim's 60. */
export const HALF = TOP / 2;

/**
 * The picture clue (level 6): "Look at the jar. Is it more or less than half full?" Its two forms read the same on the
 * card and in speech; the board uses the one true of the count, so the jar itself is the clue. 30 fits neither: the pile
 * never stands on the half mark.
 */
function picture(more: boolean): Clue {
  const reading = more ? 'more' : 'less';
  const side = more ? 'more' : 'fewer';
  const stop = more ? 'above' : 'below';
  return {
    id: more ? 'jar-more' : 'jar-less',
    kind: 'picture',
    words: 'Look at the jar. Is it more or less than half full?',
    test: (n) => (more ? n > HALF : n < HALF),
    fits: (n) => `the jar is ${reading} than half full, and ${n} is ${side} than ${HALF}`,
    fails: (n) =>
      n === HALF
        ? `${HALF} would put the pebbles right on the half mark, and they stop well ${stop} it`
        : `the pebbles stop ${stop} the half mark, so the jar is ${reading} than half full: ${side} than ${HALF}`,
    failsAll: (list) => `${list} are not ${side} than ${HALF}`,
  };
}

/** The picture clue's two forms: more than half full (31–60) and less (1–29). */
export const PICTURES: readonly Clue[] = [picture(true), picture(false)];

/** The sentence a picture clue's reading gives: "The jar is more than half full." */
export const readingOf = (c: Clue) => `The jar is ${c.id === 'jar-more' ? 'more' : 'less'} than half full.`;

const BY_ID = new Map([...CLUES, ...HUNDRED_CLUES, ...EITHERS, ...PICTURES].map((c) => [c.id, c]));
export const clueById = (id: string): Clue => {
  const c = BY_ID.get(id);
  if (!c) throw new Error(`no clue ${id}`);
  return c;
};
/** A clue as a printed sentence: a full stop, unless it is the picture clue's question. */
export const printed = (c: Clue) => (c.words.endsWith('?') ? c.words : `${c.words}.`);

/** A clue's own spoken line; the picture clue's two forms share one (`jarclues.clue.jar`), so speech never tells them apart. */
export const clueLine = (c: Clue) =>
  c.kind === 'picture'
    ? 'jarclues.clue.jar'
    : HUNDRED_IDS.has(c.id)
      ? `jarclues7.clue.${c.id}`
      : `jarclues.clue.${c.id}`;
/** The lines a clue speaks in turn: its own, or the one-of-two lead line and then its two clues. */
export const clueLines = (c: Clue): string[] =>
  c.pair ? ['jarclues.clue.either', ...c.pair.map(clueLine)] : [clueLine(c)];

// ---- levels ----

export interface Plan {
  level: number;
  name: string;
  /** Clues on a board. */
  clues: number;
  kinds: readonly Kind[];
  /** The fewest standing numbers each clue crosses off when it arrives. */
  cut: number;
  /** The least distance between any two of the last numbers standing. */
  gap: number;
  /** The board must have at least one clue of these kinds. */
  needs: readonly Kind[];
  /** A ten line on the jar's glass. */
  tenLine: boolean;
  /** The board's top number, which is also the jar's brim: 60, 30 at level 5 and 100 at level 7. */
  top: number;
  /** Numbers in a row of the board: 10, or 5 at level 5. */
  across: number;
  /** A half mark on the jar's glass (level 6), which the picture clue is read against. */
  halfMark: boolean;
  /** The counts a board may hold; every count from 6 to `top` when absent. */
  counts?: readonly number[];
  /** "Close from the start": the first guess within this many of the count (5, or 8 on the board to 100). */
  close: number;
}

/** Levels 1–2 came in batch `jar-clues 1`; 3–4 (batch 2) add multiples, primes, the plain jar and one-of-two clues. */
export const PLANS: readonly Plan[] = [
  {
    level: 1,
    name: 'First clues',
    clues: 3,
    kinds: ['range', 'parity', 'by', 'ends'],
    cut: 4,
    gap: 10,
    needs: [],
    tenLine: true,
    top: 60,
    across: 10,
    halfMark: false,
    close: 5,
  },
  {
    level: 2,
    name: 'Digit clues',
    clues: 4,
    kinds: ['range', 'parity', 'by', 'ends', 'sum', 'order'],
    cut: 3,
    gap: 9,
    needs: ['sum', 'order'],
    tenLine: true,
    top: 60,
    across: 10,
    halfMark: false,
    close: 5,
  },
  {
    level: 3,
    name: 'Multiples and primes',
    clues: 4,
    kinds: ['range', 'parity', 'by', 'sum', 'order', 'multiple', 'notmultiple', 'special'],
    cut: 3,
    gap: 9,
    needs: ['multiple', 'notmultiple', 'special'],
    tenLine: false,
    top: 60,
    across: 10,
    halfMark: false,
    close: 5,
  },
  {
    level: 4,
    name: 'One of two',
    clues: 5,
    kinds: ['range', 'parity', 'by', 'sum', 'order', 'multiple', 'notmultiple', 'special', 'either'],
    cut: 2,
    gap: 9,
    // Exactly one: `allowedBeside` refuses a second.
    needs: ['either'],
    tenLine: false,
    top: 60,
    across: 10,
    halfMark: false,
    close: 5,
  },
  {
    // The school form: a 1–30 board in rows of five, two plain clues, a ten line a third of the way up the jar.
    level: 5,
    name: 'Thirty pebbles',
    clues: 2,
    kinds: ['range', 'parity', 'by', 'ends'],
    cut: 4,
    gap: 10,
    needs: [],
    tenLine: true,
    top: 30,
    across: 5,
    halfMark: false,
    close: 5,
  },
  {
    // Half full?: level 3's clues without the range ones, plus exactly one picture clue read off a half mark. The count
    // stands at least 8 from 30, so the pile is always a pebble and a half clear of the mark.
    level: 6,
    name: 'Half full?',
    clues: 4,
    kinds: ['parity', 'by', 'sum', 'order', 'multiple', 'notmultiple', 'special', 'picture'],
    cut: 3,
    gap: 9,
    // Exactly one: `allowedBeside` refuses a second, and `drawBoard` saves the last place for it.
    needs: ['picture'],
    tenLine: false,
    top: 60,
    across: 10,
    halfMark: true,
    counts: numbersTo(60).filter((n) => n >= 6 && Math.abs(n - HALF) >= 8),
    close: 5,
  },
  {
    // Board to 100: level 3's kinds on the hundred chart, with ranges to 95 and digit sums to 18 (HUNDRED_CLUES). The
    // half mark is only a benchmark for 50 here; no clue reads it. The count is 6 to 99: a jar full to the brim needs no clues.
    level: 7,
    name: 'Board to 100',
    clues: 5,
    kinds: ['range', 'parity', 'by', 'sum', 'order', 'multiple', 'notmultiple', 'special'],
    cut: 6,
    gap: 15,
    needs: [],
    tenLine: false,
    top: 100,
    across: 10,
    halfMark: true,
    counts: numbersTo(99).filter((n) => n >= 6),
    close: 8,
  },
];
export const planFor = (level: number): Plan => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

const DESCRIBE = [
  'First clues: three clues about ranges, odd and even, counting by fives and last digits, then choose by the jar',
  'Digit clues: four clues, at least one about what the digits add to or which digit is bigger',
  'Multiples and primes: four clues with no ten line on the jar, at least one about multiples, primes or squares',
  'One of two: five clues, one of them two statements of which exactly one is true',
  'Thirty pebbles: a board of 1 to 30, two clues about more or fewer, odd and even, counting by fives or tens and last digits, and a ten line on the jar',
  'Half full?: four clues, one of them read from the jar itself, more or less than half full, with no more-than or fewer-than clues',
  'Board to 100: a board of 1 to 100 and a jar that holds 100, five clues with ranges up to 95 and digit sums up to 18',
];
export const describeLevel = (level: number) => DESCRIBE[planFor(level).level - 1];

// ---- the board ----

export interface Board {
  level: number;
  count: number;
  clues: readonly Clue[];
}

/** The numbers on a board at this level. */
export const numbersOf = (b: { level: number }) => numbersTo(planFor(b.level).top);

/** The numbers up to `top` that every one of `clues` allows. */
export const allowedBy = (clues: readonly Clue[], top = TOP): number[] =>
  numbersTo(top).filter((n) => clues.every((c) => c.test(n)));

/** The numbers left standing once every clue on the board is applied. */
export const lastStanding = (b: Board) => allowedBy(b.clues, planFor(b.level).top);

const smallestGap = (ns: readonly number[]) =>
  ns.slice(1).reduce((m, n, i) => Math.min(m, n - ns[i]), Infinity);

/** A clue and the plain clues it is made of. */
const parts = (c: Clue): readonly Clue[] => c.pair ?? [c];

/**
 * Whether `c` may join `chosen` on a board: never twice (nor as one half of a one-of-two clue already there), at most
 * one "More than", one "Fewer than" and one one-of-two clue.
 */
const allowedBeside = (c: Clue, chosen: readonly Clue[]) =>
  chosen.every(
    (d) =>
      !parts(c).some((p) => parts(d).some((q) => q.id === p.id)) &&
      (!c.side || d.side !== c.side) &&
      !(c.pair && d.pair) &&
      !(c.kind === 'picture' && d.kind === 'picture'),
  );

/** Every condition of a valid board at its level (the definition's list). */
export function valid(b: Board): boolean {
  const plan = planFor(b.level);
  if (b.count < 6 || b.count > plan.top || b.clues.length !== plan.clues) return false;
  if (plan.counts && !plan.counts.includes(b.count)) return false;
  if (!b.clues.every((c) => plan.kinds.includes(c.kind) && c.test(b.count))) return false;
  if (!b.clues.every((c, i) => allowedBeside(c, b.clues.slice(0, i)))) return false;
  if (plan.needs.length && !b.clues.some((c) => plan.needs.includes(c.kind))) return false;
  let standing = numbersTo(plan.top);
  for (const [i, c] of b.clues.entries()) {
    const next = standing.filter((n) => c.test(n));
    if (standing.length - next.length < plan.cut) return false;
    const last = i === b.clues.length - 1;
    if (last ? next.length < 2 || next.length > 3 : next.length <= 3) return false;
    standing = next;
  }
  return standing.includes(b.count) && smallestGap(standing) >= plan.gap;
}

/** One draw of the generator: a board, or null when a step had nothing to choose or the end fails. */
export function drawBoard(level: number, rng: Rng): Board | null {
  const plan = planFor(level);
  const count = plan.counts ? rng.pick([...plan.counts]) : rng.int(6, plan.top);
  const pool = [...CLUES, ...(plan.top === 100 ? HUNDRED_CLUES : []), ...EITHERS, ...PICTURES].filter(
    (c) => plan.kinds.includes(c.kind) && c.test(count),
  );
  const picture = plan.kinds.includes('picture');
  const chosen: Clue[] = [];
  let standing = numbersTo(plan.top);
  for (let i = 0; i < plan.clues; i++) {
    const last = i === plan.clues - 1;
    const options = pool.filter((c) => {
      if (!allowedBeside(c, chosen)) return false;
      // The picture clue comes once; if it has not come by the last place, the last place is its.
      if (picture && last && c.kind !== 'picture' && !chosen.some((d) => d.kind === 'picture')) return false;
      const left = standing.filter((n) => c.test(n)).length;
      if (standing.length - left < plan.cut) return false;
      return last ? left >= 2 && left <= 3 : left > 3;
    });
    if (!options.length) return null;
    const c = rng.pick(options);
    chosen.push(c);
    standing = standing.filter((n) => c.test(n));
  }
  const b: Board = { level: plan.level, count, clues: chosen };
  return valid(b) ? b : null;
}

/** Draws until a board is valid. `draws` reports how many it took. */
export function makeBoard(level: number, rng: Rng): Board & { draws: number } {
  for (let draws = 1; ; draws++) {
    const b = drawBoard(level, rng);
    if (b) return { ...b, draws };
  }
}

// ---- the player's board ----

/** Which numbers are crossed off: index n − 1. */
export type Marks = readonly boolean[];
export const fresh = (top = TOP): Marks => numbersTo(top).map(() => false);
export const standingOf = (m: Marks) => numbersTo(m.length).filter((n) => !m[n - 1]);
export const toggled = (m: Marks, n: number, crossed = !m[n - 1]): Marks =>
  m.map((x, i) => (i === n - 1 ? crossed : x));
export const marksKey = (m: Marks) => m.map((x) => (x ? '1' : '0')).join('');

/** The numbers whose state is wrong after `shown` clues: standing but ruled out, or crossed but allowed. */
export function wrongNumbers(b: Board, shown: number, m: Marks): number[] {
  const clues = b.clues.slice(0, shown);
  return numbersOf(b).filter((n) => clues.every((c) => c.test(n)) === m[n - 1]);
}

/** The board holds when the numbers standing are exactly the numbers every shown clue allows. */
export const holds = (b: Board, shown: number, m: Marks) => wrongNumbers(b, shown, m).length === 0;

/** One miss per distinct wrong board at a check within a clue; checking the same board again is free. */
export class Misses {
  private readonly seen = new Set<string>();
  /** True when this wrong board has not been counted at this clue before. */
  count(shown: number, m: Marks): boolean {
    const key = `${shown}:${marksKey(m)}`;
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }
}

export interface Fault {
  /** The lowest wrong number, which is lit. */
  n: number;
  kind: 'standing' | 'crossed';
  /** For a standing number, the newest shown clue that rules it out. */
  clue: Clue | null;
  /** The working, with the numbers in it: what the note shows. */
  words: string;
  /** A number crossed off just after the picture clue: that clue, whose reading the fault speaks. */
  picture?: Clue;
}

/** A list joined "a, b and c". */
export const andList = (xs: readonly string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

/** Numbers as a list, a run of three or more as "35 to 40": "1 to 5, 8 and 9". */
export function runs(ns: readonly number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < ns.length;) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    if (j - i >= 2) parts.push(`${ns[i]} to ${ns[j]}`);
    else for (let k = i; k <= j; k++) parts.push(String(ns[k]));
    i = j + 1;
  }
  return andList(parts);
}

/** The newest shown clue that rules `n` out. */
const rulesOut = (b: Board, shown: number, n: number): Clue | null =>
  b.clues
    .slice(0, shown)
    .reverse()
    .find((c) => !c.test(n)) ?? null;

/** "It fits every clue so far: it is fewer than 40 and even." Never mentions the count, so it reads the same for it. */
const fitsAll = (b: Board, shown: number, n: number) =>
  // "it is fewer than 40" and "it is even" become "it is fewer than 40 and even".
  `It fits every clue so far: ${merged(
    b.clues.slice(0, shown).map((c) => c.fits(n)),
    '; ',
  )}.`;

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Why a board that does not hold is wrong: the lowest wrong number and a true reason. Null when it holds. */
export function fault(b: Board, shown: number, m: Marks): Fault | null {
  const n = wrongNumbers(b, shown, m)[0];
  if (n === undefined) return null;
  if (!m[n - 1]) {
    const c = rulesOut(b, shown, n)!;
    return {
      n,
      kind: 'standing',
      clue: c,
      words:
        c.pair || c.kind === 'picture'
          ? `${n} is still standing. ${capital(c.fails(n))}.`
          : `${n} is still standing. The clue says ${lower(c.words)}, and ${c.fails(n)}.`,
    };
  }
  // Just after the picture clue, a number crossed off on the jar's side is explained by the jar's reading.
  const newest = b.clues[shown - 1];
  if (newest?.kind === 'picture')
    return {
      n,
      kind: 'crossed',
      clue: null,
      picture: newest,
      words: `${n} is crossed off. The pebbles stop ${newest.id === 'jar-more' ? 'above' : 'below'} the half mark, so ${lower(readingOf(newest)).slice(0, -1)}, and ${n} fits every clue so far.`,
    };
  return { n, kind: 'crossed', clue: null, words: `${n} is crossed off. ${fitsAll(b, shown, n)}` };
}

/** The jar's reading, spoken: "The jar is more than half full." */
const readingLine = (c: Clue) => (c.id === 'jar-more' ? 'jarclues.reading.more' : 'jarclues.reading.less');

export const faultLine = (f: Fault) => {
  if (f.clue?.kind === 'picture') return f.n === HALF ? 'jarclues.fault.on-mark' : readingLine(f.clue);
  if (f.picture) return readingLine(f.picture);
  return f.clue?.pair ? 'jarclues.fault.either' : `jarclues.fault.${f.kind}`;
};

export interface Hint {
  row: number;
  /** Every wrong number in the row, lit. */
  lit: number[];
  kind: 'cross' | 'bring' | 'mixed';
  words: string;
}

/** The lowest row holding a wrong number, every wrong number in it, and the working. Null when the board holds. */
export function hint(b: Board, shown: number, m: Marks): Hint | null {
  const wrong = wrongNumbers(b, shown, m);
  if (!wrong.length) return null;
  const across = planFor(b.level).across;
  const row = rowOf(wrong[0], across);
  const lit = wrong.filter((n) => rowOf(n, across) === row);
  const cross = lit.filter((n) => !m[n - 1]);
  const bring = lit.filter((n) => m[n - 1]);
  const said: string[] = [];
  // Group the numbers to cross off by the clue that rules each out, in the clues' order.
  for (const c of b.clues.slice(0, shown)) {
    const ns = cross.filter((n) => rulesOut(b, shown, n) === c);
    if (!ns.length) continue;
    if (c.kind === 'picture') {
      // "The jar is more than half full. In this row 21 to 29 are not more than 30."
      const one =
        ns.length === 1 ? `${ns[0]} is not ${c.id === 'jar-more' ? 'more' : 'fewer'} than ${HALF}` : null;
      said.push(`${readingOf(c)} In this row ${one ?? c.failsAll(runs(ns))}.`);
      continue;
    }
    const why = ns.length === 1 ? c.fails(ns[0]) : c.failsAll(runs(ns));
    said.push(`The clue says ${lower(c.words)}. In this row ${why}.`);
  }
  if (cross.length) said.push(cross.length === 1 ? 'Cross it off.' : 'Cross them off.');
  if (bring.length === 1) said.push(`${bring[0]} fits every clue so far. Bring it back.`);
  else if (bring.length) said.push(`${andList(bring.map(String))} fit every clue so far. Bring them back.`);
  return {
    row,
    lit,
    kind: cross.length && bring.length ? 'mixed' : cross.length ? 'cross' : 'bring',
    words: said.join(' '),
  };
}

export const hintLine = (h: Hint | null) =>
  h
    ? h.kind === 'bring' && h.lit.length > 1
      ? 'jarclues.hint.bring-many'
      : `jarclues.hint.${h.kind}`
    : 'jarclues.hint.holds';

/** Following a hint: the lit numbers take their right state. */
export function follow(b: Board, shown: number, m: Marks, h: Hint): Marks {
  const allowed = new Set(allowedBy(b.clues.slice(0, shown), planFor(b.level).top));
  return m.map((x, i) => (h.lit.includes(i + 1) ? !allowed.has(i + 1) : x));
}

// ---- the jar ----

/** The jar's inside, in its own units: the brim line is at height `JAR.h` above the floor. */
export const JAR = { w: 150, h: 220 } as const;
export const PEBBLE_R = 9;

/** The share of the jar the pile fills: the brim is `top` (60, so 30 pebbles half fill it; 30 at level 5). */
export const fillShare = (count: number, top = TOP) => Math.min(1, Math.max(0, count / top));
/** The height of the ten line above the jar's floor. */
export const tenLineAt = (top = TOP) => fillShare(10, top) * JAR.h;

export interface Pebble {
  x: number;
  /** Height of the centre above the jar's floor. */
  y: number;
  r: number;
  /** 0–2: one of three palette colours. */
  tone: number;
}

/**
 * A packed, overlapping pile whose top stands at the count's share of the brim, its surface uneven by no more than one
 * pebble's height. Pebbles are a picture, not a count: they overlap so they cannot be counted one by one.
 */
export function pile(count: number, rng: Rng, brim = TOP): Pebble[] {
  const top = fillShare(count, brim) * JAR.h;
  const out: Pebble[] = [];
  const step = PEBBLE_R * 1.25;
  const cols = Math.floor((JAR.w - 2 * PEBBLE_R) / step) + 1;
  // The surface: a gentle wave plus a jitter, kept within one pebble's height of the true top.
  const phase = rng.range(0, Math.PI * 2);
  const surface = (i: number) => top - PEBBLE_R + Math.sin(phase + i * 0.7) * PEBBLE_R * 0.45;
  for (let i = 0; i < cols; i++) {
    const x = PEBBLE_R + i * step + rng.range(-1.5, 1.5);
    const crest = surface(i);
    let high = -Infinity;
    for (let y = PEBBLE_R * 0.8; y <= crest + 0.01; y += step) {
      const r = PEBBLE_R * rng.range(0.88, 1.06);
      high = Math.min(crest, y + rng.range(-2, 2));
      out.push({ x, y: high, r, tone: rng.int(0, 2) });
    }
    // A column whose last step fell well short of the crest gets one more pebble on it, so every column's top pebble
    // reaches the surface (level 6 reads the pile against a half mark, a pebble and a half away).
    if (crest - high > 2) out.push({ x, y: crest, r: PEBBLE_R * rng.range(0.94, 1.06), tone: rng.int(0, 2) });
  }
  return out;
}

/** The pile's highest point: the top of its highest pebble. */
export const pileTop = (ps: readonly Pebble[]) => ps.reduce((m, p) => Math.max(m, p.y + p.r), 0);

// ---- the ghost finger ----

/** The guess the ghost finger plants: half the brim (30, or 15 at level 5). */
export const botGuess = (level: number) => planFor(level).top / 2;

/** The last numbers standing whose fill share is nearest the pile's: the card the ghost finger takes. */
export const nearestByEye = (b: Board) =>
  lastStanding(b).reduce((best, n) => (Math.abs(n - b.count) < Math.abs(best - b.count) ? n : best));

/**
 * The ghost finger's next stroke: in the lowest row with a wrong number, the longest run of neighbouring numbers from
 * the first wrong one whose right state is the state that number's stroke gives, so the sweep never passes a number it
 * would make wrong (at level 7, a winding stroke instead: `snake`). Null when the board holds.
 */
export function sweepRun(b: Board, shown: number, m: Marks): number[] | null {
  const wrong = wrongNumbers(b, shown, m);
  if (!wrong.length) return null;
  const first = wrong[0];
  const crossed = !m[first - 1];
  const allowed = (n: number) => b.clues.slice(0, shown).every((c) => c.test(n));
  const { top, across } = planFor(b.level);
  const run = [first];
  for (let n = first + 1; rowOf(n, across) === rowOf(first, across) && n <= top; n++) {
    if (allowed(n) === crossed) break;
    run.push(n);
  }
  // End the stroke on the last number that was wrong, so it never sweeps further than it needs to.
  const trim = (r: number[]) => {
    while (r.length > 1 && !wrong.includes(r.at(-1)!)) r.pop();
    return r;
  };
  trim(run);
  if (top !== 100) return run;
  return trim(snake(first, crossed, wrong, allowed, top, across));
}

/**
 * The board to 100: one stroke that winds from cell to neighbouring cell (left, right, up or down, within its half, as a
 * paged board shows rows 1–5 or 6–10) through numbers whose right state is the stroke's, reaching every wrong number it
 * can, so "an odd number" or a clue applied over numbers already crossed off takes a few strokes rather than dozens of taps.
 */
function snake(
  first: number,
  crossed: boolean,
  wrong: readonly number[],
  allowed: (n: number) => boolean,
  top: number,
  across: number,
): number[] {
  const half = (n: number) => Math.floor(rowOf(n, across) / 5);
  const ok = (n: number) => n >= 1 && n <= top && half(n) === half(first) && allowed(n) !== crossed;
  const near = (n: number) =>
    [
      colOf(n, across) < across - 1 ? n + 1 : 0,
      colOf(n, across) > 0 ? n - 1 : 0,
      n + across,
      n - across,
    ].filter(ok);
  const todo = new Set(wrong.filter(ok));
  const path = [first];
  todo.delete(first);
  // A walk to the nearest wrong number through passable cells, by breadth-first search, until none is reachable.
  while (todo.size && path.length < 60) {
    const from = path.at(-1)!;
    const back = new Map<number, number>([[from, 0]]);
    const queue = [from];
    let found = 0;
    while (queue.length && !found) {
      const n = queue.shift()!;
      for (const m of near(n)) {
        if (back.has(m)) continue;
        back.set(m, n);
        if (todo.has(m)) {
          found = m;
          break;
        }
        queue.push(m);
      }
    }
    if (!found) break;
    const leg: number[] = [];
    for (let n = found; n !== from; n = back.get(n)!) leg.unshift(n);
    path.push(...leg);
    for (const n of leg) todo.delete(n);
  }
  return path;
}
