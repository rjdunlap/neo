import {
  LINE3,
  LOOKS3,
  NOTES3,
  SETUPS3,
  SHARED3,
  alone,
  leverName3,
  marksKey3,
  predicts3,
  setupKey3,
  setupWords3,
  trioLines,
  type Look3,
  type Marks3,
  type Note3,
  type Setup3,
  type Shade3,
  type TrioId,
} from './logic3.ts';

/**
 * Level 3, We cannot tell (docs/definitions/workshop-detective-3.md). On some lamps a carved wooden peg joins two
 * neighbouring levers so flipping either flips both. When the light follows the joined pair, testing rules out the
 * free note, and no setting on the bench can tell the joined pair's notes apart: only "We cannot tell" closes the case.
 */

export type Peg = readonly [Note3, Note3];

const PEG_BY_SHADE: Record<Shade3, Peg | null> = {
  blue: [0, 1],
  pink: [0, 1],
  green: [1, 2],
  orange: [1, 2],
  teal: null,
  lavender: null,
};

export const lookPeg = (look: Look3): Peg | null => PEG_BY_SHADE[look.shade];

/** What lights the lamp for a level 3 look: one note, or the joined pair (`'joined'`). */
export type Rule4 = Note3 | 'joined';

const RULE4: Record<TrioId, Record<Shade3, Rule4>> = {
  shell: { blue: 'joined', pink: 2, green: 'joined', orange: 'joined', teal: 0, lavender: 1 },
  star: { blue: 'joined', pink: 'joined', green: 0, orange: 'joined', teal: 2, lavender: 0 },
};

export const lampRule4 = (look: Look3): Rule4 => RULE4[look.trio][look.shade];

export function validSetup4(look: Look3, s: Setup3): boolean {
  const peg = lookPeg(look);
  return !peg || s[peg[0]] === s[peg[1]];
}

export const availableSetups4 = (look: Look3): readonly Setup3[] =>
  SETUPS3.filter((s) => validSetup4(look, s));

/** Flipping either joined lever flips both; an unpegged lever flips alone. */
export function flipSetting4(
  look: Look3,
  setting: readonly [0 | 1, 0 | 1, 0 | 1],
  lever: Note3,
): [0 | 1, 0 | 1, 0 | 1] {
  const next: [0 | 1, 0 | 1, 0 | 1] = [...setting];
  const peg = lookPeg(look);
  const v: 0 | 1 = setting[lever] ? 0 : 1;
  if (peg && (peg[0] === lever || peg[1] === lever)) {
    next[peg[0]] = v;
    next[peg[1]] = v;
  } else {
    next[lever] = v;
  }
  return next;
}

export function lampFor4(look: Look3, s: Setup3): boolean {
  const rule = lampRule4(look);
  if (rule === 'joined') {
    const peg = lookPeg(look)!;
    return s[peg[0]] === 1 && s[peg[1]] === 1;
  }
  return predicts3(rule, s);
}

export const fitting4 = (look: Look3, records: readonly Setup3[]): Note3[] =>
  NOTES3.filter((n) => records.every((s) => predicts3(n, s) === lampFor4(look, s)));

export const rulingRecord4 = (look: Look3, records: readonly Setup3[], note: Note3) =>
  records.findIndex((s) => predicts3(note, s) !== lampFor4(look, s));

export const stateKey4 = (look: Look3, records: readonly Setup3[]) => fitting4(look, records).join('');

export const rightMarks4 = (look: Look3, records: readonly Setup3[]): Marks3 => {
  const fit = fitting4(look, records);
  return NOTES3.map((n) => (fit.includes(n) ? 'fits' : 'out')) as unknown as Marks3;
};

const sameMarks = (a: Marks3, b: Marks3) => marksKey3(a) === marksKey3(b);

export function splitsNotes(fit: readonly Note3[], s: Setup3): boolean {
  if (fit.length < 2) return false;
  const first = predicts3(fit[0], s);
  return fit.some((n) => predicts3(n, s) !== first);
}

