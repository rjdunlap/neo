// Observatory Files levels 1–4 (docs/definitions/observatory-files.md): an invented sky chart turns about a still star
// behind a fixed horizon (levels 1–3), or an invented star cluster's age dial sets how each mass of star looks (level 4).
// Set the model until it agrees with every record; keep two settings while both fit, and ask the question that decides
// between them. Everything here is invented: no real star, pattern, cluster, age, date or place.
import type { BandLevels } from '../../progress/difficulty';

/** School plays the worked case only (its top, about 11–12); grown-ups also get the open, season and cluster files. */
export const LEVELS: BandLevels = { school: { min: 1, max: 1 }, grownup: { min: 1, max: 4 } };

/** The three invented patterns: the Zigzag, the Ring and the Ladder. */
export const PATTERNS = ['zigzag', 'ring', 'ladder'] as const;
export type Pattern = (typeof PATTERNS)[number];
/** Where each pattern sits on the chart at setting 0, in degrees counterclockwise from straight up. */
export const START: Record<Pattern, number> = { zigzag: 0, ring: 135, ladder: 225 };
/** The dial's settings, each a later-in-the-night step of 45°. */
export const SETTINGS = 8;

export type Viewpoint = 'dock' | 'hilltop';
export const VIEWPOINTS: readonly Viewpoint[] = ['dock', 'hilltop'];
/** One setting of the model: the dial's notch and where the watcher stands. */
export interface Setting {
  h: number;
  view: Viewpoint;
}

/** Why a pattern does not show: the tree on the dock's left, or the hill. */
export type Cover = 'tree' | 'hill';
/** What each viewpoint hides, by angle. The dock's tree hides 90° and its hill 135–225°; the hilltop's hill only 180°. */
export const MASKS: Record<Viewpoint, Partial<Record<number, Cover>>> = {
  dock: { 90: 'tree', 135: 'hill', 180: 'hill', 225: 'hill' },
  hilltop: { 180: 'hill' },
};

/** Where a pattern sits at a setting: 0 high, 45 up-left, 90 left … 315 up-right. */
export const angleOf = (p: Pattern, h: number) => (((START[p] + 45 * h) % 360) + 360) % 360;
/** What covers a pattern at a setting, or null when it shows. */
export const coverOf = (p: Pattern, s: Setting): Cover | null => MASKS[s.view][angleOf(p, s.h)] ?? null;
export const shows = (p: Pattern, s: Setting) => coverOf(p, s) === null;

/**
 * One thing a watcher drew. `show` says whether the pattern showed; `at` that it showed at that angle; `cover` that it
 * was hidden by that. A record says only these facts: no other positions, and never where the watcher stood.
 */
export interface Fact {
  p: Pattern;
  show: boolean;
  at?: number;
  cover?: Cover;
}

// The cluster file (level 4) ---------------------------------------------------------------------------------------

/** The cluster's three invented masses, big to small. Every star of one mass looks the same at a given age. */
export const MASSES = ['big', 'middle', 'small'] as const;
export type Mass = (typeof MASSES)[number];
/** Steady (shining evenly, each mass's longest stage), swollen (puffed up into a giant), finished (done shining as before). */
export type Look = 'steady' | 'swollen' | 'finished';
/**
 * The invented, ordered stage table: the age notch each mass swells at and finishes at. Bigger masses swell and finish
 * strictly sooner; the small stars finish past the dial. Only orders are claimed, never durations.
 */
export const STAGES: Record<Mass, { swells: number; finishes: number }> = {
  big: { swells: 2, finishes: 3 },
  middle: { swells: 4, finishes: 6 },
  small: { swells: 7, finishes: 8 },
};
export const lookOf = (m: Mass, h: number): Look =>
  h >= STAGES[m].finishes ? 'finished' : h >= STAGES[m].swells ? 'swollen' : 'steady';
/** One snapshot of the cluster: how the stars of one mass looked. */
export interface StarFact {
  mass: Mass;
  look: Look;
}
export const isStarFact = (f: Fact | StarFact): f is StarFact => 'mass' in f;

export type Drawing = readonly (Fact | StarFact)[];

