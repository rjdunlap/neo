import type { Rng } from '../../engine/random';

/**
 * Level 2, the three-note case (docs/definitions/workshop-detective-2.md). A bench lamp with three levers and three
 * notes, each saying its own lever sets the light. Every useful test splits the notes one against two, so one test can
 * rule out one note and leave two that still fit; a second test tells those apart. Nothing here touches level 1.
 */

/** The two carved lever trios. A lamp's levers sit P, Q, R from left to right. */
export const TRIOS = {
  shell: ['shell', 'feather', 'leaf'],
  star: ['star', 'moon', 'sun'],
} as const;
export type TrioId = keyof typeof TRIOS;
export const TRIO_IDS = Object.keys(TRIOS) as TrioId[];
export type Lever3 = (typeof TRIOS)[TrioId][number];

export const SHADES3 = ['blue', 'pink', 'green', 'orange', 'teal', 'lavender'] as const;
export type Shade3 = (typeof SHADES3)[number];

/** Note 0, 1 or 2: the lever (left, middle, right) it says sets the light. */
export type Note3 = 0 | 1 | 2;
export const NOTES3: readonly Note3[] = [0, 1, 2];

export interface Look3 {
  trio: TrioId;
  shade: Shade3;
}

/** Which note is right for each trio and shade: each note is right in two shades a trio, four of the twelve looks. */
const TRUE3: Record<TrioId, Record<Shade3, Note3>> = {
  shell: { blue: 0, pink: 1, green: 2, orange: 0, teal: 1, lavender: 2 },
  star: { blue: 1, pink: 2, green: 0, orange: 2, teal: 0, lavender: 1 },
};

/** The note that is right for a look: a fixed function of the look, so a lamp that looks the same follows the same rule. */
export const trueNote3 = (look: Look3): Note3 => TRUE3[look.trio][look.shade];

export const LOOKS3: Look3[] = TRIO_IDS.flatMap((trio) => SHADES3.map((shade) => ({ trio, shade })));
export const drawLook3 = (rng: Rng): Look3 => rng.pick(LOOKS3);

/** A lever setting, left to right, each 0 (down) or 1 (up). */
export type Setup3 = readonly [0 | 1, 0 | 1, 0 | 1];
const bits = (n: number): Setup3 => [((n >> 2) & 1) as 0 | 1, ((n >> 1) & 1) as 0 | 1, (n & 1) as 0 | 1];
/** All eight setups: the two opening ones first, then one lever up, then two up. */
export const SETUPS3: readonly Setup3[] = [0, 7, 4, 2, 1, 6, 5, 3].map(bits);
export const OPENING3: readonly Setup3[] = [SETUPS3[0], SETUPS3[1]];
export const setupKey3 = (s: Setup3) => s.join('');
export const sameSetup3 = (a: Setup3, b: Setup3) => setupKey3(a) === setupKey3(b);

export const predicts3 = (note: Note3, s: Setup3): boolean => s[note] === 1;
export const lampFor3 = (look: Look3, s: Setup3): boolean => predicts3(trueNote3(look), s);

/** The notes that fit every record, in order. */
export const fitting = (look: Look3, records: readonly Setup3[]): Note3[] =>
  NOTES3.filter((n) => records.every((s) => predicts3(n, s) === lampFor3(look, s)));

/** The first record that rules a note out, or -1 while it fits. */
export const rulingRecord = (look: Look3, records: readonly Setup3[], note: Note3) =>
  records.findIndex((s) => predicts3(note, s) !== lampFor3(look, s));

/** A record state is the set of notes that still fit: three, two (the truth and one other) or the truth alone. */
export const stateKey = (look: Look3, records: readonly Setup3[]) => fitting(look, records).join('');

export function tryOn3(records: readonly Setup3[], setup: Setup3) {
  const at = records.findIndex((r) => sameSetup3(r, setup));
  if (at >= 0) return { records: [...records], repeat: at as number | null, added: false };
  return { records: [...records, setup], repeat: null as number | null, added: true };
}

export type Mark3 = 'fits' | 'out' | null;
export type Marks3 = readonly [Mark3, Mark3, Mark3];
export const NO_MARKS3: Marks3 = [null, null, null];
export const toggle3 = (marks: Marks3, note: Note3, mark: 'fits' | 'out'): Marks3 =>
  marks.map((m, i) => (i === note ? (m === mark ? null : mark) : m)) as unknown as Marks3;
export const marksKey3 = (m: Marks3) => m.map((x) => x ?? '-').join('.');

/** The marks the records support: fits on every note that still fits, ruled out on the rest. */
export const rightMarks3 = (look: Look3, records: readonly Setup3[]): Marks3 => {
  const fit = fitting(look, records);
  return NOTES3.map((n) => (fit.includes(n) ? 'fits' : 'out')) as unknown as Marks3;
};
const sameMarks = (a: Marks3, b: Marks3) => marksKey3(a) === marksKey3(b);

