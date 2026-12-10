import {
  LINE,
  LOOKS,
  OPENING,
  PAIRS,
  SETUPS,
  SHADES,
  drawLook,
  leverName,
  lightWord,
  recordLines,
  sameSetup,
  setupWords,
  tryOn,
  type Look,
  type PairId,
  type Setup,
} from './logic.ts';

/**
 * Level 5, Two levers together (docs/definitions/workshop-detective-5.md): two freely moving levers with four
 * candidate notes (P, Q, Both up, Either up). The confounded opening records fit all four notes; one mixed test
 * always leaves two fitting notes (a single lever and a joint rule), so both mixed tests are required to decide.
 */

export const RULES5 = ['P', 'Q', 'BOTH', 'EITHER'] as const;
export type Note5 = (typeof RULES5)[number];
export const NOTES5: readonly Note5[] = RULES5;

export { LOOKS, OPENING, PAIRS, SETUPS, drawLook, recordLines, sameSetup, tryOn };
export type { Look, PairId, Setup };

/** Display order left-to-right: left lever's note, right lever's note, Both up, Either up. */
export const displayNotes5 = (look: Look): readonly Note5[] =>
  look.pLeft ? ['P', 'Q', 'BOTH', 'EITHER'] : ['Q', 'P', 'BOTH', 'EITHER'];

/** Fixed rule per look: rotates RULES5 across SHADES by pair and side (4 looks per rule, 2 per pair, 2 per side). */
export function trueRule5(look: Look): Note5 {
  const offset = (look.pair === 'star' ? 2 : 0) + (look.pLeft ? 0 : 1);
  return RULES5[(SHADES.indexOf(look.shade) + offset) % 4];
}

/** What a candidate rule says the lamp does for a setup: true for bright. */
export function predicts5(rule: Note5, [p, q]: Setup): boolean {
  switch (rule) {
    case 'P':
      return p === 1;
    case 'Q':
      return q === 1;
    case 'BOTH':
      return p === 1 && q === 1;
    case 'EITHER':
      return p === 1 || q === 1;
  }
}

export const lampFor5 = (look: Look, s: Setup): boolean => predicts5(trueRule5(look), s);

export const fitting5 = (look: Look, records: readonly Setup[]): Note5[] =>
  NOTES5.filter((n) => records.every((s) => predicts5(n, s) === lampFor5(look, s)));

export const rulingRecord5 = (look: Look, records: readonly Setup[], note: Note5): number =>
  records.findIndex((s) => predicts5(note, s) !== lampFor5(look, s));

export const stateKey5 = (look: Look, records: readonly Setup[]): string => fitting5(look, records).join(',');

export type Mark5 = 'fits' | 'out' | null;
export type Marks5 = Record<Note5, Mark5>;
export const NO_MARKS5: Marks5 = { P: null, Q: null, BOTH: null, EITHER: null };

export const toggle5 = (marks: Marks5, note: Note5, mark: 'fits' | 'out'): Marks5 => ({
  ...marks,
  [note]: marks[note] === mark ? null : mark,
});

export const marksKey5 = (m: Marks5): string => NOTES5.map((n) => m[n] ?? '-').join('.');

export function rightMarks5(look: Look, records: readonly Setup[]): Marks5 {
  const fit = fitting5(look, records);
  return {
    P: fit.includes('P') ? 'fits' : 'out',
    Q: fit.includes('Q') ? 'fits' : 'out',
    BOTH: fit.includes('BOTH') ? 'fits' : 'out',
    EITHER: fit.includes('EITHER') ? 'fits' : 'out',
  };
}

const sameMarks5 = (a: Marks5, b: Marks5) => marksKey5(a) === marksKey5(b);

export type Verdict5 =
  | { kind: 'incomplete'; unmarked: Note5[] }
  | { kind: 'open' }
  | { kind: 'narrowed'; left: readonly [Note5, Note5] }
  | { kind: 'close'; truth: Note5 }
  | { kind: 'miss-ruled'; note: Note5; record: number }
  | { kind: 'miss-fits'; note: Note5; sofar: boolean };

export function check5(look: Look, records: readonly Setup[], marks: Marks5): Verdict5 {
  const order = displayNotes5(look);
  const unmarked = order.filter((n) => marks[n] === null);
  if (unmarked.length) return { kind: 'incomplete', unmarked };
  const fit = fitting5(look, records);
  if (sameMarks5(marks, rightMarks5(look, records))) {
    if (fit.length === 4) return { kind: 'open' };
    if (fit.length === 2) return { kind: 'narrowed', left: [fit[0], fit[1]] };
    return { kind: 'close', truth: fit[0] };
  }
  for (const n of order) {
    if (marks[n] === 'fits' && !fit.includes(n))
      return { kind: 'miss-ruled', note: n, record: rulingRecord5(look, records, n) };
    if (marks[n] === 'out' && fit.includes(n)) return { kind: 'miss-fits', note: n, sofar: fit.length > 1 };
  }
  throw new Error('unreachable: marks differ from the right marks');
}

