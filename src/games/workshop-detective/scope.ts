import type { Rng } from '../../engine/random';
import {
  LINE,
  LOOKS,
  OPENING,
  PAIR_IDS,
  PAIRS,
  firstSeparating,
  lampFor,
  leverName,
  lightWord,
  other,
  predicts,
  recordLines,
  sameSetup,
  setupWords,
  trueNote,
  type Look,
  type Note,
  type PairId,
  type Setup,
} from './logic.ts';

/**
 * Level 4, Every lamp? (docs/definitions/workshop-detective-4.md). Three lamps of one lever pair on the bench. Lamp 1's
 * case is closed: a finding card says which lever sets its light. Lamps 2 and 3 open on the two confounded records. The
 * player tests them and says whether the finding holds in every lamp on the bench, judged on what the records support.
 */

export type BenchKind = 'agree' | 'one-differs' | 'both-differ';
/** The kind weights, 2 : 1 : 1, so half the benches end on Every lamp. */
export const KIND_WEIGHTS: readonly [BenchKind, number][] = [
  ['agree', 2],
  ['one-differs', 1],
  ['both-differ', 1],
];

export interface Bench {
  pair: PairId;
  /** Lamps 1, 2 and 3, three different looks of one pair. */
  lamps: readonly [Look, Look, Look];
  /** Lamp 1's true note: the finding. */
  finding: Note;
  kind: BenchKind;
}

export const sameLook = (a: Look, b: Look) => a.pair === b.pair && a.pLeft === b.pLeft && a.shade === b.shade;

/** The looks of a pair whose true note is `note`, in level 1's fixed order. */
export const looksFor = (pair: PairId, note: Note) =>
  LOOKS.filter((l) => l.pair === pair && trueNote(l) === note);

/** The seeded draw: pair, lamp 1's look, a bench kind (2 : 1 : 1), then lamps 2 and 3 in a random order. */
export function drawBench(rng: Rng): Bench {
  const pair = rng.pick(PAIR_IDS);
  const first = rng.pick(LOOKS.filter((l) => l.pair === pair));
  const finding = trueNote(first);
  const roll = rng.next() * 4;
  const kind: BenchKind = roll < 2 ? 'agree' : roll < 3 ? 'one-differs' : 'both-differ';
  const same = looksFor(pair, finding).filter((l) => !sameLook(l, first));
  const rival = looksFor(pair, other(finding));
  let two: Look[];
  if (kind === 'agree') {
    const a = rng.pick(same);
    two = [a, rng.pick(same.filter((l) => !sameLook(l, a)))];
  } else if (kind === 'both-differ') {
    const a = rng.pick(rival);
    two = [a, rng.pick(rival.filter((l) => !sameLook(l, a)))];
  } else {
    const a = rng.pick(same);
    const b = rng.pick(rival);
    two = rng.chance(0.5) ? [a, b] : [b, a];
  }
  return { pair, lamps: [first, two[0], two[1]], finding, kind };
}

/** The setup with the finding lever up and the other down: lamp 1's third record and the hint's test. */
export const findingSetup = (finding: Note): Setup => (finding === 'P' ? [1, 0] : [0, 1]);

/** Each lamp's opening records: lamp 1 has its deciding third record, lamps 2 and 3 only the confounded two. */
export const openingRecords = (b: Bench): Setup[][] => [
  [...OPENING, findingSetup(b.finding)],
  [...OPENING],
  [...OPENING],
];

export type Status = 'open' | 'fits' | 'out';

/** A lamp's status from its records: open until a separating record, then whether the finding note fits it. */
export function statusOf(look: Look, records: readonly Setup[], finding: Note): Status {
  const at = firstSeparating(records);
  if (at < 0) return 'open';
  const s = records[at];
  return predicts(finding, s) === lampFor(look, s) ? 'fits' : 'out';
}

/** The bench state: lamps 2 and 3's statuses. */
export type BenchState = readonly [Status, Status];
export const benchState = (b: Bench, records: readonly (readonly Setup[])[]): BenchState => [
  statusOf(b.lamps[1], records[1], b.finding),
  statusOf(b.lamps[2], records[2], b.finding),
];
export const stateKey = (s: BenchState) => `${s[0]}.${s[1]}`;

export const STATUSES: readonly Status[] = ['open', 'fits', 'out'];
export const ALL_STATES: BenchState[] = STATUSES.flatMap((a) => STATUSES.map((b) => [a, b] as const));

export type Answer = 'every' | 'not';
/** Lamp numbers 2 or 3. */
export type LampNo = 2 | 3;

