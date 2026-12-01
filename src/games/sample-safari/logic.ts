import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Sample Safari (docs/definitions/sample-safari.md): twelve hidden critters, a sunny side and a shady side, and claims
 * stamped Yes, No or Can't tell yet from where she chose to look. The answer key is always `judge` over every way the
 * hidden cards could be, never the authored five-and-one split, which she has not been told.
 */

export type Mark = 'leaf' | 'star';
export type Side = 'sunny' | 'shady';
export type Place = Side | 'path';
export type Scope = Side | 'meadow';
export type Word = 'most' | 'every' | 'some' | 'half';
export type Verdict = 'yes' | 'no' | 'cant';

export const PLACES: readonly Place[] = ['sunny', 'shady', 'path'];
export const VERDICTS: readonly Verdict[] = ['yes', 'no', 'cant'];
export const COLS = 4,
  ROWS = 3,
  CELLS = COLS * ROWS;
/** The middle path is the middle row. */
export const PATH_ROW = 1;

export interface Claim {
  id: ClaimId;
  scope: Scope;
  word: Word;
  mark: Mark;
}
export const CLAIM_IDS = [
  'sun-most-leaf',
  'sun-every-leaf',
  'sun-some-star',
  'shade-most-star',
  'shade-every-star',
  'shade-some-leaf',
  'meadow-most-leaf',
  'meadow-most-star',
  'meadow-half-leaf',
] as const;
export type ClaimId = (typeof CLAIM_IDS)[number];

const SCOPE_OF: Record<string, Scope> = { sun: 'sunny', shade: 'shady', meadow: 'meadow' };
export function claimOf(id: ClaimId): Claim {
  const [s, word, mark] = id.split('-');
  return { id, scope: SCOPE_OF[s], word: word as Word, mark: mark as Mark };
}
export const CLAIMS: readonly Claim[] = CLAIM_IDS.map(claimOf);
export const SIDE_CLAIMS: Record<Side, readonly ClaimId[]> = {
  sunny: ['sun-most-leaf', 'sun-every-leaf', 'sun-some-star'],
  shady: ['shade-most-star', 'shade-every-star', 'shade-some-leaf'],
};
export const MEADOW_CLAIMS: readonly ClaimId[] = ['meadow-most-leaf', 'meadow-most-star', 'meadow-half-leaf'];

/** A meadow: which side is on the left (a mirror only) and each position's mark, row by row. */
export interface Meadow {
  sunnyLeft: boolean;
  marks: readonly Mark[];
}

export const rowOf = (i: number) => Math.floor(i / COLS);
export const colOf = (i: number) => i % COLS;
export function sideOf(i: number, sunnyLeft: boolean): Side {
  return colOf(i) < 2 === sunnyLeft ? 'sunny' : 'shady';
}
/** The positions a look at `place` lifts. */
export function cellsOf(place: Place, sunnyLeft: boolean): number[] {
  const all = [...Array(CELLS).keys()];
  return place === 'path'
    ? all.filter((i) => rowOf(i) === PATH_ROW)
    : all.filter((i) => sideOf(i, sunnyLeft) === place);
}
/** The positions a claim is about. */
export function scopeCells(scope: Scope, sunnyLeft: boolean): number[] {
  return scope === 'meadow' ? [...Array(CELLS).keys()] : cellsOf(scope, sunnyLeft);
}

/** Every layout for one mirror: the sunny side's one star and the shady side's one leaf, 6 × 6 = 36. */
export function layouts(sunnyLeft: boolean): Meadow[] {
  const sunny = cellsOf('sunny', sunnyLeft),
    shady = cellsOf('shady', sunnyLeft);
  const out: Meadow[] = [];
  for (const star of sunny)
    for (const leaf of shady) {
      const marks = [...Array(CELLS).keys()].map((i): Mark =>
        sideOf(i, sunnyLeft) === 'sunny' ? (i === star ? 'star' : 'leaf') : i === leaf ? 'leaf' : 'star',
      );
      out.push({ sunnyLeft, marks });
    }
  return out;
}

/** Whether a claim's word holds for `count` of `n` critters having the mark. Most is more than half. */
export function holds(word: Word, count: number, n: number): boolean {
  if (word === 'most') return count * 2 > n;
  if (word === 'every') return count === n;
  if (word === 'some') return count >= 1;
  return count * 2 === n;
}

