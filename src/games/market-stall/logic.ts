import type { PropKind } from '../../art/props';
import type { Rng } from '../../engine/random';
import { spread } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Market Stall: buy fruit with shell coins worth 1, 2 and 5 by tapping them onto the counter,
 * then ring the bell. Later: add two prices, pay the same price a second, different way, and
 * keep the stall (a customer pays with a 10 and the child gives the change), pay with the fewest coins, count a purse of
 * mixed coins and tap the number card that says how much is in it, then pay prices from 11 to 20 with a ten-shell coin,
 * then give the change from a 20, counting up from the price, and at the top say whether a purse can buy each of three things
 * and spend a whole purse on two of them. Between levels 2 and 3, *Which coin?* (level 14) asks for the one, two or
 * five-shell coin by name, before she pays with fives, and *Which costs more?* (level 15) asks which of two tagged fruits
 * costs more, with the tag's dots to check.
 */
export type ShopMode =
  | 'count'
  | 'twos'
  | 'mix'
  | 'pair'
  | 'ways'
  | 'change'
  | 'fewest'
  | 'odd'
  | 'purse'
  | 'afford'
  | 'trade'
  | 'which'
  | 'more'
  | 'sell'
  | 'shelf';

export interface ShopPlan {
  mode: ShopMode;
  coins: number[];
  /** Price range for one item (on 'purse' and 'afford' levels, the range of the purse's total). */
  price: [number, number];
  orders: number;
  pairRules?: { minTotal: number; distinctPrices: boolean };
  /** On 'change' levels: what the customer hands over (10, or 20 at level 11). */
  paid?: number;
  name: string;
}

export const TRADE_COINS = [1, 2, 5, 10];

export const PLANS: ShopPlan[] = [
  { mode: 'count', coins: [1], price: [1, 4], orders: 4, name: 'Count out 1 to 4 shell coins for the price' },
  { mode: 'twos', coins: [1, 2], price: [2, 6], orders: 4, name: 'Pay 2 to 6 with ones and twos' },
  { mode: 'mix', coins: [1, 2, 5], price: [3, 9], orders: 4, name: 'Pay 3 to 9 with ones, twos and fives' },
  {
    mode: 'pair',
    coins: [1, 2, 5],
    price: [1, 5],
    pairRules: { minTotal: 3, distinctPrices: false },
    orders: 3,
    name: 'Two things to buy: add the prices, then pay',
  },
  {
    mode: 'ways',
    coins: [1, 2, 5],
    price: [4, 10],
    orders: 3,
    name: 'Pay the same price two different ways',
  },
  {
    mode: 'change',
    coins: [1, 2, 5],
    price: [2, 9],
    paid: 10,
    orders: 3,
    name: 'Keep the stall: a customer pays 10, give the change',
  },
  {
    mode: 'fewest',
    coins: [1, 2, 5],
    price: [4, 10],
    orders: 3,
    name: 'Pay 4 to 10 with as few shell coins as possible',
  },
  {
    mode: 'purse',
    coins: [1, 2, 5],
    price: [3, 12],
    orders: 3,
    name: 'How much is in the purse? Count what each shell is worth, then tap the number',
  },
  {
    // Level 9, the ten-shell shell (dive slice 5): any exact payment buys; the tag is a ten bar and the ones.
    mode: 'mix',
    coins: [1, 2, 5, 10],
    price: [11, 20],
    orders: 4,
    name: 'Pay 11 to 20 with a ten-shell coin and smaller ones',
  },
  {
    mode: 'pair',
    coins: [1, 2, 5, 10],
    price: [4, 10],
    pairRules: { minTotal: 11, distinctPrices: true },
    orders: 3,
    name: 'Two baskets to twenty: add two prices past ten, then pay',
  },
  {
    // Level 11, change from twenty (dive slice 7): count up from the price to 20 on a strip of two tens.
    mode: 'change',
    coins: [1, 2, 5],
    price: [11, 19],
    paid: 20,
    orders: 3,
    name: 'Change from twenty: a customer pays 20 for a price of 11 to 19, count up to give the change',
  },
  {
    // Level 12, Can I buy it? (dive slice 10, docs/definitions/market-stall-12-13.md): a purse of 6 to 14 on the counter.
    mode: 'afford',
    coins: [1, 2, 5, 10],
    price: [6, 14],
    orders: 4,
    name: 'Can I buy it? A purse of 6 to 14 shells against three prices, then spend it all on two things',
  },
  {
    mode: 'trade',
    coins: TRADE_COINS,
    price: [6, 12],
    orders: 3,
    name: 'Trade up: swap small coins for a bigger one until 6 to 12 shells are the fewest coins',
  },
  {
    // Level 14, Which coin? (dive slice 9): an entry between levels 2 and 3, placed by `order`. Nothing is bought.
    mode: 'which',
    coins: [1, 2, 5],
    price: [1, 5],
    orders: 4,
    name: 'Which coin? Give the shopkeeper the one, two or five-shell coin asked for',
  },
  {
    // Level 15, Which costs more? (dive slice 9): a pre-K entry after Which coin?, placed by `order`. Nothing is bought.
    mode: 'more',
    coins: [],
    price: [1, 10],
    orders: 4,
    name: 'Which costs more? Tap the one of two things whose tag says the bigger number',
  },
  {
    // Level 16, Is it enough? (dive slice 12, docs/definitions/market-stall-sell-and-bakery.md): she keeps the stall and
    // judges a customer's payment against one price, placed after level 8 in the school order. Nothing is ever overpaid.
    mode: 'sell',
    coins: [1, 2, 5],
    price: [4, 12],
    orders: 4,
    name: 'Is it enough? Count what the customer paid, then sell or ask for more',
  },
  {
    mode: 'odd',
    coins: [1, 3, 4],
    price: [6, 14],
    orders: 3,
    name: 'Odd coins: pay with ones, threes and fours and look for the fewest coins',
  },
  {
    // Level 18, The shelf you cannot pay (G2, docs/definitions/market-stall-g2-shelf.md): judge prices 1–15 with threes
    // and fives (shelf-logic.ts). Nothing is bought, so there are no orders.
    mode: 'shelf',
    coins: [3, 5],
    price: [1, 15],
    orders: 0,
    name: 'The shelf you cannot pay: which prices 1 to 15 can threes and fives pay exactly?',
  },
];

