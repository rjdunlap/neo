import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Lost Layers: two invented sea cliffs, laid side by side. Gull Cliff is a whole record of six layers; Shell Cove is three
 * pieces with wavy lines between them where the sea took rock away. She slides Shell Cove's pieces beside Gull Cliff until
 * every fossil sits by its twin and no wavy line is squeezed shut, and says what the rocks can tell about where one fossil's
 * time went. The island's rules (a toy of relative time, not geology):
 *
 * 1. Layers stay in order: lower is older, and the order inside a cliff never changes.
 * 2. The same picture means the same time: each island creature lived at one time only.
 * 3. A wavy line is rock the sea took: at least one of the other cliff's layers belongs in that gap.
 * 4. (Level 2) The dark stripe fell on the whole island in one day, so it marks one time wherever it is.
 * 5. (Level 3) No wavy line, no lost layers: a cliff with no wavy line kept every layer, row for row with Gull Cliff.
 *
 * Rows are numbered 1–6 from the bottom (1–7 at level 4); Shell Cove's pieces are 0 (bottom), 1 (the plain middle) and 2
 * (top). At level 4 the plain middle piece is two layers thick: a placement stores each piece's bottom row, and the order
 * and wavy-line checks read from a piece's top row to the next piece's bottom row.
 */

export const PICTURES = ['curl', 'fan', 'ribbon', 'dot'] as const;
export type Picture = (typeof PICTURES)[number];

/** What the pet calls each invented creature. */
export const CREATURE: Record<Picture, string> = {
  curl: 'curl shell',
  fan: 'fan fern',
  ribbon: 'ribbon fish',
  dot: 'dot snail',
};

export interface Layer {
  picture: Picture | null;
  stripe?: boolean;
}
/**
 * Levels 1–2: the lost fossil on row 3 (`low`) or 4 (`high`). Level 3: `p2` on row 2 (`early`) or 5 (`late`). Level 4: `p2`
 * on row 2 (`low-gap`), 3 (`low-split`), 4 (`middle-mud`), 5 (`high-split`) or 6 (`high-gap`).
 */
export type Layout =
  'low' | 'high' | 'early' | 'late' | 'low-gap' | 'low-split' | 'middle-mud' | 'high-split' | 'high-gap';
/** Level 4's five rows for the lost fossil, rows 2–6 in order. */
export const THICK_LAYOUTS: readonly Layout[] = [
  'low-gap',
  'low-split',
  'middle-mud',
  'high-split',
  'high-gap',
];
export type Placement = readonly [number, number, number];
/** Levels 1–2: where the lost fossil's time went. Level 3: the row the new creature's piece sits on. */
export type Story = 'in-the-mud' | 'washed-away' | 'row-3' | 'row-4';
/** A level-2 look card, or a level-3 cliff card (laid beside Gull Cliff instead of looked through). */
export type LookId = 'lens-mud' | 'lens-wavy' | 'lens-shell' | CliffId;
export const LOOKS: readonly LookId[] = ['lens-mud', 'lens-wavy', 'lens-shell'];
/** Level 3's three other cliffs: one ties the new creature in, one floats free, one never kept it. */
export type CliffId = 'cliff-both' | 'cliff-new' | 'cliff-old';
export const CLIFFS: readonly CliffId[] = ['cliff-both', 'cliff-new', 'cliff-old'];
export const CLIFF_NAME: Record<CliffId, string> = {
  'cliff-both': 'Driftwood Point',
  'cliff-new': 'Kelp Ledge',
  'cliff-old': 'Pebble Bluff',
};
export const isCliff = (x: string): x is CliffId => (CLIFFS as readonly string[]).includes(x);

export interface Case {
  level: number;
  /** `[p1, p2, p3]`: p1 and p3 are at both cliffs; p2 is the lost one, only at Gull Cliff. */
  pictures: readonly [Picture, Picture, Picture];
  layout: Layout;
  /** Level 2: whether Shell Cove's plain piece carries the dark stripe. */
  stripe: boolean;
  /** The look cards (level 2) or cliff cards (level 3), left to right. */
  looks: readonly LookId[];
  /** Level 3: the creature Gull Cliff never kept, on Shell Cove's middle piece, and the row it belongs on. */
  q?: Picture;
  qRow?: number;
}