/**
 * Yes if the claim holds however the hidden cards could be (each hidden card either mark), No if it holds in none of
 * them, Can't tell yet if they disagree. A claim's words depend only on its count, so the hidden cards reach every count
 * from what is seen to what is seen plus the hidden ones; `logic.test.ts` checks this against the full enumeration.
 */
export function judge(claim: Claim | ClaimId, m: Meadow, seen: ReadonlySet<number>): Verdict {
  const c = typeof claim === 'string' ? claimOf(claim) : claim;
  const cells = scopeCells(c.scope, m.sunnyLeft);
  let known = 0,
    hidden = 0;
  for (const i of cells) {
    if (!seen.has(i)) hidden++;
    else if (m.marks[i] === c.mark) known++;
  }
  let some = false,
    all = true;
  for (let k = known; k <= known + hidden; k++) {
    if (holds(c.word, k, cells.length)) some = true;
    else all = false;
  }
  return all ? 'yes' : some ? 'cant' : 'no';
}

/** The positions seen after looking at `places`. */
export function seenBy(places: readonly Place[], sunnyLeft: boolean): Set<number> {
  return new Set(places.flatMap((p) => cellsOf(p, sunnyLeft)));
}

/** The counts of each mark among a scope's seen positions. */
export function countsIn(scope: Scope, m: Meadow, seen: ReadonlySet<number>): { leaf: number; star: number } {
  const out = { leaf: 0, star: 0 };
  for (const i of scopeCells(scope, m.sunnyLeft)) if (seen.has(i)) out[m.marks[i]]++;
  return out;
}

// ---- levels ----

export const LEVELS: BandLevels = { school: { min: 1, max: 3 } };
const NAMES = [
  'Look on one side of the meadow, then stamp claims about it yes or no',
  'Choose where to look before stamping a claim about one side or the whole meadow',
  "Check a friend's report against where they looked, then fix the claim",
];
export const describeLevel = (level: number) => NAMES[Math.min(3, Math.max(1, level)) - 1];

export const otherSide = (s: Side): Side => (s === 'sunny' ? 'shady' : 'sunny');
const PIP_CLAIM: Record<Side, ClaimId> = { sunny: 'meadow-most-leaf', shady: 'meadow-most-star' };
const TOO_STRONG: Record<Side, ClaimId> = { sunny: 'sun-every-leaf', shady: 'shade-every-star' };
const SCOPED_TRUE: Record<Side, ClaimId> = { sunny: 'sun-most-leaf', shady: 'shade-most-star' };

/** One round's case: the meadow, the claims in turn, which windows are offered and, at level 3, Pip's look and note. */
export interface Case {
  level: 1 | 2 | 3;
  meadow: Meadow;
  claims: ClaimId[];
  offered: Place[];
  pip: Side | null;
  chips: ClaimId[];
}

export function makeCase(level: number, rng: Rng): Case {
  const lv = Math.min(3, Math.max(1, Math.round(level))) as 1 | 2 | 3;
  const sunnyLeft = rng.chance(0.5);
  const all = layouts(sunnyLeft);
  const meadow = all[rng.int(0, all.length - 1)];
  if (lv === 1) {
    const side: Side = rng.chance(0.5) ? 'sunny' : 'shady';
    const claims = rng.shuffle([...SIDE_CLAIMS[side]]).slice(0, 2);
    return { level: lv, meadow, claims, offered: [side], pip: null, chips: [] };
  }
  if (lv === 2) {
    const meadowClaim = rng.next() < 1 / 3;
    const claim = meadowClaim
      ? rng.pick(MEADOW_CLAIMS)
      : rng.pick(SIDE_CLAIMS[rng.chance(0.5) ? 'sunny' : 'shady']);
    return { level: lv, meadow, claims: [claim], offered: [...PLACES], pip: null, chips: [] };
  }
  const pip: Side = rng.chance(0.5) ? 'sunny' : 'shady';
  const trueChip = rng.chance(0.5) ? SCOPED_TRUE[pip] : 'meadow-half-leaf';
  const chips = rng.shuffle([PIP_CLAIM[pip], TOO_STRONG[pip], trueChip]);
  return { level: lv, meadow, claims: [PIP_CLAIM[pip]], offered: [...PLACES], pip, chips };
}