/** Which coin? (level 14): coin recognition between levels 2 and 3, an entry level placed by `order`. */
export const WHICH_LEVEL = 14;

/** Which costs more? (level 15): comparing two prices up to 10, a pre-K entry after Which coin? and before level 3. */
export const MORE_LEVEL = 15;

/** Is it enough? (level 16): she sells, judging a customer's payment against the price; school, after level 8. */
export const SELL_LEVEL = 16;

/** Odd coins (G1, level 17) opens the grown-up window. */
export const ODD_LEVEL = 17;

/** The shelf you cannot pay (G2, level 18): the grown-up window's second level. */
export const SHELF_LEVEL = 18;

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: WHICH_LEVEL, order: [1, 2, WHICH_LEVEL] },
  prek: { min: 2, max: MORE_LEVEL, order: [2, WHICH_LEVEL, MORE_LEVEL, 3, 4] },
  school: { min: 3, max: SELL_LEVEL, order: [3, 4, 5, 6, 7, 8, SELL_LEVEL, 9, 10, 11, 13, 12] },
  grownup: { min: ODD_LEVEL, max: SHELF_LEVEL },
};

/** Levels below the school ladder that an older band does not list; carried there, they start at its easiest level. */
export const ENTRY_LEVELS = [WHICH_LEVEL, MORE_LEVEL] as const;

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** What a customer hands over on change levels unless the plan says otherwise. */
export const PAID = 10;

/** What the customer hands over on this change level: 10 at level 6, 20 at level 11. */
export const paidFor = (plan: ShopPlan) => plan.paid ?? PAID;

/** The most any order asks for: a ten-shell coin and up to ten more (levels 9 and 10). */
export const TARGET_MAX = 20;

export interface Order {
  /** One price per item (none on 'purse' levels, where nothing is bought). */
  prices: number[];
  /** On 'purse' levels: the coins lying on the counter, largest first. */
  purse?: number[];
  /** On the trade level: the unchanged value of the heap. */
  tradeAmount?: number;
  /** On 'afford' levels: whether she chooses one thing the purse can buy or spends it all on two, and the purse's total. */
  afford?: { kind: 'choose' | 'spend'; purse: number };
  /** On the Which coin? level: the coin the shopkeeper asks for (the order's one price). */
  ask?: number;
  /** On the sell level: the customer's first payment, largest first, and the fewest coins they add when asked for more. */
  sell?: { paid: number[]; more: number[] };
}

/** An order at the sell level: one price, the customer's payment and what they add if it is short. */
export type SellOrder = Order & { sell: { paid: number[]; more: number[] } };

/** An order at the afford level: three prices on the shelf and a purse. */
export type AffordOrder = Order & { afford: { kind: 'choose' | 'spend'; purse: number } };

/** The amount to put on the counter (the price, both prices, or the change from what was paid), or what the purse holds. */
export function target(plan: ShopPlan, o: Order): number {
  if (o.tradeAmount !== undefined) return o.tradeAmount;
  if (o.ask !== undefined) return o.ask;
  if (plan.mode === 'more') return Math.max(...o.prices);
  if (o.purse) return sum(o.purse);
  if (o.afford) return o.afford.purse;
  const total = o.prices.reduce((a, b) => a + b, 0);
  return plan.mode === 'change' ? paidFor(plan) - total : total;
}

export function makeTradeOrders(rng: Rng): number[] {
  const amounts = [6, 7, 8, 9, 10, 11, 12];
  const second = rng.pick(amounts.filter((amount) => amount !== 10));
  return [10, second, rng.pick(amounts.filter((amount) => amount !== second))];
}

/**
 * Which coin? asks for each of the level's coins once, in a shuffled order, then one more that is not the last asked, so no
 * coin is asked twice running. The tag shows the asked value, so a muted round still says which coin.
 */
export function makeWhichOrders(plan: ShopPlan, rng: Rng): Order[] {
  const asks = rng.shuffle([...plan.coins]);
  while (asks.length < plan.orders) asks.push(rng.pick(plan.coins.filter((c) => c !== asks.at(-1))));
  return asks.map((ask) => ({ prices: [ask], ask }));
}

/** The gap between the two prices on a Which costs more? order: at least 1 (never the same) and at most 6. */
export const MORE_GAP = [1, 6] as const;

