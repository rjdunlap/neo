import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Sample Safari's rules (docs/definitions/sample-safari.md): twelve hidden critters in a 4 × 3 meadow, a sunny side and a
 * shady side, and a middle path across them. She chooses where to look, then stamps a claim Yes, No or Can't tell yet,
 * judged over every way the cards she has not seen could be. Pure, so the tests can enumerate every layout.
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 6 }, grownup: { min: 3, max: 6 } };

const DESCRIPTIONS = [
  'Look on one side of the meadow, then stamp claims about it yes or no',
  'Choose where to look before stamping a claim about one side or the whole meadow',
  "Check a friend's report against where they looked, then fix the claim",
  "Find the critter a friend's report counted twice, then fix the claim",
  "Check a friend's claim that turns out true, stamping it only once the looks can tell",
  "Check a friend's claim from a look that missed some critters, then look again once the whole side shows",
];
export const describeLevel = (level: number) => DESCRIPTIONS[Math.min(6, Math.max(1, level)) - 1];

export type Mark = 'leaf' | 'star';
export type WindowId = 'sun' | 'shade' | 'path';
export type Stamp = 'yes' | 'no' | 'cant';
export type Scope = 'sun' | 'shade' | 'meadow';
export type Word = 'most' | 'every' | 'some' | 'half';

export const COLS = 4,
  ROWS = 3,
  CARDS = COLS * ROWS;
export const WINDOWS: readonly WindowId[] = ['sun', 'shade', 'path'];
export const STAMPS: readonly Stamp[] = ['yes', 'no', 'cant'];

export interface Claim {
  id: ClaimId;
  scope: Scope;
  word: Word;
  mark: Mark;
}

export const CLAIMS = {
  'sun-most-leaf': { scope: 'sun', word: 'most', mark: 'leaf' },
  'sun-every-leaf': { scope: 'sun', word: 'every', mark: 'leaf' },
  'sun-some-star': { scope: 'sun', word: 'some', mark: 'star' },
  'shade-most-star': { scope: 'shade', word: 'most', mark: 'star' },
  'shade-every-star': { scope: 'shade', word: 'every', mark: 'star' },
  'shade-some-leaf': { scope: 'shade', word: 'some', mark: 'leaf' },
  'meadow-most-leaf': { scope: 'meadow', word: 'most', mark: 'leaf' },
  'meadow-most-star': { scope: 'meadow', word: 'most', mark: 'star' },
  'meadow-half-leaf': { scope: 'meadow', word: 'half', mark: 'leaf' },
} as const satisfies Record<string, Omit<Claim, 'id'>>;
export type ClaimId = keyof typeof CLAIMS;
export const CLAIM_IDS = Object.keys(CLAIMS) as ClaimId[];
export const claimOf = (id: ClaimId): Claim => ({ id, ...CLAIMS[id] });
const SIDE_CLAIMS: Record<'sun' | 'shade', ClaimId[]> = {
  sun: ['sun-most-leaf', 'sun-every-leaf', 'sun-some-star'],
  shade: ['shade-most-star', 'shade-every-star', 'shade-some-leaf'],
};
const MEADOW_CLAIMS: ClaimId[] = ['meadow-most-leaf', 'meadow-most-star', 'meadow-half-leaf'];

/** One meadow: which side is on the left, and where the sunny star and the shady leaf sit (an index into that side's six). */
export interface Layout {
  sunLeft: boolean;
  sunStar: number;
  shadeLeaf: number;
}

/** Every layout for one mirror: 6 × 6 = 36. */
export function allLayouts(sunLeft = true): Layout[] {
  const out: Layout[] = [];
  for (let sunStar = 0; sunStar < 6; sunStar++)
    for (let shadeLeaf = 0; shadeLeaf < 6; shadeLeaf++) out.push({ sunLeft, sunStar, shadeLeaf });
  return out;
}

const row = (p: number) => Math.floor(p / COLS),
  col = (p: number) => p % COLS;