export const ROWS = 6;
/** Shell Cove's wavy lines: above piece 0 and above piece 1. */
export const GAPS = [0, 1] as const;

/** Gull Cliff's layer count: seven at level 4 (room for the thick piece to fit two ways), six before. */
export const rowCount = (c: Case | number): number => ((typeof c === 'number' ? c : c.level) >= 4 ? 7 : ROWS);

/** How many rows Shell Cove's piece covers: the plain middle piece is two layers thick at level 4. */
export const pieceSpan = (c: Case | number, index: number): number =>
  (typeof c === 'number' ? c : c.level) >= 4 && index === 1 ? 2 : 1;

/** The top row a piece covers in a placement. */
export const topRow = (c: Case | number, rows: Placement, index: number): number =>
  rows[index] + pieceSpan(c, index) - 1;

/** Whether the wavy line above piece `g` is squeezed: fewer than one whole row between its top and the next piece. */
const squeezed = (c: Case | number, rows: Placement, g: number): boolean =>
  rows[g + 1] - topRow(c, rows, g) < 2;

/** Gull Cliff's row of the lost fossil (`p2`). */
export function lostRow(c: Case): number {
  const thick = THICK_LAYOUTS.indexOf(c.layout);
  if (thick >= 0) return thick + 2;
  return c.layout === 'low' ? 3 : c.layout === 'high' ? 4 : c.layout === 'early' ? 2 : 5;
}

/** Gull Cliff, bottom to top. */
export function gull(c: Case): Layer[] {
  const [p1, p2, p3] = c.pictures;
  const n = rowCount(c);
  const rows: Layer[] = Array.from({ length: n }, () => ({ picture: null }));
  rows[0] = { picture: p1 };
  rows[lostRow(c) - 1] = { picture: p2, stripe: c.level === 2 || undefined };
  rows[n - 1] = { picture: p3 };
  return rows;
}

/** Shell Cove's three pieces, bottom to top. */
export function cove(c: Case): Layer[] {
  return [
    { picture: c.pictures[0] },
    { picture: c.level === 3 ? (c.q ?? null) : null, stripe: c.level === 2 ? c.stripe : undefined },
    { picture: c.pictures[2] },
  ];
}

/** The Gull Cliff row with this picture. */
export const twinRow = (c: Case, p: Picture): number => gull(c).findIndex((l) => l.picture === p) + 1;

export type Reason = 'out-of-order' | 'picture-off-twin' | 'wavy-squeezed' | 'stripe' | 'cliff-tie';

/** Whether Shell Cove's piece `i` carries the level-3 creature Gull Cliff never kept (it has no twin row). */
const isNew = (c: Case, i: number): boolean => c.level === 3 && i === 1;

/**
 * What is red about a placement, first reason first: the order, then a picture off its twin, then a squeezed wavy line,
 * then (after the stripe look) the stripe. Empty when it fits.
 */
export function problems(
  c: Case,
  rows: Placement,
  looked = false,
): { reason: Reason; piece?: number; gap?: number }[] {
  const out: { reason: Reason; piece?: number; gap?: number }[] = [];
  const pieces = cove(c);
  for (let i = 0; i < 2; i++)
    if (rows[i + 1] <= topRow(c, rows, i)) out.push({ reason: 'out-of-order', piece: i + 1 });
  pieces.forEach((p, i) => {
    if (p.picture && !isNew(c, i) && rows[i] !== twinRow(c, p.picture))
      out.push({ reason: 'picture-off-twin', piece: i });
  });
  for (const g of GAPS) if (squeezed(c, rows, g)) out.push({ reason: 'wavy-squeezed', gap: g });
  // Level 3: once Driftwood Point is laid (`looked`), the new creature's piece belongs beside its row.
  if (looked && c.level === 3 && rows[1] !== c.qRow) out.push({ reason: 'cliff-tie', piece: 1 });
  if (looked && c.level === 2) {
    const striped = lostRow(c);
    if (c.stripe !== (rows[1] === striped)) out.push({ reason: 'stripe', piece: 1 });
  }
  return out;
}