export function factHolds(f: Fact | StarFact, s: Setting): boolean {
  if (isStarFact(f)) return lookOf(f.mass, s.h) === f.look;
  const c = coverOf(f.p, s);
  if (f.show !== (c === null)) return false;
  if (f.at !== undefined && angleOf(f.p, s.h) !== f.at) return false;
  if (f.cover !== undefined && c !== f.cover) return false;
  return true;
}
export const fits = (r: Drawing, s: Setting) => r.every((f) => factHolds(f, s));

/** All sixteen settings, dial-major. */
export const ALL_SETTINGS: readonly Setting[] = Array.from({ length: SETTINGS }, (_, h) =>
  VIEWPOINTS.map((view) => ({ h, view })),
).flat();
/** Whether two settings match: a cluster case's settings are ages alone, its `view` fixed and ignored. */
export const sameSetting = (a: Setting, b: Setting, kind: CaseKind = 'chart') =>
  a.h === b.h && (kind === 'cluster' || a.view === b.view);

/** A question she may ask in the open case: whether a fact held. Its answer becomes a record from the true setting. */
export interface Question {
  /** What it asks about. A cluster question's look is only its answer at the first survivor; it names the mass. */
  ask: Fact | StarFact;
}

/** A chart case turns the sky and switches viewpoint; a cluster case sets an age on a dial that does not wrap. */
export type CaseKind = 'chart' | 'cluster';

export interface Case {
  level: number;
  kind: CaseKind;
  /** Lettered candidates on the dial. */
  letters: readonly string[];
  candidates: readonly Setting[];
  /** The records, in order. */
  records: readonly Drawing[];
  /** How many records lie open at the start; the rest open on Can't tell (or two misses). */
  openAtStart: number;
  /** The next questions offered once Can't tell is right with every record open (level 2). */
  questions: readonly Question[];
  /** The candidate the case's watchers saw. */
  answer: number;
}

/** Level 1, The worked case: record 1 leaves A and B; record 2 (the Ladder straight above) decides A. */
const WORKED: Case = {
  level: 1,
  kind: 'chart',
  letters: ['A', 'B', 'C'],
  candidates: [
    { h: 3, view: 'dock' },
    { h: 4, view: 'dock' },
    { h: 5, view: 'hilltop' },
  ],
  records: [
    [
      { p: 'ring', show: true },
      { p: 'ladder', show: true },
      { p: 'zigzag', show: false },
    ],
    [{ p: 'ladder', show: true, at: 0 }],
  ],
  openAtStart: 1,
  questions: [],
  answer: 0,
};

/** Level 2, The open case: both records leave D and E, so Can't tell; then a helpful question decides E. */
const OPEN: Case = {
  level: 2,
  kind: 'chart',
  letters: ['D', 'E', 'F'],
  candidates: [
    { h: 1, view: 'dock' },
    { h: 7, view: 'dock' },
    { h: 2, view: 'hilltop' },
  ],
  records: [[{ p: 'zigzag', show: true }], [{ p: 'ring', show: false }]],
  openAtStart: 2,
  questions: [
    { ask: { p: 'ladder', show: true } },
    { ask: { p: 'ring', show: false, cover: 'tree' } },
    { ask: { p: 'zigzag', show: true } },
  ],
  answer: 1,
};

/**
 * Level 3, The season file: the same watch-hour on different season steps (each still a 45° turn of the chart). Both
 * records leave G and H, so Can't tell; of three questions only the Zigzag one tells them apart, and it decides G.
 * I shares G's season but stands on the hilltop, where no tree hides the Ladder.
 */
const SEASON: Case = {
  level: 3,
  kind: 'chart',
  letters: ['G', 'H', 'I'],
  candidates: [
    { h: 5, view: 'dock' },
    { h: 7, view: 'hilltop' },
    { h: 5, view: 'hilltop' },
  ],
  records: [[{ p: 'ring', show: true }], [{ p: 'ladder', show: false }]],
  openAtStart: 2,
  questions: [
    { ask: { p: 'ring', show: true } },
    { ask: { p: 'zigzag', show: true } },
    { ask: { p: 'ladder', show: true } },
  ],
  answer: 0,
};

/**
 * Level 4, The cluster file: an invented cluster's age, J (2), K (3) or L (4). The small stars steady leaves all three;
 * the big stars finished rules out J. K and L both fit, so Can't tell; of three Look-closer choices only the middle star
 * tells them apart, and it decides K. The view is fixed and ignored.
 */
