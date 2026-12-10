import type { BandLevels } from '../../progress/difficulty';
import type { Rng } from '../../engine/random';
import type { Pot } from '../paint-mixer/logic';

/**
 * Mixing Room's rules (docs/definitions/mixing-room.md): pour whole lettered jars into a vat until its totals keep the
 * sample's proportions. Every comparison is whole-number cross-multiplication; swatches are only a picture. No Pixi here.
 */

export const LEVELS: BandLevels = { grownup: { min: 1, max: 3 } };

const NAMES = ['', 'Match the sample', 'Room in the vat', 'Fill the order'];
const DESCRIPTIONS = [
  '',
  'Four jars, two paints: pour whole jars until the vat keeps the sample’s proportions.',
  'Six jars, three paints and a vat that holds only so many drops: find jars that match and fit.',
  'Six jars, three paints and an order for an exact number of drops: match the sample at three times its size.',
];
export const describeLevel = (level: number) => `${NAMES[level] ?? NAMES[1]}: ${DESCRIPTIONS[level] ?? ''}`;

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export interface Case {
  /** The colour's name, as spoken: "orange". */
  name: string;
  /** The paints, in the order every row shows them. */
  pots: readonly Pot[];
  /** The sample recipe, one count per paint. */
  target: readonly number[];
  /** Each lettered jar's counts, one per paint. */
  jars: readonly (readonly number[])[];
  /** The vat's room in drops; level 1's is every jar together, so nothing overflows. */
  capacity: number;
  /** Whether the vat's room is shown (levels 2–3). */
  limited: boolean;
  /** Exact drop count required to finish (level 3); when unset, any matching volume finishes. */
  order?: number;
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

function open(name: string, pots: Pot[], target: number[], jars: number[][]): Case {
  return { name, pots, target, jars, capacity: sum(jars.map(sum)), limited: false };
}

/** The authored cases, by level; one is chosen per round. */
export const CASES: Record<number, readonly Case[]> = {
  1: [
    open(
      'orange',
      ['red', 'yellow'],
      [1, 2],
      [
        [2, 1],
        [1, 5],
        [1, 1],
        [1, 3],
      ],
    ),
    open(
      'pink',
      ['red', 'white'],
      [2, 1],
      [
        [1, 2],
        [5, 1],
        [1, 1],
        [3, 1],
      ],
    ),
  ],
  2: [
    {
      name: 'warm',
      pots: ['red', 'yellow', 'white'],
      target: [1, 1, 1],
      jars: [
        [2, 1, 0],
        [0, 1, 2],
        [1, 1, 0],
        [0, 1, 1],
        [1, 0, 1],
        [3, 2, 2],
      ],
      capacity: 8,
      limited: true,
    },
    {
      name: 'cool',
      pots: ['red', 'blue', 'white'],
      target: [1, 1, 2],
      jars: [
        [2, 1, 0],
        [0, 1, 4],
        [1, 1, 0],
        [0, 1, 2],
        [1, 0, 2],
        [3, 2, 4],
      ],
      capacity: 10,
      limited: true,
    },
  ],
  3: [
    {
      name: 'peach',
      pots: ['red', 'yellow', 'white'],
      target: [1, 2, 1],
      jars: [
        [2, 2, 2],
        [1, 1, 3],
        [1, 1, 2],
        [1, 1, 0],
        [0, 2, 0],
        [1, 2, 1],
      ],
      capacity: 12,
      limited: true,
      order: 12,
    },
    {
      name: 'mint',
      pots: ['yellow', 'blue', 'white'],
      target: [2, 1, 1],
      jars: [
        [3, 2, 1],
        [1, 1, 1],
        [2, 1, 1],
        [1, 0, 1],
        [2, 2, 0],
        [2, 1, 0],
      ],
      capacity: 12,
      limited: true,
      order: 12,
    },
  ],
};

export function casesFor(level: number): readonly Case[] {
  return CASES[Math.min(3, Math.max(1, Math.round(level)))];
}

/** One seeded authored case for the round. */
export function pickCase(level: number, rng: Rng): Case {
  const pool = casesFor(level);
  return rng.pick(pool);
}

/** The vat: the jars poured, in pour order (Undo takes the last one back). */
export type Pours = readonly number[];

export const volume = (c: Case, jar: number) => sum(c.jars[jar]);

/** The vat's counts, one per paint. */
export function totals(c: Case, pours: Pours): number[] {
  const out = c.pots.map(() => 0);
  for (const j of pours) c.jars[j].forEach((n, i) => (out[i] += n));
  return out;
}

export const drops = (c: Case, pours: Pours) => sum(totals(c, pours));
export const room = (c: Case, pours: Pours) => c.capacity - drops(c, pours);

/** Whether counts keep the target's proportions exactly: count × target total = target count × vat total, for every paint. */
export function matches(target: readonly number[], counts: readonly number[]): boolean {
  const T = sum(target);
  const V = sum(counts);
  if (V === 0) return false;
  return counts.every((n, i) => n * T === target[i] * V);
}

export const vatMatches = (c: Case, pours: Pours) => matches(c.target, totals(c, pours));

/** Whether the vat matches the sample and, when an order is set, holds exactly that many drops. */
export const finished = (c: Case, pours: Pours) =>
  vatMatches(c, pours) && (c.order === undefined || drops(c, pours) === c.order);

export type PourResult =
  { kind: 'poured'; pours: Pours } | { kind: 'spent' } | { kind: 'full'; needs: number; left: number };

/** Tapping a jar: a whole pour, or nothing changes (already poured, or it would overflow). */
export function pour(c: Case, pours: Pours, jar: number): PourResult {
  if (pours.includes(jar)) return { kind: 'spent' };
  const left = room(c, pours);
  const needs = volume(c, jar);
  if (needs > left) return { kind: 'full', needs, left };
  return { kind: 'poured', pours: [...pours, jar] };
}

export const undo = (pours: Pours): Pours => pours.slice(0, -1);

/**
 * The smallest set of unused jars that fits the room left and finishes the vat, ties broken by the ordered letters
 * (a set of lower letters first). Empty when already finished; null when no fitting addition exists.
 */
export function smallestAddition(c: Case, pours: Pours): number[] | null {
  if (finished(c, pours)) return [];
  const free = c.jars.map((_, j) => j).filter((j) => !pours.includes(j));
  const base = totals(c, pours);
  const baseDrops = sum(base);
  const left = room(c, pours);
  let best: number[] | null = null;
  for (let mask = 1; mask < 1 << free.length; mask++) {
    const set = free.filter((_, i) => mask & (1 << i));
    if (best && set.length > best.length) continue;
    const counts = [...base];
    let v = 0;
    for (const j of set) {
      c.jars[j].forEach((n, i) => (counts[i] += n));
      v += volume(c, j);
    }
    if (v > left || !matches(c.target, counts)) continue;
    if (c.order !== undefined && baseDrops + v !== c.order) continue;
    if (!best || set.length < best.length || earlier(set, best)) best = set;
  }
  return best;
}

const earlier = (a: number[], b: number[]) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
};

