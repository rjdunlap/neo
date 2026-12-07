import type { View } from '../../engine/view';
import { travels, unitFor, type Carrier, type Pt, type Unit } from './logic';
import type { Board } from './plan';

/**
 * Seed Travelers level 7, *What would tell us?* (docs/definitions/seed-travelers-7.md): last night a mystery seed went along
 * one of level 6's two-helper paths. She runs night tests (both helpers, only one, only the other, none) and marks what still
 * fits: one helper, the other, or *Both still possible*. Only a test with one helper tells them apart; every test is free.
 */

export type TestCard = 'together' | 'onlyA' | 'onlyB' | 'none';
export const TEST_CARDS: readonly TestCard[] = ['together', 'onlyA', 'onlyB', 'none'];
/** The three claim cards: one helper, the other, or both still possible. */
export type Mark = Carrier | 'both';
export type Result = 'got' | 'stayed';

/** A case path: from the hill to a stop on one of level 6's boards, with its two helpers in wind, critter, stream order. */
export interface WhyPath {
  board: Board;
  to: 'stump' | 'bank';
  pair: readonly [Carrier, Carrier];
}

export const WHY_PATHS: readonly WhyPath[] = [
  { board: 'A', to: 'stump', pair: ['breeze', 'fur'] },
  { board: 'A', to: 'bank', pair: ['fur', 'stream'] },
  { board: 'B', to: 'bank', pair: ['breeze', 'stream'] },
];

/** A case: a path and the seed that really went (carried by exactly one of the path's helpers). */
export interface WhyCase {
  path: WhyPath;
  truth: Unit;
}

/** The six authored cases: each path with each of its helpers' seeds. */
export const WHY_CASES: readonly WhyCase[] = WHY_PATHS.flatMap((path) =>
  path.pair.map((h) => ({ path, truth: unitFor(h) })),
);

/** The helpers a test card sends along the path. */
export function helpersOn(pair: readonly [Carrier, Carrier], card: TestCard): Carrier[] {
  return card === 'together' ? [...pair] : card === 'onlyA' ? [pair[0]] : card === 'onlyB' ? [pair[1]] : [];
}

/** Where a seed ends up in a test: at the stop when some helper sent along carries it, else still on the hill. */
export const resultFor = (seed: Unit, pair: readonly [Carrier, Carrier], card: TestCard): Result =>
  helpersOn(pair, card).some((h) => travels(seed, h)) ? 'got' : 'stayed';

export const resultOf = (c: WhyCase, card: TestCard): Result => resultFor(c.truth, c.path.pair, card);

/** Whether a test can tell the two explanations apart (they predict different results). */
export const decides = (pair: readonly [Carrier, Carrier], card: TestCard): boolean =>
  resultFor(unitFor(pair[0]), pair, card) !== resultFor(unitFor(pair[1]), pair, card);

export type WhyTarget = { mark: Mark } | { test: TestCard };

export type RunOutcome =
  | { kind: 'none' }
  | { kind: 'first' }
  | { kind: 'ran'; card: TestCard; result: Result; fresh: boolean; decided: boolean };

export type MarkOutcome =
  | { kind: 'none' }
  /** *Both* while only last night is known: moves on to the tests. */
  | { kind: 'right' }
  /** A helper while both still fit: free. */
  | { kind: 'might' }
  /** *Both* while both still fit after a test: free; `last` is the latest test run, if any. */
  | { kind: 'still'; last: TestCard | null }
  /** The helper that fits, after a deciding test. */
  | { kind: 'finish'; by: TestCard }
  /** The ruled-out helper or *Both* after a deciding test: one miss. */
  | { kind: 'miss'; by: TestCard; mark: Mark };

export class WhyState {
  step: 'first' | 'test' | 'done' = 'first';
  /** The tests run since the last restart, each card once, in the order first run. */
  readonly record: TestCard[] = [];
  /** The latest test run (a repeat included). */
  last: TestCard | null = null;
  misses = 0;
  hints = 0;
  /** At most one hint counts per round (the two-miss glow included). */
  hintCounted = false;
  /** `hintAction`'s target glows. */
  glow = false;
  /** Tests in a row that ruled nothing out, while both still fit (two start the free glow). */
  dryTests = 0;

  constructor(
    readonly whyCase: WhyCase,
    readonly tests: readonly TestCard[] = TEST_CARDS,
  ) {}

  get pair() {
    return this.whyCase.path.pair;
  }

  /** The explanations whose predictions match last night (always) and every recorded test. Never empty. */
  stillFits(): Carrier[] {
    return this.pair.filter((h) =>
      this.record.every((card) => resultFor(unitFor(h), this.pair, card) === resultOf(this.whyCase, card)),
    );
  }

  /** The first test in the record that tells the two apart, if any. */
  deciding(): TestCard | null {
    return this.record.find((c) => decides(this.pair, c)) ?? null;
  }

