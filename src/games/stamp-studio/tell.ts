// The pet tells it back (dive slice 9): after the green arrow, one or two sentences built only from what is true of the
// stamps on the paper. Kept beside logic.ts so its rules can be tested on their own.
import { STAMP_COLORS, STAMP_NAMES, type Stamp, type StampKind } from './logic';

/** At most this many kinds are named; a picture with more says "and more", which is still true. */
export const TELL_KINDS = 3;
/** Number words for a group, up to the paper's limit of 24 stamps. */
export const TELL_NUMBERS = [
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
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
  'twenty-one',
  'twenty-two',
  'twenty-three',
  'twenty-four',
] as const;

/** Plurals that are not the noun plus "s". */
const IRREGULAR: Partial<Record<StampKind, string>> = {
  fish: 'fish',
  starfish: 'starfish',
  butterfly: 'butterflies',
  bus: 'buses',
  ufo: 'UFOs',
};

/** The bare noun: "cow", "UFO". */
export const noun = (kind: StampKind) => STAMP_NAMES[kind].replace(/^An? /, '');
export const plural = (kind: StampKind) => IRREGULAR[kind] ?? `${noun(kind)}s`;

/** A color word is said only for the seven stamp colors, whose names a child hears from the color buttons. */
const sayable = (color: string): boolean => (STAMP_COLORS as readonly string[]).includes(color);

/** "a pink cow", "an orange apple", "an apple", "a UFO". */
function one(kind: StampKind, color: string | null): string {
  if (!color) return STAMP_NAMES[kind].replace(/^An? /, (a) => a.toLowerCase());
  return `${/^[aeiou]/.test(color) ? 'an' : 'a'} ${color} ${noun(kind)}`;
}

export interface TellGroup {
  kind: StampKind;
  count: number;
  /** The group's color when every stamp in it shares one sayable color, else null. */
  color: string | null;
}

/** The kinds on the paper, most stamps first, ties by which was placed first. */
export function tellGroups(stamps: readonly Pick<Stamp, 'kind' | 'color'>[]): TellGroup[] {
  const groups: (TellGroup & { first: number })[] = [];
  stamps.forEach((s, i) => {
    const g = groups.find((x) => x.kind === s.kind);
    if (!g) groups.push({ kind: s.kind, count: 1, color: sayable(s.color) ? s.color : null, first: i });
    else {
      g.count++;
      if (g.color !== s.color) g.color = null;
    }
  });
  return groups
    .sort((a, b) => b.count - a.count || a.first - b.first)
    .map(({ kind, count, color }) => ({ kind, count, color }));
}

export function groupPhrase(g: TellGroup): string {
  if (g.count === 1) return one(g.kind, g.color);
  return [TELL_NUMBERS[g.count - 1], g.color, plural(g.kind)].filter(Boolean).join(' ');
}

/** "a, b and c". */
const list = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;

/** The one stamp strictly bigger than every other, or null (one stamp alone, or a tie for biggest). */
export function biggest<T extends Pick<Stamp, 'size'>>(stamps: readonly T[]): T | null {
  if (stamps.length < 2) return null;
  const top = Math.max(...stamps.map((s) => s.size));
  const at = stamps.filter((s) => s.size === top);
  return at.length === 1 ? at[0] : null;
}

/**
 * What the pet says about a finished picture: the line to say and its slots. Every fact is true of `stamps`: each named
 * kind's count, a color only when the whole group shares it, "and more" only when more kinds are on the paper, and the
 * biggest only when one stamp is strictly the biggest. A picture of one stamp says one sentence.
 */
export function tellBack(
  stamps: readonly Pick<Stamp, 'kind' | 'color' | 'size'>[],
): { line: 'stamp.tell' | 'stamp.tellbig'; vars: { things: string; one?: string } } | null {
  if (!stamps.length) return null;
  const groups = tellGroups(stamps);
  const parts = groups.slice(0, TELL_KINDS).map(groupPhrase);
  if (groups.length > TELL_KINDS) parts.push('more');
  const things = list(parts);
  const big = biggest(stamps);
  if (!big) return { line: 'stamp.tell', vars: { things } };
  return {
    line: 'stamp.tellbig',
    vars: { things, one: one(big.kind, sayable(big.color) ? big.color : null) },
  };
}