/** The positions on a side, in reading order (row by row). */
export function sidePositions(sunLeft: boolean, side: 'sun' | 'shade'): number[] {
  const left = (side === 'sun') === sunLeft;
  const out: number[] = [];
  for (let p = 0; p < CARDS; p++) if (col(p) < 2 === left) out.push(p);
  return out;
}

/** The positions a window lifts. */
export function windowPositions(sunLeft: boolean, w: WindowId): number[] {
  if (w === 'path') return [4, 5, 6, 7];
  return sidePositions(sunLeft, w);
}

export const sideOf = (sunLeft: boolean, p: number): 'sun' | 'shade' =>
  col(p) < 2 === sunLeft ? 'sun' : 'shade';
export const onPath = (p: number) => row(p) === 1;

/** The twelve marks a layout makes. */
export function marksOf(l: Layout): Mark[] {
  const marks: Mark[] = new Array(CARDS).fill('leaf');
  sidePositions(l.sunLeft, 'sun').forEach((p, i) => (marks[p] = i === l.sunStar ? 'star' : 'leaf'));
  sidePositions(l.sunLeft, 'shade').forEach((p, i) => (marks[p] = i === l.shadeLeaf ? 'leaf' : 'star'));
  return marks;
}

export function scopePositions(sunLeft: boolean, scope: Scope): number[] {
  return scope === 'meadow' ? [...Array(CARDS).keys()] : sidePositions(sunLeft, scope);
}

function holds(word: Word, count: number, n: number): boolean {
  if (word === 'most') return count * 2 > n;
  if (word === 'every') return count === n;
  if (word === 'some') return count >= 1;
  return count * 2 === n;
}

/**
 * The answer for a claim from what has been seen: every hidden card could be either mark, independently (never the
 * authored five-and-one split, which she has not been told). Yes if the claim holds however they fall, No if it holds
 * for none, Can't tell yet otherwise. Each count from the seen ones up to seen plus hidden can happen, so the range decides.
 */
export function judge(
  id: ClaimId,
  marks: readonly Mark[],
  seen: ReadonlySet<number>,
  sunLeft: boolean,
): Stamp {
  const c = CLAIMS[id];
  const ps = scopePositions(sunLeft, c.scope);
  let known = 0,
    hidden = 0;
  for (const p of ps) {
    if (!seen.has(p)) hidden++;
    else if (marks[p] === c.mark) known++;
  }
  let yes = 0;
  for (let k = known; k <= known + hidden; k++) if (holds(c.word, k, ps.length)) yes++;
  return yes === hidden + 1 ? 'yes' : yes === 0 ? 'no' : 'cant';
}

export function seenBy(sunLeft: boolean, looks: readonly WindowId[]): Set<number> {
  return new Set(looks.flatMap((w) => windowPositions(sunLeft, w)));
}

/** Pip's report at level 3: which side Pip looked on, and the claim Pip made about the whole meadow. */
export const pipClaim = (side: 'sun' | 'shade'): ClaimId =>
  side === 'sun' ? 'meadow-most-leaf' : 'meadow-most-star';
/** Level 4's three chips: Pip's claim, the other "most" claim (both No on six and six) and the true half claim. */
const TWICE_CHIPS: ClaimId[] = ['meadow-most-leaf', 'meadow-most-star', 'meadow-half-leaf'];
/** The mark a Pip side stands for: Pip's sunny report is about leaves, the shady one about stars. */
export const markOfSide = (side: 'sun' | 'shade'): Mark => (side === 'sun' ? 'leaf' : 'star');

/**
 * Level 4's authored cases for one mirror and Pip's mark: the path holds exactly one critter of that mark, so it is the
 * only one Pip can have counted twice. Leaves: the sunny star on the path (side indices 2 and 3 are its path row) and the
 * shady leaf off it; stars: the mirror image. 2 × 4 = 8 each.
 */