/** The fewest jars that match from an empty vat. */
export const par = (c: Case) => smallestAddition(c, [])!.length;

export type Hint = { kind: 'check' } | { kind: 'pour'; jar: number } | { kind: 'undo' };

/** The next guided step: Check a matching vat, pour the first jar of the smallest fitting addition, or Undo. */
export function hintFor(c: Case, pours: Pours): Hint {
  const add = smallestAddition(c, pours);
  if (add === null) return { kind: 'undo' };
  if (!add.length) return { kind: 'check' };
  return { kind: 'pour', jar: add[0] };
}

export type Verdict =
  | { kind: 'empty' }
  | { kind: 'match' }
  | { kind: 'short'; drops: number; order: number; stuck: boolean }
  | { kind: 'miss'; paint: number; more: boolean; stuck: boolean };

/**
 * Check: an empty vat is no attempt; a finished vat wins; a matching vat below `order` is `short`; otherwise one paint
 * whose share is off. `more` is true when the vat has a bigger share of it than the sample (count × T > target × V);
 * the first such paint is named, else the first short. `stuck` is true when no fitting addition can finish the vat,
 * so Undo is the way on.
 */
export function check(c: Case, pours: Pours): Verdict {
  if (!pours.length) return { kind: 'empty' };
  const counts = totals(c, pours);
  const used = sum(counts);
  if (matches(c.target, counts)) {
    if (c.order === undefined || used === c.order) return { kind: 'match' };
    return { kind: 'short', drops: used, order: c.order, stuck: smallestAddition(c, pours) === null };
  }
  const T = sum(c.target);
  const over = counts.findIndex((n, i) => n * T > c.target[i] * used);
  const paint = over >= 0 ? over : counts.findIndex((n, i) => n * T < c.target[i] * used);
  return { kind: 'miss', paint, more: over >= 0, stuck: smallestAddition(c, pours) === null };
}

/** The spoken recipe: "1 red, 2 yellow". */
export const recipeWords = (pots: readonly Pot[], counts: readonly number[]) =>
  pots.map((p, i) => `${counts[i]} ${p}`).join(', ');