/**
 * Which costs more? orders: two different prices within the plan's range (1 to 10, so every tag shows a numeral and one
 * dot per shell), 1 to 6 apart, and never the same pair twice running in either order. The dearer fruit stands on the left
 * in exactly half the orders, in a shuffled order, so the side never gives the answer away.
 */
export function makeMoreOrders(plan: ShopPlan, rng: Rng): Order[] {
  const half = Math.floor(plan.orders / 2);
  const leftDearer = rng.shuffle(Array.from({ length: plan.orders }, (_, i) => i < half));
  const out: Order[] = [];
  let last = '';
  for (const left of leftDearer) {
    for (;;) {
      const lo = rng.int(plan.price[0], plan.price[1] - MORE_GAP[0]);
      const hi = lo + rng.int(MORE_GAP[0], MORE_GAP[1]);
      const key = `${lo}-${hi}`;
      if (hi > plan.price[1] || key === last) continue;
      last = key;
      out.push({ prices: left ? [hi, lo] : [lo, hi] });
      break;
    }
  }
  return out;
}

/** The shelf index of the dearer of a Which costs more? order's two fruits. */
export const dearer = (o: Order) => (o.prices[0] > o.prices[1] ? 0 : 1);

/**
 * A tap on a fruit on a Which costs more? order: the dearer one is right; the cheaper one is a miss, and the second miss of
 * an order also lights the dearer fruit (the one hint the order can charge).
 */
export function moreTap(o: Order, index: number, wrongsBefore: number): 'yes' | 'miss' | 'hint' {
  if (index === dearer(o)) return 'yes';
  return wrongsBefore >= 1 ? 'hint' : 'miss';
}

/**
 * Where a wrong tap lays each price's dots side by side on the counter mat, in the mat's units: one row per fruit (the left
 * fruit's on top), each dot under the one above it, so the dearer row's spare dots stick out past the shorter row. The
 * numeral sits at the row's left end.
 */
export const COMPARE = { numeralX: -205, x0: -150, step: 40, rowY: [-30, 30] as const, r: 14 };
export function compareDots(
  prices: readonly number[],
): { numeral: { x: number; y: number }; dots: { x: number; y: number }[] }[] {
  return prices.map((p, row) => ({
    numeral: { x: COMPARE.numeralX, y: COMPARE.rowY[row] },
    dots: Array.from({ length: p }, (_, i) => ({ x: COMPARE.x0 + i * COMPARE.step, y: COMPARE.rowY[row] })),
  }));
}

/** The two fruits on a Which costs more? shelf: 150 apart, nudged right like the afford shelf, in the goods' own units. */
export const moreShelfX = (i: number) => (i - 0.5) * SHELF.step + SHELF.shift;

export function makeOrders(plan: ShopPlan, rng: Rng): Order[] {
  // All three prices need fewer coins than taking the biggest coin first. Start with the smallest example.
  if (plan.mode === 'shelf') return [];
  if (plan.mode === 'odd') return [6, ...rng.shuffle([10, 14])].map((price) => ({ prices: [price] }));
  if (plan.mode === 'sell') return makeSellOrders(plan, rng);
  if (plan.mode === 'more') return makeMoreOrders(plan, rng);
  if (plan.mode === 'afford') return makeAffordOrders(plan, rng);
  if (plan.mode === 'which') return makeWhichOrders(plan, rng);
  if (plan.mode === 'trade') return makeTradeOrders(rng).map((tradeAmount) => ({ prices: [], tradeAmount }));
  const out: Order[] = [];
  if (plan.mode === 'purse') {
    while (out.length < plan.orders) {
      const o = { prices: [], purse: makePurse(plan, rng) };
      if (!out.length || target(plan, out.at(-1)!) !== target(plan, o)) out.push(o);
    }
    return out;
  }
  while (out.length < plan.orders) {
    const one = () => rng.int(plan.price[0], plan.price[1]);
    const o: Order = { prices: plan.mode === 'pair' ? [one(), one()] : [one()] };
    const t = target(plan, o);
    if (t < 1 || t > TARGET_MAX) continue;
    if (plan.pairRules) {
      const { minTotal, distinctPrices } = plan.pairRules;
      if (t < minTotal || (distinctPrices && o.prices[0] === o.prices[1])) continue;
    }
    if (out.length && target(plan, out.at(-1)!) === t) continue;
    out.push(o);
  }
  return out;
}

export const sum = (coins: number[]) => coins.reduce((a, b) => a + b, 0);

/** The most coins a purse holds: one row of the mat. */
export const PURSE_MAX = 6;

/**
 * A handful of three to six coins worth the plan's total range, largest first. At least one coin is worth more than 1, so
 * counting the coins never gives the total.
 */
export function makePurse(plan: ShopPlan, rng: Rng): number[] {
  for (;;) {
    const coins = Array.from({ length: rng.int(3, PURSE_MAX) }, () => rng.pick(plan.coins)).sort(
      (a, b) => b - a,
    );
    const total = sum(coins);
    if (coins[0] > 1 && total >= plan.price[0] && total <= plan.price[1]) return coins;
  }
}

/**
 * Three number cards for a purse, in a seeded order: the total, the number of coins (the classic slip of counting each coin
 * as one) and a neighbour of the total, one more or one less, that is neither of the others.
 */
export function purseCards(purse: number[], rng: Rng): number[] {
  const total = sum(purse);
  const count = purse.length;
  const sides = rng.chance(0.5) ? [total + 1, total - 1] : [total - 1, total + 1];
  const near = sides.find((n) => n >= 1 && n !== count)!;
  return rng.shuffle([total, count, near]);
}