// ---- the round ----

export type Phase = 'look' | 'stamp' | 'fix' | 'done';

/** Why a miss was a miss, for the spoken reason. */
export type Reason =
  /** A settled claim answered the wrong way: the counts in its place. */
  | { kind: 'seen'; scope: Scope; leaf: number; star: number }
  /** A whole-meadow most claim on an even meadow. */
  | { kind: 'tie' }
  /** Can't tell yet when what was seen already tells; `all` when the whole place was looked at. */
  | { kind: 'settled'; scope: Scope; all: boolean }
  /** Yes or No before the looks can tell: where we looked (Pip's look alone at level 3). */
  | { kind: 'only'; places: Place[]; pip: boolean };

export type StampResult =
  | { kind: 'refused' }
  | { kind: 'right'; verdict: Verdict; next: Phase }
  | { kind: 'cant-ok' }
  | { kind: 'miss'; reason: Reason; glow: boolean };

export type Glow =
  { kind: 'window'; place: Place } | { kind: 'stamp'; verdict: Verdict } | { kind: 'chip'; index: number };

/** The rules of one round, apart from Pixi: what may be tapped now, what each tap does, and the tally. */
export class Round {
  phase: Phase = 'look';
  claimIndex = 0;
  readonly seen = new Set<number>();
  readonly spent: Place[] = [];
  misses = 0;
  hints = 0;
  /** Misses on the claim (or the fix step) in front of her now; two light its answer. */
  missesHere = 0;
  /** What glows now (a hint, or the answer after two misses), cleared when it is followed. */
  glow: Glow | null = null;

  constructor(readonly c: Case) {
    if (c.pip) this.lift(c.pip);
  }

  get claim(): ClaimId {
    return this.c.claims[Math.min(this.claimIndex, this.c.claims.length - 1)];
  }

  /** The windows she could open now. */
  get open(): Place[] {
    return this.phase === 'look' ? this.c.offered.filter((p) => !this.spent.includes(p)) : [];
  }

  /** The right stamp for the claim in front of her, from what is seen now. */
  get answer(): Verdict {
    return judge(this.claim, this.c.meadow, this.seen);
  }

  private lift(p: Place) {
    this.spent.push(p);
    for (const i of cellsOf(p, this.c.meadow.sunnyLeft)) this.seen.add(i);
    this.phase = 'stamp';
  }

  /** Open a window. Only one look per stamp: refused (false) unless a look is due and the window is unspent and offered. */
  look(p: Place): boolean {
    if (!this.open.includes(p)) return false;
    this.lift(p);
    if (this.glow?.kind === 'window') this.glow = null;
    return true;
  }

  /** Stamp the claim. Refused before a look; a correct Can't tell yet is free and brings the windows back. */
  stamp(v: Verdict): StampResult {
    if (this.phase !== 'stamp') return { kind: 'refused' };
    const right = this.answer;
    if (v === right) {
      this.glow = null;
      if (right === 'cant') {
        this.phase = 'look';
        return { kind: 'cant-ok' };
      }
      this.missesHere = 0;
      if (this.claimIndex + 1 < this.c.claims.length) {
        this.claimIndex++;
        // Level 1's second claim is about the side already seen: it is stamped straight away.
        this.phase = 'stamp';
      } else this.phase = this.c.level === 3 ? 'fix' : 'done';
      return { kind: 'right', verdict: v, next: this.phase };
    }
    return this.miss(this.reasonFor(v, right));
  }

  private reasonFor(v: Verdict, right: Verdict): Reason {
    const cl = claimOf(this.claim);
    const m = this.c.meadow;
    if (right === 'cant')
      return {
        kind: 'only',
        places: [...this.spent],
        pip: this.c.pip !== null && this.spent.length === 1,
      };
    if (v === 'cant') {
      const all = scopeCells(cl.scope, m.sunnyLeft).every((i) => this.seen.has(i));
      return { kind: 'settled', scope: cl.scope, all };
    }
    return reasonSeen(cl, m, this.seen);
  }

  private miss(reason: Reason): StampResult {
    this.misses++;
    this.missesHere++;
    let glow = false;
    if (this.missesHere >= 2) {
      glow = true;
      this.glow =
        this.phase === 'fix'
          ? { kind: 'chip', index: this.trueChip() }
          : { kind: 'stamp', verdict: this.answer };
    }
    return { kind: 'miss', reason, glow };
  }