/**
 * Every answer to Check. `incomplete` is free. With the marks the records support: `open` (all three fit; the levers
 * unlock), `narrowed` (two still fit; the case stays open) or `close`. Otherwise a miss names the first wrong mark in
 * left-to-right order: `ruled` when a note marked fits is ruled out by a record, `fits` when a note marked ruled out
 * still fits every record (`sofar` while more than one note fits).
 */
export type Verdict3 =
  | { kind: 'incomplete'; unmarked: Note3[] }
  | { kind: 'open' }
  | { kind: 'narrowed'; left: Note3[]; out: Note3; record: number }
  | { kind: 'close'; truth: Note3 }
  | { kind: 'miss-ruled'; note: Note3; record: number }
  | { kind: 'miss-fits'; note: Note3; sofar: boolean };

export function check3(look: Look3, records: readonly Setup3[], marks: Marks3): Verdict3 {
  const unmarked = NOTES3.filter((n) => marks[n] === null);
  if (unmarked.length) return { kind: 'incomplete', unmarked };
  const fit = fitting(look, records);
  if (sameMarks(marks, rightMarks3(look, records))) {
    if (fit.length === 3) return { kind: 'open' };
    if (fit.length === 2) {
      const out = NOTES3.find((n) => !fit.includes(n))!;
      return { kind: 'narrowed', left: fit, out, record: rulingRecord(look, records, out) };
    }
    return { kind: 'close', truth: fit[0] };
  }
  for (const n of NOTES3) {
    if (marks[n] === 'fits' && !fit.includes(n))
      return { kind: 'miss-ruled', note: n, record: rulingRecord(look, records, n) };
    if (marks[n] === 'out' && fit.includes(n)) return { kind: 'miss-fits', note: n, sofar: fit.length > 1 };
  }
  throw new Error('unreachable: marks differ from the right marks');
}

export const isMiss3 = (v: Verdict3) => v.kind.startsWith('miss');

/** A miss counts once per distinct wrong mark set within a record state (the set of notes that still fit). */
export const missKey3 = (look: Look3, records: readonly Setup3[], marks: Marks3) =>
  `${stateKey(look, records)}:${marksKey3(marks)}`;

/**
 * The hint for the first unmet step. 1: before the opening Check, every note's prediction beside the opening records.
 * 2: after it, with all three still fitting, the left lever up alone. 3: once a record rules a note out and the marks
 * are not what the records support, the first wrong mark and the record that shows it. 4: two notes left with the right
 * marks, the lever of the first of them up alone, which tells those two apart. Null when the case can be closed.
 */
export type Hint3 =
  | { step: 1 }
  | { step: 2; setup: Setup3 }
  | { step: 3; verdict: Extract<Verdict3, { kind: 'miss-ruled' | 'miss-fits' }>; note: Note3 }
  | { step: 4; setup: Setup3; left: Note3[] };

export const alone = (note: Note3): Setup3 => NOTES3.map((n) => (n === note ? 1 : 0)) as unknown as Setup3;

export function hintFor3(
  look: Look3,
  records: readonly Setup3[],
  marks: Marks3,
  opened: boolean,
): Hint3 | null {
  const fit = fitting(look, records);
  if (fit.length === 3) return opened ? { step: 2, setup: alone(0) } : { step: 1 };
  const right = rightMarks3(look, records);
  if (!sameMarks(marks, right)) {
    // The first note whose mark is not what the records support: a missing mark is treated like a wrong one.
    const note = NOTES3.find((n) => marks[n] !== right[n])!;
    const v = fit.includes(note)
      ? ({ kind: 'miss-fits', note, sofar: fit.length > 1 } as const)
      : ({ kind: 'miss-ruled', note, record: rulingRecord(look, records, note) } as const);
    return { step: 3, verdict: v, note };
  }
  if (fit.length === 2) return { step: 4, setup: alone(fit[0]), left: fit };
  return null;
}

/** The key a hint counts on: a step within a record state, so the same hint again is free. */
export const hintKey3 = (look: Look3, records: readonly Setup3[], h: Hint3) =>
  `${h.step}:${stateKey(look, records)}${h.step === 3 ? `:${h.note}` : ''}`;

/* ---------- Words: whole lines per trio, under the `lamp3.` prefix. ---------- */

export const leverName3 = (trio: TrioId, n: Note3) => TRIOS[trio][n];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length === 2 ? `${xs[0]} and ${xs[1]}` : xs.join(', '));
export const setupWords3 = (trio: TrioId, s: Setup3) =>
  NOTES3.map((n) => `${leverName3(trio, n)} ${s[n] ? 'up' : 'down'}`).join(', ');
const light = (b: boolean) => (b ? 'bright' : 'dim');

