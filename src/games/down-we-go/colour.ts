import type { Rng } from '../../engine/random';
import { deepest, type Dive, type PlantResult } from './logic';

/**
 * Down We Go level 7, Colours fade too (docs/definitions/down-we-go-colours-fade.md). A colour dial has five petals, one per
 * colour of daylight; a reading is how many colours are left counted from the blue end (5 every colour, 1 blue alone, 0 shut).
 * Going down the sea takes the colours away red first, so a fish of colour `c` shows where the reading is at least `need(c)`.
 * The parent's `canGrow`, `deepest`, `plantResult` and `hintKnot` then answer "does this colour still show here?" unchanged.
 */
export const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue'] as const;
export type Colour = (typeof COLOURS)[number];
export type Middle = 'orange' | 'yellow' | 'green';
export const MIDDLES: Middle[] = ['orange', 'yellow', 'green'];

/** How many colours must be left for `c` to show: red 5, orange 4, yellow 3, green 2, blue 1. */
export const need = (c: Colour): number => COLOURS.length - COLOURS.indexOf(c);

/** Whether colour `c` still shows at a knot reading `left` colours. */
export const shows = (left: number, c: Colour): boolean => left >= need(c);

/** Whether colour `c` shows at knot `k` of a rope. */
export const showsAt = (light: number[], k: number, c: Colour): boolean => shows(light[k], c);

/** A colour dive: the rope's readings and one fish. */
export const colourDive = (light: number[], fish: Colour): Dive & { fish: Colour } => ({
  light,
  need: need(fish),
  water: 'clear',
  fish,
});
export type ColourDive = ReturnType<typeof colourDive>;

/** Every five-knot rope that starts with all five colours, ends shut, and loses none, one or two colours a knot: 16 of them. */
export const COLOUR_ROPES: number[][] = (() => {
  const out: number[][] = [];
  const walk = (rope: number[]) => {
    if (rope.length === 5) {
      if (rope[4] === 0) out.push(rope);
      return;
    }
    const prev = rope[rope.length - 1];
    for (const drop of [0, 1, 2]) if (prev - drop >= 0) walk([...rope, prev - drop]);
  };
  walk([5]);
  return out;
})();

/** A rope and its middle fish: fair when red's deepest knot is above the middle fish's, and that above blue's. */
export interface ColourPair {
  rope: number[];
  middle: Middle;
}

export const answers = (rope: number[], middle: Middle): number[] =>
  (['red', middle, 'blue'] as Colour[]).map((c) => deepest(colourDive(rope, c)));

export const isFair = (rope: number[], middle: Middle): boolean => {
  const [r, m, b] = answers(rope, middle);
  return r < m && m < b;
};

/** The 30 fair pairs. */
export const FAIR_PAIRS: ColourPair[] = COLOUR_ROPES.flatMap((rope) =>
  MIDDLES.filter((m) => isFair(rope, m)).map((middle) => ({ rope, middle })),
);

/** The authored round: rope 5 3 2 1 0 with a yellow middle fish (answers knots 0, 1 and 3). */
export const AUTHORED_COLOUR: ColourPair = { rope: [5, 3, 2, 1, 0], middle: 'yellow' };

/** A round's three fish in order, red, the middle fish, blue, all on one rope (one shared `light` array). */
export const fishOf = (p: ColourPair): ColourDive[] =>
  (['red', p.middle, 'blue'] as Colour[]).map((c) => colourDive(p.rope, c));

/**
 * A seeded fair pair whose middle colour differs from `previous` (the last round's middle colour this session).
 * `authored` gives the authored round, used for the how-to demonstration.
 */
export function colourRound(rng: Rng, previous: Middle | null, authored = false): ColourPair {
  if (authored) return { rope: [...AUTHORED_COLOUR.rope], middle: AUTHORED_COLOUR.middle };
  const pool = FAIR_PAIRS.filter((p) => p.middle !== previous);
  const p = rng.pick(pool);
  return { rope: [...p.rope], middle: p.middle };
}

/** Whether a ledge result counts one miss: only a measured ledge whose dial shows the fish's petal grey. */
export const countsMiss = (r: PlantResult): boolean => r === 'dark';

/**
 * One fish's accounting over a run of ledge results: the misses, and whether two counted misses lit the glow
 * (one hint, once per fish). Free results never count.
 */
export function tally(results: PlantResult[]): { misses: number; hints: number } {
  let misses = 0;
  for (const r of results) if (countsMiss(r)) misses++;
  return { misses, hints: misses >= 2 ? 1 : 0 };
}

/** The knot a hint shows: the fish's deepest knot; the knot below it (when there is one) never shows its colour. */
export const colourHint = (d: ColourDive): { knot: number; below: number | null } => {
  const k = deepest(d);
  return { knot: k, below: k + 1 < d.light.length ? k + 1 : null };
};