  /** The chips judged true on the full meadow. */
  get trueChips(): number[] {
    const all = new Set([...Array(CELLS).keys()]);
    return this.c.chips.flatMap((id, i) => (judge(id, this.c.meadow, all) === 'yes' ? [i] : []));
  }
  private trueChip(): number {
    return this.trueChips[0];
  }

  /** Level 3's fix step: a true chip finishes; a false one is a miss with the reason it is false. */
  choose(index: number): StampResult {
    if (this.phase !== 'fix' || index < 0 || index >= this.c.chips.length) return { kind: 'refused' };
    if (this.trueChips.includes(index)) {
      this.phase = 'done';
      this.glow = null;
      return { kind: 'right', verdict: 'yes', next: 'done' };
    }
    const all = new Set([...Array(CELLS).keys()]);
    return this.miss(reasonSeen(claimOf(this.c.chips[index]), this.c.meadow, all));
  }

  /** Level 3 enters the fix step with a fresh count of misses. */
  enterFix() {
    this.missesHere = 0;
  }

  /** The window that settles the claim: its own side, or for a whole-meadow claim the side not yet seen (sunny first). */
  get decidingWindow(): Place | null {
    const cl = claimOf(this.claim);
    const want: Place[] = cl.scope === 'meadow' ? ['sunny', 'shady'] : [cl.scope];
    return want.find((p) => this.open.includes(p)) ?? this.open[0] ?? null;
  }

  /** Show a hint: counts one, and lights the deciding window, the right stamp or a true chip. */
  hint(): Glow | null {
    if (this.phase === 'done') return null;
    let g: Glow | null = null;
    if (this.phase === 'look') {
      const p = this.decidingWindow;
      if (p) g = { kind: 'window', place: p };
    } else if (this.phase === 'stamp') g = { kind: 'stamp', verdict: this.answer };
    else g = { kind: 'chip', index: this.trueChip() };
    if (!g) return null;
    // Asking again for what already glows repeats it and counts nothing.
    if (!sameGlow(this.glow, g)) this.hints++;
    this.glow = g;
    return g;
  }

  /** The next right touch: what the ghost finger and guided play show. */
  next(): Glow | null {
    if (this.phase === 'look') {
      const p = this.decidingWindow;
      return p ? { kind: 'window', place: p } : null;
    }
    if (this.phase === 'stamp') return { kind: 'stamp', verdict: this.answer };
    if (this.phase === 'fix') return { kind: 'chip', index: this.trueChip() };
    return null;
  }
}

export const sameGlow = (a: Glow | null, b: Glow | null): boolean => JSON.stringify(a) === JSON.stringify(b);