/** Why a card is wrong: it is the number of coins, it is one off, or (never among the three cards) something else. */
export function purseMiss(purse: number[], card: number): 'coins' | 'near' | 'other' | null {
  const total = sum(purse);
  if (card === total) return null;
  if (card === purse.length) return 'coins';
  return Math.abs(card - total) === 1 ? 'near' : 'other';
}

/** The hint counts the purse largest first, saying each running total: 5, 2, 2, 1 is "5, 7, 9, 10". */
export function countOn(purse: number[]): number[] {
  const out: number[] = [];
  for (const c of [...purse].sort((a, b) => b - a)) out.push((out.at(-1) ?? 0) + c);
  return out;
}

/** A minimum exact payment, largest first, or an empty array when the amount cannot be made. */
export function fewest(amount: number, coins: number[]): number[] {
  const descending = [...coins].sort((a, b) => b - a);
  const counts = Array<number>(amount + 1).fill(Infinity);
  const firstCoin = Array<number>(amount + 1).fill(0);
  counts[0] = 0;
  for (let price = 1; price <= amount; price++) {
    for (const coin of descending) {
      if (coin > price || counts[price - coin] + 1 >= counts[price]) continue;
      counts[price] = counts[price - coin] + 1;
      firstCoin[price] = coin;
    }
  }
  if (!firstCoin[amount]) return [];
  const payment: number[] = [];
  for (let left = amount; left > 0; left -= firstCoin[left]) payment.push(firstCoin[left]);
  return payment;
}

/** An exact payment is efficient when it uses no more coins than the best available payment. */
export const usesFewestCoins = (amount: number, coins: number[], payment: number[]) =>
  sum(payment) === amount && payment.length === fewest(amount, coins).length;

/** Two payments count as different ways if they use different coins, not just a different order. */
export const sameWay = (a: number[], b: number[]) => [...a].sort().join() === [...b].sort().join();

/** A second way to pay, for the hint on 'ways' levels: break one coin of the first way into smaller ones. */
export function anotherWay(amount: number, coins: number[], first: number[]): number[] {
  const options = [
    fewest(amount, coins),
    fewest(
      amount,
      coins.filter((c) => c < 5),
    ),
    Array(amount).fill(1),
  ];
  return options.find((o) => !sameWay(o, first)) ?? options[2];
}

/**
 * What a capable child puts on the counter for an order: the fewest coins that make the amount, and on a 'ways' level, once
 * the first way is paid, a different set of coins for the same price.
 */
export function paymentFor(plan: ShopPlan, order: Order, firstWay: number[] | null): number[] {
  const want = target(plan, order);
  return firstWay ? anotherWay(want, plan.coins, firstWay) : fewest(want, plan.coins);
}

/** The next touch: put down the next coin of the payment, and ring the bell when they are all on the counter. */
export function payTouch(payment: number[], onMat: number[]): { coin: number } | 'bell' {
  return onMat.length < payment.length ? { coin: payment[onMat.length] } : 'bell';
}

/** Ring on any exact Odd coins payment. Otherwise take stray coins back before building a minimum payment. */
export function oddPayTouch(
  payment: number[],
  onMat: number[],
): { remove: number } | { coin: number } | 'bell' {
  if (sum(payment) === sum(onMat)) return 'bell';
  const missing = [...payment];
  for (const [index, coin] of onMat.entries()) {
    const match = missing.indexOf(coin);
    if (match === -1) return { remove: index };
    missing.splice(match, 1);
  }
  return { coin: missing[0] };
}

/** Explain a wrong amount; specific misconceptions take precedence over its size. */
export type MissKind =
  'price' | 'one-price' | 'counted-coins' | 'one-more' | 'one-less' | 'big-coin' | 'short' | 'over';
export function missKind(plan: ShopPlan, order: Order, coins: number[]): MissKind | null {
  const want = target(plan, order);
  const got = sum(coins);
  if (got === want) return null;
  if (plan.mode === 'change' && got === sum(order.prices)) return 'price';
  if (plan.mode === 'pair' && order.prices.includes(got)) return 'one-price';
  if (coins.length === want && coins.some((c) => c > 1)) return 'counted-coins';
  if (got === want - 1) return 'one-more';
  if (got === want + 1) return 'one-less';
  if (coins.some((c) => c > want)) return 'big-coin';
  return got < want ? 'short' : 'over';
}

/** The picture may be refreshed for a second payment, but help is charged once per order. */
export const hintCharge = (wrongs: number, shown: boolean, charged: boolean): number =>
  wrongs >= 2 && !shown && !charged ? 1 : 0;

/** Original six-fruit sticker draw; adding stall goods must never reinterpret saved seeds. */
export const stickerGood = (rng: Rng) => rng.int(0, 5);

const COIN_WORDS: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 10: 'ten' };

/**
 * The word to name a coin the first time it is tapped, or null. Only a coin that no lower-numbered level uses (the 2 at
 * level 2, the 5 at level 3, the 10 at level 9) is named, and only once per game start (`named` holds the values already
 * named). Not a miss, not a hint. Every lower level counts, not just the one before, since some levels have no coins.
 */