/** First available setup in hint order that splits `fit`: `alone(fit[0])` when two fit, else first in `SETUPS3`. */
export function firstSplittingSetup4(look: Look3, fit: readonly Note3[]): Setup3 | null {
  if (fit.length === 2) {
    const s = alone(fit[0]);
    if (validSetup4(look, s) && splitsNotes(fit, s)) return s;
  }
  return availableSetups4(look).find((s) => splitsNotes(fit, s)) ?? null;
}

export type Verdict4 =
  | { kind: 'incomplete'; unmarked: Note3[]; claim?: boolean }
  | { kind: 'open' }
  | { kind: 'narrowed'; left: Note3[]; out: Note3; record: number; inseparable: boolean }
  | { kind: 'close'; truth: Note3 }
  | { kind: 'close-cannot-tell'; peg: Peg }
  | { kind: 'miss-ruled'; note: Note3; record: number }
  | { kind: 'miss-fits'; note: Note3; sofar: boolean }
  | { kind: 'miss-would-tell'; setup: Setup3; a: Note3; b: Note3 }
  | { kind: 'miss-only'; note: Note3 };

function wrongMarkVerdict(
  look: Look3,
  records: readonly Setup3[],
  marks: Marks3,
  fit: readonly Note3[],
): Verdict4 {
  for (const n of NOTES3) {
    if (marks[n] === 'fits' && !fit.includes(n))
      return { kind: 'miss-ruled', note: n, record: rulingRecord4(look, records, n) };
    if (marks[n] === 'out' && fit.includes(n)) return { kind: 'miss-fits', note: n, sofar: fit.length > 1 };
  }
  throw new Error('unreachable: marks differ from the right marks');
}

export function check4(look: Look3, records: readonly Setup3[], marks: Marks3): Verdict4 {
  const unmarked = NOTES3.filter((n) => marks[n] === null);
  if (unmarked.length) return { kind: 'incomplete', unmarked };
  const fit = fitting4(look, records);
  if (sameMarks(marks, rightMarks4(look, records))) {
    if (fit.length === 3) return { kind: 'open' };
    if (fit.length === 2) {
      const out = NOTES3.find((n) => !fit.includes(n))!;
      return {
        kind: 'narrowed',
        left: fit,
        out,
        record: rulingRecord4(look, records, out),
        inseparable: firstSplittingSetup4(look, fit) === null,
      };
    }
    return { kind: 'close', truth: fit[0] };
  }
  return wrongMarkVerdict(look, records, marks, fit);
}

export function claim4(look: Look3, records: readonly Setup3[], marks: Marks3): Verdict4 {
  const unmarked = NOTES3.filter((n) => marks[n] === null);
  if (unmarked.length) return { kind: 'incomplete', unmarked, claim: true };
  const fit = fitting4(look, records);
  if (!sameMarks(marks, rightMarks4(look, records))) return wrongMarkVerdict(look, records, marks, fit);
  if (fit.length === 1) return { kind: 'miss-only', note: fit[0] };
  const setup = firstSplittingSetup4(look, fit);
  if (setup) {
    const a = fit.find((n) => predicts3(n, setup))!;
    const b = fit.find((n) => !predicts3(n, setup))!;
    return { kind: 'miss-would-tell', setup, a, b };
  }
  return { kind: 'close-cannot-tell', peg: lookPeg(look)! };
}

export type Action4 = 'check' | 'claim';
export const isMiss4 = (v: Verdict4) => v.kind.startsWith('miss');
export const missKey4 = (action: Action4, look: Look3, records: readonly Setup3[], marks: Marks3) =>
  `${action}:${stateKey4(look, records)}:${marksKey3(marks)}`;

export type Hint4 =
  | { step: 1 }
  | { step: 2; setup: Setup3 }
  | { step: 3; verdict: Extract<Verdict4, { kind: 'miss-ruled' | 'miss-fits' }>; note: Note3 }
  | { step: 4; setup: Setup3; left: Note3[] }
  | { step: 5; peg: Peg };