/** Whether the placement keeps every rule. */
export const valid = (c: Case, rows: Placement, looked = false): boolean =>
  problems(c, rows, looked).length === 0;

/** Every valid placement, over the ways to choose three rows of six (seven at level 4, the thick piece fully inside). */
export function alignments(c: Case, looked = false): Placement[] {
  const out: Placement[] = [];
  const n = rowCount(c);
  for (let a = 1; a <= n; a++)
    for (let b = a + 1; b <= n - pieceSpan(c, 1) + 1; b++)
      for (let d = b + 1; d <= n; d++) {
        const p: Placement = [a, b, d];
        if (valid(c, p, looked)) out.push(p);
      }
  return out;
}

/**
 * Where the lost fossil's time went at Shell Cove: into the plain mud piece (any row it covers), or into the rock the sea
 * took. Level 3: the new creature's row.
 */
export const story = (c: Case, rows: Placement): Story =>
  c.level === 3
    ? rows[1] === 3
      ? 'row-3'
      : 'row-4'
    : lostRow(c) >= rows[1] && lostRow(c) <= topRow(c, rows, 1)
      ? 'in-the-mud'
      : 'washed-away';

/** Level 4: whether the two fits tell different stories (so the answer is Can't tell). Levels 1: always. */
export const splitStories = (c: Case): boolean => new Set(alignments(c).map((p) => story(c, p))).size > 1;

/** The answer levels 1 and 4 support once every fit is stamped: Can't tell when the fits disagree, else their story. */
export const plainAnswer = (c: Case): Claim => (splitStories(c) ? 'cant-tell' : story(c, alignments(c)[0]));

/** Levels 1 and 4 share level 1's screen and steps: arrange every fit, then claim. */
export const plainLevel = (level: number): boolean => level < 2 || level >= 4;

/** The placement that tells a story (the two fits differ only in the plain piece's row). */
export function placementFor(c: Case, s: Story, looked = false): Placement | null {
  return (
    alignments(c, looked).find((p) => story(c, p) === s) ??
    alignments(c, false).find((p) => story(c, p) === s) ??
    null
  );
}

/** Whether a look's result changes which placements fit. Only looking inside the plain mud can; at level 3 only Driftwood Point. */
export function informative(c: Case, look: LookId): boolean {
  if (plainLevel(c.level)) return false;
  if (c.level === 3) return look === 'cliff-both';
  if (look !== 'lens-mud') return false;
  return alignments(c, true).length !== alignments(c, false).length;
}

export const samePlacement = (a: Placement, b: Placement) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/* Ties ------------------------------------------------------------------------------------------- */

export interface Tie {
  piece: number;
  from: number;
  to: number;
  green: boolean;
}
export interface Band {
  gap: number;
  red: boolean;
}
export interface Ties {
  ties: Tie[];
  bands: Band[];
  stripe: Tie | null;
}

/**
 * The marks between the cliffs: a tie from each pictured piece to its twin row (green and level beside it, red and slanted
 * not), a band at each wavy line (red when it is squeezed or the pieces are out of order), and after a stripe look, a dark
 * tie from the plain piece to the striped row (red when the stripe and the row disagree).
 */