export function twiceCases(sunLeft: boolean, mark: Mark): Layout[] {
  const onRow = [2, 3],
    offRow = [0, 1, 4, 5];
  const out: Layout[] = [];
  for (const a of onRow)
    for (const b of offRow)
      out.push(
        mark === 'leaf' ? { sunLeft, sunStar: a, shadeLeaf: b } : { sunLeft, sunStar: b, shadeLeaf: a },
      );
  return out;
}

/** The critter Pip counted twice: the path's one card of Pip's mark (null if the path holds more or none). */
export function doubledOf(layout: Layout, mark: Mark): number | null {
  const marks = marksOf(layout);
  const ps = windowPositions(layout.sunLeft, 'path').filter((p) => marks[p] === mark);
  return ps.length === 1 ? ps[0] : null;
}

/**
 * Pip's level 4 tally, the report's own record (shown and spoken, never used for an answer): each side's look as the
 * cards are, then the path's critter of Pip's mark once more, so thirteen sightings for twelve critters.
 */
export function pipTally(plan: RoundPlan): { leaf: number; star: number } {
  const out = { leaf: 0, star: 0 };
  for (const m of marksOf(plan.layout)) out[m]++;
  if (plan.level === 4 && (plan.pip === 'sun' || plan.pip === 'shade')) out[markOfSide(plan.pip)]++;
  return out;
}

/**
 * Level 5's authored cases for one mirror: the layouts whose path shows two leaves and two stars, so Pip's "half"
 * matches what Pip saw. That is the sunny star and the shady leaf both on the path (4) or both off it (16): 20 a mirror.
 */
export function pathCases(sunLeft: boolean): Layout[] {
  return allLayouts(sunLeft).filter((l) => {
    const marks = marksOf(l);
    return windowPositions(sunLeft, 'path').filter((p) => marks[p] === 'leaf').length === 2;
  });
}

/** Level 5's one claim: Pip's "half the meadow critters have leaves", true on the cards but not settled by Pip's look. */
export const PATH_CLAIM: ClaimId = 'meadow-half-leaf';

/** Level 5's spoken reason for a wrong stamp: it names the look, never the claim's truth. */
export type PathMiss =
  | { line: 'sample.miss.path' }
  | { line: 'sample.miss.notyet'; side: 'sun' | 'shade' }
  | { line: 'sample.miss.half' }
  | { line: 'sample.miss.seenall' };

/**
 * Before a side is seen, any Yes or No is answered with where Pip looked; after one side, with the side still hidden;
 * with every card seen, No gets "exactly half" and Can't tell yet gets "we looked everywhere".
 */
export function pathMiss(looks: readonly WindowId[], stamped: Stamp): PathMiss {
  const hidden = (['sun', 'shade'] as const).filter((w) => !looks.includes(w));
  if (hidden.length === 2) return { line: 'sample.miss.path' };
  if (hidden.length === 1) return { line: 'sample.miss.notyet', side: hidden[0] };
  return stamped === 'cant' ? { line: 'sample.miss.seenall' } : { line: 'sample.miss.half' };
}

/** Level 6: one case, a Pip side and the branch's row on it (side indices 0–1 are the top row, 4–5 the bottom). */
export interface BranchCase {
  layout: Layout;
  side: 'sun' | 'shade';
  row: 'top' | 'bottom';
}

/** The side indices a branch row covers. */
export const branchIndices = (row: 'top' | 'bottom') => (row === 'top' ? [0, 1] : [4, 5]);

/** The positions under the branch: two cards of Pip's side, on a row off the path. */
export function branchPositions(sunLeft: boolean, side: 'sun' | 'shade', row: 'top' | 'bottom'): number[] {
  const ps = sidePositions(sunLeft, side);
  return branchIndices(row).map((i) => ps[i]);
}

/**
 * Level 6's authored cases for one mirror: Pip's side, the branch's row, which of its two cards is the side's odd one
 * (so Pip's four all carry Pip's mark), then the other side's odd card anywhere. 2 × 2 × 2 × 6 = 48 a mirror.
 */