export function coinToName(level: number, value: number, named: ReadonlySet<number>): string | null {
  if (level < 2 || level > PLANS.length || named.has(value)) return null;
  const before = PLANS.slice(0, level - 1).some((p) => p.coins.includes(value));
  return !before && planFor(level).coins.includes(value) ? (COIN_WORDS[value] ?? null) : null;
}

/** Levels whose coins carry pips (fresh 2): the ones where she is still learning what each coin is worth. */
export const PIP_LEVELS = 3;

/** Whether a level's coins carry pips: the first three, and Which coin?, where the pips are what she counts. */
export const hasPips = (level: number) => level <= PIP_LEVELS || level === WHICH_LEVEL;

/** The shopkeeper's count of a coin's pips when it is handed over: "1, 2, 3, 4, 5". */
export const pipCount = (value: number) => Array.from({ length: value }, (_, i) => i + 1).join(', ');

/** The word for a coin on the Which coin? level, said in the ask and when a wrong coin is named. */
export const coinWord = (value: number) => (value === 1 ? 'one' : COIN_WORDS[value]);

/** On a coin with pips the numeral shrinks and lifts (in coin radii) so the pips have room below it. */
export const PIP_NUMERAL = { scale: 0.8, y: -0.2 };

/**
 * Pips for a coin of radius `r`: one dot per shell of value, five to a row, below the numeral, so a coin's pips match the
 * price tag's dots. A single row sits between the coin's lower rim dots.
 */
export function pips(value: number, r: number): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = [];
  const step = r * 0.25;
  const rows = Math.ceil(value / 5);
  for (let i = 0; i < value; i++) {
    const row = Math.floor(i / 5);
    const inRow = Math.min(5, value - row * 5);
    out.push({
      x: ((i % 5) - (inRow - 1) / 2) * step,
      y: r * (rows > 1 ? 0.3 : 0.36) + row * r * 0.26,
      r: r * 0.11,
    });
  }
  return out;
}

/**
 * The strategy the pet says before the faint coins (fresh 7), or null where the hint stays the coins alone. On a 'ways'
 * level's second payment the biggest-first payment may be the first way again, so the line is to swap a coin for smaller ones.
 */
export function teachLine(plan: ShopPlan, firstWay: number[] | null): 'biggest' | 'swap' | null {
  if (plan.mode !== 'mix' && plan.mode !== 'ways' && plan.mode !== 'fewest') return null;
  return firstWay ? 'swap' : 'biggest';
}

/** Choose the stall once for the round, after making its prices. Sticker draws use their own table. */
export const STALL_IDS = ['fruit', 'flower', 'balloon', 'bakery'] as const;
export type StallId = (typeof STALL_IDS)[number];
export const stallFor = (rng: Rng): StallId => rng.pick(STALL_IDS);

/** "a" or "an" before a good's spoken name: an orange, a loaf of bread. */
export const article = (name: string): 'a' | 'an' => (/^[aeiou]/i.test(name) ? 'an' : 'a');

/** The articles for the pair line ("An orange for 4 and a pear for 3"): the first starts the sentence. */
export function pairArticles(a: string, b: string): { art1: 'A' | 'An'; art2: 'a' | 'an' } {
  return { art1: article(a) === 'an' ? 'An' : 'A', art2: article(b) };
}

/** The balloon's string stays above the payment mat; all price tags keep their original position. */
export function goodPlacement(kind: PropKind, count: number, index: number) {
  return {
    x: index * 150 - (count - 1) * 75,
    y: kind === 'balloon' ? -30 : -10,
    scale: kind === 'balloon' ? 1 : 1.2,
  };
}

/** Each coin's radius before scaling: bigger coins are worth more. */
export const COIN_R: Record<number, number> = { 1: 30, 2: 35, 3: 38, 4: 39, 5: 40, 10: 44 };

/** Coins on the mat stand this far apart, six to a row. */
export const MAT_STEP = 80;

/**
 * How large the coins are drawn on the mat: full size, unless the level's biggest coin would be wider than a mat column (the
 * 88-wide ten-shell coin), when every coin on the mat shrinks together so the biggest just fits and their sizes still rank.
 */
export const matCoinScale = (plan: ShopPlan) =>
  !plan.coins.length ? 1 : Math.min(1, MAT_STEP / (2 * Math.max(...plan.coins.map((c) => COIN_R[c]))));

/** Where the i-th coin sits on the mat, in the mat's own units. */
export const matSlot = (i: number) => ({ x: -200 + (i % 6) * MAT_STEP, y: -32 + Math.floor(i / 6) * 64 });

/** The price tag's box, centred on the tag (its string hole is at the top). */
export const TAG = { w: 112, h: 88, hole: { y: -36, r: 6 } };

/**
 * What a price tag shows: the numeral, and one counting dot per shell, five to a row. From 11 the first ten are one ten bar
 * (a frame of ten cells drawn in a row) and only the ones are dots, so a ten-shell coin matches the bar (decided
 * 2026-10-23). The numeral and dots are smaller there so the bar fits inside the same tag.
 */
export function tagMarks(price: number): {
  numeral: { y: number; size: number };
  bar: { x: number; y: number; cell: number; h: number } | null;
  dots: { x: number; y: number; r: number }[];
} {
  const dot = (i: number, top: number, step: number, r: number) => ({
    x: -40 + (i % 5) * 20,
    y: top + Math.floor(i / 5) * step,
    r,
  });
  if (price <= 10)
    return {
      numeral: { y: -8, size: 40 },
      bar: null,
      dots: Array.from({ length: price }, (_, i) => dot(i, 22, 14, 5)),
    };
  return {
    numeral: { y: -14, size: 32 },
    bar: { x: -45, y: 4, cell: 9, h: 12 },
    dots: Array.from({ length: price - 10 }, (_, i) => dot(i, 25, 10, 4)),
  };
}

