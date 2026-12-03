/**
 * Measuring Post level 6, *Together and left* (grown-up; docs/definitions/measuring-post-6.md). Three friends each
 * bring two things measured in two metric units at once (1 m 40 cm and 85 cm). She taps how much they make together,
 * which always needs a carry, then how much is left when a piece is used, which always needs an exchange. Every pad is
 * written in the normalized form, so the wrong pads are only slips: the carry dropped or counted twice, the smaller
 * little part taken from the larger, or the big unit exchanged without being taken off.
 */
import type { Rng } from '../../engine/random';
import type { Attribute } from './logic';
import { METRIC } from './mixed-logic';

export interface TogetherTask {
  attribute: Attribute;
  /** The two things, in little units. */
  first: number;
  second: number;
  /** Whether the second thing is written in both units (else in the little unit alone). */
  secondInBoth: boolean;
  /** The piece used from the joined thing, in little units. */
  piece: number;
  /** The Together pads and the Left pads, in little units, in seeded order. */
  joinOptions: number[];
  leftOptions: number[];
}

/** An amount split into its big and little parts. */
export const parts = (attribute: Attribute, amount: number): [number, number] => {
  const per = METRIC[attribute].per;
  return [Math.floor(amount / per), amount % per];
};

/** An amount in two units, leaving out a zero part: "1 m 40 cm", "85 cm", "2 m". */
export function written2(attribute: Attribute, amount: number): string {
  const m = METRIC[attribute];
  const [big, little] = parts(attribute, amount);
  const out: string[] = [];
  if (big) out.push(`${big} ${m.big.short}`);
  if (little || !big) out.push(`${little} ${m.little.short}`);
  return out.join(' ');
}

/** The same amount as written2, on two lines (big part over little part) when it has both. */
export const written2Lines = (attribute: Attribute, amount: number): string[] => {
  const m = METRIC[attribute];
  const [big, little] = parts(attribute, amount);
  if (!big || !little) return [written2(attribute, amount)];
  return [`${big} ${m.big.short}`, `${little} ${m.little.short}`];
};

/** Big and little parts as spoken, singular for one: "1 metre 40 centimetres", "1 metre 125 centimetres". */
export function spokenParts(attribute: Attribute, big: number, little: number): string {
  const m = METRIC[attribute];
  const say = (n: number, u: { one: string; long: string }) => `${n} ${n === 1 ? u.one : u.long}`;
  const out: string[] = [];
  if (big) out.push(say(big, m.big));
  if (little || !big) out.push(say(little, m.little));
  return out.join(' ');
}

export const spoken2 = (attribute: Attribute, amount: number): string =>
  spokenParts(attribute, ...parts(attribute, amount));

/** Normalized: a positive amount whose little part is strictly between zero and one big unit. */
export const normalized = (attribute: Attribute, amount: number): boolean =>
  amount > 0 && amount % METRIC[attribute].per !== 0;

export const together = (t: TogetherTask): number => t.first + t.second;
export const left = (t: TogetherTask): number => together(t) - t.piece;

/** The Together slips: the carry dropped, and the carry counted twice (one big unit too many). */
export function joinSlips(t: TogetherTask): number[] {
  const per = METRIC[t.attribute].per;
  return [together(t) - per, together(t) + per];
}

/**
 * The Left slips: the smaller little part taken from the larger (big parts taken away as written), and a big unit
 * exchanged but not taken off the big part.
 */
export function leftSlips(t: TogetherTask): number[] {
  const per = METRIC[t.attribute].per;
  const [tb, tl] = parts(t.attribute, together(t));
  const [pb, pl] = parts(t.attribute, t.piece);
  return [(tb - pb) * per + Math.abs(pl - tl), left(t) + per];
}

/** The answer and two wrong pads: slips first, then near misses two steps away; all normalized and different. */
function padsFor(attribute: Attribute, right: number, slips: number[], rng: Rng): number[] | null {
  const d = 2 * METRIC[attribute].step;
  const wrong: number[] = [];
  for (const w of [...slips, right + d, right - d, right + 2 * d])
    if (normalized(attribute, w) && w !== right && !wrong.includes(w) && wrong.length < 2) wrong.push(w);
  return wrong.length === 2 ? rng.shuffle([right, ...wrong]) : null;
}

/** A multiple of the step, strictly between lo and hi (little units), or null when there is none. */
function stepBetween(rng: Rng, step: number, lo: number, hi: number): number | null {
  const a = Math.floor(lo / step) + 1;
  const b = Math.ceil(hi / step) - 1;
  return b < a ? null : step * rng.int(a, b);
}

/**
 * One task, or null when the draw is unfair. The little parts add to more than one big unit (a carry, and a total
 * with a little part); the piece's little part is larger than the total's (an exchange); the total is under five big
 * units and what is left is at least one big unit with a little part.
 */
export function togetherTask(attribute: Attribute, rng: Rng): TogetherTask | null {
  const m = METRIC[attribute];
  const l1 = stepBetween(rng, m.step, 0, m.per);
  if (l1 === null) return null;
  const first = rng.int(1, 2) * m.per + l1;
  const l2 = stepBetween(rng, m.step, m.per - l1, m.per);
  if (l2 === null) return null;
  const secondInBoth = rng.int(0, 1) === 1;
  const second = (secondInBoth ? m.per : 0) + l2;
  const total = first + second;
  if (total >= 5 * m.per) return null;
  const tl = total % m.per;
  const pl = stepBetween(rng, m.step, tl, m.per);
  if (pl === null) return null;
  const piece = rng.int(0, 1) * m.per + pl;
  const task: TogetherTask = {
    attribute,
    first,
    second,
    secondInBoth,
    piece,
    joinOptions: [],
    leftOptions: [],
  };
  const rest = left(task);
  if (piece >= total || rest < m.per || !normalized(attribute, rest)) return null;
  const joinOptions = padsFor(attribute, total, joinSlips(task), rng);
  const leftOptions = padsFor(attribute, rest, leftSlips(task), rng);
  if (!joinOptions || !leftOptions) return null;
  return { ...task, joinOptions, leftOptions };
}

/** The round: one task for each kind of thing, in a seeded order. */
export function togetherTasks(rng: Rng): TogetherTask[] {
  return rng.shuffle<Attribute>(['length', 'mass', 'capacity']).map((a) => {
    for (;;) {
      const t = togetherTask(a, rng);
      if (t) return t;
    }
  });
}

/** The pad holding the answer at each step. */
export const joinPad = (t: TogetherTask): number => t.joinOptions.indexOf(together(t));
export const leftPad = (t: TogetherTask): number => t.leftOptions.indexOf(left(t));

/**
 * A rough width for a label in the game's font (about 0.58 of the font size a character, 0.3 for a space), so the
 * scene can wrap a label that would not fit its card or pad. The test checks every label against it.
 */
export const labelWidth = (text: string, size: number): number =>
  [...text].reduce((w, c) => w + (c === ' ' ? 0.3 : 0.58) * size, 0);

/** Font sizes for level 6's cards and pads (level 5 uses 38 and 32), and the room a label has inside each. */
export const CARD_FONT = 38;
export const PAD_FONT = 32;
export const CARD_ROOM = 220 - 24;
export const PAD_ROOM = 200 - 24;