export function branchCases(sunLeft: boolean): BranchCase[] {
  const out: BranchCase[] = [];
  for (const side of ['sun', 'shade'] as const)
    for (const row of ['top', 'bottom'] as const)
      for (const odd of branchIndices(row))
        for (let other = 0; other < 6; other++)
          out.push({
            side,
            row,
            layout:
              side === 'sun'
                ? { sunLeft, sunStar: odd, shadeLeaf: other }
                : { sunLeft, sunStar: other, shadeLeaf: odd },
          });
  return out;
}

/** Level 6's spoken reason for a wrong stamp: it names the look (the branch, then the two it hid), never the claim's truth. */
export type BranchMiss =
  | { line: 'sample.miss.branch' }
  | { line: 'sample.miss.hidtwo' }
  | { line: 'sample.miss.seen' }
  | { line: 'sample.miss.all' };

/** Level 3's too-strong chip and its two true ones (one shown a round). */
const TOO_STRONG: Record<'sun' | 'shade', ClaimId> = { sun: 'sun-every-leaf', shade: 'shade-every-star' };
const SCOPED: Record<'sun' | 'shade', ClaimId> = { sun: 'sun-most-leaf', shade: 'shade-most-star' };

export interface RoundPlan {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  layout: Layout;
  /** The claims stamped in turn (level 1: two; level 2: one; level 3: Pip's). */
  claims: ClaimId[];
  /** The windows offered (level 1: the claims' side only). */
  windows: WindowId[];
  /**
   * Level 3: the side Pip looked on. Level 4: the side whose mark Pip counted (sunny for leaves, shady for stars).
   * Level 5: the path, the one place Pip looked. Level 6: the side Pip looked on, with the branch across two of its cards.
   */
  pip: WindowId | null;
  /** Levels 3–4: the fix chips, in their shown order. */
  chips: ClaimId[];
  /** Level 4: the position of the critter Pip counted twice; null at levels 1–3. */
  twice: number | null;
  /** Level 6: the two positions under the branch while it lies there; empty at levels 1–5. */
  covered: number[];
}

export function planRound(level: number, rng: Rng): RoundPlan {
  const lv = Math.min(6, Math.max(1, Math.round(level))) as RoundPlan['level'];
  if (lv === 6) {
    // Seeded in the definition's order: the mirror, Pip's side, the branch's row, which covered card is the odd one,
    // then the other side's odd card.
    const sunLeft = rng.chance(0.5);
    const side: 'sun' | 'shade' = rng.chance(0.5) ? 'sun' : 'shade';
    const row: 'top' | 'bottom' = rng.chance(0.5) ? 'top' : 'bottom';
    const odd = rng.pick(branchIndices(row));
    const other = rng.int(0, 5);
    const layout: Layout =
      side === 'sun'
        ? { sunLeft, sunStar: odd, shadeLeaf: other }
        : { sunLeft, sunStar: other, shadeLeaf: odd };
    return {
      level: 6,
      layout,
      claims: [TOO_STRONG[side]],
      windows: [...WINDOWS],
      pip: side,
      chips: [],
      twice: null,
      covered: branchPositions(sunLeft, side, row),
    };
  }
  if (lv === 5) {
    // Seeded in the definition's order: the mirror, then one of its twenty two-and-two layouts.
    const sunLeft = rng.chance(0.5);
    return {
      level: 5,
      layout: rng.pick(pathCases(sunLeft)),
      claims: [PATH_CLAIM],
      windows: [...WINDOWS],
      pip: 'path',
      chips: [],
      twice: null,
      covered: [],
    };
  }
  if (lv === 4) {
    // Seeded in the definition's order: the mirror, Pip's mark, then one of that mark's eight layouts.
    const sunLeft = rng.chance(0.5);
    const side: 'sun' | 'shade' = rng.chance(0.5) ? 'sun' : 'shade';
    const layout = rng.pick(twiceCases(sunLeft, markOfSide(side)));
    return {
      level: 4,
      layout,
      claims: [pipClaim(side)],
      windows: [...WINDOWS],
      pip: side,
      chips: rng.shuffle([...TWICE_CHIPS]),
      twice: doubledOf(layout, markOfSide(side)),
      covered: [],
    };
  }
  const layout: Layout = { sunLeft: rng.chance(0.5), sunStar: rng.int(0, 5), shadeLeaf: rng.int(0, 5) };
  const side: 'sun' | 'shade' = rng.chance(0.5) ? 'sun' : 'shade';
  if (lv === 1)
    return {
      level: 1,
      layout,
      claims: rng.shuffle([...SIDE_CLAIMS[side]]).slice(0, 2),
      windows: [side],
      pip: null,
      chips: [],
      twice: null,
      covered: [],
    };
  if (lv === 2) {
    const claim =
      rng.next() < 2 / 3 ? rng.pick([...SIDE_CLAIMS.sun, ...SIDE_CLAIMS.shade]) : rng.pick(MEADOW_CLAIMS);
    return {
      level: 2,
      layout,
      claims: [claim],
      windows: [...WINDOWS],
      pip: null,
      chips: [],
      twice: null,
      covered: [],
    };
  }
  const truth = rng.chance(0.5) ? SCOPED[side] : 'meadow-half-leaf';
  return {
    level: 3,
    layout,
    claims: [pipClaim(side)],
    windows: [...WINDOWS],
    pip: side,
    chips: rng.shuffle([pipClaim(side), TOO_STRONG[side], truth]),
    twice: null,
    covered: [],
  };
}