const CLUSTER: Case = {
  level: 4,
  kind: 'cluster',
  letters: ['J', 'K', 'L'],
  candidates: [
    { h: 2, view: 'dock' },
    { h: 3, view: 'dock' },
    { h: 4, view: 'dock' },
  ],
  records: [[{ mass: 'small', look: 'steady' }], [{ mass: 'big', look: 'finished' }]],
  openAtStart: 2,
  questions: [
    { ask: { mass: 'big', look: 'finished' } },
    { ask: { mass: 'middle', look: 'steady' } },
    { ask: { mass: 'small', look: 'steady' } },
  ],
  answer: 1,
};

export const CASES: Record<number, Case> = { 1: WORKED, 2: OPEN, 3: SEASON, 4: CLUSTER };
export const caseFor = (level: number): Case => CASES[Math.min(4, Math.max(1, level))];
/** The ages a cluster case's dial runs over (it does not wrap). */
export const AGES = SETTINGS;

const DESCRIPTIONS: Record<number, string> = {
  1: 'The worked case: turn an invented sky and switch between the dock and the hilltop until one of three settings fits two watchers’ drawings',
  2: 'The open case: two settings fit both drawings, so say you can’t tell yet, then pick the question that decides it',
  3: 'The season file: the same hour on different season steps; say you can’t tell while two fit, then find the one question of three that tells them apart',
  4: 'The cluster file: set an invented cluster’s age until the model matches two snapshots; say you can’t tell while two ages fit, then look closer at the star that tells them apart',
};
export const describeLevel = (level: number) => DESCRIPTIONS[caseFor(level).level];

/** The answer a question gets from the case's true setting, drawn as a new record. */
export function answerFor(c: Case, q: Question): Drawing {
  const truth = c.candidates[c.answer];
  if (isStarFact(q.ask)) return [{ mass: q.ask.mass, look: lookOf(q.ask.mass, truth.h) }];
  const yes = factHolds(q.ask, truth);
  if (yes) return [q.ask];
  // A "no": the pattern's real state at the true setting.
  const cover = coverOf(q.ask.p, truth);
  return [cover === null ? { p: q.ask.p, show: true } : { p: q.ask.p, show: false, cover }];
}

/** Whether a question's answer would differ between two candidates that both still fit. */
export const helps = (q: Question, fitting: readonly Setting[]) =>
  new Set(fitting.map((s) => factHolds(q.ask, s))).size > 1;

export type Stage = 'claim' | 'ask' | 'done';
/** The next helpful thing to do: say Can't tell, ask a helpful question, or claim the one that fits. */
export type HintAction = { kind: 'cant' } | { kind: 'ask'; q: number } | { kind: 'claim'; i: number };

export type ClaimOut =
  | { kind: 'ignore' }
  /** It fits every open record, but so does another: free. */
  | { kind: 'might' }
  /** Ruled out by an open record (index into `open`): one miss. */
  | { kind: 'wrong'; record: number; opened: boolean }
  | { kind: 'right' };
export type CantOut =
  | { kind: 'ignore' }
  /** Right: the next record opens (level 1) or the questions appear (level 2). */
  | { kind: 'right'; opened: boolean }
  /** Only one fits now: one miss. */
  | { kind: 'wrong'; opened: boolean };
/**
 * An unhelpful question is still answered: `yes` says whether its fact held (the same for every survivor); for a
 * cluster question, `look` is the look the survivors share.
 */
export type AskOut =
  { kind: 'ignore' } | { kind: 'useless'; yes: boolean; look?: Look } | { kind: 'decides'; record: Drawing };

/**
 * One case. Trying settings is free and lives in the scene; this counts claims. Two misses on one step glow its target;
 * that glow, or Show a hint, counts one hint, at most one per case. At level 1 the second miss while record 2 is face
 * down opens it, as Can't tell would.
 */
export class CaseRound {
  readonly c: Case;
  /** How many of the case's own records lie open. */
  revealed: number;
  /** Answers to the questions asked, drawn as records after the case's own. */
  readonly answers: Drawing[] = [];
  stage: Stage = 'claim';
  misses = 0;
  hints = 0;
  /** Misses on the current step. */
  stepMisses = 0;
  /** The target glows (after two misses on a step, or a hint asked for). */
  glowing = false;