/** Where the stall's awning starts, down from the top of the view, and how far its posts and scalloped edge reach from it. */
export const AWNING = { drop: 360, stripes: 56, scallop: 42.5 };
/** The coin tap box (hit circle radius 46 at scale 1.25), the bell's round button and the mat's box, in units. */
export const COIN_HIT = 115;
export const BELL_HIT = 112;
export const MAT_BOX = { w: 500, h: 160 };
/** A purse level's number card (drawn 104 by 110) and its tap box; the three cards stand where the purse's coins do. */
export const CARD_HIT = { w: 112, h: 116 };

/**
 * Shared round stock anchor for every stall; the existing payment area keeps its geometry. Sideways the counter is where it
 * always was (the awning at the top). Held upright (chunk 31, docs/definitions/phone-portrait.md) the whole stall moves
 * down the tall screen: its awning clear of Home and "?" (it starts at 220 or lower), the counter near 45% of the height,
 * and never so low that its front meets the purse of coins along the foot.
 */
export function stallLayout(view: { w: number; h: number; upright?: true }) {
  const cx = view.w / 2;
  const stockX = cx - 150;
  if (!view.upright) return { cx, cy: Math.min(view.h * 0.5, 420), stockX, awningTop: 60 };
  const cy = Math.min(Math.max(580, view.h * 0.45), view.h - 452);
  return { cx, cy, stockX, awningTop: cy - AWNING.drop };
}

/**
 * Where the coins of the purse rest along the foot of the view, clear of the guide in the bottom-left corner. Three coins
 * keep their old row; a purse of four (with the ten-shell coin) runs nearer the right edge so four whole tap boxes fit the
 * 768-wide upright view.
 */
export function purseFor(view: { w: number; h: number }, n: number): { x: number; y: number }[] {
  return spread(n, 220, view.w - (n > 3 ? 60 : 160), 170).map((x) => ({ x, y: view.h - 85 }));
}

/**
 * The running total is the game's to give (said, and drawn on the counter's slate) wherever the price is one number to
 * reach. Not in pair or purse mode, where adding up is the puzzle, nor in change mode, where the ten strip counts up instead.
 */
export const showsTotal = (plan: ShopPlan) =>
  plan.mode !== 'pair' &&
  plan.mode !== 'change' &&
  plan.mode !== 'purse' &&
  plan.mode !== 'which' &&
  plan.mode !== 'more' &&
  plan.mode !== 'sell' &&
  plan.mode !== 'shelf';

/** The number on the counter's slate: the coins' sum, or null when the level keeps it back or the counter is empty. */
export const totalShown = (plan: ShopPlan, coins: number[]): number | null =>
  showsTotal(plan) && coins.length ? sum(coins) : null;

/** Where the slate sits, in the mat's own units: on the counter's edge above the mat's last column, clear of the hint coins. */
export const TOTAL_SLATE = { x: 208, y: -98, w: 76, h: 50 };

/** Change levels count up from the price (fresh 4): the shopkeeper's method of giving change. */
export const countsUp = (plan: ShopPlan) => plan.mode === 'change';

/**
 * The numbers said when a coin worth `value` lands and `before` is already on the counter toward the change from `price`:
 * the price first (only for the first coin), then each number up to the new count. A 2 after the price 7 says "7… 8, 9".
 */
export function countUpWords(price: number, before: number, value: number): number[] {
  const out = before === 0 ? [price] : [];
  for (let k = 1; k <= value; k++) out.push(price + before + k);
  return out;
}

/** How the words of one coin are spoken: a pause after the price, then the count. */
export const countUpText = (words: number[], price: number) =>
  words[0] === price && words.length > 1 ? `${price}… ${words.slice(1).join(', ')}` : words.join(', ');

export type StripCell = 'price' | 'change' | 'empty';

/**
 * The ten strip under the tag: the price's cells, then the change given so far, up to what the customer paid. A 20 makes
 * two strips of ten, drawn one above the other (`STRIP` rows).
 */
export function tenStrip(price: number, given: number, paid = PAID): { cells: StripCell[]; over: number } {
  const cells = Array.from({ length: paid }, (_, i): StripCell =>
    i < price ? 'price' : i < price + given ? 'change' : 'empty',
  );
  return { cells, over: Math.max(0, price + given - paid) };
}

/**
 * How the strip is drawn, in the goods' units, centred under the tag: one row of ten 20-unit cells for a 10, two rows of
 * shorter cells for a 20, with the frame's outer box. A gap splits each row after five cells.
 */
export function stripLayout(paid: number) {
  const rows = paid / 10;
  const w = 20;
  const h = rows > 1 ? 16 : 20;
  const gap = 2;
  const top = rows > 1 ? -h - gap / 2 : -h / 2;
  const cells = Array.from({ length: paid }, (_, i) => {
    const col = i % 10;
    return { x: -100 + col * w + (col >= 5 ? 4 : 0), y: top + Math.floor(i / 10) * (h + gap), w, h };
  });
  const height = rows * h + (rows - 1) * gap;
  return { y: rows > 1 ? -84 : -88, cells, frame: { x: -104, y: top - 4, w: 212, h: height + 8 } };
}