/** The first lamp (2 or 3) in a status, or null. */
export function firstIn(s: BenchState, status: Status): LampNo | null {
  if (s[0] === status) return 2;
  if (s[1] === status) return 3;
  return null;
}

export type ScopeVerdict =
  | { kind: 'close-every' }
  | { kind: 'close-not'; lamp: LampNo }
  | { kind: 'miss-every-out'; lamp: LampNo }
  | { kind: 'miss-every-open'; lamp: LampNo }
  | { kind: 'miss-not-open'; lamp: LampNo }
  | { kind: 'miss-not-fits' };

/** The definition's answer table: every answer in every one of the nine bench states falls in exactly one row. */
export function answer(s: BenchState, a: Answer): ScopeVerdict {
  const out = firstIn(s, 'out');
  const open = firstIn(s, 'open');
  if (a === 'every') {
    if (out) return { kind: 'miss-every-out', lamp: out };
    if (open) return { kind: 'miss-every-open', lamp: open };
    return { kind: 'close-every' };
  }
  if (out) return { kind: 'close-not', lamp: out };
  if (open) return { kind: 'miss-not-open', lamp: open };
  return { kind: 'miss-not-fits' };
}

export const closes = (v: ScopeVerdict) => v.kind.startsWith('close');

/** A miss counts once per distinct wrong answer within a bench state. */
export const missKey = (s: BenchState, a: Answer) => `${a}:${stateKey(s)}`;

export type ScopeHint = { step: 1; lamp: LampNo } | { step: 2; lamp: LampNo; setup: Setup } | { step: 3 };

/** The hint for the first unmet step: a lamp rules it out; else the first open lamp's test; else both fit. */
export function hintFor(s: BenchState, finding: Note): ScopeHint {
  const out = firstIn(s, 'out');
  if (out) return { step: 1, lamp: out };
  const open = firstIn(s, 'open');
  if (open) return { step: 2, lamp: open, setup: findingSetup(finding) };
  return { step: 3 };
}

/** Each hint counts once per step and bench state. */
export const hintKey = (s: BenchState, h: ScopeHint) => `${h.step}:${stateKey(s)}`;

/** The answer a hint walk leads to once the bench is decided enough, or null while a lamp must be tested first. */
export const hintedAnswer = (h: ScopeHint): Answer | null =>
  h.step === 1 ? 'not' : h.step === 3 ? 'every' : null;

/** Trying a setup on one lamp: a new record, or the card it repeats. At most four records a lamp. */
export function tryOnLamp(records: readonly Setup[], setup: Setup) {
  const at = records.findIndex((r) => sameSetup(r, setup));
  if (at >= 0) return { records: [...records], repeat: at };
  return { records: [...records, setup], repeat: null };
}

/* ---------- Words: whole lines under the unrendered `scope.` prefix, written per finding lever. ---------- */

export type FindingLever = (typeof PAIRS)[PairId][number];
export const FINDING_LEVERS: FindingLever[] = PAIR_IDS.flatMap((p) => [...PAIRS[p]]);
export const LAMP_NOS: LampNo[] = [2, 3];

export const SLINE = {
  finding: (l: FindingLever) => `scope.${l}.finding`,
  every: (l: FindingLever) => `scope.${l}.every`,
  open: (l: FindingLever, n: LampNo) => `scope.${l}.open.${n}`,
  closeNot: (l: FindingLever, n: LampNo) => `scope.${l}.closenot.${n}`,
  noneOut: (l: FindingLever, n: LampNo) => `scope.${l}.noneout.${n}`,
  bothFit: (l: FindingLever) => `scope.${l}.bothfit`,
  hint2: (l: FindingLever, n: LampNo) => `scope.${l}.hint2.${n}`,
  lamp: (n: 1 | 2 | 3) => `scope.lamp.${n}`,
  notHolds: (n: LampNo) => `scope.notholds.${n}`,
} as const;

const partner = (l: FindingLever): FindingLever => {
  for (const p of PAIR_IDS) {
    const [a, b] = PAIRS[p];
    if (l === a) return b;
    if (l === b) return a;
  }
  return l;
};

