/**
 * Measuring Post level 5, *Mixed units* (grown-up; docs/definitions/measuring-post-5.md). Three friends each bring
 * three things of one kind measured in two metric units (metres and centimetres, kilograms and grams, litres and
 * millilitres). She taps the biggest, then how much bigger it is than the smallest, from three amounts in the little
 * unit. The numbers are chosen so the biggest numeral is never the biggest amount, and the wrong differences are
 * slips: a decimal misread, the numerals taken away as written, or the middle thing taken for the smallest.
 */
import type { Rng } from '../../engine/random';
import type { Attribute } from './logic';

export interface MetricUnit {
  /** As written after a number. */
  short: string;
  /** As spoken after a number. */
  long: string;
  /** As spoken after the number one (level 6). */
  one: string;
}

export interface MetricPair {
  big: MetricUnit;
  little: MetricUnit;
  /** Little units in one big unit. */
  per: number;
  /** Amounts are whole multiples of this many little units. */
  step: number;
  /** The range of amounts, in little units. */
  min: number;
  max: number;
}

export const METRIC: Record<Attribute, MetricPair> = {
  length: {
    big: { short: 'm', long: 'metres', one: 'metre' },
    little: { short: 'cm', long: 'centimetres', one: 'centimetre' },
    per: 100,
    step: 5,
    min: 40,
    max: 320,
  },
  mass: {
    big: { short: 'kg', long: 'kilograms', one: 'kilogram' },
    little: { short: 'g', long: 'grams', one: 'gram' },
    per: 1000,
    step: 25,
    min: 150,
    max: 2600,
  },
  capacity: {
    big: { short: 'L', long: 'litres', one: 'litre' },
    little: { short: 'mL', long: 'millilitres', one: 'millilitre' },
    per: 1000,
    step: 25,
    min: 150,
    max: 2600,
  },
};

/** One thing on the counter: its amount in little units, and whether its label is written in the big unit. */
export interface Thing {
  amount: number;
  inBig: boolean;
}

export interface MixedTask {
  attribute: Attribute;
  things: Thing[];
  /** The difference pads, in little units, in seeded order. */
  options: number[];
}

/** How a thing's label reads: "1.25" in big units (no trailing zeros) or "125" in little ones. */
export function numeral(attribute: Attribute, t: Thing): string {
  if (!t.inBig) return String(t.amount);
  const per = METRIC[attribute].per;
  return String(Number((t.amount / per).toFixed(3)));
}

export const written = (attribute: Attribute, t: Thing): string =>
  `${numeral(attribute, t)} ${METRIC[attribute][t.inBig ? 'big' : 'little'].short}`;

export const spoken = (attribute: Attribute, t: Thing): string =>
  `${numeral(attribute, t)} ${METRIC[attribute][t.inBig ? 'big' : 'little'].long}`;

/** The same amount said in little units. */
export const inLittle = (attribute: Attribute, amount: number): string =>
  `${amount} ${METRIC[attribute].little.long}`;

export const writtenLittle = (attribute: Attribute, amount: number): string =>
  `${amount} ${METRIC[attribute].little.short}`;

/** The thing with the biggest amount. */
export const biggest = (task: MixedTask): number =>
  task.things.reduce((b, t, i, all) => (t.amount > all[b].amount ? i : b), 0);
export const smallest = (task: MixedTask): number =>
  task.things.reduce((b, t, i, all) => (t.amount < all[b].amount ? i : b), 0);

/** How much bigger the biggest is than the smallest, in little units. */
export const difference = (task: MixedTask): number =>
  task.things[biggest(task)].amount - task.things[smallest(task)].amount;

/** The pad holding the difference. */
export const differencePad = (task: MixedTask): number => task.options.indexOf(difference(task));

/**
 * A big-unit label misread as little units after the point: 1.2 kg read as 1 kg and 2 g, 1.25 m as 1 m and 25 cm
 * (right by luck), so a slip only where the decimals are fewer than the little unit's places.
 */
export function misread(attribute: Attribute, t: Thing): number {
  if (!t.inBig) return t.amount;
  const per = METRIC[attribute].per;
  const [whole, frac = ''] = numeral(attribute, t).split('.');
  return Number(whole) * per + Number(frac || '0');
}

/**
 * The slips a grown-up makes, as differences in little units: a decimal misread, the numerals taken away as written
 * (when that is a whole number), and the biggest less the middle one instead of the smallest.
 */
export function slips(task: MixedTask): number[] {
  const bi = biggest(task);
  const si = smallest(task);
  const b = task.things[bi];
  const s = task.things[si];
  const middle = task.things[3 - bi - si];
  const a = task.attribute;
  const asWritten = Math.abs(Number(numeral(a, b)) - Number(numeral(a, s)));
  return [
    Math.abs(misread(a, b) - misread(a, s)),
    ...(Number.isInteger(asWritten) ? [asWritten] : []),
    b.amount - middle.amount,
  ];
}

/**
 * One task, or null when the draw is unfair. Three amounts on the attribute's step, at least 15 % apart; one or two
 * written in the big unit; the largest numeral as written is not the biggest amount; and three different positive pads.
 */
export function mixedTask(attribute: Attribute, rng: Rng): MixedTask | null {
  const m = METRIC[attribute];
  const amounts = Array.from(
    { length: 3 },
    () => m.min + m.step * rng.int(0, Math.floor((m.max - m.min) / m.step)),
  );
  const sorted = [...amounts].sort((x, y) => x - y);
  if (sorted[1] < sorted[0] * 1.15 || sorted[2] < sorted[1] * 1.15) return null;
  const bigCount = rng.int(1, 2);
  const which = rng.shuffle([0, 1, 2]).slice(0, bigCount);
  const things = amounts.map((amount, i) => ({ amount, inBig: which.includes(i) }));
  // Never more than two places in a big label, and never a big label under a tenth (0.05 L reads oddly).
  if (things.some((t) => t.inBig && (numeral(attribute, t).split('.')[1]?.length ?? 0) > 2)) return null;
  if (things.some((t) => t.inBig && t.amount < m.per / 10)) return null;
  const task: MixedTask = { attribute, things, options: [] };
  const numerals = things.map((t) => Number(numeral(attribute, t)));
  const top = numerals.indexOf(Math.max(...numerals));
  if (top === biggest(task)) return null;
  const right = difference(task);
  const wrong: number[] = [];
  for (const w of [...slips(task), right + m.per / 10, right - m.per / 10, right + m.per / 2])
    if (w > 0 && w !== right && !wrong.includes(w) && wrong.length < 2) wrong.push(w);
  return { ...task, options: rng.shuffle([right, ...wrong]) };
}

/** The round: one task for each kind of thing, in a seeded order. */
export function mixedTasks(rng: Rng): MixedTask[] {
  return rng.shuffle<Attribute>(['length', 'mass', 'capacity']).map((a) => {
    for (;;) {
      const t = mixedTask(a, rng);
      if (t) return t;
    }
  });
}