export type Phase = 'look' | 'stamp' | 'twice' | 'fix' | 'done';

export type Outcome =
  | { kind: 'refused' }
  | { kind: 'looked'; window: WindowId }
  | { kind: 'right'; stamp: Stamp; next: Phase }
  | { kind: 'miss'; answer: Stamp | 'chip'; glow: boolean }
  | { kind: 'found'; card: number }
  | { kind: 'wrongCard'; why: 'offpath' | 'othermark'; glow: boolean }
  | { kind: 'finished' };

/** What a hint lights: a window to look in, a stamp, or a chip. */
export type HintTarget = { window: WindowId } | { stamp: Stamp } | { chip: number } | { card: number };

/**
 * One round's state: the looks, the claim being stamped, misses and hints. The scene draws it and the tests drive it.
 * Looks, card taps and a right Can't tell yet never count; a wrong stamp or a false chip is one miss.
 */
export class SafariRound {
  readonly marks: Mark[];
  looks: WindowId[] = [];
  claimIndex = 0;
  phase: Phase;
  misses = 0;
  hints = 0;
  /** Misses on the current claim (or the fix step): two light its answer. */
  claimMisses = 0;
  /** Level 6: the positions under the branch while it lies there (never seen, whatever window lifted them). */
  covered: number[];
  /** Level 6: cards a look showed that stay face up after its window is offered again (Pip's four). */
  kept: number[] = [];

  constructor(readonly plan: RoundPlan) {
    this.marks = marksOf(plan.layout);
    this.covered = [...plan.covered];
    // Pip has already looked: Pip's side (level 5: the path) is face up (level 4: every window) and Pip's claim waits
    // for a stamp.
    if (plan.level === 4) this.looks.push(...WINDOWS);
    else if (plan.pip) this.looks.push(plan.pip);
    this.phase = plan.pip ? 'stamp' : 'look';
  }