export function hintFor4(
  look: Look3,
  records: readonly Setup3[],
  marks: Marks3,
  opened: boolean,
): Hint4 | null {
  const fit = fitting4(look, records);
  if (fit.length === 3) {
    if (!opened) return { step: 1 };
    return { step: 2, setup: firstSplittingSetup4(look, fit)! };
  }
  const right = rightMarks4(look, records);
  if (!sameMarks(marks, right)) {
    const note = NOTES3.find((n) => marks[n] !== right[n])!;
    const v = fit.includes(note)
      ? ({ kind: 'miss-fits', note, sofar: fit.length > 1 } as const)
      : ({ kind: 'miss-ruled', note, record: rulingRecord4(look, records, note) } as const);
    return { step: 3, verdict: v, note };
  }
  if (fit.length === 2) {
    const setup = firstSplittingSetup4(look, fit);
    if (setup) return { step: 4, setup, left: fit };
    return { step: 5, peg: lookPeg(look)! };
  }
  return null;
}

export const hintKey4 = (look: Look3, records: readonly Setup3[], h: Hint4) =>
  `${h.step}:${stateKey4(look, records)}${h.step === 3 ? `:${h.note}` : ''}`;

/* ---------- Words: level 3's lines under the `lamp4.` prefix. ---------- */

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const light = (b: boolean) => (b ? 'bright' : 'dim');

const WOULD_TELL_CASES: readonly (readonly [Setup3, Note3, Note3])[] = [
  [[1, 0, 0], 0, 1],
  [[0, 0, 1], 2, 0],
  [[1, 0, 0], 0, 2],
  [[0, 1, 0], 1, 2],
];

const ADJACENT_PEGS: readonly Peg[] = [
  [0, 1],
  [1, 2],
];

export const LINE4 = {
  cannotTell: (t: TrioId, peg: Peg) =>
    `lamp4.${t}.${leverName3(t, peg[0])}.${leverName3(t, peg[1])}.cannot-tell`,
  pegHint: (t: TrioId, peg: Peg) => `lamp4.${t}.${leverName3(t, peg[0])}.${leverName3(t, peg[1])}.peg-hint`,
  only: (t: TrioId, n: Note3) => `lamp4.${t}.only.${leverName3(t, n)}`,
  alone2: (t: TrioId) => `lamp4.${t}.alone.${leverName3(t, 2)}`,
  wouldTell: (t: TrioId, s: Setup3, a: Note3, b: Note3) =>
    `lamp4.${t}.would-tell.${setupKey3(s)}.${leverName3(t, a)}.${leverName3(t, b)}`,
} as const;

export const SHARED4 = {
  'lamp4.start': 'Some levers are joined. If no test can tell two notes apart, say so.',
  'lamp4.peg-tag': 'These two move together.',
  'lamp4.mark-all': 'Mark every note first.',
  'lamp4.can-tell': 'Can any setting tell them apart?',
} as const;

export function trioLines4(t: TrioId): Record<string, string> {
  const out: Record<string, string> = {};
  for (const peg of ADJACENT_PEGS) {
    const a = leverName3(t, peg[0]);
    const b = leverName3(t, peg[1]);
    out[LINE4.cannotTell(t, peg)] =
      `The ${a} and ${b} levers move together, so no test can tell their notes apart. We cannot tell.`;
    out[LINE4.pegHint(t, peg)] =
      `The ${a} and ${b} levers move together. No setting can tell their notes apart.`;
  }
  for (const n of NOTES3) {
    if (LOOKS3.some((l) => l.trio === t && lampRule4(l) === n)) {
      const lever = leverName3(t, n);
      out[LINE4.only(t, n)] = `The records tell: only the ${lever} note fits.`;
    }
  }
  const l0 = leverName3(t, 0);
  const l1 = leverName3(t, 1);
  const l2 = leverName3(t, 2);
  out[LINE4.alone2(t)] =
    `${cap(l2)} up, the others down: the ${l2} note says bright, the ${l0} and ${l1} notes say dim. Try it.`;
  for (const [s, a, b] of WOULD_TELL_CASES) {
    out[LINE4.wouldTell(t, s, a, b)] =
      `${cap(setupWords3(t, s))} would tell the ${leverName3(t, a)} note from the ${leverName3(t, b)} note. Try it.`;
  }
  return out;
}

