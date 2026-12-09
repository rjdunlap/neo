import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Picnic Pantry's rules (docs/definitions/picnic-pantry.md): three dish cards draw on one pantry of three jars, a plan is two
 * different dishes, and every pair the pantry can cover is accepted. Every dish and count is invented puzzle data, not a recipe.
 */
export const LEVELS: BandLevels = { school: { min: 1, max: 4 }, grownup: { min: 1, max: 4 } };
export const describeLevel = (level: number) =>
  level >= 4
    ? "One dish for both: one dish can keep both friends' wishes; pick two of four dishes that keep both wishes and fit the pantry (about 9 and up)"
    : level === 3
      ? 'Two wishes: two friends each wish for a fruit or oats; pick two of four dishes that keep both wishes and fit the pantry (about 9 and up)'
      : level === 2
        ? 'Batches for six: make a dish more than once so one pantry covers three dishes (about 9 and up)'
        : 'Two dishes, one pantry: pick two of three dishes that three jars can cover (about 9 and up)';

/** A token kind: eight fruit pictures from `src/art/props.ts` and the game's own oat. */
export type Ingredient =
  'blueberries' | 'oat' | 'apple' | 'pear' | 'plum' | 'orange' | 'banana' | 'strawberry' | 'lemon';

/** Spoken names, one and many ("blueberries" is said as "berries"). */
export const INGREDIENT_WORDS: Record<Ingredient, readonly [one: string, many: string]> = {
  blueberries: ['berry', 'berries'],
  oat: ['oat', 'oats'],
  apple: ['apple', 'apples'],
  pear: ['pear', 'pears'],
  plum: ['plum', 'plums'],
  orange: ['orange', 'oranges'],
  banana: ['banana', 'bananas'],
  strawberry: ['strawberry', 'strawberries'],
  lemon: ['lemon', 'lemons'],
};

export type Triple = readonly [number, number, number];
/** What a dish picture is: the container it is served in. Its two ingredients come from its cost. */
export type DishShape = 'bowl' | 'cup' | 'square' | 'boat' | 'stack';

export interface Dish {
  name: string;
  shape: DishShape;
  /** Tokens it takes from each jar, in jar order. A dish serves two seats. */
  cost: Triple;
}

export interface Case {
  id: 'A' | 'B' | 'C' | 'D';
  /** Jar order, left to right. */
  ingredients: readonly [Ingredient, Ingredient, Ingredient];
  pantry: Triple;
  /** Three dishes at levels 1 and 2, four at level 3. */
  dishes: readonly Dish[];
  /**
   * Level 3 (docs/definitions/picnic-pantry-wishes.md): the two wished jars, in jar order. A wish is kept by any placed dish
   * that uses that jar's ingredient; the third jar is the unwished jar.
   */
  wishes?: readonly [number, number];
  /**
   * Dish places on the blanket. Level 1 has two (absent means two) and a menu is two different dishes; level 2 has three
   * (docs/definitions/picnic-pantry-batches.md) and a dish may be made more than once.
   */
  batches?: 2 | 3;
}

/** How many dish places a case's blanket has. */
export const placesOf = (c: Case) => c.batches ?? 2;

/** The four frozen cases. Exactly two of each case's three pairs fit; the rule tests repeat the enumeration. */
export const CASES: readonly Case[] = [
  {
    id: 'A',
    ingredients: ['blueberries', 'oat', 'apple'],
    pantry: [4, 2, 2],
    dishes: [
      { name: 'Swirl', shape: 'bowl', cost: [2, 1, 0] },
      { name: 'Crunch', shape: 'square', cost: [0, 1, 2] },
      { name: 'Apple Bowl', shape: 'bowl', cost: [1, 0, 2] },
    ],
  },
  {
    id: 'B',
    ingredients: ['pear', 'oat', 'plum'],
    pantry: [3, 3, 2],
    dishes: [
      { name: 'Pear Boats', shape: 'boat', cost: [2, 1, 0] },
      { name: 'Pear Crumble', shape: 'square', cost: [2, 2, 0] },
      { name: 'Plum Cup', shape: 'cup', cost: [1, 0, 2] },
    ],
  },
  {
    id: 'C',
    ingredients: ['orange', 'oat', 'banana'],
    pantry: [2, 2, 3],
    dishes: [
      { name: 'Sunny Squares', shape: 'square', cost: [1, 2, 0] },
      { name: 'Banana Bites', shape: 'stack', cost: [0, 1, 2] },
      { name: 'Orange Cups', shape: 'cup', cost: [1, 0, 1] },
    ],
  },
  {
    id: 'D',
    ingredients: ['strawberry', 'oat', 'lemon'],
    pantry: [3, 2, 2],
    dishes: [
      { name: 'Berry Stack', shape: 'stack', cost: [2, 1, 0] },
      { name: 'Lemon Twists', shape: 'cup', cost: [1, 0, 2] },
      { name: 'Zesty Oats', shape: 'bowl', cost: [0, 1, 2] },
    ],
  },
];