export function ties(c: Case, rows: Placement, looked = false): Ties {
  const pieces = cove(c);
  const out: Tie[] = [];
  pieces.forEach((p, i) => {
    if (!p.picture) return;
    if (isNew(c, i)) {
      // The new creature has no twin at Gull Cliff: its tie appears only once Driftwood Point ties it in.
      if (looked && c.qRow) out.push({ piece: i, from: rows[i], to: c.qRow, green: rows[i] === c.qRow });
      return;
    }
    const to = twinRow(c, p.picture);
    out.push({ piece: i, from: rows[i], to, green: rows[i] === to });
  });
  const bands = GAPS.map((g) => ({ gap: g, red: squeezed(c, rows, g) }));
  let stripe: Tie | null = null;
  if (looked && c.level === 2) {
    const striped = lostRow(c);
    stripe = { piece: 1, from: rows[1], to: striped, green: c.stripe === (rows[1] === striped) };
  }
  // A broken order always squeezes a band (some neighbouring pair is not two rows apart), so the bands carry it.
  return { ties: out, bands, stripe };
}

/** Whether nothing is red. */
export function allGreen(t: Ties): boolean {
  return t.ties.every((x) => x.green) && t.bands.every((b) => !b.red) && (t.stripe ? t.stripe.green : true);
}

/* Level 3's other cliffs ------------------------------------------------------------------------- */

export interface CliffColumn {
  /** Its layers, bottom to top (no wavy line, so none are missing). */
  layers: Layer[];
  /** The Gull Cliff row its bottom layer settles beside, or null when it shares nothing and could sit anywhere. */
  base: number | null;
}

/** A level-3 cliff card's whole cliff, and where it settles beside Gull Cliff. */
export function cliffColumn(c: Case, id: CliffId): CliffColumn {
  const [, p2, p3] = c.pictures;
  const q = c.q ?? null;
  if (id === 'cliff-new')
    return { layers: [{ picture: null }, { picture: q }, { picture: null }], base: null };
  if (id === 'cliff-old') return { layers: [{ picture: null }, { picture: p3 }], base: 5 };
  const p2Row = lostRow(c),
    qRow = c.qRow ?? 3;
  const lo = Math.min(p2Row, qRow),
    hi = Math.max(p2Row, qRow);
  const layers: Layer[] = [];
  for (let r = lo; r <= hi; r++) layers.push({ picture: r === p2Row ? p2 : r === qRow ? q : null });
  return { layers, base: lo };
}

/** The creatures a cliff kept, bottom to top. */
export const cliffCreatures = (c: Case, id: CliffId): Picture[] =>
  cliffColumn(c, id)
    .layers.map((l) => l.picture)
    .filter((p): p is Picture => !!p);

/* Cases ------------------------------------------------------------------------------------------ */

/** Each level's first round, as the definition describes it. */
export function authored(level: number): Case {
  if (level >= 4)
    return { level: 4, pictures: ['curl', 'fan', 'ribbon'], layout: 'middle-mud', stripe: false, looks: [] };
  if (level >= 3)
    return {
      level: 3,
      pictures: ['curl', 'fan', 'ribbon'],
      q: 'dot',
      layout: 'early',
      qRow: 4,
      stripe: false,
      looks: ['cliff-new', 'cliff-both', 'cliff-old'],
    };
  return level >= 2
    ? {
        level: 2,
        pictures: ['dot', 'curl', 'ribbon'],
        layout: 'high',
        stripe: true,
        looks: ['lens-wavy', 'lens-mud', 'lens-shell'],
      }
    : { level: 1, pictures: ['curl', 'fan', 'ribbon'], layout: 'low', stripe: false, looks: [...LOOKS] };
}

export function makeCase(level: number, rng: Rng, first = false): Case {
  const lv = Math.max(1, Math.min(4, level));
  if (first) return authored(lv);
  if (lv === 4) {
    const pool = rng.shuffle([...PICTURES]);
    return {
      level: 4,
      pictures: [pool[0], pool[1], pool[2]],
      layout: rng.pick(THICK_LAYOUTS),
      stripe: false,
      looks: [],
    };
  }
  if (lv === 3) {
    const pool = rng.shuffle([...PICTURES]);
    return {
      level: 3,
      pictures: [pool[0], pool[1], pool[2]],
      q: pool[3],
      layout: rng.chance(0.5) ? 'early' : 'late',
      qRow: rng.chance(0.5) ? 3 : 4,
      stripe: false,
      looks: rng.shuffle([...CLIFFS]),
    };
  }
  const pool = rng.shuffle([...PICTURES]);
  const pictures: [Picture, Picture, Picture] = [pool[0], pool[1], pool[2]];
  const layout: Layout = rng.chance(0.5) ? 'low' : 'high';
  const stripe = lv >= 2 ? rng.chance(0.5) : false;
  return { level: lv, pictures, layout, stripe, looks: rng.shuffle([...LOOKS]) };
}