export const isMiss5 = (v: Verdict5): boolean => v.kind.startsWith('miss');

export const missKey5 = (look: Look, records: readonly Setup[], marks: Marks5): string =>
  `${stateKey5(look, records)}:${marksKey5(marks)}`;

export type Hint5 =
  | { step: 1 }
  | { step: 2; setup: Setup }
  | { step: 3; verdict: Extract<Verdict5, { kind: 'miss-ruled' | 'miss-fits' }>; note: Note5 }
  | { step: 4; setup: Setup; left: readonly [Note5, Note5] };

export const HINT_SETUP5: Setup = [1, 0];

/** The four reachable narrowed pairs (single-lever note first, joint rule second) and the mixed setup that splits them. */
const NARROWED_PAIRS: readonly (readonly [Note5, Note5, Setup])[] = [
  ['P', 'EITHER', [0, 1]],
  ['Q', 'BOTH', [0, 1]],
  ['Q', 'EITHER', [1, 0]],
  ['P', 'BOTH', [1, 0]],
];

export function hintFor5(
  look: Look,
  records: readonly Setup[],
  marks: Marks5,
  opened: boolean,
): Hint5 | null {
  if (!opened) return { step: 1 };
  const fit = fitting5(look, records);
  const right = rightMarks5(look, records);
  if (!sameMarks5(marks, right)) {
    const note = displayNotes5(look).find((n) => marks[n] !== right[n])!;
    const verdict = fit.includes(note)
      ? ({ kind: 'miss-fits', note, sofar: fit.length > 1 } as const)
      : ({ kind: 'miss-ruled', note, record: rulingRecord5(look, records, note) } as const);
    return { step: 3, verdict, note };
  }
  if (fit.length === 4) return { step: 2, setup: HINT_SETUP5 };
  if (fit.length === 2) {
    const setup: Setup = records.some((r) => sameSetup(r, [1, 0])) ? [0, 1] : [1, 0];
    return { step: 4, setup, left: [fit[0], fit[1]] };
  }
  return null;
}

/** Counted once per `(step, stateKey)`. */
export const hintKey5 = (look: Look, records: readonly Setup[], h: Hint5): string =>
  `${h.step}:${stateKey5(look, records)}`;

/* ---------- Words: whole lines under the `lamp5.` prefix (device speech until clips are rendered). ---------- */

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ruleSlug = (pair: PairId, n: Note5) =>
  n === 'BOTH' ? 'both' : n === 'EITHER' ? 'either' : leverName(pair, n);
const rulePhrase = (pair: PairId, n: Note5) =>
  n === 'BOTH' ? 'both up' : n === 'EITHER' ? 'either up' : `the ${leverName(pair, n)} note`;

export const ruleTitle5 = (pair: PairId, n: Note5): string =>
  n === 'BOTH' ? 'Both up' : n === 'EITHER' ? 'Either up' : `${cap(leverName(pair, n))} lever`;

export const LINE5 = {
  note: (pair: PairId, n: Note5) => `lamp5.${pair}.note.${ruleSlug(pair, n)}`,
  says: (pair: PairId, n: Note5, bright: boolean) =>
    n === 'BOTH' || n === 'EITHER'
      ? `lamp5.says.${ruleSlug(pair, n)}.${lightWord(bright)}`
      : `lamp5.${pair}.says.${leverName(pair, n)}.${lightWord(bright)}`,
  sofar: (pair: PairId, n: Note5) =>
    n === 'BOTH' || n === 'EITHER'
      ? `lamp5.sofar.${ruleSlug(pair, n)}`
      : `lamp5.${pair}.sofar.${leverName(pair, n)}`,
  fits: (pair: PairId, n: Note5) =>
    n === 'BOTH' || n === 'EITHER'
      ? `lamp5.fits.${ruleSlug(pair, n)}`
      : `lamp5.${pair}.fits.${leverName(pair, n)}`,
  out: (pair: PairId, n: Note5) =>
    n === 'BOTH' || n === 'EITHER'
      ? `lamp5.out.${ruleSlug(pair, n)}`
      : `lamp5.${pair}.out.${leverName(pair, n)}`,
  narrowed: (pair: PairId, a: Note5, b: Note5) =>
    `lamp5.${pair}.narrowed.${ruleSlug(pair, a)}.${ruleSlug(pair, b)}`,
  hint2: (pair: PairId) => `lamp5.${pair}.hint2`,
  hint4: (pair: PairId, a: Note5, b: Note5) =>
    `lamp5.${pair}.hint4.${ruleSlug(pair, a)}.${ruleSlug(pair, b)}`,
} as const;