export const LINE3 = {
  note: (t: TrioId, n: Note3) => `lamp3.${t}.note.${leverName3(t, n)}`,
  setup: (t: TrioId, s: Setup3) => `lamp3.${t}.setup.${setupKey3(s)}`,
  says: (t: TrioId, n: Note3, bright: boolean) => `lamp3.${t}.says.${leverName3(t, n)}.${light(bright)}`,
  sofar: (t: TrioId, n: Note3) => `lamp3.${t}.sofar.${leverName3(t, n)}`,
  fits: (t: TrioId, n: Note3) => `lamp3.${t}.fits.${leverName3(t, n)}`,
  out: (t: TrioId, n: Note3) => `lamp3.${t}.out.${leverName3(t, n)}`,
  left: (t: TrioId, a: Note3, b: Note3) => `lamp3.${t}.left.${leverName3(t, a)}.${leverName3(t, b)}`,
  alone: (t: TrioId, n: Note3) => `lamp3.${t}.alone.${leverName3(t, n)}`,
  light: (bright: boolean) => `lamp3.${light(bright)}`,
} as const;

/** What the alone-up test predicts: the named note bright, the rest dim. */
function aloneLine(t: TrioId, n: Note3) {
  const others = NOTES3.filter((m) => m !== n).map((m) => leverName3(t, m));
  const lever = leverName3(t, n);
  return `${cap(lever)} up, the others down: the ${lever} note says bright, the ${list(others)} notes say dim. Try it.`;
}

export function trioLines(t: TrioId): Record<string, string> {
  const out: Record<string, string> = {};
  for (const n of NOTES3) {
    const lever = leverName3(t, n);
    out[LINE3.note(t, n)] = `The ${lever} note: when the ${lever} lever is up, the lamp is bright.`;
    for (const b of [true, false]) out[LINE3.says(t, n, b)] = `The ${lever} note says ${light(b)}.`;
    out[LINE3.sofar(t, n)] = `The ${lever} note fits every record so far.`;
    out[LINE3.fits(t, n)] = `The ${lever} note fits every record.`;
    out[LINE3.out(t, n)] = `This record rules out the ${lever} note.`;
    // A hinted test lifts the first note still fitting, which is never the right-hand one when two are left.
    if (n < 2) out[LINE3.alone(t, n)] = aloneLine(t, n);
    for (const m of NOTES3)
      if (m > n)
        out[LINE3.left(t, n, m)] =
          `Right: the ${lever} and ${leverName3(t, m)} notes still fit. Find a test that tells them apart.`;
  }
  for (const s of SETUPS3) out[LINE3.setup(t, s)] = `${cap(setupWords3(t, s))}.`;
  return out;
}

export const SHARED3 = {
  'lamp3.bright': 'Bright.',
  'lamp3.dim': 'Dim.',
  'lamp3.new': 'A new lamp from the bench, with three levers.',
  'lamp3.mark-all': 'Mark all three notes first.',
  'lamp3.open': 'Right: all three notes fit both records. Set the levers to find a test.',
  'lamp3.hint1': 'All down: every note says dim. All up: every note says bright. All three notes fit.',
} as const;

export const recordLines3 = (look: Look3, s: Setup3) => [
  LINE3.setup(look.trio, s),
  LINE3.light(lampFor3(look, s)),
];

/** The spoken sequence and the fuller caption for a Check's verdict. */
export function verdictWords3(
  look: Look3,
  records: readonly Setup3[],
  v: Verdict3,
): { lines: string[]; caption: string } {
  const { trio } = look;
  const name = (n: Note3) => `the ${leverName3(trio, n)} note`;
  const ruled = (n: Note3, record: number) => {
    const s = records[record];
    return {
      lines: [LINE3.out(trio, n), ...recordLines3(look, s), LINE3.says(trio, n, predicts3(n, s))],
      caption: `Record ${record + 1} rules out ${name(n)}: ${setupWords3(trio, s)}, ${light(lampFor3(look, s))}. ${cap(name(n))} says ${light(predicts3(n, s))}.`,
    };
  };
  switch (v.kind) {
    case 'incomplete':
      return { lines: ['lamp3.mark-all'], caption: SHARED3['lamp3.mark-all'] };
    case 'open':
      return { lines: ['lamp3.open'], caption: SHARED3['lamp3.open'] };
    case 'narrowed': {
      const id = LINE3.left(trio, v.left[0], v.left[1]);
      return { lines: [id], caption: trioLines(trio)[id] };
    }
    case 'close':
      return {
        lines: [LINE3.fits(trio, v.truth)],
        caption: `${cap(name(v.truth))} fits every record. The other two are ruled out.`,
      };
    case 'miss-ruled':
      return ruled(v.note, v.record);
    case 'miss-fits': {
      const id = v.sofar ? LINE3.sofar(trio, v.note) : LINE3.fits(trio, v.note);
      return { lines: [id], caption: trioLines(trio)[id] };
    }
  }
}

export function hintWords3(
  look: Look3,
  records: readonly Setup3[],
  h: Hint3,
): { lines: string[]; caption: string } {
  const { trio } = look;
  if (h.step === 1) return { lines: ['lamp3.hint1'], caption: SHARED3['lamp3.hint1'] };
  if (h.step === 2 || h.step === 4) {
    const n = NOTES3.find((m) => h.setup[m] === 1)!;
    const id = LINE3.alone(trio, n);
    return { lines: [id], caption: trioLines(trio)[id] };
  }
  return verdictWords3(look, records, h.verdict);
}