  get sunLeft() {
    return this.plan.layout.sunLeft;
  }
  get claim(): ClaimId {
    return this.plan.claims[this.claimIndex];
  }
  get seen(): Set<number> {
    const out = seenBy(this.sunLeft, this.looks);
    for (const p of this.kept) out.add(p);
    for (const p of this.covered) out.delete(p);
    return out;
  }
  /** Level 6: the branch still lies across two of Pip's cards. */
  get branchDown(): boolean {
    return this.covered.length > 0;
  }
  /** The right stamp for the current claim from the looks so far. */
  get answer(): Stamp {
    return judge(this.claim, this.marks, this.seen, this.sunLeft);
  }
  /** Windows she can tap now: offered, not yet looked in, and only while no stamp is due. */
  get openWindows(): WindowId[] {
    if (this.phase !== 'look') return [];
    return this.plan.windows.filter((w) => !this.looks.includes(w));
  }
  /** A chip is true when the whole meadow bears it out. */
  chipTrue(i: number): boolean {
    const id = this.plan.chips[i];
    return (
      id !== undefined && judge(id, this.marks, new Set([...Array(CARDS).keys()]), this.sunLeft) === 'yes'
    );
  }
  /** Glow the answer after two misses on the same claim. */
  get glowing(): boolean {
    return this.claimMisses >= 2;
  }

  look(w: WindowId): Outcome {
    if (!this.openWindows.includes(w)) return { kind: 'refused' };
    this.looks.push(w);
    this.phase = 'stamp';
    return { kind: 'looked', window: w };
  }

  stamp(s: Stamp): Outcome {
    if (this.phase !== 'stamp') return { kind: 'refused' };
    const answer = this.answer;
    if (s !== answer) {
      this.misses++;
      this.claimMisses++;
      return { kind: 'miss', answer, glow: this.claimMisses === 2 };
    }
    if (answer === 'cant') {
      // Right, and free: the windows come back for another look. Level 6's first one moves the branch: Pip's four stay
      // face up and Pip's window is offered again, now able to show all six.
      if (this.branchDown) {
        this.kept = [...this.seen];
        this.covered = [];
        this.looks = this.looks.filter((w) => w !== this.plan.pip);
      }
      this.phase = 'look';
      return { kind: 'right', stamp: s, next: 'look' };
    }
    this.claimMisses = 0;
    if (this.claimIndex + 1 < this.plan.claims.length) {
      this.claimIndex++;
      return { kind: 'right', stamp: s, next: 'stamp' };
    }
    this.phase = this.plan.level === 3 ? 'fix' : this.plan.level === 4 ? 'twice' : 'done';
    return { kind: 'right', stamp: s, next: this.phase };
  }

  /**
   * Level 4's second step: the card she taps is her answer to "which critter did Pip count twice?". The doubled one
   * moves on to the fix; any other is one miss with its reason (off the path first, then the other mark).
   */
  pickCard(p: number): Outcome {
    if (this.phase !== 'twice' || p < 0 || p >= CARDS || this.plan.twice === null) return { kind: 'refused' };
    if (p === this.plan.twice) {
      this.claimMisses = 0;
      this.phase = 'fix';
      return { kind: 'found', card: p };
    }
    this.misses++;
    this.claimMisses++;
    const why = !onPath(p) ? 'offpath' : 'othermark';
    return { kind: 'wrongCard', why, glow: this.claimMisses === 2 };
  }

  chip(i: number): Outcome {
    if (this.phase !== 'fix' || i < 0 || i >= this.plan.chips.length) return { kind: 'refused' };
    if (!this.chipTrue(i)) {
      this.misses++;
      this.claimMisses++;
      return { kind: 'miss', answer: 'chip', glow: this.claimMisses === 2 };
    }
    this.phase = 'done';
    return { kind: 'finished' };
  }