  /** Run a test (only after *Both* has been marked once). Never a miss. */
  runTest(card: TestCard): RunOutcome {
    if (this.step === 'first') return { kind: 'first' };
    if (this.step === 'done') return { kind: 'none' };
    const before = this.stillFits().length;
    const fresh = !this.record.includes(card);
    if (fresh) this.record.push(card);
    this.last = card;
    const decided = before === 2 && this.stillFits().length === 1;
    if (decided) {
      this.dryTests = 0;
      this.glow = false;
    } else if (before === 2 && ++this.dryTests >= 2) this.glow = true;
    return { kind: 'ran', card, result: resultOf(this.whyCase, card), fresh, decided };
  }

  mark(m: Mark): MarkOutcome {
    if (this.step === 'done') return { kind: 'none' };
    if (this.step === 'first') {
      if (m !== 'both') return { kind: 'might' };
      this.step = 'test';
      this.glow = false;
      return { kind: 'right' };
    }
    const fits = this.stillFits();
    if (fits.length === 2) return m === 'both' ? { kind: 'still', last: this.last } : { kind: 'might' };
    const by = this.deciding()!;
    if (m === fits[0]) {
      this.step = 'done';
      this.glow = false;
      return { kind: 'finish', by };
    }
    this.misses++;
    if (this.misses >= 2 && !this.glow) {
      this.glow = true;
      this.countHint();
    }
    return { kind: 'miss', by, mark: m };
  }

  private countHint() {
    if (this.hintCounted) return;
    this.hintCounted = true;
    this.hints++;
  }

  /** The next useful tap: *Both* first; then a test with one helper; then the helper that fits. */
  hintAction(): WhyTarget | null {
    if (this.step === 'done') return null;
    if (this.step === 'first') return { mark: 'both' };
    const fits = this.stillFits();
    if (fits.length === 1) return { mark: fits[0] };
    return { test: this.tests.find((c) => c === 'onlyA' || c === 'onlyB')! };
  }

  /** Show a hint: glow `hintAction`'s target; counts one hint at most once a round, and nothing while a glow is up. */
  askHint(): WhyTarget | null {
    const t = this.hintAction();
    if (!t) return null;
    if (!this.glow) this.countHint();
    this.glow = true;
    return t;
  }

  /** Back to last night only; misses and hints already counted stay. */
  restart() {
    this.step = 'first';
    this.record.length = 0;
    this.last = null;
    this.glow = false;
    this.dryTests = 0;
  }
}

// ----- layout -----

export const CLAIM = 150;
export const TEST_H = 130;

export interface WhyLayout {
  upright: boolean;
  hill: Pt;
  stop: Pt;
  /** The diorama's top and bottom (not touchable). */
  top: number;
  bottom: number;
  /** The evidence strip's five card centres and card size (not touchable). */
  strip: Pt[];
  stripW: number;
  stripH: number;
  /** The four test cards, in on-screen order, and their size. */
  tests: Pt[];
  testW: number;
  claims: Pt[];
}

/**
 * Level 7's screen, as fractions of the view (the definition's numbers at 768 × 1024 upright and 1024 × 768 sideways).
 * Upright: the diorama, the strip, a row of four test cards and the three claim cards, top to bottom. Sideways: the diorama
 * and strip on the left, the tests in a 2 × 2 block on the right, the claims along the bottom.
 */
export function whyLayout(v: Pick<View, 'w' | 'h'>): WhyLayout {
  const upright = v.h > v.w;
  const cx = v.w / 2;
  if (upright) {
    const y = (k: number) => v.h * k;
    return {
      upright,
      hill: { x: v.w * 0.26, y: y(0.225) },
      stop: { x: v.w * 0.74, y: y(0.225) },
      top: y(0.117),
      bottom: y(0.332),
      strip: [-2, -1, 0, 1, 2].map((i) => ({ x: cx + i * 146, y: y(0.435) })),
      stripW: 132,
      stripH: 150,
      tests: [-1.5, -0.5, 0.5, 1.5].map((i) => ({ x: cx + i * 176, y: y(0.61) })),
      testW: 160,
      claims: [-1, 0, 1].map((i) => ({ x: cx + 106 + i * 170, y: y(0.786) })),
    };
  }
  const y = (k: number) => v.h * k;
  const left = v.w * 0.674;
  return {
    upright,
    hill: { x: v.w * 0.166, y: y(0.273) },
    stop: { x: v.w * 0.508, y: y(0.273) },
    top: y(0.143),
    bottom: y(0.417),
    strip: [0, 1, 2, 3, 4].map((i) => ({ x: 96 + i * 124, y: y(0.527) })),
    stripW: 112,
    stripH: 130,
    tests: [
      { x: left + 75, y: y(0.234) },
      { x: left + 235, y: y(0.234) },
      { x: left + 75, y: y(0.43) },
      { x: left + 235, y: y(0.43) },
    ],
    testW: 150,
    claims: [-1, 0, 1].map((i) => ({ x: v.w * 0.576 + i * 170, y: y(0.84) })),
  };
}