/** Where the customer's coins lie on the counter beside the goods: one 10, or two 10s for a 20 (there is no 20-coin). */
export const paidCoins = (paid: number) =>
  Array.from({ length: paid / 10 }, (_, i) => ({ value: 10, x: 150 + i * 14, y: -40 + i * 10 }));

/**
 * The count-up hint at level 11: the fewest coins of change, smallest first, so from a price below 15 the count passes 15 on
 * its way to 20 (13, then a 2 to 15, then a 5 to 20). Returns the coins and the stops said after the price.
 */
export function countUpHint(
  price: number,
  paid: number,
  coins: number[],
): { coins: number[]; stops: number[] } {
  const up = fewest(paid - price, coins).sort((a, b) => a - b);
  const stops: number[] = [];
  for (const c of up) stops.push((stops.at(-1) ?? price) + c);
  return { coins: up, stops };
}

/** Change levels where the hint counts up coin by coin instead of showing one way: the change from a 20. */
export const hintCountsUp = (plan: ShopPlan) => plan.mode === 'change' && paidFor(plan) > PAID;

/** What is said when change lands: the coin's own value first, then the count up ("2. 7… 8, 9"). */
export const countUpSaid = (price: number, before: number, value: number) =>
  `${value}. ${countUpText(countUpWords(price, before, value), price)}`;

/**
 * Level 12, Can I buy it?: two choose orders, then two spend orders, each with its own purse of 6 to 14 (never the same twice
 * running) and three distinct prices. A choose shelf has a price the purse covers and one it does not, all within 5 of the
 * purse; exactly one of the two choose shelves has a price equal to its purse ("just enough"). A spend shelf's prices are 2
 * to purse − 2 with exactly one pair making the purse (with three distinct prices a second pair cannot also make it).
 */
export function makeAffordOrders(plan: ShopPlan, rng: Rng): AffordOrder[] {
  const out: AffordOrder[] = [];
  const justAt = rng.int(0, 1);
  let last = 0;
  (['choose', 'choose', 'spend', 'spend'] as const).forEach((kind, i) => {
    let purse = last;
    while (purse === last) purse = rng.int(plan.price[0], plan.price[1]);
    last = purse;
    const prices = kind === 'choose' ? chooseShelf(purse, i === justAt, rng) : spendShelf(purse, rng);
    out.push({ prices, afford: { kind, purse } });
  });
  return out;
}

function chooseShelf(purse: number, just: boolean, rng: Rng): number[] {
  const window: number[] = [];
  for (let p = Math.max(1, purse - 5); p <= purse + 5; p++) if (p !== purse) window.push(p);
  for (;;) {
    const picked = rng.shuffle(window).slice(0, just ? 2 : 3);
    const shelf = just ? [purse, ...picked] : picked;
    if (shelf.some((p) => p <= purse) && shelf.some((p) => p > purse)) return rng.shuffle(shelf);
  }
}

function spendShelf(purse: number, rng: Rng): number[] {
  for (;;) {
    const a = rng.int(2, purse - 2);
    const b = purse - a;
    const c = rng.int(2, purse - 2);
    if (a !== b && c !== a && c !== b) return rng.shuffle([a, b, c]);
  }
}

/** Whether the purse covers a price. */
export const canBuy = (order: AffordOrder, price: number) => price <= order.afford.purse;

/**
 * A tap on a good on a choose order: an affordable one is bought ('yes', or 'just' when it costs the whole purse); the first
 * too-dear tap of the order is a miss, and every later one is the nudge, which lights an affordable good and is never a miss.
 */
export function chooseTap(
  order: AffordOrder,
  price: number,
  dearBefore: number,
): 'yes' | 'just' | 'miss' | 'nudge' {
  if (price === order.afford.purse) return 'just';
  if (canBuy(order, price)) return 'yes';
  return dearBefore ? 'nudge' : 'miss';
}

/** The good the choose nudge lights: the cheapest one the purse can buy. */
export function affordHint(order: AffordOrder): number {
  let best = -1;
  order.prices.forEach((p, i) => {
    if (canBuy(order, p) && (best < 0 || p < order.prices[best])) best = i;
  });
  return best;
}

/** Whether two picked goods (by shelf index) spend the whole purse. */
export const spendsAll = (order: AffordOrder, picked: readonly number[]) =>
  picked.length === 2 &&
  picked[0] !== picked[1] &&
  order.prices[picked[0]] + order.prices[picked[1]] === order.afford.purse;

/** The one pair of goods (by shelf index) that spends the whole purse, for the spend hint and the bot. */
export function spendHint(order: AffordOrder): [number, number] {
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (spendsAll(order, [i, j])) return [i, j];
  throw new Error('a spend shelf always has a pair');
}

/**
 * The bell on a spend order: fewer than two picked asks for two (free); the right pair buys them; a wrong pair is a miss.
 */
export const spendBell = (order: AffordOrder, picked: readonly number[]): 'two' | 'yes' | 'miss' =>
  picked.length < 2 ? 'two' : spendsAll(order, picked) ? 'yes' : 'miss';