  /**
   * The next helpful touch: before a look, the deciding window (the claim's own side; for a meadow claim the side not yet
   * seen, sunny before shady); with a stamp due, the right stamp; at level 4's second step, the card Pip counted twice; at the fix step,
   * the first true chip.
   */
  hintTarget(): HintTarget | null {
    if (this.phase === 'look') {
      const scope = CLAIMS[this.claim].scope;
      const order: WindowId[] = scope === 'meadow' ? ['sun', 'shade'] : [scope];
      const w = [...order, 'path' as WindowId].find((x) => this.openWindows.includes(x));
      return w ? { window: w } : null;
    }
    if (this.phase === 'stamp') return { stamp: this.answer };
    if (this.phase === 'twice') return this.plan.twice === null ? null : { card: this.plan.twice };
    if (this.phase === 'fix') {
      const i = this.plan.chips.findIndex((_, k) => this.chipTrue(k));
      return i >= 0 ? { chip: i } : null;
    }
    return null;
  }

  /** The pause sheet's hint: counted once, and it names what to light. */
  takeHint(): HintTarget | null {
    const t = this.hintTarget();
    if (t) this.hints++;
    return t;
  }

  /**
   * Level 6's reason for a wrong stamp: while the branch lies there, what Pip's look showed; before Pip's window is
   * looked through again, the two it hid; with the whole side seen, level 1's count (Yes) or "we looked at every" (Can't
   * tell yet).
   */
  branchMiss(stamped: Stamp): BranchMiss {
    if (this.branchDown) return { line: 'sample.miss.branch' };
    const seen = this.seen;
    const side = CLAIMS[this.claim].scope;
    if (!scopePositions(this.sunLeft, side).every((p) => seen.has(p))) return { line: 'sample.miss.hidtwo' };
    return stamped === 'cant' ? { line: 'sample.miss.all' } : { line: 'sample.miss.seen' };
  }