/** The text of every line that names a finding lever. */
export function leverLines(l: FindingLever): Record<string, string> {
  const r = partner(l);
  const out: Record<string, string> = {
    [SLINE.finding(l)]: `In lamp 1, the ${l} lever sets the light. Does that hold in every lamp?`,
    [SLINE.every(l)]:
      `Every lamp on the bench has a record that only the ${l} note fits. The ${l} lever sets the light in every lamp here.`,
    [SLINE.bothFit(l)]: `Lamps 2 and 3 each have a record that only the ${l} note fits.`,
  };
  for (const n of LAMP_NOS) {
    out[SLINE.open(l, n)] =
      `Lamp ${n}'s records fit both notes. A test there could still rule the ${l} note out.`;
    out[SLINE.closeNot(l, n)] =
      `Lamp ${n}'s record rules out the ${l} note there. It does not hold in every lamp.`;
    out[SLINE.noneOut(l, n)] =
      `No record rules out the ${l} note yet. Lamp ${n} has no test that tells the notes apart.`;
    out[SLINE.hint2(l, n)] =
      `On lamp ${n}, ${l} up, ${r} down: the ${l} note says bright, the ${r} note says dim. Try it.`;
  }
  return out;
}

export const SCOPE_SHARED = {
  'scope.start': "Lamp 1's finding: does it hold in every lamp on the bench? Test, then say.",
  'scope.new': 'Three lamps from the bench.',
  'scope.tag': 'Made-up lamps. Each follows its own rule.',
  'scope.lamp.1': 'Lamp 1.',
  'scope.lamp.2': 'Lamp 2.',
  'scope.lamp.3': 'Lamp 3.',
  'scope.notholds.2': 'So it does not hold in lamp 2.',
  'scope.notholds.3': 'So it does not hold in lamp 3.',
  'scope.every-lamp': 'Every lamp.',
  'scope.not-every': 'Not every lamp.',
} as const;

/** Every `scope.` line with its text. */
export function scopeLines(): Record<string, string> {
  return Object.assign({}, SCOPE_SHARED, ...FINDING_LEVERS.map(leverLines)) as Record<string, string>;
}

const setupText = (pair: PairId, s: Setup) => setupWords(pair, s).toLowerCase();

/** The spoken sequence and fuller caption for a verdict. `records` are each lamp's records. */
export function scopeWords(
  b: Bench,
  records: readonly (readonly Setup[])[],
  v: ScopeVerdict | ScopeHint,
): { lines: string[]; caption: string } {
  const lever = leverName(b.pair, b.finding) as FindingLever;
  const text = scopeLines();
  const sep = (n: LampNo) => {
    const r = firstSeparating(records[n - 1]);
    return { r, s: records[n - 1][r] };
  };
  const ruledOut = (n: LampNo) => {
    const { r, s } = sep(n);
    const look = b.lamps[n - 1];
    const says = predicts(b.finding, s);
    return {
      lines: [SLINE.lamp(n), ...recordLines(look, s), LINE.says(b.pair, b.finding, says), SLINE.notHolds(n)],
      caption: `Lamp ${n}, record ${r + 1}: ${setupText(b.pair, s)}, ${lightWord(lampFor(look, s))}. The ${lever} note says ${lightWord(says)}, so it does not hold in lamp ${n}.`,
    };
  };
  const both = () => {
    const [a, c] = [sep(2).r + 1, sep(3).r + 1];
    return `Lamps 2 and 3 each have a record that only the ${lever} note fits (lamp 2, record ${a}; lamp 3, record ${c}).`;
  };
  if ('step' in v) {
    if (v.step === 1) {
      const r = ruledOut(v.lamp);
      return { lines: [...r.lines, 'scope.not-every'], caption: `${r.caption} Not every lamp.` };
    }
    if (v.step === 2)
      return { lines: [SLINE.hint2(lever, v.lamp)], caption: text[SLINE.hint2(lever, v.lamp)] };
    return { lines: [SLINE.bothFit(lever), 'scope.every-lamp'], caption: `${both()} Every lamp.` };
  }
  switch (v.kind) {
    case 'close-every':
      return { lines: [SLINE.every(lever)], caption: text[SLINE.every(lever)] };
    case 'close-not': {
      const { r } = sep(v.lamp);
      return {
        lines: [SLINE.closeNot(lever, v.lamp)],
        caption: `Lamp ${v.lamp}, record ${r + 1}, rules out the ${lever} note there. It does not hold in every lamp.`,
      };
    }
    case 'miss-every-out':
      return ruledOut(v.lamp);
    case 'miss-every-open':
      return { lines: [SLINE.open(lever, v.lamp)], caption: text[SLINE.open(lever, v.lamp)] };
    case 'miss-not-open':
      return { lines: [SLINE.noneOut(lever, v.lamp)], caption: text[SLINE.noneOut(lever, v.lamp)] };
    case 'miss-not-fits':
      return { lines: [SLINE.bothFit(lever)], caption: both() };
  }
}

/** The finding card's caption. */
export const findingCaption = (b: Bench) =>
  `In lamp 1, the ${leverName(b.pair, b.finding)} lever sets the light (record 3). In every lamp?`;