/* A round ---------------------------------------------------------------------------------------- */

export type Step = 'arrange' | 'look' | 'claim';
export type Claim = Story | 'cant-tell';

export interface RoundState {
  c: Case;
  level: number;
  rows: [number, number, number];
  /** The stamped story cards, in order. */
  stamped: Placement[];
  /** The informative look has been made (level 2), or Driftwood Point laid (level 3). */
  looked: boolean;
  misses: number;
  hints: number;
  stepMisses: Record<Step, number>;
  hinted: Set<Step>;
  done: boolean;
}

/** The start: the pictured pieces beside their twins, the plain piece on row 2 at level 1 (so a wavy line is already red), on the lower fit at level 2 with both stories stamped. */
export function roundState(c: Case): RoundState {
  const fits = alignments(c);
  const s: RoundState = {
    c,
    level: c.level,
    rows: [1, 2, rowCount(c)],
    stamped: [],
    looked: false,
    misses: 0,
    hints: 0,
    stepMisses: { arrange: 0, look: 0, claim: 0 },
    hinted: new Set(),
    done: false,
  };
  if (c.level === 2) {
    s.rows = [...fits[0]] as [number, number, number];
    s.stamped = [...fits];
  }
  return s;
}

/** The step the round is on: arranging (level 1 until both stories are stamped), looking (level 2 until the stripe look), then claiming. */
export function currentStep(s: RoundState): Step {
  if (s.level === 3) return s.stamped.length < 2 ? 'arrange' : s.looked ? 'claim' : 'look';
  if (s.level === 2) return s.looked ? 'claim' : 'look';
  return s.stamped.length < 2 ? 'arrange' : 'claim';
}

/** A miss on a step; true when it is that step's second, so its target glows (one hint). */
function miss(s: RoundState, step: Step): boolean {
  s.misses++;
  s.stepMisses[step]++;
  if (s.stepMisses[step] >= 2 && !s.hinted.has(step)) {
    s.hinted.add(step);
    s.hints++;
    return true;
  }
  return false;
}

/** Move a piece's bottom to a row (always free), keeping a thick piece inside the column. Rows can coincide, which is red. */
export function move(s: RoundState, piece: number, row: number) {
  if (s.done) return;
  s.rows[piece] = Math.max(1, Math.min(rowCount(s.c) - pieceSpan(s.c, piece) + 1, Math.round(row)));
}

export type FitsResult =
  | { kind: 'ignored' }
  | { kind: 'red'; reason: Reason; glow: boolean }
  | { kind: 'already'; index: number }
  | { kind: 'stamped'; story: Story; index: number };

/** It fits (levels 1, 3 and 4): stamp a story card when nothing is red, a miss when something is. */
export function fits(s: RoundState): FitsResult {
  if (s.done || s.level === 2 || s.stamped.length >= 2) return { kind: 'ignored' };
  const p = problems(s.c, s.rows);
  if (p.length) return { kind: 'red', reason: p[0].reason, glow: miss(s, 'arrange') };
  const index = s.stamped.findIndex((x) => samePlacement(x, s.rows));
  if (index >= 0) return { kind: 'already', index };
  s.stamped.push([...s.rows] as Placement);
  return { kind: 'stamped', story: story(s.c, s.rows), index: s.stamped.length - 1 };
}