export const recordLines4 = (look: Look3, s: Setup3) => [
  LINE3.setup(look.trio, s),
  LINE3.light(lampFor4(look, s)),
];

export function verdictWords4(
  look: Look3,
  records: readonly Setup3[],
  v: Verdict4,
): { lines: string[]; caption: string } {
  const { trio } = look;
  const name = (n: Note3) => `the ${leverName3(trio, n)} note`;
  switch (v.kind) {
    case 'incomplete':
      return v.claim
        ? { lines: ['lamp4.mark-all'], caption: SHARED4['lamp4.mark-all'] }
        : { lines: ['lamp3.mark-all'], caption: SHARED3['lamp3.mark-all'] };
    case 'open':
      return { lines: ['lamp3.open'], caption: SHARED3['lamp3.open'] };
    case 'narrowed': {
      const id = LINE3.left(trio, v.left[0], v.left[1]);
      if (v.inseparable) {
        return {
          lines: [id, 'lamp4.can-tell'],
          caption: `${trioLines(trio)[id]} ${SHARED4['lamp4.can-tell']}`,
        };
      }
      return { lines: [id], caption: trioLines(trio)[id] };
    }
    case 'close':
      return {
        lines: [LINE3.fits(trio, v.truth)],
        caption: `${cap(name(v.truth))} fits every record. The other two are ruled out.`,
      };
    case 'close-cannot-tell': {
      const id = LINE4.cannotTell(trio, v.peg);
      return { lines: [id], caption: trioLines4(trio)[id] };
    }
    case 'miss-would-tell': {
      const id = LINE4.wouldTell(trio, v.setup, v.a, v.b);
      return { lines: [id], caption: trioLines4(trio)[id] };
    }
    case 'miss-only': {
      const id = LINE4.only(trio, v.note);
      return { lines: [id], caption: trioLines4(trio)[id] };
    }
    case 'miss-ruled': {
      const s = records[v.record];
      return {
        lines: [
          LINE3.out(trio, v.note),
          ...recordLines4(look, s),
          LINE3.says(trio, v.note, predicts3(v.note, s)),
        ],
        caption: `Record ${v.record + 1} rules out ${name(v.note)}: ${setupWords3(trio, s)}, ${light(lampFor4(look, s))}. ${cap(name(v.note))} says ${light(predicts3(v.note, s))}.`,
      };
    }
    case 'miss-fits': {
      const id = v.sofar ? LINE3.sofar(trio, v.note) : LINE3.fits(trio, v.note);
      return { lines: [id], caption: trioLines(trio)[id] };
    }
  }
}

export function hintWords4(
  look: Look3,
  records: readonly Setup3[],
  h: Hint4,
): { lines: string[]; caption: string } {
  const { trio } = look;
  if (h.step === 1) return { lines: ['lamp3.hint1'], caption: SHARED3['lamp3.hint1'] };
  if (h.step === 2 || h.step === 4) {
    const n = NOTES3.find((m) => h.setup[m] === 1)!;
    if (n < 2) {
      const id = LINE3.alone(trio, n);
      return { lines: [id], caption: trioLines(trio)[id] };
    }
    const id = LINE4.alone2(trio);
    return { lines: [id], caption: trioLines4(trio)[id] };
  }
  if (h.step === 5) {
    const id = LINE4.pegHint(trio, h.peg);
    return { lines: [id], caption: trioLines4(trio)[id] };
  }
  return verdictWords4(look, records, h.verdict);
}