/**
 * Level 2's four frozen cases: level 1's dishes and costs with new pantries. Exactly two of each case's ten full menus fit,
 * one of each never does, and each menu that fits makes one dish twice; the rule tests repeat the enumeration.
 */
export const BATCH_CASES: readonly Case[] = CASES.map((c, i) => ({
  ...c,
  batches: 3 as const,
  pantry: (
    [
      [2, 2, 6],
      [4, 4, 4],
      [2, 2, 5],
      [5, 3, 2],
    ] as const
  )[i],
}));

/**
 * Level 3's four frozen cases (docs/definitions/picnic-pantry-wishes.md): four dishes, each using exactly one of two wished
 * ingredients. Exactly two of the six pairs fit and share a dish; the other four each fail for one reason, a missed wish or a
 * short unwished jar. The rule tests repeat the check.
 */
export const WISH_CASES: readonly Case[] = [
  {
    id: 'A',
    ingredients: ['blueberries', 'oat', 'apple'],
    pantry: [3, 2, 4],
    wishes: [0, 1],
    dishes: [
      { name: 'Apple Nests', shape: 'bowl', cost: [0, 1, 1] },
      { name: 'Apple Tower', shape: 'stack', cost: [0, 1, 3] },
      { name: 'Rosy Cups', shape: 'cup', cost: [1, 0, 2] },
      { name: 'Berry Boats', shape: 'boat', cost: [2, 0, 2] },
    ],
  },
  {
    id: 'B',
    ingredients: ['pear', 'oat', 'plum'],
    pantry: [4, 2, 3],
    wishes: [1, 2],
    dishes: [
      { name: 'Pear Bites', shape: 'square', cost: [1, 1, 0] },
      { name: 'Plum Boats', shape: 'boat', cost: [2, 0, 1] },
      { name: 'Plum Bowl', shape: 'bowl', cost: [2, 0, 2] },
      { name: 'Pear Tower', shape: 'stack', cost: [3, 1, 0] },
    ],
  },
  {
    id: 'C',
    ingredients: ['orange', 'oat', 'banana'],
    pantry: [2, 4, 3],
    wishes: [0, 2],
    dishes: [
      { name: 'Banana Squares', shape: 'square', cost: [0, 2, 1] },
      { name: 'Banana Stack', shape: 'stack', cost: [0, 2, 2] },
      { name: 'Orange Drops', shape: 'cup', cost: [1, 1, 0] },
      { name: 'Sunny Crumble', shape: 'bowl', cost: [1, 3, 0] },
    ],
  },
  {
    id: 'D',
    ingredients: ['strawberry', 'oat', 'lemon'],
    pantry: [4, 3, 2],
    wishes: [1, 2],
    dishes: [
      { name: 'Lemon Cups', shape: 'cup', cost: [1, 0, 1] },
      { name: 'Berry Squares', shape: 'square', cost: [2, 1, 0] },
      { name: 'Berry Crumble', shape: 'bowl', cost: [2, 2, 0] },
      { name: 'Lemon Boats', shape: 'boat', cost: [3, 0, 1] },
    ],
  },
];

/**
 * Level 4's four frozen cases (docs/definitions/picnic-pantry-both.md): four dishes, where the first keeps both wishes and
 * nothing from the unwished jar, and the other three each keep one wish and use the unwished jar. Exactly two disjoint pairs
 * fit (one with the both-wish dish); the other four each fail for one reason, including shortages on a wished jar.
 */