/** A settled claim answered the wrong way: the even meadow for a most claim, else the counts in its place. */
export function reasonSeen(cl: Claim, m: Meadow, seen: ReadonlySet<number>): Reason {
  if (cl.scope === 'meadow' && cl.word === 'most') return { kind: 'tie' };
  return { kind: 'seen', scope: cl.scope, ...countsIn(cl.scope, m, seen) };
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Layout {
  upright: boolean;
  claim: Box;
  cards: Box[];
  windows: Record<Place, Box>;
  stamps: Record<Verdict, Box>;
  chips: Box[];
  /** The grid's outer edge, for the sunny and shady washes. */
  grid: Box;
}

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** The cards' boxes, row by row, in a grid of `cw` × `ch` cards `gap` apart whose top-left is (x0, y0). */
function gridCards(x0: number, y0: number, cw: number, ch: number, gap: number): Box[] {
  return [...Array(CELLS).keys()].map((i) =>
    box(x0 + cw / 2 + colOf(i) * (cw + gap), y0 + ch / 2 + rowOf(i) * (ch + gap), cw, ch),
  );
}
const outer = (cards: Box[]): Box => {
  const x0 = Math.min(...cards.map((c) => c.x - c.w / 2)),
    x1 = Math.max(...cards.map((c) => c.x + c.w / 2)),
    y0 = Math.min(...cards.map((c) => c.y - c.h / 2)),
    y1 = Math.max(...cards.map((c) => c.y + c.h / 2));
  return box((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);
};

/** The places in the windows row, left to right as the meadow shows them. */
export function windowOrder(sunnyLeft: boolean): Place[] {
  return sunnyLeft ? ['sunny', 'path', 'shady'] : ['shady', 'path', 'sunny'];
}

/**
 * Upright (a phone held tall): the claim card right of Home, the 4 × 3 grid, then one region that holds the windows
 * and stamps rows or the fix step's three chips, its left edge clear of the guide's corner. The stack is centred in the
 * height, so nothing moves between steps.
 */
function uprightLayout(w: number, h: number, sunnyLeft: boolean): Layout | null {
  // A short upright view (768 × 1024) takes the smaller cards.
  const short = h < 1150;
  const CW = short ? 130 : 150,
    CH = short ? 120 : 140,
    G = short ? 16 : 20;
  const gridW = 4 * CW + 3 * G,
    gridH = 3 * CH + 2 * G;
  const REGION = 370;
  const stack = 150 + 20 + gridH + 24 + REGION;
  const top = Math.max(20, (h - stack) / 2);
  if (top + stack > h - 10) return null;
  const left = 160,
    right = w - 20,
    rw = right - left;
  const claim = box((134 + right) / 2, top + 75, Math.min(600, right - 134), 150);
  const gridTop = top + 170;
  // Centred, but right of the Home column when the grid reaches that high.
  const gx = gridTop < 215 ? Math.max(130, (w - gridW) / 2) : (w - gridW) / 2;
  if (gx + gridW > w - 10) return null;
  const cards = gridCards(gx, gridTop, CW, CH, G);
  const rTop = gridTop + gridH + 24;
  const bw = (rw - 2 * 24) / 3;
  const windows = {} as Record<Place, Box>;
  windowOrder(sunnyLeft).forEach(
    (p, i) => (windows[p] = box(left + bw / 2 + i * (bw + 24), rTop + 55, bw, 110)),
  );
  const stamps = {} as Record<Verdict, Box>;
  VERDICTS.forEach((v, i) => (stamps[v] = box(left + bw / 2 + i * (bw + 24), rTop + 110 + 20 + 60, bw, 120)));
  const chips = [0, 1, 2].map((i) => box(left + rw / 2, rTop + 55 + i * 130, rw, 110));
  return { upright: true, claim, cards, windows, stamps, chips, grid: outer(cards) };
}

/** Sideways: the grid left of centre with the windows under it; the claim card and the stamps (or chips) in a column right. */
function sidewaysLayout(w: number, h: number, sunnyLeft: boolean): Layout | null {
  const CW = 130,
    CH = 120,
    G = 16;
  const gridW = 4 * CW + 3 * G;
  const x0 = 140,
    y0 = 20;
  const cards = gridCards(x0, y0, CW, CH, G);
  const grid = outer(cards);
  const wy = y0 + 3 * CH + 2 * G + 18 + 55;
  const bw = (gridW - 2 * 14) / 3;
  const windows = {} as Record<Place, Box>;
  windowOrder(sunnyLeft).forEach((p, i) => (windows[p] = box(x0 + bw / 2 + i * (bw + 14), wy, bw, 110)));
  const colL = x0 + gridW + 20,
    colR = w - 20,
    cw = colR - colL;
  if (cw < 220 || wy + 55 > h - 180) return null;
  const cx = (colL + colR) / 2;
  const claim = box(cx, y0 + 75, Math.min(cw, 600), 150);
  const stamps = {} as Record<Verdict, Box>;
  VERDICTS.forEach((v, i) => (stamps[v] = box(cx, 200 + 55 + i * 124, Math.min(cw, 240), 110)));
  const chips = [0, 1, 2].map((i) => box(cx, 200 + 55 + i * 124, Math.min(cw, 600), 110));
  if (200 + 3 * 124 > h - 10) return null;
  return { upright: false, claim, cards, windows, stamps, chips, grid };
}

export function sampleLayout(
  view: { w: number; h: number; upright?: boolean },
  sunnyLeft: boolean,
): Layout | null {
  return view.upright ? uprightLayout(view.w, view.h, sunnyLeft) : sidewaysLayout(view.w, view.h, sunnyLeft);
}

/** The sticker's mark, seeded. */
export const stickerMark = (seed: number): Mark => (Math.abs(seed) % 2 ? 'star' : 'leaf');