  constructor(level: number) {
    this.c = caseFor(level);
    this.revealed = this.c.openAtStart;
  }

  get finished() {
    return this.stage === 'done';
  }
  /** The records lying open, in order. */
  get open(): Drawing[] {
    return [...this.c.records.slice(0, this.revealed), ...this.answers];
  }

  /** Whether a candidate fits every open record. */
  fitsAll = (i: number) => this.open.every((r) => fits(r, this.c.candidates[i]));
  /** The candidates that fit every open record. */
  survivors = () => this.c.candidates.map((_, i) => i).filter(this.fitsAll);
  /** The first open record that rules a candidate out, or -1. */
  firstAgainst = (i: number) => this.open.findIndex((r) => !fits(r, this.c.candidates[i]));

  private hintOnce() {
    this.glowing = true;
    if (this.hints === 0) this.hints = 1;
  }

  /** One miss; true when it is the step's second (the glow comes, even after Show a hint already lit it). */
  private miss(): boolean {
    this.misses++;
    this.stepMisses++;
    if (this.stepMisses !== 2) return false;
    this.hintOnce();
    return true;
  }

  /** Open the next face-down record (level 1). */
  private openNext(): boolean {
    if (this.revealed >= this.c.records.length) return false;
    this.revealed++;
    return true;
  }

  /** A new step: the glow has done its work and the step's misses start over. The case's counts stay. */
  private stepOn() {
    this.glowing = false;
    this.stepMisses = 0;
  }

  claim(i: number): ClaimOut {
    if (this.stage !== 'claim' || i < 0 || i >= this.c.candidates.length) return { kind: 'ignore' };
    const against = this.firstAgainst(i);
    if (against >= 0) {
      const due = this.miss();
      // Level 1: two misses while the deciding record is face down open it, as Can't tell would.
      const opened = due && this.survivors().length > 1 && this.openNext();
      if (opened) this.stepOn();
      return { kind: 'wrong', record: against, opened };
    }
    if (this.survivors().length > 1) return { kind: 'might' };
    this.stage = 'done';
    this.glowing = false;
    return { kind: 'right' };
  }

  cantTell(): CantOut {
    if (this.stage !== 'claim') return { kind: 'ignore' };
    if (this.survivors().length > 1) {
      const opened = this.openNext();
      if (!opened) this.stage = 'ask';
      this.stepOn();
      return { kind: 'right', opened };
    }
    this.miss();
    return { kind: 'wrong', opened: false };
  }

  /** Ask a next question (levels 2–4). An unhelpful one is answered and free; a helpful one adds its answer as a record. */
  ask(q: number): AskOut {
    if (this.stage !== 'ask' || q < 0 || q >= this.c.questions.length) return { kind: 'ignore' };
    const question = this.c.questions[q];
    const fitting = this.survivors().map((i) => this.c.candidates[i]);
    if (!helps(question, fitting)) {
      const truth = this.c.candidates[this.c.answer];
      const look = isStarFact(question.ask) ? lookOf(question.ask.mass, truth.h) : undefined;
      return { kind: 'useless', yes: factHolds(question.ask, truth), look };
    }
    const record = answerFor(this.c, question);
    this.answers.push(record);
    this.stage = 'claim';
    this.stepOn();
    return { kind: 'decides', record };
  }

  /** Show a hint: the target glows; it counts once per case. */
  askHint(): boolean {
    if (this.finished) return false;
    const first = this.hints === 0;
    this.hintOnce();
    return first;
  }

  /** Start again: the case's own opening records, no answers, no glow. Misses and the hint already counted stay. */
  restart() {
    this.revealed = this.c.openAtStart;
    this.answers.length = 0;
    this.stage = 'claim';
    this.stepOn();
  }

  hintAction(): HintAction | null {
    if (this.stage === 'done') return null;
    if (this.stage === 'ask') {
      const fitting = this.survivors().map((i) => this.c.candidates[i]);
      const q = this.c.questions.findIndex((x) => helps(x, fitting));
      return q >= 0 ? { kind: 'ask', q } : null;
    }
    const s = this.survivors();
    return s.length > 1 ? { kind: 'cant' } : { kind: 'claim', i: s[0] };
  }
}