export const BOTH_CASES: readonly Case[] = [
  {
    id: 'A',
    ingredients: ['blueberries', 'oat', 'apple'],
    pantry: [2, 3, 4],
    wishes: [0, 2],
    dishes: [
      { name: 'Orchard Cups', shape: 'cup', cost: [1, 0, 2] },
      { name: 'Apple Crisp', shape: 'square', cost: [0, 1, 3] },
      { name: 'Oat Nests', shape: 'bowl', cost: [0, 2, 1] },
      { name: 'Berry Rafts', shape: 'boat', cost: [2, 2, 0] },
    ],
  },
  {
    id: 'B',
    ingredients: ['pear', 'oat', 'plum'],
    pantry: [3, 2, 4],
    wishes: [0, 1],
    dishes: [
      { name: 'Pear Pancakes', shape: 'stack', cost: [2, 1, 0] },
      { name: 'Plum Crumble', shape: 'bowl', cost: [0, 2, 2] },
      { name: 'Purple Cups', shape: 'cup', cost: [1, 0, 3] },
      { name: 'Pear Sails', shape: 'boat', cost: [2, 0, 1] },
    ],
  },
  {
    id: 'C',
    ingredients: ['orange', 'oat', 'banana'],
    pantry: [4, 3, 2],
    wishes: [1, 2],
    dishes: [
      { name: 'Banana Bars', shape: 'square', cost: [0, 2, 1] },
      { name: 'Orange Bake', shape: 'bowl', cost: [1, 2, 0] },
      { name: 'Tropic Boats', shape: 'boat', cost: [2, 0, 2] },
      { name: 'Orange Tower', shape: 'stack', cost: [3, 1, 0] },
    ],
  },
  {
    id: 'D',
    ingredients: ['strawberry', 'oat', 'lemon'],
    pantry: [3, 4, 2],
    wishes: [0, 2],
    dishes: [
      { name: 'Sunrise Cups', shape: 'cup', cost: [2, 0, 1] },
      { name: 'Lemon Squares', shape: 'square', cost: [0, 2, 2] },
      { name: 'Berry Porridge', shape: 'bowl', cost: [1, 3, 0] },
      { name: 'Jam Boats', shape: 'boat', cost: [2, 1, 0] },
    ],
  },
];

/** The cases a level draws from. */
export const casesFor = (level: number) =>
  level >= 4 ? BOTH_CASES : level === 3 ? WISH_CASES : level === 2 ? BATCH_CASES : CASES;
/** The case's dish indexes in table order. */
export const dishesOf = (c: Case) => c.dishes.map((_, d) => d);

/**
 * Batches on the blanket, as indexes into the case's dishes, in the order she placed them. Places fill left to right and
 * close up when one is put back, so the `k`th entry is the dish on place `k`. Level 1 never repeats a dish; level 2 may.
 */
export type Selection = readonly number[];

const JARS = [0, 1, 2] as const;

export function demand(c: Case, sel: Selection): Triple {
  return JARS.map((j) => sel.reduce((sum, d) => sum + c.dishes[d].cost[j], 0)) as unknown as Triple;
}

/** What the jars hold after the placed dishes took theirs; negative where a jar ran dry. */
export function remaining(c: Case, sel: Selection): Triple {
  const need = demand(c, sel);
  return JARS.map((j) => c.pantry[j] - need[j]) as unknown as Triple;
}

export interface Shortage {
  /** Jar index. */
  jar: number;
  short: number;
}

export function shortages(c: Case, sel: Selection): Shortage[] {
  const left = remaining(c, sel);
  return JARS.filter((j) => left[j] < 0).map((j) => ({ jar: j, short: -left[j] }));
}

/** Whether wish `w` is kept: some placed dish uses that wished ingredient, in any amount. */
export const wishKept = (c: Case, sel: Selection, w: number) =>
  !!c.wishes && sel.some((d) => c.dishes[d].cost[c.wishes![w]] > 0);
/** The wishes (0 and 1) no placed dish keeps; always empty in a case without wishes. */
export const missedWishes = (c: Case, sel: Selection): number[] =>
  c.wishes ? [0, 1].filter((w) => !wishKept(c, sel, w)) : [];

/**
 * A plan: every place filled, nothing short and, at level 3, both wishes kept. Every plan that fits is accepted; leftovers are
 * not scored.
 */
export const fits = (c: Case, sel: Selection) =>
  sel.length === placesOf(c) && shortages(c, sel).length === 0 && missedWishes(c, sel).length === 0;