export type ClaimResult =
  | { kind: 'ignored' }
  /** Level 1 Can't tell with one card: maybe, look for another fit. Free. */
  | { kind: 'maybe' }
  /** Level 2 before the look: not yet, pick a look. Level 3 before Driftwood Point: not from these two cliffs. Free. */
  | { kind: 'not-yet' }
  /** Level 3, Can't tell after Driftwood Point tied the new creature in. A miss. */
  | { kind: 'tied-now'; glow: boolean }
  /** Level 1, a story claimed with one card: the other fit is shown and stamped with help. A miss. */
  | { kind: 'other-fits'; placement: Placement; glow: boolean }
  /** Level 1, a story claimed when both are stamped; level 4, the same when the two fits disagree. A miss. */
  | { kind: 'both-fit'; glow: boolean }
  /** Level 4, Can't tell when both fits tell the same story. A miss. */
  | { kind: 'same-story'; glow: boolean }
  /** Level 2 after the look: Can't tell, or the story it ruled out. A miss; the piece shows that story's red. */
  | { kind: 'ruled-out'; placement: Placement; glow: boolean }
  | { kind: 'right'; claim: Claim };

/** Claim what the rocks can tell. */
export function claim(s: RoundState, what: Claim): ClaimResult {
  if (s.done) return { kind: 'ignored' };
  if (plainLevel(s.level)) {
    if (s.stamped.length === 0) return { kind: 'ignored' };
    const answer = plainAnswer(s.c);
    if (what === 'cant-tell') {
      if (s.stamped.length < 2) return { kind: 'maybe' };
      if (answer !== 'cant-tell') return { kind: 'same-story', glow: miss(s, 'claim') };
      s.done = true;
      return { kind: 'right', claim: what };
    }
    if (!s.stamped.some((p) => story(s.c, p) === what)) return { kind: 'ignored' };
    if (s.stamped.length >= 2 && what === answer) {
      s.done = true;
      return { kind: 'right', claim: what };
    }
    const glow = miss(s, 'claim');
    if (s.stamped.length < 2) {
      const other = alignments(s.c).find((p) => !s.stamped.some((x) => samePlacement(x, p)))!;
      s.stamped.push(other);
      s.rows = [...other] as [number, number, number];
      return { kind: 'other-fits', placement: other, glow };
    }
    return { kind: 'both-fit', glow };
  }
  if (s.level === 3) {
    if (s.stamped.length === 0) return { kind: 'ignored' };
    if (s.stamped.length < 2) return what === 'cant-tell' ? { kind: 'maybe' } : { kind: 'ignored' };
    if (!s.looked) return { kind: 'not-yet' };
    if (what === 'cant-tell') return { kind: 'tied-now', glow: miss(s, 'claim') };
  } else if (!s.looked) return { kind: 'not-yet' };
  const survivor = story(s.c, alignments(s.c, true)[0]);
  if (what === survivor) {
    s.done = true;
    return { kind: 'right', claim: what };
  }
  const glow = miss(s, 'claim');
  // Can't tell or the wrong story: show the ruled-out story's placement, the one with the red stripe (or cliff) tie.
  const other: Story =
    s.level === 3
      ? survivor === 'row-3'
        ? 'row-4'
        : 'row-3'
      : survivor === 'in-the-mud'
        ? 'washed-away'
        : 'in-the-mud';
  const shown = placementFor(s.c, other)!;
  s.rows = [...shown] as [number, number, number];
  return { kind: 'ruled-out', placement: shown, glow };
}

export type LookResult =
  | { kind: 'ignored' }
  | { kind: 'informative'; stripe: boolean }
  | { kind: 'useless'; look: LookId; glow: boolean };

/** Commit a look (level 2) or lay a cliff (level 3). Only the look inside the plain mud, or Driftwood Point, can tell the stories apart; another is a miss. */
export function commitLook(s: RoundState, look: LookId): LookResult {
  if (s.done || plainLevel(s.level) || s.looked || currentStep(s) !== 'look') return { kind: 'ignored' };
  if (informative(s.c, look)) {
    s.looked = true;
    return { kind: 'informative', stripe: s.c.stripe };
  }
  return { kind: 'useless', look, glow: miss(s, 'look') };
}