  /** Counts of each mark among the seen cards in a scope (for spoken reasons). */
  seenCounts(scope: Scope): { leaf: number; star: number } {
    const out = { leaf: 0, star: 0 };
    const seen = this.seen;
    for (const p of scopePositions(this.sunLeft, scope)) if (seen.has(p)) out[this.marks[p]]++;
    return out;
  }
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export interface ScreenLayout {
  upright: boolean;
  claim: Box;
  /** The meadow's twelve cards, by position. */
  cards: Box[];
  windows: Record<WindowId, Box>;
  stamps: Record<Stamp, Box>;
  /** The meadow's outline (the side washes and the path are drawn inside it). */
  meadow: Box;
}

/** Sizes, logical units. */
export const CARD_W = 150,
  CARD_H = 140,
  FIX_CARD_W = 130,
  FIX_CARD_H = 120,
  BTN_W = 188,
  BTN_H = 110,
  CHIP_H = 105;

/** Home and help sit top-left (to 115 × 210); the guide bottom-left (150 wide, 170 tall). */
const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150,
  GUIDE_H = 170;

function grid(cx: number, top: number, cw: number, ch: number, gap: number): Box[] {
  const gw = COLS * cw + (COLS - 1) * gap;
  const x0 = cx - gw / 2;
  return [...Array(CARDS).keys()].map((p) =>
    box(x0 + cw / 2 + col(p) * (cw + gap), top + ch / 2 + row(p) * (ch + gap), cw, ch),
  );
}

function meadowAround(cards: Box[], pad: number): Box {
  const x0 = Math.min(...cards.map((c) => c.x - c.w / 2)) - pad;
  const x1 = Math.max(...cards.map((c) => c.x + c.w / 2)) + pad;
  const y0 = Math.min(...cards.map((c) => c.y - c.h / 2)) - pad;
  const y1 = Math.max(...cards.map((c) => c.y + c.h / 2)) + pad;
  return box((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);
}

/**
 * Where everything goes. Upright: the claim card, the meadow, the windows' row and the stamps' row (at the fix step the
 * smaller meadow and the three chips). Sideways: the claim card over the meadow, and one column right of it that holds
 * the windows while a look is due and the stamps while a stamp is (the chips at the fix step). Null if it cannot fit.
 */
export function safariLayout(
  view: { w: number; h: number },
  fix = false,
): (ScreenLayout & { chips: Box[] }) | null {
  const { w, h } = view;
  if (h > w) {
    const cw = fix ? FIX_CARD_W : CARD_W,
      ch = fix ? FIX_CARD_H : CARD_H,
      gap = fix ? 16 : 20;
    const claimH = 150,
      gridH = ROWS * ch + (ROWS - 1) * gap;
    const below = fix ? 3 * CHIP_H + 2 * 14 : 2 * BTN_H + 18;
    const need = 20 + claimH + 50 + gridH + 24 + below;
    const slack = Math.max(0, h - 20 - need);
    const s = Math.min(slack / 4, 110);
    const claimY = 20 + s + claimH / 2;
    const gridTop = Math.max(HOME_H + 6, claimY + claimH / 2 + 30 + s);
    const cards = grid(w / 2, gridTop, cw, ch, gap);
    const meadow = meadowAround(cards, 12);
    const rowsTop = meadow.y + meadow.h / 2 + 18 + s;
    // The rows keep right of the guide's corner.
    const rowCx = (GUIDE_W + w - 10) / 2;
    const bx = (i: number) => rowCx + (i - 1) * (BTN_W + 18);
    const windows = {} as Record<WindowId, Box>;
    const stamps = {} as Record<Stamp, Box>;
    WINDOWS.forEach((k, i) => (windows[k] = box(bx(i), rowsTop + BTN_H / 2, BTN_W, BTN_H)));
    STAMPS.forEach((k, i) => (stamps[k] = box(bx(i), rowsTop + BTN_H + 18 + BTN_H / 2, BTN_W, BTN_H)));
    const chipW = 3 * BTN_W + 2 * 18;
    const chips = [0, 1, 2].map((i) => box(rowCx, rowsTop + CHIP_H / 2 + i * (CHIP_H + 14), chipW, CHIP_H));
    const claim = box(Math.max(HOME_W + 300 + 10, w / 2 + 40), claimY, 600, claimH);
    const bottom = rowsTop + below;
    if (bottom > h - 6 || claim.x + claim.w / 2 > w - 6 || meadow.x - meadow.w / 2 < 0) return null;
    return { upright: true, claim, cards, windows, stamps, chips, meadow };
  }
  // Sideways.
  const cw = fix ? 128 : 140,
    ch = fix ? 112 : 120,
    gap = 14;
  const gridW = COLS * cw + (COLS - 1) * gap;
  const colW = fix ? 260 : BTN_W + 20;
  const contentW = gridW + 40 + colW;
  const left = Math.max(HOME_W + 20, (w - contentW) / 2);
  const claimH = 130;
  const claim = box(left + gridW / 2, 20 + claimH / 2, Math.min(600, gridW), claimH);
  const gridTop = Math.max(claim.y + claimH / 2 + 26, 20 + claimH + 26);
  const cards = grid(left + gridW / 2, gridTop, cw, ch, gap);
  const meadow = meadowAround(cards, 10);
  const colX = left + gridW + 40 + colW / 2;
  const midY = h / 2;
  const slotY = (i: number) => midY + (i - 1) * (BTN_H + 18);
  const windows = {} as Record<WindowId, Box>;
  const stamps = {} as Record<Stamp, Box>;
  WINDOWS.forEach((k, i) => (windows[k] = box(colX, slotY(i), BTN_W, BTN_H)));
  STAMPS.forEach((k, i) => (stamps[k] = box(colX, slotY(i), BTN_W, BTN_H)));
  const chips = [0, 1, 2].map((i) => box(colX, midY + (i - 1) * (CHIP_H + 16), colW, CHIP_H));
  const right = colX + colW / 2;
  const bottom = meadow.y + meadow.h / 2;
  if (right > w - 10 || bottom > h - 10 || (left < GUIDE_W && bottom > h - GUIDE_H)) return null;
  return { upright: false, claim, cards, windows, stamps, chips, meadow };
}

/** The sticker's mark, seeded. */
export const stickerMark = (seed: number): Mark => (Math.abs(seed) % 2 ? 'star' : 'leaf');