/** Level 1's three pairs, as dish indexes in card-table order. */
export const PAIRS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
];
/** Level 2's ten full menus: three batches, repeats allowed, each in nondecreasing dish order. */
export const TRIPLES: readonly (readonly [number, number, number])[] = [0, 1, 2].flatMap((a) =>
  [0, 1, 2]
    .filter((b) => b >= a)
    .flatMap((b) => [0, 1, 2].filter((d) => d >= b).map((d) => [a, b, d] as const)),
);
/** The pairs of different dishes over a case's dish count: three for three dishes, six for four. */
export const pairsOf = (c: Case): readonly (readonly [number, number])[] =>
  dishesOf(c).flatMap((a) =>
    dishesOf(c)
      .filter((b) => b > a)
      .map((b) => [a, b] as const),
  );
/** Every full menu of a case: its pairs of different dishes (levels 1 and 3), or level 2's ten triples. */
export const fullMenus = (c: Case): readonly (readonly number[])[] =>
  placesOf(c) === 3 ? TRIPLES : pairsOf(c);
export const menusThatFit = (c: Case) => fullMenus(c).filter((p) => fits(c, p));
const sorted = (a: Selection) => [...a].sort((x, y) => x - y);
/** The same batches in any order: menus compare as multisets. */
export const sameMenu = (a: Selection, b: Selection) => {
  const sa = sorted(a),
    sb = sorted(b);
  return sa.length === sb.length && sa.every((d, i) => d === sb[i]);
};
const countOf = (sel: Selection, d: number) => sel.filter((x) => x === d).length;

/**
 * How the tokens lie: each placed dish, in placement order, takes what its jar can still give; the rest of its cost shows as
 * empty outlines. `got[k][j]` tokens of jar `j` sit beside the `k`th placed dish, and `cost − got` are outlines.
 */
export function allocation(c: Case, sel: Selection): Triple[] {
  const left = [...c.pantry];
  return sel.map(
    (d) =>
      JARS.map((j) => {
        const take = Math.min(left[j], c.dishes[d].cost[j]);
        left[j] -= take;
        return take;
      }) as unknown as Triple,
  );
}

export type Repair = { add: number } | { putBack: number } | 'lay';

export interface RepairOptions {
  /** Menus already laid in this case: a tie goes to one she has not laid. */
  laid?: readonly Selection[];
  /** The cards' screen order, as dish indexes; table order when absent. */
  order?: readonly number[];
}

/**
 * The first step of a shortest path of edits to a plan that fits. Ties keep the batches she placed earliest, then prefer a
 * menu she has not laid yet, then follow screen order. An empty blanket starts with a dish that is in every menu that fits.
 * The path only ever adds a batch of the menu it is heading for, so a full blanket it reaches always fits. A batch the
 * target needs fewer of counts as extra; `putBack` names the dish of the most recently placed extra batch, which is always
 * that dish's last batch on the blanket.
 */
export function repair(c: Case, sel: Selection, opts: RepairOptions = {}): Repair {
  if (fits(c, sel)) return 'lay';
  const all = dishesOf(c);
  const order = opts.order ?? all;
  const laid = opts.laid ?? [];
  const rank = (d: number) => order.indexOf(d);
  const menus = menusThatFit(c);
  /** Which placed batches a target has no room for: each dish's last ones beyond the target's count. */
  const removed = (m: readonly number[]) => {
    const room = all.map((d) => countOf(m, d));
    return sel.map((d) => (room[d]-- > 0 ? 0 : 1));
  };
  const edits = (m: readonly number[]) =>
    all.reduce((sum, d) => sum + Math.abs(countOf(sel, d) - countOf(m, d)), 0);
  const key = (m: readonly number[]) => [
    edits(m),
    ...removed(m),
    laid.some((l) => sameMenu(l, m)) ? 1 : 0,
    ...m.map(rank).sort((a, b) => a - b),
  ];
  const target = [...menus].sort((a, b) => {
    const ka = key(a),
      kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  })[0];
  // The batch placed last goes back first, so the ones she chose first stay whenever they can.
  const gone = removed(target);
  const last = gone.lastIndexOf(1);
  if (last >= 0) return { putBack: sel[last] };
  const missing = all.filter((d) => countOf(target, d) > countOf(sel, d));
  const inEvery = (d: number) => menus.every((m) => m.includes(d));
  missing.sort((a, b) => Number(inEvery(b)) - Number(inEvery(a)) || rank(a) - rank(b));
  return { add: missing[0] };
}

export interface ShortReason {
  jar: number;
  /** What each placed batch needs from this jar, in placement order. */
  needs: readonly number[];
  sum: number;
  pantry: number;
}