/** Asked-for help: glow the current step's target, counting one hint per step at most. True when it counted. */
export function help(s: RoundState): boolean {
  if (s.done) return false;
  const step = currentStep(s);
  if (s.hinted.has(step)) return false;
  s.hinted.add(step);
  s.hints++;
  return true;
}

export type GlowTarget =
  { kind: 'fit'; placement: Placement } | { kind: 'look'; look: LookId } | { kind: 'claim'; claim: Claim };

/** What glows for a step: a fit not yet stamped, the mud look, or the right claim. */
export function glowTarget(s: RoundState, step: Step = currentStep(s)): GlowTarget | null {
  if (s.done) return null;
  if (step === 'arrange') {
    const p = alignments(s.c).find((x) => !s.stamped.some((y) => samePlacement(x, y)));
    return p ? { kind: 'fit', placement: p } : null;
  }
  if (step === 'look')
    return s.looked ? null : { kind: 'look', look: s.level === 3 ? 'cliff-both' : 'lens-mud' };
  if (plainLevel(s.level)) return { kind: 'claim', claim: plainAnswer(s.c) };
  return { kind: 'claim', claim: story(s.c, alignments(s.c, true)[0]) };
}

/** The glow on screen now: the current step's target once that step has been hinted. */
export function glowing(s: RoundState): GlowTarget | null {
  const step = currentStep(s);
  return s.hinted.has(step) ? glowTarget(s, step) : null;
}

/* Levels ----------------------------------------------------------------------------------------- */

export interface Plan {
  id: number;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { id: 1, name: 'Two stories: every way the broken cliff fits, then whether the rocks can tell' },
  {
    id: 2,
    name: 'One more look: pick the look that tells two stories apart, then the story that still fits',
  },
  { id: 3, name: 'A third cliff: a creature Gull Cliff never kept, and the cliff that can tie it in' },
  {
    id: 4,
    name: 'A thick plain piece: a two-row mud piece leaves two fits, and sometimes both tell the same story',
  },
];

export const LEVELS: BandLevels = { school: { min: 1, max: 4 }, grownup: { min: 1, max: 4 } };
export const planFor = (level: number): Plan => PLANS[Math.max(0, Math.min(PLANS.length - 1, level - 1))];

/* Layout ----------------------------------------------------------------------------------------- */