/** The afford level's three goods on the shelf: 150 apart, nudged right of the other levels so the left one stays under the awning. */
export const SHELF = { step: 150, shift: 40 };
/** One good and its tag as a single tap target, in the goods' own units (centred `y` below the counter top). */
export const GOOD_HIT = { w: 120, h: 240, y: -80 };
export const shelfX = (i: number) => (i - 1) * SHELF.step + SHELF.shift;

/** Where the purse's coins lie on the mat at the afford level, in the mat's units: one row, 160 apart, centred. */
export const affordSlot = (i: number, n: number) => ({ x: (i - (n - 1) / 2) * 160, y: 0 });

/**
 * The pet's lessons (docs/definitions/pet-lessons.md), at the levels where a coin first stands for more than one shell:
 * twos (2, preschool and pre-K) and fives (3, pre-K and school). The pet pays `watch` with its coins, starting with the
 * biggest and counting on shell by shell; then `turn` is paid together (she taps every coin) or, at school, the pet puts
 * down `petCoins` and she finishes.
 */
export const MONEY_LESSONS: Record<
  number,
  { watch: { price: number; coins: number[] }; turn: { price: number; petCoins: number[] } }
> = {
  2: { watch: { price: 4, coins: [2, 1, 1] }, turn: { price: 5, petCoins: [2, 2] } },
  3: { watch: { price: 7, coins: [5, 2] }, turn: { price: 8, petCoins: [5, 2] } },
};
export const LESSON_LEVELS = [2, 3] as const;

/** The numbers said while counting on as coins land: the first coin's value, then each shell after it ("5, 6, 7"). */
export function countOnSaid(coins: readonly number[]): number[] {
  const out: number[] = [];
  let total = 0;
  coins.forEach((c, i) => {
    if (i === 0) out.push(c);
    else for (let k = 1; k <= c; k++) out.push(total + k);
    total += c;
  });
  return out;
}

/** The biggest coin that still fits under `rest`, for the lesson's glow; 0 when none does. */
export const coinThatFits = (rest: number, coins: readonly number[]) =>
  Math.max(0, ...coins.filter((c) => c <= rest));

/** The sum the explain lesson writes: "5 + 2 = 7". */
export const coinSentence = (coins: readonly number[]) => `${coins.join(' + ')} = ${sum([...coins])}`;

/** How far under the price a short payment at the sell level falls: 1 to 5 shells. */
export const SELL_SHORT = [1, 5] as const;

/**
 * A payment of exactly `amount` in two to six coins, largest first, with at least one coin worth more than 1, so the
 * number of coins is always below the total and counting coins as ones always undercounts.
 */
function sellPayment(amount: number, coins: readonly number[], rng: Rng): number[] {
  for (;;) {
    const out: number[] = [];
    let left = amount;
    while (left > 0) {
      const c = rng.pick(coins.filter((v) => v <= left));
      out.push(c);
      left -= c;
    }
    if (out.length >= 2 && out.length <= PURSE_MAX && out.some((c) => c > 1))
      return out.sort((a, b) => b - a);
  }
}

/**
 * Is it enough? orders: four, two exact and two short in a seeded shuffle, one price each (4 to 12, never the same twice
 * running). An exact payment is the price; a short one is 1 to 5 under it, and `more` is the fewest coins for the gap.
 */
export function makeSellOrders(plan: ShopPlan, rng: Rng): SellOrder[] {
  const half = Math.floor(plan.orders / 2);
  const shorts = rng.shuffle(Array.from({ length: plan.orders }, (_, i) => i < half));
  const out: SellOrder[] = [];
  for (const short of shorts) {
    for (;;) {
      const price = rng.int(plan.price[0], plan.price[1]);
      if (out.length && out.at(-1)!.prices[0] === price) continue;
      const paidSum = short ? price - rng.int(SELL_SHORT[0], SELL_SHORT[1]) : price;
      if (paidSum < 3) continue;
      out.push({
        prices: [price],
        sell: {
          paid: sellPayment(paidSum, plan.coins, rng),
          more: short ? fewest(price - paidSum, plan.coins) : [],
        },
      });
      break;
    }
  }
  return out;
}

/** The right answer to a sell order's first question: ask for more exactly when the payment is under the price. */
export const sellAnswer = (o: SellOrder): 'sell' | 'more' =>
  sum(o.sell.paid) < o.prices[0] ? 'more' : 'sell';

/**
 * Judge a tap at the sell level. `toppedUp` is true once the customer has added the missing coins. Selling an enough payment
 * ends the order and asking on a short one starts the count-on; selling short and asking when it is enough are the misses.
 */
export function sellJudge(
  o: SellOrder,
  toppedUp: boolean,
  action: 'sell' | 'more',
): 'sold' | 'short' | 'count-on' | 'enough' {
  const enough = toppedUp || sellAnswer(o) === 'sell';
  if (action === 'sell') return enough ? 'sold' : 'short';
  return enough ? 'enough' : 'count-on';
}

/** The numbers the customer says as the added coins land: from the payment, counting on shell by shell to the price. */
export function sellCountUp(o: SellOrder): number[] {
  const from = sum(o.sell.paid);
  const out: number[] = [];
  let before = 0;
  for (const c of o.sell.more) {
    out.push(...countUpWords(from, before, c));
    before += c;
  }
  return out;
}

/** The More, please button's tap box at the foot, where the purse's coins stand on other levels. */
export const MORE_BUTTON = 140;
export const moreButtonAt = (view: { w: number; h: number }) => purseFor(view, 1)[0];