/** Why a full blanket does not fit: each short jar with every batch's need, their sum and what the pantry holds. Empty for any other selection. */
export function explain(c: Case, sel: Selection): ShortReason[] {
  if (sel.length !== placesOf(c)) return [];
  return shortages(c, sel).map(({ jar }) => {
    const needs = sel.map((d) => c.dishes[d].cost[jar]);
    return { jar, needs, sum: needs.reduce((a, b) => a + b, 0), pantry: c.pantry[jar] };
  });
}

/**
 * Why a full blanket does not fit, as one reason: a missed wish first (level 3), else the first short jar. Null for a blanket
 * that fits or is not full. Every wrong level 3 pair has exactly one reason (the rule tests check it).
 */
export function reasonFor(c: Case, sel: Selection): { wish: number } | ShortReason | null {
  if (sel.length !== placesOf(c) || fits(c, sel)) return null;
  const [w] = missedWishes(c, sel);
  return w === undefined ? (explain(c, sel)[0] ?? null) : { wish: w };
}

export interface Picnic {
  case: Case;
  /** The cards' screen order, as dish indexes. */
  order: number[];
  /**
   * Level 3: which guests wish (indexes into the game's guest list, the first four), the first for the case's earlier wished
   * jar. Absent at levels 1 and 2.
   */
  wishers?: readonly [number, number];
}

