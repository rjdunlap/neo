// Observatory Files levels 1–9 (docs/definitions/observatory-files.md, levels 8–9 in observatory-files-seeded-cluster-dust.md): an invented sky chart turns about a still star
// behind a fixed horizon (levels 1–3, and the seeded files of levels 6 and 7), an invented star cluster's age dial sets how each mass of star looks (level 4),
// or an invented dust cloud sets how much dust light must cross in eye and infrared views (level 5); levels 8 and 9 seed
// new cluster and dust-cloud files.
// Set the model until it agrees with every record; keep two settings while both fit, and ask the question that decides
// between them. Everything here is invented: no real star, pattern, cluster, cloud, age, date or place.
import { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * School plays the worked case only (its top, about 11–12); grown-ups also get the open, season, cluster and two-view
 * files, level 6's new file each round, level 7's new worked case, and new cluster (8) and two-view (9) files. Level 7
 * plays like level 1, so it comes second.
 */
export const LEVELS: BandLevels = {
  school: { min: 1, max: 1 },
  grownup: { min: 1, max: 9, order: [1, 7, 2, 3, 4, 5, 6, 8, 9] },
};

/** The three invented patterns: the Zigzag, the Ring and the Ladder. */
export const PATTERNS = ['zigzag', 'ring', 'ladder'] as const;
export type Pattern = (typeof PATTERNS)[number];
/** Where each pattern sits on the chart at setting 0, in degrees counterclockwise from straight up. */
export const START: Record<Pattern, number> = { zigzag: 0, ring: 135, ladder: 225 };
/** The dial's settings, each a later-in-the-night step of 45°. */
export const SETTINGS = 8;

export type Viewpoint = 'dock' | 'hilltop';
export const VIEWPOINTS: readonly Viewpoint[] = ['dock', 'hilltop'];
/** One setting of the model: the dial's notch, where the watcher stands, and (for a cloud case) whether stars sit inside. */
export interface Setting {
  h: number;
  view: Viewpoint;
  inside?: boolean;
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
export const isStarFact = (f: Fact | StarFact | CloudFact): f is StarFact => 'mass' in f;

// The two-view file (level 5) --------------------------------------------------------------------------------------

/** What eyes see vs infrared; switching view never changes a cloud setting, only what the window draws. */
export type Light = 'visible' | 'infrared';
/** Three fixed background stars behind the cloud, plus the optional young stars inside its heart. */
export const CLOUD_STARS = ['bright', 'middle', 'faint', 'inside'] as const;
export type CloudStar = (typeof CLOUD_STARS)[number];
/** The dust notch from which each star is hidden in visible light (infrared sees through every notch). */
export const GONE: Record<CloudStar, number> = { bright: 6, middle: 4, faint: 2, inside: 2 };
/** Whether a star shows in a given view at a cloud setting. */
export function cloudShows(light: Light, star: CloudStar, s: Setting): boolean {
  if (star === 'inside' && !s.inside) return false;
  if (light === 'infrared') return true;
  return s.h < GONE[star];
}
/** One photo of one star (or the cloud's heart), with eyes or in infrared. */
export interface CloudFact {
  light: Light;
  star: CloudStar;
  show: boolean;
}
export const isCloudFact = (f: Fact | StarFact | CloudFact): f is CloudFact => 'light' in f;

export type Drawing = readonly (Fact | StarFact | CloudFact)[];

export function factHolds(f: Fact | StarFact | CloudFact, s: Setting): boolean {
  if (isStarFact(f)) return lookOf(f.mass, s.h) === f.look;
  if (isCloudFact(f)) return cloudShows(f.light, f.star, s) === f.show;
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
/** All sixteen cloud settings (eight dust notches, inside or empty), dial-major. */
export const ALL_CLOUD_SETTINGS: readonly Setting[] = Array.from({ length: SETTINGS }, (_, h) =>
  [true, false].map((inside) => ({ h, view: 'dock' as const, inside })),
).flat();
/** Whether two settings match: cluster compares age alone; cloud compares dust notch and inside flag (view is ignored). */
export const sameSetting = (a: Setting, b: Setting, kind: CaseKind = 'chart') => {
  if (a.h !== b.h) return false;
  if (kind === 'cluster') return true;
  if (kind === 'cloud') return !!a.inside === !!b.inside;
  return a.view === b.view;
};

/** A question she may ask in the open case: whether a fact held. Its answer becomes a record from the true setting. */
export interface Question {
  /** What it asks about. A cluster question's look is only its answer at the first survivor; it names the mass. */
  ask: Fact | StarFact | CloudFact;
}

/** Chart turns sky + viewpoint; cluster sets age on a non-wrapping dial; cloud sets dust + inside with two views. */
export type CaseKind = 'chart' | 'cluster' | 'cloud';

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

/**
 * Level 5, The two-view file: an invented dust cloud and three background stars, M (4, inside), N (4, empty) and
 * O (2, inside). The bright star showing leaves all three; the middle star hidden rules out O. M and N both fit in
 * visible light, so Can't tell; only the infrared look at the cloud's heart tells them apart, and it decides M.
 */
const TWO_VIEW: Case = {
  level: 5,
  kind: 'cloud',
  letters: ['M', 'N', 'O'],
  candidates: [
    { h: 4, view: 'dock', inside: true },
    { h: 4, view: 'dock', inside: false },
    { h: 2, view: 'dock', inside: true },
  ],
  records: [
    [{ light: 'visible', star: 'bright', show: true }],
    [{ light: 'visible', star: 'middle', show: false }],
  ],
  openAtStart: 2,
  questions: [
    { ask: { light: 'visible', star: 'inside', show: true } },
    { ask: { light: 'infrared', star: 'inside', show: true } },
    { ask: { light: 'infrared', star: 'faint', show: true } },
  ],
  answer: 0,
};

/** The authored files, by level. Levels 6–9 are seeded instead (`seededCase`, `seededWorkedCase`, `seededClusterCase`, `seededCloudCase`). */
export const CASES: Record<number, Case> = { 1: WORKED, 2: OPEN, 3: SEASON, 4: CLUSTER, 5: TWO_VIEW };
const SEEDED: Record<number, (rng: Rng) => Case> = {
  6: (rng) => seededCase(rng),
  7: (rng) => seededWorkedCase(rng),
  8: (rng) => seededClusterCase(rng),
  9: (rng) => seededCloudCase(rng),
};
/** The level's case: an authored file, or at levels 6–9 a file seeded from `rng` (the authored levels ignore it). */
export const caseFor = (level: number, rng: Rng = new Rng(0)): Case => {
  const l = Math.min(9, Math.max(1, level));
  return SEEDED[l]?.(rng) ?? CASES[l];
};
/** The ages a cluster case's dial runs over (it does not wrap). */
export const AGES = SETTINGS;

const DESCRIPTIONS: Record<number, string> = {
  1: 'The worked case: turn an invented sky and switch between the dock and the hilltop until one of three settings fits two watchers’ drawings',
  2: 'The open case: two settings fit both drawings, so say you can’t tell yet, then pick the question that decides it',
  3: 'The season file: the same hour on different season steps; say you can’t tell while two fit, then find the one question of three that tells them apart',
  4: 'The cluster file: set an invented cluster’s age until the model matches two snapshots; say you can’t tell while two ages fit, then look closer at the star that tells them apart',
  5: 'The two-view file: set an invented dust cloud until the model matches two photos; say you can’t tell while two settings fit, then choose the view that can see inside the cloud',
  6: 'The new file: a fresh invented case each round; say you can’t tell while two settings fit, then find the one question of three that tells them apart',
  7: 'The new worked case: a fresh invented case each round; one drawing lies face down until you say you can’t tell, then claim the one setting that fits both',
  8: 'The new cluster file: a fresh invented cluster each round; say you can’t tell while two ages fit, then look closer at the star that tells them apart',
  9: 'The new two-view file: a fresh invented dust cloud each round; say you can’t tell while two settings fit, then choose the look that tells them apart',
};
/** Fixed text: it never builds a case, so levels 6–9 draw no seeded file. */
export const describeLevel = (level: number) => DESCRIPTIONS[Math.min(9, Math.max(1, level))];

/** The answer a question gets from the case's true setting, drawn as a new record. */
export function answerFor(c: Case, q: Question): Drawing {
  const truth = c.candidates[c.answer];
  if (isStarFact(q.ask)) return [{ mass: q.ask.mass, look: lookOf(q.ask.mass, truth.h) }];
  if (isCloudFact(q.ask))
    return [{ light: q.ask.light, star: q.ask.star, show: cloudShows(q.ask.light, q.ask.star, truth) }];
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

  /** Levels 6–9 seed their file from `rng`; the authored levels ignore it. */
  constructor(level: number, rng?: Rng) {
    this.c = caseFor(level, rng);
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

  /** Ask a next question (levels 2–6, 8 and 9). An unhelpful one is answered and free; a helpful one adds its answer as a record. */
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

// The new file (level 6): seeded sky-chart files --------------------------------------------------------------------

/** A drawing at level 6: one plain fact, a pattern showed or it did not. */
const PLAIN: readonly Fact[] = PATTERNS.flatMap((p) => [
  { p, show: true },
  { p, show: false },
]);
/** The twelve facts a record card can draw, each a question: showed, did not show, straight above, behind the tree. */
export const CARD_QUESTIONS: readonly Fact[] = PATTERNS.flatMap((p) => [
  { p, show: true },
  { p, show: false },
  { p, show: true, at: 0 },
  { p, show: false, cover: 'tree' as const },
]);
/** The card draws a hill cover as a plain cross, so an answer is read that way when testing that it decides. */
export const asDrawn = (f: Fact): Fact => (f.cover === 'hill' ? { p: f.p, show: false } : f);
const holdsAt = (truth: Setting, q: Fact): Fact => {
  if (factHolds(q, truth)) return q;
  const cover = coverOf(q.p, truth);
  return cover === null ? { p: q.p, show: true } : { p: q.p, show: false, cover };
};
/** Whether a fact is still open among some settings: its answer differs between at least two of them. */
export const unsettled = (q: Fact, among: readonly Setting[]) =>
  new Set(among.map((s) => factHolds(q, s))).size > 1;

/** One seeded sky-chart file: the truth, the decoy and the outlier, two open drawings and its questions. */
export interface SeededFile {
  truth: Setting;
  decoy: Setting;
  outlier: Setting;
  drawings: readonly [Fact, Fact];
  /** The one question that tells the truth from the decoy and, answered, leaves the truth alone of all sixteen. */
  helpful: Fact;
  /** Unhelpful straight-above questions (each about a pattern other than the helpful one's). */
  above: readonly Fact[];
  /** Every other unhelpful question still worth asking. */
  other: readonly Fact[];
}

const sameCandidates = (a: readonly Setting[], b: readonly Setting[]) =>
  a.length === b.length && a.every((s) => b.some((t) => sameSetting(s, t)));

/**
 * Enumerate every file that meets the definition's six rules, truth, decoy and outlier dial-first (as ALL_SETTINGS),
 * then drawing 1, then drawing 2, so a seed always names the same file.
 */
function buildBank(): SeededFile[] {
  const bank: SeededFile[] = [];
  const authored = [1, 2, 3].map((l) => CASES[l].candidates);
  for (const truth of ALL_SETTINGS)
    for (const decoy of ALL_SETTINGS)
      for (const outlier of ALL_SETTINGS) {
        if (truth === decoy || truth === outlier || decoy === outlier) continue;
        const three = [truth, decoy, outlier];
        // Rule 6: never an authored candidate set.
        if (authored.some((a) => sameCandidates(three, a))) continue;
        for (const d1 of PLAIN)
          for (const d2 of PLAIN) {
            // Rule 1: all three fit drawing 1; drawing 2 keeps the truth and decoy, rules out the outlier, and cuts.
            if (!three.every((s) => fits([d1], s))) continue;
            if (!fits([d2], truth) || !fits([d2], decoy) || fits([d2], outlier)) continue;
            const after1 = ALL_SETTINGS.filter((s) => fits([d1], s));
            const after2 = after1.filter((s) => fits([d2], s));
            if (after2.length >= after1.length) continue;
            // Rule 4: every question offered is still open among the sixteen settings that fit both drawings.
            const worth = CARD_QUESTIONS.filter((q) => unsettled(q, after2));
            const unhelpful = worth.filter((q) => !unsettled(q, [truth, decoy]));
            if (unhelpful.length < 2) continue;
            // Rule 3: exactly one question tells truth and decoy apart and, answered as drawn, leaves one of sixteen.
            const deciding = worth.filter(
              (q) =>
                unsettled(q, [truth, decoy]) &&
                ALL_SETTINGS.filter((s) => fits([d1, d2, asDrawn(holdsAt(truth, q))], s)).length === 1,
            );
            if (deciding.length !== 1) continue;
            const helpful = deciding[0];
            // Rule 5: a second, unhelpful straight-above question, so the arrow alone is never the clue.
            const above = unhelpful.filter((q) => q.at === 0 && q.p !== helpful.p);
            if (!above.length) continue;
            const other = unhelpful.filter((q) => !above.includes(q));
            bank.push({ truth, decoy, outlier, drawings: [d1, d2], helpful, above, other });
          }
      }
  return bank;
}
let bank: SeededFile[] | undefined;
/** The level 6 bank (374 files), built once on first use. */
export const seededBank = (): readonly SeededFile[] => (bank ??= buildBank());

/** The letters level 6 deals T, D and X across (no authored file uses them). */
export const SEEDED_LETTERS = ['P', 'Q', 'R'] as const;

/**
 * Level 6, The new file: one bank file picked by the seed, its helpful question, one unhelpful straight-above question
 * and one more unhelpful question, shuffled into the slots; truth, decoy and outlier shuffled across P, Q and R.
 */
export function seededCase(rng: Rng): Case {
  const f = rng.pick(seededBank());
  const up = rng.pick(f.above);
  const more = rng.pick([...f.above.filter((q) => q !== up), ...f.other]);
  const questions = rng.shuffle([f.helpful, up, more]).map((ask) => ({ ask }));
  const order = rng.shuffle([0, 1, 2]);
  const three = [f.truth, f.decoy, f.outlier];
  return {
    level: 6,
    kind: 'chart',
    letters: SEEDED_LETTERS,
    candidates: order.map((i) => three[i]),
    records: [[f.drawings[0]], [f.drawings[1]]],
    openAtStart: 2,
    questions,
    answer: order.indexOf(0),
  };
}

// The new worked case (level 7): seeded sky-chart files with a face-down drawing -------------------------------------

/** One seeded worked file: the truth, the decoy and the outlier, an open two-fact drawing and a face-down drawing. */
export interface SeededWorkedFile {
  truth: Setting;
  decoy: Setting;
  outlier: Setting;
  /** Drawing 1, open at the start: two plain facts about two different patterns. */
  open: readonly [Fact, Fact];
  /** Drawing 2, face down: one card fact, drawn exactly as stated. */
  down: Fact;
}

/** Drawing 1's fact pairs: two plain facts about two patterns, in PATTERNS order, showed before did not. */
const FACT_PAIRS: readonly (readonly [Fact, Fact])[] = PLAIN.flatMap((a, i) =>
  PLAIN.slice(i + 1)
    .filter((b) => b.p !== a.p)
    .map((b) => [a, b] as const),
);

/**
 * Enumerate every file that meets the definition's four rules, truth, decoy and outlier dial-first (as ALL_SETTINGS),
 * then drawing 1's fact pairs, then drawing 2 in CARD_QUESTIONS order, so a seed always names the same file.
 */
function buildWorkedBank(): SeededWorkedFile[] {
  const out: SeededWorkedFile[] = [];
  const authored = [1, 2, 3].map((l) => CASES[l].candidates);
  for (const truth of ALL_SETTINGS)
    for (const decoy of ALL_SETTINGS)
      for (const outlier of ALL_SETTINGS) {
        if (truth === decoy || truth === outlier || decoy === outlier) continue;
        // Rule 4: never an authored candidate set.
        if (authored.some((a) => sameCandidates([truth, decoy, outlier], a))) continue;
        for (const open of FACT_PAIRS) {
          // Rule 1: the opening narrows the three to the truth and the decoy.
          if (!fits(open, truth) || !fits(open, decoy) || fits(open, outlier)) continue;
          // Rule 2: at least three of the sixteen settings fit drawing 1, so Can't tell is right in the model.
          const after1 = ALL_SETTINGS.filter((s) => fits(open, s));
          if (after1.length < 3) continue;
          for (const down of CARD_QUESTIONS) {
            // Rule 3: drawing 2 holds at the truth, not at the decoy, and both drawings leave the truth alone.
            if (!factHolds(down, truth) || factHolds(down, decoy)) continue;
            if (after1.filter((s) => factHolds(down, s)).length !== 1) continue;
            out.push({ truth, decoy, outlier, open, down });
          }
        }
      }
  return out;
}
let workedBank: SeededWorkedFile[] | undefined;
/** The level 7 bank (955 files), built once on first use. */
export const seededWorkedBank = (): readonly SeededWorkedFile[] => (workedBank ??= buildWorkedBank());

/** The letters level 7 deals T, D and X across (no authored or level 6 file uses them). */
export const WORKED_LETTERS = ['U', 'V', 'W'] as const;

/** Level 7, The new worked case: one bank file picked by the seed; truth, decoy and outlier shuffled across U, V and W. */
export function seededWorkedCase(rng: Rng): Case {
  const f = rng.pick(seededWorkedBank());
  const order = rng.shuffle([0, 1, 2]);
  const three = [f.truth, f.decoy, f.outlier];
  return {
    level: 7,
    kind: 'chart',
    letters: WORKED_LETTERS,
    candidates: order.map((i) => three[i]),
    records: [[...f.open], [f.down]],
    openAtStart: 1,
    questions: [],
    answer: order.indexOf(0),
  };
}

// The new cluster file (level 8) and the new two-view file (level 9): seeded files under the state-unique rule ---------
// (docs/definitions/observatory-files-seeded-cluster-dust.md). Twin settings draw the same pictures (cluster ages 0/1
// and 4/5; dust notches 0/1, 2/3, 4/5, 6/7), so the helpful answer must leave one *observable* state, not one setting.

/** What the cluster window draws at an age: each mass's look, big to small. Ages 0/1 and 4/5 draw the same. */
export const clusterState = (h: number) => MASSES.map((m) => lookOf(m, h)).join('/');
/** What the dust-cloud window draws at a setting: the notch pair and whether stars sit inside. */
export const cloudState = (s: Setting) => `${s.h >> 1}/${s.inside ? 'in' : 'out'}`;

/** One seeded cluster file: truth, decoy and outlier ages, two opening snapshots and the one mass that tells T from D. */
export interface SeededClusterFile {
  truth: Setting;
  decoy: Setting;
  outlier: Setting;
  snapshots: readonly [StarFact, StarFact];
  helpful: Mass;
}

/** The seven snapshots that hold at some age (small stars never finish on the dial), in MASSES × look order. */
const SNAPSHOTS: readonly StarFact[] = MASSES.flatMap((mass) =>
  (['steady', 'swollen', 'finished'] as const).map((look) => ({ mass, look })),
).filter((f) => ALL_SETTINGS.some((s) => factHolds(f, s)));
/** The eight ages, one setting each (the view is fixed and ignored). */
const ALL_AGES: readonly Setting[] = Array.from({ length: AGES }, (_, h) => ({ h, view: 'dock' as const }));
const sameThree = (a: readonly Setting[], b: readonly Setting[], kind: CaseKind) =>
  a.every((s) => b.some((t) => sameSetting(s, t, kind)));

/** Every file that meets the definition's five cluster rules, T, D and X by age, then snapshot 1, then snapshot 2. */
function buildClusterBank(): SeededClusterFile[] {
  const out: SeededClusterFile[] = [];
  const states = (xs: readonly Setting[]) => new Set(xs.map((s) => clusterState(s.h))).size;
  for (const truth of ALL_AGES)
    for (const decoy of ALL_AGES)
      for (const outlier of ALL_AGES) {
        if (truth === decoy || truth === outlier || decoy === outlier) continue;
        // Rule 5: never level 4's authored ages.
        if (sameThree([truth, decoy, outlier], CLUSTER.candidates, 'cluster')) continue;
        // Rule 3 (first half): exactly one mass looks different at T and D.
        const differ = MASSES.filter((m) => lookOf(m, truth.h) !== lookOf(m, decoy.h));
        if (differ.length !== 1) continue;
        const helpful = differ[0];
        for (const d1 of SNAPSHOTS)
          for (const d2 of SNAPSHOTS) {
            // Rule 1: all three fit snapshot 1, which narrows; snapshot 2 keeps T and D, rules out X, and narrows.
            if (![truth, decoy, outlier].every((s) => factHolds(d1, s))) continue;
            if (!factHolds(d2, truth) || !factHolds(d2, decoy) || factHolds(d2, outlier)) continue;
            const after1 = ALL_AGES.filter((s) => factHolds(d1, s));
            const after2 = after1.filter((s) => factHolds(d2, s));
            if (after1.length >= ALL_AGES.length || after2.length >= after1.length) continue;
            // Rule 2: a true ambiguity, at least two observable states left.
            if (states(after2) < 2) continue;
            // Rule 3: the helpful mass's answer leaves one observable state.
            const look = lookOf(helpful, truth.h);
            if (states(after2.filter((s) => lookOf(helpful, s.h) === look)) !== 1) continue;
            out.push({ truth, decoy, outlier, snapshots: [d1, d2], helpful });
          }
      }
  return out;
}
let clusterBank: SeededClusterFile[] | undefined;
/** The level 8 bank (72 files), built once on first use. */
export const seededClusterBank = (): readonly SeededClusterFile[] => (clusterBank ??= buildClusterBank());

/** The letters level 8 deals T, D and X across (levels 1–6 and 9 never use them; level 7 shares U). */
export const CLUSTER_LETTERS = ['S', 'T', 'U'] as const;

/**
 * Level 8, The new cluster file: one bank file picked by the seed; all three masses offered as Look closer, in shuffled
 * slots, each carrying its look at the truth; truth, decoy and outlier shuffled across S, T and U.
 */
export function seededClusterCase(rng: Rng): Case {
  const f = rng.pick(seededClusterBank());
  const questions = rng
    .shuffle([...MASSES])
    .map((mass) => ({ ask: { mass, look: lookOf(mass, f.truth.h) } }));
  const order = rng.shuffle([0, 1, 2]);
  const three = [f.truth, f.decoy, f.outlier];
  return {
    level: 8,
    kind: 'cluster',
    letters: CLUSTER_LETTERS,
    candidates: order.map((i) => three[i]),
    records: [[f.snapshots[0]], [f.snapshots[1]]],
    openAtStart: 2,
    questions,
    answer: order.indexOf(0),
  };
}

/** One seeded two-view file: truth, decoy and outlier settings, two opening photos, the helpful look and the decoys. */
export interface SeededCloudFile {
  truth: Setting;
  decoy: Setting;
  outlier: Setting;
  photos: readonly [CloudFact, CloudFact];
  helpful: CloudFact;
  /** Unhelpful Look-again cards, eye and infrared, none repeating an opening photo's star and light. */
  visible: readonly CloudFact[];
  infrared: readonly CloudFact[];
}

const LIGHTS: readonly Light[] = ['visible', 'infrared'];
/** The ten opening photos that can rule something out: eight with eyes, and infrared at the cloud's heart. */
const PHOTOS: readonly CloudFact[] = [
  ...CLOUD_STARS.flatMap((star) => [true, false].map((show) => ({ light: 'visible' as const, star, show }))),
  ...[true, false].map((show) => ({ light: 'infrared' as const, star: 'inside' as const, show })),
];
/** The eight Look-again cards: each star, with eyes or in infrared. */
const LOOKS: readonly CloudFact[] = LIGHTS.flatMap((light) =>
  CLOUD_STARS.map((star) => ({ light, star, show: true })),
);

/** Every file that meets the definition's five two-view rules, T, D and X in ALL_CLOUD_SETTINGS order, then the photos. */
function buildCloudBank(): SeededCloudFile[] {
  const out: SeededCloudFile[] = [];
  const states = (xs: readonly Setting[]) => new Set(xs.map(cloudState)).size;
  const all = ALL_CLOUD_SETTINGS;
  for (const truth of all)
    for (const decoy of all)
      for (const outlier of all) {
        if (truth === decoy || truth === outlier || decoy === outlier) continue;
        // Rule 5: never level 5's authored settings.
        if (sameThree([truth, decoy, outlier], TWO_VIEW.candidates, 'cloud')) continue;
        for (const d1 of PHOTOS)
          for (const d2 of PHOTOS) {
            // Rule 1: the opening narrows, keeping T and D and ruling out X with photo 2.
            if (![truth, decoy, outlier].every((s) => factHolds(d1, s))) continue;
            if (!factHolds(d2, truth) || !factHolds(d2, decoy) || factHolds(d2, outlier)) continue;
            const after1 = all.filter((s) => factHolds(d1, s));
            const after2 = after1.filter((s) => factHolds(d2, s));
            if (after1.length >= all.length || after2.length >= after1.length) continue;
            // Rule 2: a true ambiguity, at least two observable states left.
            if (states(after2) < 2) continue;
            // Rule 3: of the cards not repeating a photo, exactly one tells T from D, and its answer leaves one state.
            const fresh = LOOKS.filter((q) =>
              [d1, d2].every((d) => d.light !== q.light || d.star !== q.star),
            );
            const deciding = fresh.filter((q) => factHolds(q, truth) !== factHolds(q, decoy));
            if (deciding.length !== 1) continue;
            const helpful = deciding[0];
            const answer = { ...helpful, show: cloudShows(helpful.light, helpful.star, truth) };
            if (states(after2.filter((s) => factHolds(answer, s))) !== 1) continue;
            // Rule 4: both lights among the unhelpful cards, so the light alone is never the clue.
            const rest = fresh.filter((q) => q !== helpful);
            const visible = rest.filter((q) => q.light === 'visible');
            const infrared = rest.filter((q) => q.light === 'infrared');
            if (!visible.length || !infrared.length) continue;
            out.push({ truth, decoy, outlier, photos: [d1, d2], helpful, visible, infrared });
          }
      }
  return out;
}
let cloudBank: SeededCloudFile[] | undefined;
/** The level 9 bank (1,011 files), built once on first use. */
export const seededCloudBank = (): readonly SeededCloudFile[] => (cloudBank ??= buildCloudBank());

/** The letters level 9 deals T, D and X across (no other level uses them). */
export const CLOUD_LETTERS = ['X', 'Y', 'Z'] as const;

/**
 * Level 9, The new two-view file: one bank file picked by the seed; its helpful look, one unhelpful eye look and one
 * unhelpful infrared look in shuffled slots; truth, decoy and outlier shuffled across X, Y and Z.
 */
export function seededCloudCase(rng: Rng): Case {
  const f = rng.pick(seededCloudBank());
  const eye = rng.pick(f.visible);
  const ir = rng.pick(f.infrared);
  const questions = rng.shuffle([f.helpful, eye, ir]).map((ask) => ({ ask }));
  const order = rng.shuffle([0, 1, 2]);
  const three = [f.truth, f.decoy, f.outlier];
  return {
    level: 9,
    kind: 'cloud',
    letters: CLOUD_LETTERS,
    candidates: order.map((i) => three[i]),
    records: [[f.photos[0]], [f.photos[1]]],
    openAtStart: 2,
    questions,
    answer: order.indexOf(0),
  };
}