export interface Pt {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ROW_H = 100;
export const COL_W = 180;
export const BTN_W = 200;
export const BTN_H = 100;
export const CARD_W = 200;
export const CARD_H = 110;
export const LOOK_W = 150;
export const LOOK_H = 120;
export const SLOT_W = 160;
export const SLOT_H = 130;
export const LENS_R = 150;

export interface LayersLayout {
  portrait: boolean;
  /** Gull Cliff's layer count (7 at level 4, else 6). */
  rows: number;
  /** The two columns' left edges and the bottom of row 1. */
  gullX: number;
  coveX: number;
  bottom: number;
  /** It fits (level 1) or Look (level 2), centered. */
  action: Pt;
  /** The two story cards, which are also their claim buttons. */
  cards: Pt[];
  cantTell: Pt;
  /** Level 2: the three look cards and the slot. */
  looks: Pt[];
  slot: Pt;
  lens: Pt;
  /** Level 3: the laid cliff's column (rows 1–6 tall), left of Gull Cliff; it shows only while the cliff cards are hidden. */
  third: Rect;
}

export const THIRD_W = 120;

export const petCorner = (v: View): Rect => ({ x: 0, y: v.h - 205, w: 200, h: 205 });
export const shellButtons = (v: View): Rect[] => [
  { x: 0, y: 0, w: 130, h: 130 },
  { x: v.w - 130, y: 0, w: 130, h: 130 },
];

/** The centre of a row (1–6, or 1–7 at level 4, bottom to top). */
export const rowY = (L: LayersLayout, row: number): number => L.bottom - (row - 0.5) * ROW_H;

/** The centre of a piece whose bottom sits on `row` and that covers `span` rows. */
export const pieceY = (L: LayersLayout, row: number, span = 1): number =>
  L.bottom - (row - 1 + span / 2) * ROW_H;

/** The bottom row for a piece covering `span` rows whose centre is at a height, clamped so it stays in the column. */
export const nearestRow = (L: LayersLayout, y: number, span = 1): number =>
  Math.max(
    1,
    Math.min(L.rows - span + 1, Math.round((L.bottom - (y + ((span - 1) * ROW_H) / 2)) / ROW_H + 0.5)),
  );

export function layersLayout(v: View, level: number): LayersLayout {
  const portrait = v.h > v.w;
  const rows = rowCount(level);
  // Levels 2 and 3 have look or cliff cards; levels 1 and 4 share level 1's plain screen.
  const cards = level === 2 || level === 3;
  if (portrait) {
    // Held upright (768 wide, tall): the buttons and cards stand up from the bottom edge where a thumb rests, the two
    // columns sit right above them. Level 2 pushes the columns to the right edge so the look cards and the slot wait
    // on their left, clear of Home.
    const mid = v.w / 2;
    const t2 = v.h - 24 - CARD_H / 2;
    const t1 = t2 - CARD_H / 2 - 20 - BTN_H / 2;
    const bottom = t1 - BTN_H / 2 - 30;
    const top = bottom - rows * ROW_H;
    const coveX = cards ? v.w - 24 - COL_W : mid + 40;
    const gullX = coveX - 80 - COL_W;
    const lx = 195;
    return {
      portrait,
      rows,
      gullX,
      coveX,
      bottom,
      action: { x: mid - 120, y: t1 },
      cantTell: { x: mid + 120, y: t1 },
      cards: [
        { x: mid - 120, y: t2 },
        { x: mid + 120, y: t2 },
      ],
      looks: [0, 1, 2].map((i) => ({ x: lx, y: top + LOOK_H / 2 + 10 + i * (LOOK_H + 20) })),
      slot: { x: lx, y: top + LOOK_H / 2 + 10 + 3 * (LOOK_H + 20) + 10 },
      lens: { x: mid, y: top + 250 },
      third: { x: 160, y: top, w: THIRD_W, h: ROWS * ROW_H },
    };
  }
  const ox = Math.max(0, (v.w - 1024) / 2);
  // Level 3 shifts both columns 40 right so the laid cliff fits between the cards' strip and Gull Cliff.
  const shift = level === 3 ? 40 : 0;
  const gullX = ox + 300 + shift,
    coveX = ox + 560 + shift;
  const bottom = (level >= 4 ? 50 : 80) + rows * ROW_H;
  const rx = Math.min(v.w - 30 - BTN_W / 2, ox + 900);
  const lx = ox + 50 + LOOK_W / 2;
  // Level 2 stacks the slot and Look above the cards in the right column; the look cards wait on the left, above the pet.
  const y0 = cards ? 145 + SLOT_H + 10 : 145;
  return {
    portrait,
    rows,
    gullX,
    coveX,
    bottom,
    action: { x: rx, y: y0 + BTN_H / 2 },
    cards: [
      { x: rx, y: y0 + BTN_H + 12 + CARD_H / 2 },
      { x: rx, y: y0 + BTN_H + 24 + CARD_H * 1.5 },
    ],
    cantTell: { x: rx, y: y0 + BTN_H + 36 + CARD_H * 2 + BTN_H / 2 },
    looks: [0, 1, 2].map((i) => ({ x: lx, y: 145 + LOOK_H / 2 + i * (LOOK_H + 12) })),
    slot: { x: rx, y: 145 + SLOT_H / 2 },
    lens: { x: coveX - 40, y: 250 },
    third: { x: ox + 200, y: bottom - ROWS * ROW_H, w: THIRD_W, h: ROWS * ROW_H },
  };
}