export const SHARED5 = {
  'lamp5.new': 'A new lamp from the bench.',
  'lamp5.tag': 'A made-up lamp. Two levers can work together.',
  'lamp5.start': 'Two levers can work together. Mark what fits, then test until one note is left.',
  'lamp5.mark-all': 'Mark every note first.',
  'lamp5.open': 'All four notes fit every record so far.',
  'lamp5.hint1': 'Both down: all four notes say dim. Both up: all four say bright. All four fit.',
  'lamp5.marks-fit': 'This mark fits the records. Check it.',
  'lamp5.closed': 'Records 3 and 4 rule out the other three.',
  'lamp5.says.both.dim': 'Both up says dim.',
  'lamp5.says.either.bright': 'Either up says bright.',
  'lamp5.sofar.both': 'Both up fits every record so far.',
  'lamp5.sofar.either': 'Either up fits every record so far.',
  'lamp5.fits.both': 'Both up fits every record.',
  'lamp5.fits.either': 'Either up fits every record.',
  'lamp5.out.both': 'This record rules out both up.',
  'lamp5.out.either': 'This record rules out either up.',
} as const;

export function pairLines5(pair: PairId): Record<string, string> {
  const out: Record<string, string> = {};
  const [p, q] = PAIRS[pair];
  for (const n of ['P', 'Q'] as const) {
    const lever = leverName(pair, n);
    out[LINE5.note(pair, n)] = `The ${lever} lever sets the light.`;
    for (const b of [true, false]) out[LINE5.says(pair, n, b)] = `The ${lever} lever says ${lightWord(b)}.`;
    out[LINE5.sofar(pair, n)] = `The ${lever} lever fits every record so far.`;
    out[LINE5.fits(pair, n)] = `The ${lever} lever fits every record.`;
    out[LINE5.out(pair, n)] = `This record rules out the ${lever} lever.`;
  }
  out[LINE5.note(pair, 'BOTH')] = `Both ${p} and ${q} must be up.`;
  out[LINE5.note(pair, 'EITHER')] = `Either ${p} or ${q} up lights it.`;
  out[LINE5.hint2(pair)] =
    `${cap(p)} up, ${q} down: ${p} and either say bright; ${q} and both say dim. Try it.`;
  for (const [a, b, setup] of NARROWED_PAIRS) {
    const pa = rulePhrase(pair, a);
    const pb = rulePhrase(pair, b);
    out[LINE5.narrowed(pair, a, b)] =
      `Two notes still fit every record: ${pa} and ${pb}. Test the other mix.`;
    out[LINE5.hint4(pair, a, b)] =
      `Only ${pa} and ${pb} still fit. Try ${setupWords(pair, setup).toLowerCase()}: ${pa} says ${lightWord(predicts5(a, setup))}, ${pb} says ${lightWord(predicts5(b, setup))}.`;
  }
  return out;
}

export const recordLines5 = (look: Look, s: Setup): string[] => [
  LINE.setup(look.pair, s),
  LINE.light(lampFor5(look, s)),
];

export function verdictWords5(
  look: Look,
  records: readonly Setup[],
  v: Verdict5,
): { lines: string[]; caption: string } {
  const { pair } = look;
  const all = { ...SHARED5, ...pairLines5(pair) } as Record<string, string>;
  switch (v.kind) {
    case 'incomplete':
      return { lines: ['lamp5.mark-all'], caption: SHARED5['lamp5.mark-all'] };
    case 'open':
      return { lines: ['lamp5.open'], caption: SHARED5['lamp5.open'] };
    case 'narrowed': {
      const id = LINE5.narrowed(pair, v.left[0], v.left[1]);
      return { lines: [id], caption: all[id] };
    }
    case 'close': {
      const id = LINE5.fits(pair, v.truth);
      return { lines: [id, 'lamp5.closed'], caption: `${all[id]} ${SHARED5['lamp5.closed']}` };
    }
    case 'miss-ruled': {
      const s = records[v.record];
      const phrase = rulePhrase(pair, v.note);
      return {
        lines: [
          LINE5.out(pair, v.note),
          ...recordLines5(look, s),
          LINE5.says(pair, v.note, predicts5(v.note, s)),
        ],
        caption: `Record ${v.record + 1} rules out ${phrase}: ${setupWords(pair, s).toLowerCase()}, ${lightWord(lampFor5(look, s))}. ${cap(phrase)} says ${lightWord(predicts5(v.note, s))}.`,
      };
    }
    case 'miss-fits': {
      const id = v.sofar ? LINE5.sofar(pair, v.note) : LINE5.fits(pair, v.note);
      return { lines: [id], caption: all[id] };
    }
  }
}

export function hintWords5(
  look: Look,
  records: readonly Setup[],
  h: Hint5,
): { lines: string[]; caption: string } {
  const { pair } = look;
  const all = { ...SHARED5, ...pairLines5(pair) } as Record<string, string>;
  if (h.step === 1) return { lines: ['lamp5.hint1'], caption: SHARED5['lamp5.hint1'] };
  if (h.step === 2) {
    const id = LINE5.hint2(pair);
    return { lines: [id], caption: all[id] };
  }
  if (h.step === 4) {
    const id = LINE5.hint4(pair, h.left[0], h.left[1]);
    return { lines: [id], caption: all[id] };
  }
  return verdictWords5(look, records, h.verdict);
}
