import type { Rng } from '../../engine/random';
import { hinted, missEvery, newTally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = {
  school: { min: 5, max: 5 },
  // Level 5 is the school form: grown-ups step 4 → 6 → 7, skipping 5.
  grownup: { min: 1, max: 7, order: [1, 2, 3, 4, 6, 7] },
};
const DESCRIPTIONS = [
  'Two workshops: fill the order in the given number of mornings.',
  'Better at both: give each workshop work that helps the order leave as soon as possible.',
  'Three workshops: some may split their mornings between crates and boats.',
  'Lanterns too: three workshops share crates, boats and lanterns.',
  'Three mornings: two workshops with small numbers; give each one the work that fills the order.',
  'Two boats: the early boat leaves after the first morning, so plan what each workshop makes first.',
  'Four workshops: line them up by what each gives up, and give each the work it gives up least to do.',
];
export const describeLevel = (level: number) => DESCRIPTIONS[Math.min(Math.max(level, 1), 7) - 1];

/** Levels whose board opens at the fewest mornings, with no morning buttons and no misses. */
export const givenMornings = (level: number) => level === 1 || level === 5;

export const GOODS = ['crate', 'boat', 'lantern'] as const;
export const WORKSHOPS = ['Oar', 'Anchor', 'Bell', 'Wheel'] as const;
export const MAX_MORNINGS = 6;
/** An index into GOODS: crates, boats and, at level 4, lanterns. */
export type Good = number;
/** One number for each good on the board: a workshop's rates, mornings on each good, or amounts made. */
export type Counts = number[];
export type Row = (Good | null)[];
export type Plan = Row[];
export interface Order {
  rates: Counts[];
  /** What the (last) boat takes. */
  wanted: Counts;
  /** Level 6: an early boat that leaves after the first morning and takes what that morning makes. */
  early?: { wanted: Counts; after: 1 };
}
/**
 * A plan's rows as counts: mornings on each good. With an early boat (level 6) a row's counts have two
 * parts, the first morning's then the later mornings' (`[...first, ...later]`), see `splitCounts`.
 */
export interface Solution {
  mornings: number;
  plans: Counts[][];
}

/** Workshops and goods on a level's board. */
export const shape = (level: number) =>
  level === 5
    ? { workshops: 2, goods: 2 }
    : level === 7
      ? { workshops: 4, goods: 2 }
      : level === 6
        ? { workshops: 3, goods: 2 }
        : { workshops: level >= 3 ? 3 : 2, goods: level === 4 ? 3 : 2 };

export const emptyPlan = (rows: number, mornings: number): Plan =>
  Array.from({ length: rows }, () => Array<Good | null>(mornings).fill(null));

export function rowCounts(row: Row, goods = 2): Counts {
  const counts: Counts = Array<number>(goods).fill(0);
  for (const good of row) if (good !== null) counts[good]++;
  return counts;
}

/** A row's two-part counts: the first morning's good, then the later mornings' counts. */
export const splitCounts = (row: Row, goods = 2): Counts => [
  ...rowCounts(row.slice(0, 1), goods),
  ...rowCounts(row.slice(1), goods),
];

export const planCounts = (order: Order, plan: Plan) =>
  plan.map((row) =>
    order.early ? splitCounts(row, order.wanted.length) : rowCounts(row, order.wanted.length),
  );

/** What every square of a plan makes; two-part counts fold onto their goods. */
export function totals(order: Order, counts: Counts[]): Counts {
  const goods = order.wanted.length;
  const result: Counts = order.wanted.map(() => 0);
  counts.forEach((row, i) => row.forEach((n, k) => (result[k % goods] += n * order.rates[i][k % goods])));
  return result;
}

/** What the first morning makes, from two-part counts. */
export function firstMade(order: Order, counts: Counts[]): Counts {
  const result: Counts = order.wanted.map(() => 0);
  counts.forEach((row, i) => result.forEach((_, good) => (result[good] += row[good] * order.rates[i][good])));
  return result;
}

export const fills = (order: Order, made: Counts) => made.every((n, i) => n >= order.wanted[i]);

/**
 * What each boat gets: the early boat takes what it needs of the first morning's goods, the last boat
 * everything else. Without an early boat, the one boat takes everything.
 */
export function deliveries(order: Order, counts: Counts[]): { early: Counts | null; last: Counts } {
  const all = totals(order, counts);
  if (!order.early) return { early: null, last: all };
  const wanted = order.early.wanted;
  const early = firstMade(order, counts).map((n, good) => Math.min(n, wanted[good]));
  return { early, last: all.map((n, good) => n - early[good]) };
}

/** Whether a plan fills every boat's order. */
export function planFills(order: Order, counts: Counts[]): boolean {
  const { early, last } = deliveries(order, counts);
  return fills(order, last) && (!early || early.every((n, good) => n >= order.early!.wanted[good]));
}

/** Every way to spend up to `mornings` mornings on `goods` goods, as counts. */
function rowChoices(goods: number, mornings: number): Counts[] {
  if (goods === 1) return Array.from({ length: mornings + 1 }, (_, n) => [n]);
  const result: Counts[] = [];
  for (let n = 0; n <= mornings; n++) {
    for (const rest of rowChoices(goods - 1, mornings - n)) result.push([n, ...rest]);
  }
  return result;
}

/** A shortest plan on a small board can be enumerated by counts per workshop. */
export function fewest(order: Order): Solution | null {
  if (order.early) return fewestSplit(order);
  const goods = order.wanted.length;
  const workshops = order.rates.length;
  for (let mornings = 1; mornings <= MAX_MORNINGS; mornings++) {
    const rows = rowChoices(goods, mornings);
    const plans: Counts[][] = [];
    const walk = (i: number, made: Counts, chosen: Counts[]) => {
      if (i === workshops) {
        if (made.every((n, good) => n >= order.wanted[good])) plans.push([...chosen]);
        return;
      }
      // What the remaining workshops can add at most, so a hopeless start stops early.
      for (const row of rows) {
        const next = made.map((n, good) => n + row[good] * order.rates[i][good]);
        if (!canStillFill(order, next, i + 1, mornings)) continue;
        chosen.push(row);
        walk(i + 1, next, chosen);
        chosen.pop();
      }
    };
    walk(
      0,
      order.wanted.map(() => 0),
      [],
    );
    if (plans.length) return { mornings, plans };
  }
  return null;
}

/**
 * With an early boat, a row is its first morning's good and its later mornings' counts. Only rows that use
 * every square are listed: a blank square never helps, so they hold every fewest-morning plan that matters.
 */
function fewestSplit(order: Order): Solution | null {
  const goods = order.wanted.length;
  for (let mornings = 1; mornings <= MAX_MORNINGS; mornings++) {
    const later = rowChoices(goods, mornings - 1).filter((c) => sum(c) === mornings - 1);
    const rows = Array.from({ length: goods }, (_, first) =>
      later.map((c) => [...order.wanted.map((_, g) => (g === first ? 1 : 0)), ...c]),
    ).flat();
    const plans: Counts[][] = [];
    const walk = (chosen: Counts[]) => {
      if (chosen.length === order.rates.length) {
        if (planFills(order, chosen)) plans.push([...chosen]);
        return;
      }
      for (const row of rows) {
        chosen.push(row);
        walk(chosen);
        chosen.pop();
      }
    };
    walk([]);
    if (plans.length) return { mornings, plans };
  }
  return null;
}

function canStillFill(order: Order, made: Counts, from: number, mornings: number): boolean {
  return made.every((n, good) => {
    let most = n;
    for (let i = from; i < order.rates.length; i++) most += order.rates[i][good] * mornings;
    return most >= order.wanted[good];
  });
}

/** Whether every workshop spending every morning on a good it makes most of can fill the order. */
export function mostOfFills(order: Order, mornings: number): boolean {
  const choices = order.rates.map((rates) => {
    const top = Math.max(...rates);
    return rates.flatMap((rate, good) => (rate === top ? [good] : []));
  });
  const walk = (i: number, made: Counts): boolean => {
    if (i === choices.length) return fills(order, made);
    return choices[i].some((good) =>
      walk(
        i + 1,
        made.map((n, g) => (g === good ? n + order.rates[i][good] * mornings : n)),
      ),
    );
  };
  return walk(
    0,
    order.wanted.map(() => 0),
  );
}

/** True when each good has one best maker and they are different workshops. */
export function eachGoodHasItsOwnBest(order: Order): boolean {
  const best = order.wanted.map((_, good) => {
    const column = order.rates.map((rates) => rates[good]);
    const top = Math.max(...column);
    const makers = column.flatMap((rate, i) => (rate === top ? [i] : []));
    return makers.length === 1 ? makers[0] : -1;
  });
  return !best.includes(-1) && new Set(best).size === best.length;
}

const LEVEL_RULES = [
  { topRate: 4, mornings: [2, 3], cut: 1, maxPlans: Infinity },
  { topRate: 5, mornings: [3, 4], cut: 2, maxPlans: 2 },
  { topRate: 5, mornings: [3, 4], cut: 2, maxPlans: 4 },
  { topRate: 5, mornings: [3, 4], cut: 2, maxPlans: 6 },
  { topRate: 3, mornings: [3, 3], cut: 1, maxPlans: Infinity },
  // Placeholder for level 6 (authored cases in TWO_BOATS).
  { topRate: 5, mornings: [3, 3], cut: 2, maxPlans: 1 },
  { topRate: 5, mornings: [3, 3], cut: 2, maxPlans: 4 },
] as const;

/** Fewest-morning plans that use every morning of every workshop; the level's row caps these. */
export const fullPlans = (solution: Solution) =>
  solution.plans.filter((plan) => plan.every((row) => row.reduce((a, b) => a + b, 0) === solution.mornings));

/** True when no two workshops have the same crate-to-boat ratio (including scaled copies). */
export function distinctRatios(rates: Counts[]): boolean {
  for (let i = 0; i < rates.length; i++) {
    for (let j = i + 1; j < rates.length; j++) {
      if (rates[i][0] * rates[j][1] === rates[j][0] * rates[i][1]) return false;
    }
  }
  return true;
}

/**
 * True when a two-good plan follows the opportunity-cost line-up: at most one workshop splits its
 * mornings, and every crate maker has a crate-to-boat ratio at least as high as every boat maker.
 */
export function isLineUpPlan(order: Order, counts: Counts[]): boolean {
  if (counts.filter(([crates, boats]) => crates > 0 && boats > 0).length > 1) return false;
  for (let i = 0; i < counts.length; i++) {
    if (counts[i][0] <= 0) continue;
    for (let j = 0; j < counts.length; j++) {
      if (counts[j][1] <= 0) continue;
      if (order.rates[i][0] * order.rates[j][1] < order.rates[j][0] * order.rates[i][1]) return false;
    }
  }
  return true;
}

/** The level's own rule about who is best at what. */
function bestMakerRule(level: number, order: Order): boolean {
  // The school form has no best-maker rule: most-of failing is its catch.
  if (level === 5) return true;
  if (level === 7) return distinctRatios(order.rates);
  if (level > 2) return level === 3 || !eachGoodHasItsOwnBest(order);
  const [a, b] = order.rates;
  const product = (a[0] - b[0]) * (a[1] - b[1]);
  return level === 1 ? product < 0 : product > 0;
}

export function planCap(level: number, solution: Solution) {
  // Level 2 shipped counting every filling plan; levels 3, 4 and 7 count full rows, as their definitions do.
  const rules = LEVEL_RULES[level - 1];
  const count = level <= 2 ? solution.plans.length : fullPlans(solution).length;
  return count >= 1 && count <= rules.maxPlans;
}

const FALLBACKS: Order[] = [
  {
    rates: [
      [1, 4],
      [4, 1],
    ],
    wanted: [5, 5],
  },
  {
    rates: [
      [1, 3],
      [3, 5],
    ],
    wanted: [8, 7],
  },
  {
    rates: [
      [5, 3],
      [1, 3],
      [3, 5],
    ],
    wanted: [19, 16],
  },
  {
    rates: [
      [3, 1, 3],
      [5, 3, 2],
      [2, 3, 5],
    ],
    wanted: [11, 11, 7],
  },
  {
    rates: [
      [3, 2],
      [3, 1],
    ],
    wanted: [5, 6],
  },
  {
    rates: [
      [2, 1],
      [1, 3],
      [3, 1],
    ],
    wanted: [16, 6],
    early: { wanted: [3, 4], after: 1 },
  },
  {
    rates: [
      [4, 5],
      [5, 3],
      [1, 4],
      [2, 1],
    ],
    wanted: [25, 20],
  },
];

/**
 * Level 6's twelve authored boards (definition: harbor-orders-two-boats.md), as
 * [rates of Oar, Anchor, Bell], early boat, last boat; each has one best plan.
 */
export const TWO_BOATS: [Counts[], Counts, Counts][] = [
  [
    [
      [2, 1],
      [1, 3],
      [3, 1],
    ],
    [3, 4],
    [16, 6],
  ],
  [
    [
      [3, 4],
      [1, 3],
      [5, 4],
    ],
    [6, 4],
    [9, 12],
  ],
  [
    [
      [2, 5],
      [3, 5],
      [3, 1],
    ],
    [3, 6],
    [16, 4],
  ],
  [
    [
      [2, 4],
      [5, 2],
      [2, 5],
    ],
    [6, 5],
    [11, 16],
  ],
  [
    [
      [3, 1],
      [2, 1],
      [1, 5],
    ],
    [2, 6],
    [16, 11],
  ],
  [
    [
      [1, 3],
      [4, 5],
      [5, 1],
    ],
    [6, 5],
    [14, 9],
  ],
  [
    [
      [2, 5],
      [3, 4],
      [3, 2],
    ],
    [2, 6],
    [14, 8],
  ],
  [
    [
      [4, 2],
      [2, 3],
      [4, 5],
    ],
    [5, 5],
    [7, 16],
  ],
  [
    [
      [5, 4],
      [1, 3],
      [4, 2],
    ],
    [6, 3],
    [6, 16],
  ],
  [
    [
      [3, 2],
      [1, 2],
      [1, 5],
    ],
    [3, 6],
    [14, 6],
  ],
  [
    [
      [4, 5],
      [1, 4],
      [3, 2],
    ],
    [4, 6],
    [9, 13],
  ],
  [
    [
      [4, 1],
      [3, 5],
      [1, 5],
    ],
    [3, 6],
    [16, 8],
  ],
];

export const twoBoats = (i: number): Order => {
  const [rates, early, last] = structuredClone(TWO_BOATS[i]);
  return { rates, wanted: last, early: { wanted: early, after: 1 } };
};

export function generate(level: number, rng: Rng): { order: Order; solution: Solution; draws: number } {
  level = Math.min(Math.max(level, 1), 7);
  if (level === 6) {
    const order = twoBoats(rng.int(0, TWO_BOATS.length - 1));
    return { order, solution: fewest(order)!, draws: 1 };
  }
  const { workshops, goods } = shape(level);
  const rules = LEVEL_RULES[level - 1];
  const budget = level === 7 ? 10000 : 3000;
  for (let draws = 1; draws <= budget; draws++) {
    const rates = Array.from({ length: workshops }, () =>
      Array.from({ length: goods }, () => rng.int(1, rules.topRate)),
    );
    if (rates.some((r) => r.every((n) => n === r[0]))) continue;
    const keys = new Set(rates.map((r) => r.join('/')));
    if (keys.size < workshops) continue;
    const order: Order = { rates, wanted: Array<number>(goods).fill(0) };
    if (!bestMakerRule(level, order)) continue;
    const mornings = rng.int(rules.mornings[0], rules.mornings[1]);
    const drawn = rates.map(() => Array.from({ length: mornings }, () => rng.int(0, goods - 1)));
    const made = totals(order, planCounts(order, drawn));
    order.wanted = made.map((n) => n - rng.int(0, rules.cut));
    const low = Math.min(...order.wanted);
    if (low < 4 || Math.max(...order.wanted) > low * 3) continue;
    if (level > 1 && mostOfFills(order, mornings)) continue;
    const solution = fewest(order);
    if (
      solution?.mornings === mornings &&
      planCap(level, solution) &&
      (level !== 7 || fullPlans(solution).some((plan) => isLineUpPlan(order, plan)))
    ) {
      return { order, solution, draws };
    }
  }
  const order = structuredClone(FALLBACKS[level - 1]);
  return { order, solution: fewest(order)!, draws: budget };
}

/** The fallback boards, which tests hold to their level's rules. */
export const fallback = (level: number) => structuredClone(FALLBACKS[level - 1]);

/** Plans are the same when their rows' counts are; with an early boat, the first morning is counted apart. */
export function planKey(plan: Plan, goods = 2, split = false): string {
  return [
    plan[0].length,
    ...plan.flatMap((row) => (split ? splitCounts(row, goods) : rowCounts(row, goods))),
  ].join('/');
}

export type Send =
  | { kind: 'short'; good: Good; missing: number; boat?: 'early' | 'last' }
  | { kind: 'ready' }
  | { kind: 'spare'; mornings: number; shortest: number; surplus: Counts };

export function send(order: Order, solution: Solution, plan: Plan): Send {
  const counts = planCounts(order, plan);
  const { early, last } = deliveries(order, counts);
  if (early) {
    const wanted = order.early!.wanted;
    const good = early.findIndex((n, i) => n < wanted[i]);
    if (good >= 0) return { kind: 'short', good, missing: wanted[good] - early[good], boat: 'early' };
  }
  const good = last.findIndex((n, i) => n < order.wanted[i]);
  if (good >= 0)
    return {
      kind: 'short',
      good,
      missing: order.wanted[good] - last[good],
      ...(early ? { boat: 'last' as const } : {}),
    };
  const mornings = plan[0].length;
  if (mornings === solution.mornings) return { kind: 'ready' };
  return {
    kind: 'spare',
    mornings,
    shortest: solution.mornings,
    surplus: last.map((n, i) => n - order.wanted[i]),
  };
}

export type Hint = { kind: 'add' | 'remove' | 'send' } | { kind: 'row'; row: number; counts: Counts };

const agrees = (a: Counts, b: Counts) => a.every((n, i) => n === b[i]);
const sum = (counts: Counts) => counts.reduce((a, b) => a + b, 0);

export function nextHint(order: Order, solution: Solution, plan: Plan): Hint {
  const mornings = plan[0].length;
  if (mornings < solution.mornings) return { kind: 'add' };
  if (mornings > solution.mornings) return { kind: 'remove' };
  const rows = planCounts(order, plan);
  if (planFills(order, rows)) return { kind: 'send' };
  // Squares can change goods but cannot return to blank. Filling blanks never makes an order short.
  const playable = solution.plans.filter((plan) => plan.every((counts, i) => sum(counts) >= sum(rows[i])));
  let best = playable[0];
  let mostAgreements = -1;
  for (const candidate of playable) {
    const agreements = candidate.filter((counts, i) => agrees(counts, rows[i])).length;
    if (agreements > mostAgreements) {
      best = candidate;
      mostAgreements = agreements;
    }
  }
  const row = best.findIndex((counts, i) => !agrees(counts, rows[i]));
  return { kind: 'row', row, counts: best[row] };
}

/**
 * A shortest filling row uses each of its squares, or leaves unused squares untouched. Two-part counts
 * (`split`) put the first morning's good in the first square.
 */
export function arrangement(counts: Counts, mornings: number, split = false): Row {
  if (split) {
    const goods = counts.length / 2;
    const first = counts.slice(0, goods).findIndex((n) => n > 0);
    return [first < 0 ? null : first, ...arrangement(counts.slice(goods), mornings - 1)];
  }
  const row: Row = [];
  counts.forEach((n, good) => {
    for (let i = 0; i < n; i++) row.push(good);
  });
  while (row.length < mornings) row.push(null);
  return row;
}

/** The next good when a square is tapped: a closed door opens on crates, then the goods take turns. */
export const stepGood = (good: Good | null, goods: number): Good => (good === null ? 0 : (good + 1) % goods);

export const goodsWords = (n: number, good: Good) => `${n} ${GOODS[good]}${n === 1 ? '' : 's'}`;
const morningsWords = (n: number) => `${n} morning${n === 1 ? '' : 's'}`;

/** "a, b and c" (or "a, b or c") */
export const listWords = (parts: string[], joiner = 'and') =>
  parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} ${joiner} ${parts.at(-1)}`;

const BOAT_WORDS = { early: 'The early boat', last: 'The last boat' } as const;

export function sendWorking(result: Send, ask = false): string {
  if (result.kind === 'short')
    return `${result.boat ? BOAT_WORDS[result.boat] : 'The order'} still needs ${goodsWords(result.missing, result.good)}.`;
  if (result.kind === 'ready') return 'The order is on its way.';
  const surplus = listWords(result.surplus.flatMap((n, good) => (n ? [goodsWords(n, good)] : [])));
  const extra = surplus ? ` It makes ${surplus} extra.` : '';
  const ending = ask ? 'Could it take fewer mornings?' : `${morningsWords(result.shortest)} are enough.`;
  return `This plan fills the order in ${morningsWords(result.mornings)}.${extra} ${ending}`;
}

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five'];
const GOODS_PLURAL = ['crates', 'boats', 'lanterns'];

/** A level 6 row hint in words: "The Anchor: crates in the first morning, then two mornings of boats." */
export function splitRowWords(row: number, counts: Counts): string {
  const goods = counts.length / 2;
  const first = counts.slice(0, goods).findIndex((n) => n > 0);
  const later = counts
    .slice(goods)
    .flatMap((n, good) =>
      n ? [`${NUMBER_WORDS[n] ?? n} morning${n === 1 ? '' : 's'} of ${GOODS_PLURAL[good]}`] : [],
    );
  const start = first < 0 ? 'nothing in the first morning' : `${GOODS_PLURAL[first]} in the first morning`;
  return `The ${WORKSHOPS[row]}: ${start}${later.length ? `, then ${listWords(later)}` : ''}.`;
}

export type SpareSend = {
  kind: 'none' | 'ask' | 'again' | 'miss';
  /** True on the first spare plan and whenever that same plan is sent again. */
  ask: boolean;
  /** True when this counted miss brings up the assisted hint. */
  hint: boolean;
};

export class RoundCredit {
  readonly score = newTally();
  private asked: string | null = null;
  private readonly sent = new Set<string>();
  private readonly shown = new Set<string>();

  constructor(
    private readonly goods = 2,
    private readonly split = false,
  ) {}

  miss(plan: Plan, result: Send): SpareSend {
    if (result.kind !== 'spare') return { kind: 'none', ask: false, hint: false };
    const key = planKey(plan, this.goods, this.split);
    if (this.asked === null) {
      this.asked = key;
      return { kind: 'ask', ask: true, hint: false };
    }
    if (key === this.asked) return { kind: 'again', ask: true, hint: false };
    if (this.sent.has(key)) return { kind: 'again', ask: false, hint: false };
    this.sent.add(key);
    return { kind: 'miss', ask: false, hint: missEvery(this.score) };
  }

  help(plan: Plan, hint: Hint): void {
    if (hint.kind === 'send') return;
    const key = planKey(plan, this.goods, this.split);
    if (this.shown.has(key)) return;
    this.shown.add(key);
    hinted(this.score);
  }
}