/** A round is two picnics: two different cases of the level, each with its cards in a seeded order. Nothing carries between them. */
export function makeRound(rng: Rng, level = 1): [Picnic, Picnic] {
  const [first, second] = rng.shuffle([...casesFor(level)]);
  // Levels 1 and 2 draw exactly what they always did; level 3 draws its two wishing guests after each card order.
  const picnic = (c: Case): Picnic => {
    const order = rng.shuffle(dishesOf(c));
    if (!c.wishes) return { case: c, order };
    const [a, b] = rng.shuffle([0, 1, 2, 3]);
    return { case: c, order, wishers: [a, b] };
  };
  return [picnic(first), picnic(second)];
}

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);
export const ingredientWord = (i: Ingredient, n: number) => INGREDIENT_WORDS[i][n === 1 ? 0 : 1];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "two berries and one oat": the jars with a count above zero, in jar order. Empty when every count is zero. */
export function countPhrase(c: Case, counts: Triple): string {
  const parts = JARS.filter((j) => counts[j] > 0).map(
    (j) => `${numberWord(counts[j])} ${ingredientWord(c.ingredients[j], counts[j])}`,
  );
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** "twice", "three times": how many batches of one dish. */
export const timesWord = (n: number) => (n === 2 ? 'twice' : `${numberWord(n)} times`);
const listPhrase = (parts: string[]) =>
  parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;

/** The spoken menu, repeats grouped in first-placed order: "Swirl twice and Crunch", "Plum Cup three times". */
export function menuPhrase(c: Case, sel: Selection): string {
  const firsts = sel.filter((d, i) => sel.indexOf(d) === i);
  return listPhrase(
    firsts.map((d) => {
      const n = countOf(sel, d);
      return n > 1 ? `${c.dishes[d].name} ${timesWord(n)}` : c.dishes[d].name;
    }),
  );
}

/** A dish's cost times a number of batches. */
export const times = (cost: Triple, n: number) => cost.map((v) => v * n) as unknown as Triple;

/** The same phrase starting a sentence. */
export const countSentence = (c: Case, counts: Triple) => capital(countPhrase(c, counts));
export const jarName = (c: Case, jar: number) => capital(INGREDIENT_WORDS[c.ingredients[jar]][1]);

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PantryLayout {
  jars: Box[];
  blanket: Box;
  /** The dish places on the blanket, left to right: two at level 1, three at level 2. */
  places: Box[];
  /** Two cushions per place: around the blanket at level 1, two under each place at level 2. */
  seats: { x: number; y: number }[];
  cards: Box[];
  /** Level 3's two wishing friends, beside the blanket; empty at levels 1 and 2. */
  wishers: Box[];
  bell: Box;
  next: Box;
  another: Box;
}

const seatsAround = (b: Box) =>
  [-1, 1].flatMap((side) => [-40, 130].map((dy) => ({ x: b.x + side * 255, y: b.y + dy })));
/** Two cushions under each place, so six seats read as three pairs. */
const seatsUnder = (places: Box[], y: number) =>
  places.flatMap((p) => [-55, 55].map((dx) => ({ x: p.x + dx, y })));

/**
 * Where everything sits, by center, for a view of `w` × `h` units, with two dish places (level 1) or three (level 2).
 * Sideways: the shelf across the top, the cards in a column at the right, the bell bottom-right. Upright: shelf, blanket
 * with the bell beside it (at three places, at the shelf's right end), then the cards in one row. Both keep clear of Home
 * and help (top-left) and the guide (bottom-left), and both sit in the guaranteed design rectangle. With four cards (level 3)
 * the cards sit in two rows of two upright, or a column of four sideways, and two wishing friends wait beside the blanket.
 */
export function pantryLayout(
  w: number,
  h: number,
  upright: boolean,
  places: 2 | 3 = 2,
  cardCount: 3 | 4 = 3,
): PantryLayout {
  const box = (x: number, y: number, bw: number, bh: number): Box => ({ x, y, w: bw, h: bh });
  if (upright && cardCount === 4) {
    const ox = (w - 768) / 2,
      oy = (h - 1024) / 2;
    const blanket = box(ox + 300, oy + 455, 560, 390);
    return {
      jars: [200, 360, 520].map((x) => box(ox + x, oy + 150, 160, 180)),
      blanket,
      places: [-115, 115].map((dx) => box(blanket.x + dx, blanket.y, 220, 230)),
      seats: seatsAround(blanket),
      cards: [700, 840].flatMap((y) => [192, 576].map((x) => box(ox + x, oy + y, 340, 130))),
      wishers: [380, 540].map((y) => box(ox + 680, oy + y, 140, 140)),
      bell: box(ox + 683, oy + 150, 150, 150),
      another: box(ox + 320, oy + 965, 280, 110),
      next: box(ox + 620, oy + 965, 260, 110),
    };
  }
  if (upright) {
    const ox = (w - 768) / 2,
      oy = (h - 1024) / 2;
    const another = box(ox + 320, oy + 940, 280, 110),
      next = box(ox + 620, oy + 940, 260, 110);
    const cards = (y: number) => [128, 384, 640].map((x) => box(ox + x, oy + y, 236, 150));
    if (places === 3) {
      const spots = [139, 384, 629].map((x) => box(ox + x, oy + 450, 230, 230));
      return {
        jars: [200, 360, 520].map((x) => box(ox + x, oy + 150, 160, 180)),
        blanket: box(ox + 384, oy + 450, 744, 400),
        places: spots,
        seats: seatsUnder(spots, oy + 600),
        cards: cards(760),
        wishers: [],
        bell: box(ox + 683, oy + 150, 150, 150),
        another,
        next,
      };
    }
    const blanket = box(ox + 300, oy + 455, 560, 390);
    return {
      jars: [230, 420, 610].map((x) => box(ox + x, oy + 150, 170, 180)),
      blanket,
      places: [-115, 115].map((dx) => box(blanket.x + dx, blanket.y, 220, 230)),
      seats: seatsAround(blanket),
      cards: cards(745),
      wishers: [],
      bell: box(ox + 678, oy + 455, 150, 150),
      another,
      next,
    };
  }
  const ox = (w - 1024) / 2,
    oy = (h - 768) / 2;
  const four = cardCount === 4;
  const shared = {
    jars: [270, 450, 630].map((x) => box(ox + x, oy + 120, 170, 180)),
    cards: four
      ? [95, 235, 375, 515].map((y) => box(ox + 885, oy + y, 236, 130))
      : [100, 260, 420].map((y) => box(ox + 885, oy + y, 236, 150)),
    wishers: four ? [320, 490].map((y) => box(ox + 85, oy + y, 130, 130)) : [],
    bell: four ? box(ox + 885, oy + 675, 140, 140) : box(ox + 885, oy + 610, 150, 150),
    another: box(ox + 330, oy + 695, 280, 110),
    next: box(ox + 620, oy + 695, 260, 110),
  };
  if (places === 3) {
    const spots = [130, 365, 600].map((x) => box(ox + x, oy + 400, 220, 230));
    return {
      ...shared,
      blanket: box(ox + 365, oy + 405, 720, 340),
      places: spots,
      seats: seatsUnder(spots, oy + 550),
    };
  }
  const blanket = box(ox + 450, oy + 420, 560, 390);
  return {
    ...shared,
    blanket,
    places: [-115, 115].map((dx) => box(blanket.x + dx, blanket.y, 220, 230)),
    seats: seatsAround(blanket),
  };
}
