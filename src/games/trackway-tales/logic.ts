/**
 * Trackway Tales: an invented two-footed mud walker left a line of footprints in dried mud. Movement cards
 * each propose how it moved; a card's replay stamps ghost prints by a fixed toy model, and a card is kept
 * only when its prints reproduce every visible mark. At level 3 a puddle hides the middle, and when two
 * cards leave the very same marks, Can't tell is the answer. At level 4 the walker went out along the upper
 * lane, turned round and came back along the lower one, and the cards differ by where it turned. Nothing is
 * inferred about species, speed or mood.
 *
 * The toy model, as the study card states it: a walk is one foot then the other, a hop is both together,
 * standing still leaves no mark. Marks are stored by screen half (row 0 above the lane's centre line, row 1
 * below): a creature walking right has its left foot on the upper half, one walking left on the lower half,
 * so walking either way presses the same pads and only the toes differ.
 */
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/* The model -------------------------------------------------------------------------------------- */

export type Heading = 1 | -1;
export type Row = 0 | 1;
/** 0 the way out (the only lane at levels 1–3), 1 the way back after a turn (level 4). */
export type Lane = 0 | 1;
/** Who pressed a mark: 0 the gray mud walker (every level), 1 the little walker (level 5). Absent means 0. */
export type Maker = 0 | 1;
export interface Mark {
  lane: Lane;
  col: number;
  row: Row;
  heading: Heading;
  maker?: Maker;
}
/** A place on the mud: a column of one lane (and, at level 5, one walker's prints there). */
export interface Spot {
  lane: Lane;
  col: number;
  maker?: Maker;
}
export const makerOf = (x: { maker?: Maker }): Maker => x.maker ?? 0;
export type Gait = 'walk' | 'hop' | 'stand';
export interface Segment {
  gait: Gait;
  count: number;
}
export type MoveId =
  | 'walk'
  | 'hop'
  | 'walk-back'
  | 'hop-back'
  | 'walk-stand-walk'
  | 'walk-then-hop'
  | 'turn-shell'
  | 'turn-stick'
  | 'turn-fern'
  | 'turn-rock'
  | PairId;
/** Level 5's cards: one existing movement for the big walker and one for the little walker. */
export type PairId =
  | 'walk+walk-back'
  | 'walk-back+walk'
  | 'walk+hop-back'
  | 'hop+walk-then-hop'
  | 'hop+walk'
  | 'walk+walk-then-hop';
export interface Movement {
  id: MoveId;
  name: string;
  heading: Heading;
  segments: readonly Segment[];
  /** A walk that turns round at this column and walks back along lane 1 (level 4). */
  turnAt?: number;
  /** A pair card (level 5): the little walker's movement, stamped after the big one's with maker 1. */
  little?: MoveId;
}

/** Level 4's landmarks along the strip's top edge, each over the column a turn card turns at. */
export type Landmark = 'shell' | 'stick' | 'fern' | 'rock';
export const LANDMARKS: readonly { id: Landmark; col: number }[] = [
  { id: 'shell', col: 3 },
  { id: 'stick', col: 5 },
  { id: 'fern', col: 6 },
  { id: 'rock', col: 7 },
];
const turn = (id: Landmark): Movement => ({
  id: `turn-${id}`,
  name: `turned round at the ${id}`,
  heading: 1,
  segments: [{ gait: 'walk', count: 16 }],
  turnAt: LANDMARKS.find((l) => l.id === id)!.col,
});
/** The landmark a turn card turns at, or null for a card that does not turn. */
export const landmarkOf = (id: MoveId): Landmark | null =>
  id.startsWith('turn-') ? (id.slice('turn-'.length) as Landmark) : null;

/** A pair card: the big walker's movement with the little walker's beside it. */
function pair(big: MoveId, little: MoveId, name: string): Movement {
  return { ...SINGLE[big], id: `${big}+${little}` as PairId, name, little };
}
/** The big walker's movement of a card (the card itself unless it is a pair). */
export const bigOf = (m: Movement): Movement => (m.little ? SINGLE[m.id.split('+')[0] as MoveId] : m);
/** The little walker's movement of a pair card, or null. */
export const littleOf = (m: Movement): Movement | null => (m.little ? SINGLE[m.little] : null);
export const isPair = (id: MoveId): id is PairId => id.includes('+');

/**
 * The six authored movements. A single-gait movement carries on to the end of any strip (its count is the
 * eight-column strip's), so `walk` and `hop` cover the same span on 4, 6 and 8 columns.
 */
const SINGLE: Record<string, Movement> = {
  walk: { id: 'walk', name: 'walked', heading: 1, segments: [{ gait: 'walk', count: 8 }] },
  hop: { id: 'hop', name: 'hopped', heading: 1, segments: [{ gait: 'hop', count: 4 }] },
  'walk-back': {
    id: 'walk-back',
    name: 'walked the other way',
    heading: -1,
    segments: [{ gait: 'walk', count: 8 }],
  },
  'hop-back': {
    id: 'hop-back',
    name: 'hopped the other way',
    heading: -1,
    segments: [{ gait: 'hop', count: 4 }],
  },
  'walk-stand-walk': {
    id: 'walk-stand-walk',
    name: 'walked, stopped to look, walked on',
    heading: 1,
    segments: [
      { gait: 'walk', count: 4 },
      { gait: 'stand', count: 1 },
      { gait: 'walk', count: 4 },
    ],
  },
  'walk-then-hop': {
    id: 'walk-then-hop',
    name: 'walked, then hopped',
    heading: 1,
    segments: [
      { gait: 'walk', count: 3 },
      { gait: 'hop', count: 3 },
    ],
  },
  'turn-shell': turn('shell'),
  'turn-stick': turn('stick'),
  'turn-fern': turn('fern'),
  'turn-rock': turn('rock'),
};
export const MOVEMENTS: Record<MoveId, Movement> = {
  ...(SINGLE as Record<Exclude<MoveId, PairId>, Movement>),
  'walk+walk-back': pair('walk', 'walk-back', 'the big one walked this way, the little one walked back'),
  'walk-back+walk': pair('walk-back', 'walk', 'the big one walked back, the little one walked this way'),
  'walk+hop-back': pair('walk', 'hop-back', 'the big one walked, the little one hopped back'),
  'hop+walk-then-hop': pair('hop', 'walk-then-hop', 'the big one hopped, the little one walked, then hopped'),
  'hop+walk': pair('hop', 'walk', 'the big one hopped, the little one walked'),
  'walk+walk-then-hop': pair(
    'walk',
    'walk-then-hop',
    'the big one walked, the little one walked, then hopped',
  ),
};
export const MOVE_IDS = Object.keys(MOVEMENTS) as MoveId[];

/** One contact with the ground, in order: a walk step leaves one mark, a hop two, a stand none (it pauses where it is). */
export interface Contact {
  col: number;
  marks: Mark[];
  gait: Gait;
}

/** The row a foot lands on: the left foot is on the upper half walking right, on the lower half walking left. */
const rowOf = (left: boolean, heading: Heading): Row => ((left ? 0 : 1) ^ (heading === 1 ? 0 : 1)) as Row;

/**
 * Every contact a movement makes on a strip of `cols` columns, from column 0 (or the last column walking left).
 * A turning walk goes out along lane 0 to its turn column, then back along lane 1 to column 0, one foot per
 * column, the feet still alternating across the turn.
 */
export function contacts(m: Movement, cols: number): Contact[] {
  const little = littleOf(m);
  if (little)
    return [
      ...contacts(bigOf(m), cols),
      ...contacts(little, cols).map((c) => ({
        ...c,
        marks: c.marks.map((x) => ({ ...x, maker: 1 as Maker })),
      })),
    ];
  if (m.turnAt !== undefined) {
    const t = Math.min(m.turnAt, cols - 1);
    const path: { lane: Lane; col: number; heading: Heading }[] = [
      ...Array.from({ length: t + 1 }, (_, c) => ({ lane: 0 as Lane, col: c, heading: 1 as Heading })),
      ...Array.from({ length: t + 1 }, (_, i) => ({ lane: 1 as Lane, col: t - i, heading: -1 as Heading })),
    ];
    return path.map((p, i) => ({
      col: p.col,
      marks: [{ lane: p.lane, col: p.col, row: rowOf(i % 2 === 0, p.heading), heading: p.heading }],
      gait: 'walk',
    }));
  }
  const out: Contact[] = [];
  const h = m.heading;
  let i = 0; // columns advanced
  let left = true; // the next walking foot
  const colAt = (k: number) => (h === 1 ? k : cols - 1 - k);
  for (const s of m.segments) {
    for (let n = 0; n < s.count; n++) {
      if (s.gait === 'stand') {
        out.push({ col: colAt(Math.max(0, i - 1)), marks: [], gait: 'stand' });
        continue;
      }
      if (i >= cols) return out;
      const col = colAt(i);
      if (s.gait === 'walk') {
        out.push({ col, marks: [{ lane: 0, col, row: rowOf(left, h), heading: h }], gait: 'walk' });
        left = !left;
        i += 1;
      } else {
        out.push({
          col,
          marks: [
            { lane: 0 as Lane, col, row: rowOf(true, h), heading: h },
            { lane: 0 as Lane, col, row: rowOf(false, h), heading: h },
          ].sort((a, b) => a.row - b.row),
          gait: 'hop',
        });
        i += 2;
      }
    }
  }
  return out;
}

/** The marks a movement leaves, in the order it presses them. */
export const stamp = (m: Movement, cols: number): Mark[] => contacts(m, cols).flatMap((c) => c.marks);

export interface Puddle {
  from: number;
  to: number;
}
export const inPuddle = (col: number, p?: Puddle): boolean => !!p && col >= p.from && col <= p.to;

/** What the mud shows: the marks outside the puddle. */
export interface Observed {
  cols: number;
  marks: Mark[];
  puddle?: Puddle;
}

const key = (m: Mark) => `${makerOf(m)}:${m.lane}:${m.col}:${m.row}:${m.heading}`;
const visible = (marks: Mark[], p?: Puddle) => marks.filter((m) => !inPuddle(m.col, p));

/** A movement fits when its visible stamp is exactly the observed set: same columns, same halves, same toes. */
export function fits(m: Movement, o: Observed): boolean {
  const a = visible(stamp(m, o.cols), o.puddle).map(key).sort();
  const b = o.marks.map(key).sort();
  return a.length === b.length && a.every((k, i) => k === b[i]);
}

export type Mismatch = 'extra' | 'missing' | 'toe';

/**
 * The visible spots in a movement's path order: lane 0's columns the way it walks (left to right walking right,
 * right to left walking left), then lane 1's back toward column 0. Puddle columns are skipped on both lanes.
 */
export function orderedSpots(m: Movement, o: Observed): Spot[] {
  const little = littleOf(m);
  if (little) {
    const along = (h: Heading, maker: Maker): Spot[] =>
      Array.from({ length: o.cols }, (_, i) => ({
        lane: 0 as Lane,
        col: h === 1 ? i : o.cols - 1 - i,
        maker,
      }));
    return [...along(m.heading, 0), ...along(little.heading, 1)].filter((s) => !inPuddle(s.col, o.puddle));
  }
  const out = Array.from({ length: o.cols }, (_, i) => ({
    lane: 0 as Lane,
    col: m.heading === 1 ? i : o.cols - 1 - i,
  }));
  for (let c = o.cols - 1; c >= 0; c--) out.push({ lane: 1, col: c });
  return out.filter((s) => !inPuddle(s.col, o.puddle));
}

/** How one spot's stamped marks differ from the mud's there, or null when they agree. */
export function columnDiff(m: Movement, o: Observed, spot: Spot): Mismatch | null {
  const at = (x: Mark) =>
    x.lane === spot.lane && x.col === spot.col && (spot.maker === undefined || makerOf(x) === spot.maker);
  const s = stamp(m, o.cols).filter(at);
  const ob = o.marks.filter(at);
  const sRows = new Set(s.map((x) => x.row)),
    oRows = new Set(ob.map((x) => x.row));
  if ([...sRows].some((r) => !oRows.has(r))) return 'extra';
  if ([...oRows].some((r) => !sRows.has(r))) return 'missing';
  for (const x of s) if (ob.find((y) => y.row === x.row)!.heading !== x.heading) return 'toe';
  return null;
}

/** The first visible spot, in the movement's path order, where its marks differ from the mud's. */
export function firstMismatch(m: Movement, o: Observed): (Spot & { kind: Mismatch }) | null {
  for (const spot of orderedSpots(m, o)) {
    const kind = columnDiff(m, o, spot);
    if (kind) return { ...spot, kind };
  }
  return null;
}

/* Cases ------------------------------------------------------------------------------------------ */

export type CaseId =
  | 'L1-walk'
  | 'L1-hop'
  | 'L2-left'
  | 'L2-right'
  | 'L3-pause'
  | 'L3-switch'
  | 'L4-near'
  | 'L4-far'
  | 'L5-cross'
  | 'L5-hidden';
export interface Case {
  id: CaseId;
  level: number;
  cols: number;
  observedFrom: MoveId;
  puddle?: Puddle;
  cards: readonly MoveId[];
}

export const COLS: Record<number, number> = { 1: 4, 2: 6, 3: 8, 4: 8, 5: 8 };

export const CASES: readonly Case[] = [
  { id: 'L1-walk', level: 1, cols: 4, observedFrom: 'walk', cards: ['walk', 'hop'] },
  { id: 'L1-hop', level: 1, cols: 4, observedFrom: 'hop', cards: ['walk', 'hop'] },
  { id: 'L2-left', level: 2, cols: 6, observedFrom: 'walk-back', cards: ['walk', 'walk-back', 'hop-back'] },
  { id: 'L2-right', level: 2, cols: 6, observedFrom: 'walk', cards: ['walk', 'walk-back', 'hop'] },
  {
    id: 'L3-pause',
    level: 3,
    cols: 8,
    observedFrom: 'walk',
    puddle: { from: 3, to: 4 },
    cards: ['walk', 'walk-stand-walk', 'hop'],
  },
  {
    id: 'L3-switch',
    level: 3,
    cols: 8,
    observedFrom: 'walk-then-hop',
    puddle: { from: 3, to: 4 },
    cards: ['walk', 'hop', 'walk-then-hop'],
  },
  {
    id: 'L4-near',
    level: 4,
    cols: 8,
    observedFrom: 'turn-stick',
    puddle: { from: 3, to: 4 },
    cards: ['turn-shell', 'turn-stick', 'walk'],
  },
  {
    id: 'L4-far',
    level: 4,
    cols: 8,
    observedFrom: 'turn-fern',
    puddle: { from: 5, to: 7 },
    cards: ['turn-shell', 'turn-fern', 'turn-rock'],
  },
  {
    id: 'L5-cross',
    level: 5,
    cols: 8,
    observedFrom: 'walk+walk-back',
    cards: ['walk+walk-back', 'walk-back+walk', 'walk+hop-back'],
  },
  {
    id: 'L5-hidden',
    level: 5,
    cols: 8,
    observedFrom: 'hop+walk-then-hop',
    puddle: { from: 3, to: 7 },
    cards: ['hop+walk-then-hop', 'hop+walk', 'walk+walk-then-hop'],
  },
];
export const caseById = (id: CaseId): Case => CASES.find((c) => c.id === id)!;

export function observed(c: Case): Observed {
  return {
    cols: c.cols,
    marks: visible(stamp(MOVEMENTS[c.observedFrom], c.cols), c.puddle),
    puddle: c.puddle,
  };
}

/** The cards whose replay reproduces every visible mark: computed, never authored. */
export const accepted = (c: Case): MoveId[] => c.cards.filter((id) => fits(MOVEMENTS[id], observed(c)));

/** A card on the table: a movement, or Can't tell (levels 3–5). */
export type CardId = MoveId | 'cant-tell';

/** The one fitting card, or Can't tell when two or more fit. */
export function answer(c: Case): CardId {
  const a = accepted(c);
  return a.length >= 2 ? 'cant-tell' : a[0];
}

/* Rounds ----------------------------------------------------------------------------------------- */

export interface Round {
  c: Case;
  /** Left to right; Can't tell, when present, is always last. */
  cards: CardId[];
  /** Levels 2–5: the mark that starts in the magnifier, so one toe is already large (a way-back mark at level 4, a little walker's at 5). */
  magnified: Mark | null;
}

/** Each level's first round of a session, as the definition's walkthrough tells it. */
const AUTHORED: Record<
  number,
  { id: CaseId; cards: MoveId[]; magnified: { lane: Lane; col: number; maker?: Maker } | null }
> = {
  1: { id: 'L1-walk', cards: ['hop', 'walk'], magnified: null },
  2: { id: 'L2-left', cards: ['walk', 'hop-back', 'walk-back'], magnified: { lane: 0, col: 5 } },
  3: { id: 'L3-pause', cards: ['walk-stand-walk', 'hop', 'walk'], magnified: { lane: 0, col: 6 } },
  4: { id: 'L4-near', cards: ['walk', 'turn-shell', 'turn-stick'], magnified: { lane: 1, col: 0 } },
  5: {
    id: 'L5-cross',
    cards: ['walk-back+walk', 'walk+hop-back', 'walk+walk-back'],
    magnified: { lane: 0, col: 0, maker: 1 },
  },
};

export function makeRound(level: number, rng: Rng, first = false): Round {
  const lv = planFor(level).id;
  const withCantTell = (cards: MoveId[]): CardId[] => (lv >= 3 ? [...cards, 'cant-tell'] : cards);
  if (first) {
    const a = AUTHORED[lv];
    const c = caseById(a.id);
    const o = observed(c);
    const at = a.magnified;
    return {
      c,
      cards: withCantTell(a.cards),
      magnified: at
        ? (o.marks.find((m) => m.lane === at.lane && m.col === at.col && makerOf(m) === (at.maker ?? 0)) ??
          null)
        : null,
    };
  }
  const c = rng.pick(CASES.filter((x) => x.level === lv));
  const cards = rng.shuffle([...c.cards]);
  const o = observed(c);
  // At level 4 the magnifier starts on a way-back mark, so the toes that say "back" are shown once.
  // At level 5 it starts on a little walker's mark, so the sorting outline is shown once.
  const pool =
    lv >= 5
      ? o.marks.filter((m) => makerOf(m) === 1)
      : lv >= 4
        ? o.marks.filter((m) => m.lane === 1)
        : o.marks;
  return { c, cards: withCantTell(cards), magnified: lv >= 2 ? rng.pick(pool) : null };
}

/* Accounting ------------------------------------------------------------------------------------- */

export interface RoundState {
  round: Round;
  misses: number;
  hints: number;
  /** A hint has been counted this round (the glow after two misses, or Show a hint). */
  helped: boolean;
  /** Cards a Check has shown not to fit; nothing locks, they can be checked again. */
  eliminated: Set<MoveId>;
  /** At levels 3–4, a fitting card was checked while another fits too, and the second fit was shown. */
  bothShown: boolean;
  done: boolean;
}

export const roundState = (round: Round): RoundState => ({
  round,
  misses: 0,
  hints: 0,
  helped: false,
  eliminated: new Set(),
  bothShown: false,
  done: false,
});

export type CheckResult =
  | { kind: 'empty' }
  | { kind: 'ignored' }
  | { kind: 'right'; card: CardId }
  | { kind: 'both-fit'; other: MoveId }
  | {
      kind: 'wrong';
      card: MoveId;
      lane: Lane;
      col: number;
      /** Whose prints differ first: always 0 below level 5. */
      maker: Maker;
      mismatch: Mismatch;
      glow: boolean;
    }
  | { kind: 'cant-tell-wrong'; fit: MoveId; glow: boolean };

/** A miss; the second one in a round lights the glow and counts the round's one hint. */
function miss(s: RoundState): boolean {
  s.misses++;
  if (s.misses >= 2 && !s.helped) {
    s.helped = true;
    s.hints++;
    return true;
  }
  return false;
}

/** Check the card on the study board. Never a miss: an empty slot, a finished round, a fitting card while another also fits. */
export function check(s: RoundState, card: CardId | null): CheckResult {
  if (s.done) return { kind: 'ignored' };
  if (!card) return { kind: 'empty' };
  const c = s.round.c;
  const fitsNow = accepted(c);
  if (card === 'cant-tell') {
    if (fitsNow.length >= 2) {
      s.done = true;
      return { kind: 'right', card };
    }
    return { kind: 'cant-tell-wrong', fit: fitsNow[0], glow: miss(s) };
  }
  if (fitsNow.includes(card)) {
    if (fitsNow.length >= 2) {
      s.bothShown = true;
      return { kind: 'both-fit', other: fitsNow.find((x) => x !== card)! };
    }
    s.done = true;
    return { kind: 'right', card };
  }
  const mm = firstMismatch(MOVEMENTS[card], observed(c))!;
  s.eliminated.add(card);
  return {
    kind: 'wrong',
    card,
    lane: mm.lane,
    col: mm.col,
    maker: makerOf(mm),
    mismatch: mm.kind,
    glow: miss(s),
  };
}

/** Show a hint: counts at most once per round, and lights the glow. */
export function help(s: RoundState): boolean {
  if (s.done || s.helped) return false;
  s.helped = true;
  s.hints++;
  return true;
}

/** The card that glows once help has been given. */
export const glowing = (s: RoundState): CardId | null => (s.helped && !s.done ? answer(s.round.c) : null);

/**
 * The spot the hint rings on both strips: the earliest visible spot where a card not yet shown wrong stamps
 * differently from the mud (so looking there rules it out), else the earliest where any card differs. Spots
 * are taken in path order along the strip: lane 0 left to right, then lane 1 back toward column 0.
 */
export function informativeSpot(c: Case, remaining: readonly MoveId[]): Spot | null {
  const o = observed(c);
  const wrong = remaining.filter((id) => !fits(MOVEMENTS[id], o));
  const pool = wrong.length ? wrong : c.cards.filter((id) => !fits(MOVEMENTS[id], o));
  // Fixed order: lane 0 left to right, then lane 1; at level 5 the big walker's columns, then the little one's.
  const spots = orderedSpots(MOVEMENTS[c.level >= 5 ? 'walk+walk-then-hop' : 'walk'], o);
  for (const spot of spots) if (pool.some((id) => columnDiff(MOVEMENTS[id], o, spot))) return spot;
  return null;
}

/** The cards still worth a look: those a Check has not shown wrong. */
export const remaining = (s: RoundState): MoveId[] => s.round.c.cards.filter((id) => !s.eliminated.has(id));

/* Plans ------------------------------------------------------------------------------------------ */

export interface Plan {
  id: number;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { id: 1, name: 'Walk or hop? Two replays; pick the one whose footprints match the mud' },
  { id: 2, name: 'Which way? Three replays, two that differ only by the way the toes point' },
  {
    id: 3,
    name: "Can we tell? A puddle hides the middle; one card fits, or two leave the same marks and Can't tell is right",
  },
  { id: 4, name: 'A turn: it walked out and came back; where did it turn round? A puddle can hide the turn' },
  {
    id: 5,
    name: 'Two creatures: big and little prints mixed in the same mud; sort them by size, then say what each did',
  },
];

export const LEVELS: BandLevels = { school: { min: 1, max: 5 }, grownup: { min: 2, max: 5 } };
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

export const STRIP_H = 160;
/** A footprint pad, across. */
export const MARK = 70;
/** The half-height offset of each foot row from the lane's centre line. */
export const ROW_OFF = 40;
export const CARD_W = 140;
export const CARD_H = 240;
/** The round Play button at the foot of each card. */
export const PLAY_R = 52;
export const SLOT_W = 170;
export const SLOT_H = 150;
export const CHECK_W = 170;
export const CHECK_H = 104;
export const LENS_R = 120;

export interface TrackLayout {
  /** The clear practice strip (top) and the mud strip under it. */
  practice: Rect;
  mud: Rect;
  colW: number;
  /** Card centres, left to right, and each card's Play button centre. */
  cards: Pt[];
  plays: Pt[];
  slot: Pt;
  check: Pt;
  lens: Pt;
}

export const petCorner = (v: View): Rect => ({ x: 0, y: v.h - 205, w: 200, h: 205 });
export const shellButtons = (v: View): Rect[] => [
  { x: 0, y: 0, w: 130, h: 130 },
  { x: v.w - 130, y: 0, w: 130, h: 130 },
];

/** The x of a column's centre on a strip. */
export const colX = (L: TrackLayout, col: number): number => L.mud.x + (col + 0.5) * L.colW;
/** The y of a mark's centre on a strip (one lane, levels 1–3). */
export const rowY = (strip: Rect, row: Row): number =>
  strip.y + strip.h / 2 + (row === 0 ? -ROW_OFF : ROW_OFF);

/** Level 4's two lanes split the strip in half; each lane's foot rows sit this far from its centre line. */
export const LANE_ROW_OFF = 20;
/** A level 4 print's scale: 40 units across, so four rows fit the strip without touching. */
export const LANE_PAD = 0.9;
/** The y of a lane's centre line on a strip (two lanes at level 4, else the strip's centre). */
export const laneY = (strip: Rect, lane: Lane, lanes: 1 | 2): number =>
  lanes === 1 ? strip.y + strip.h / 2 : strip.y + (strip.h / 4) * (lane === 0 ? 1 : 3);
/** Level 5: the big walker's rows sit this far out from the centre line, the little walker's this far in. */
export const BIG_ROW_OFF = 52;
export const LITTLE_ROW_OFF = 16;
/** A little walker's print scale (about 42 units long): never smaller, so the two sizes read at a glance. */
export const LITTLE_PAD = 0.6;
/** The y of a mark's centre on a strip with one or two lanes, or (`makers` 2, level 5) two walkers on one lane. */
export const markY = (
  strip: Rect,
  m: { lane: Lane; row: Row; maker?: Maker },
  lanes: 1 | 2,
  makers: 1 | 2 = 1,
): number =>
  makers === 2
    ? strip.y + strip.h / 2 + (m.row === 0 ? -1 : 1) * (makerOf(m) === 1 ? LITTLE_ROW_OFF : BIG_ROW_OFF)
    : lanes === 1
      ? rowY(strip, m.row)
      : laneY(strip, m.lane, 2) + (m.row === 0 ? -LANE_ROW_OFF : LANE_ROW_OFF);
/** How many lanes a level's strips have. */
export const lanesFor = (level: number): 1 | 2 => (planFor(level).id === 4 ? 2 : 1);
/** How many walkers left prints: two at level 5. */
export const makersFor = (level: number): 1 | 2 => (planFor(level).id >= 5 ? 2 : 1);

/**
 * Where the walker is at a place `k` along a movement's path: its column (fractional while walking), lane
 * (0 to 1 while it swings round) and heading. A turning walk's `k` counts out along lane 0 (k = column) and
 * on round the turn back along lane 1 (k = 2t + 1 − column); any other movement's `k` counts columns its way.
 */
export function pathPoint(
  m: Movement,
  cols: number,
  k: number,
): { col: number; lane: number; heading: Heading } {
  if (m.turnAt === undefined) return { col: m.heading === 1 ? k : cols - 1 - k, lane: 0, heading: m.heading };
  const t = Math.min(m.turnAt, cols - 1);
  if (k <= t) return { col: k, lane: 0, heading: 1 };
  if (k < t + 1) return { col: t, lane: k - t, heading: k - t < 0.5 ? 1 : -1 };
  return { col: 2 * t + 1 - k, lane: 1, heading: -1 };
}
/** The place along a movement's path of one of its marks. */
export const pathK = (m: Movement, cols: number, s: Spot): number =>
  m.turnAt !== undefined
    ? s.lane === 0
      ? s.col
      : 2 * Math.min(m.turnAt, cols - 1) + 1 - s.col
    : m.heading === 1
      ? s.col
      : cols - 1 - s.col;
/** The last place along a movement's path: where the walker stands when a replay ends. */
export const pathEnd = (m: Movement, cols: number): number =>
  m.turnAt !== undefined ? 2 * Math.min(m.turnAt, cols - 1) + 1 : cols - 1;

/** The column nearest an x, clamped to the strip. */
export const nearestCol = (L: TrackLayout, x: number, cols: number): number =>
  Math.max(0, Math.min(cols - 1, Math.floor((x - L.mud.x) / L.colW)));

/**
 * The strips across the top, the cards in a row under them from the pet's edge, and the study board with
 * Check at the right of that row. The 1024×768 design area is centred in a wider or taller view.
 */
export function trackLayout(v: View, level: number): TrackLayout {
  const lv = planFor(level).id;
  const cols = COLS[lv];
  if (v.upright) return uprightTrackLayout(v, lv, cols);
  const ox = Math.max(0, (v.w - 1024) / 2),
    oy = Math.max(0, (v.h - 768) / 2);
  const colW = Math.min(150, 900 / cols);
  const w = colW * cols;
  const sx = ox + 512 - w / 2;
  const practice = { x: sx, y: oy + 136, w, h: STRIP_H };
  const mud = { x: sx, y: practice.y + STRIP_H + 8, w, h: STRIP_H };
  const n = lv >= 3 ? 4 : lv === 2 ? 3 : 2;
  const gap = 14;
  const rowY0 = mud.y + STRIP_H + 14 + CARD_H / 2;
  const left = ox + 210,
    right = ox + 1014 - SLOT_W - 20;
  const span = n * CARD_W + (n - 1) * gap;
  const cx0 = left + Math.max(0, (right - left - span) / 2) + CARD_W / 2;
  const cards = Array.from({ length: n }, (_, i) => ({ x: cx0 + i * (CARD_W + gap), y: rowY0 }));
  const plays = cards.map((p) => ({ x: p.x, y: p.y + CARD_H / 2 - PLAY_R - 10 }));
  const bx = ox + 1014 - SLOT_W / 2;
  const top = rowY0 - CARD_H / 2;
  return {
    practice,
    mud,
    colW,
    cards,
    plays,
    slot: { x: bx, y: top + SLOT_H / 2 },
    check: { x: bx, y: top + SLOT_H + 12 + CHECK_H / 2 },
    lens: { x: ox + 512, y: Math.max(LENS_R + 6, practice.y + STRIP_H / 2 - 10) },
  };
}

/**
 * Held upright (768 wide, at least 1,024 tall): the strips narrow to 700 so eight columns still leave each print
 * its 70 units, they sit below the Home column near the top, and the cards, Check and the study board stand up from
 * the bottom edge: Check and the study board in a row at the right (clear of the guide's corner), the cards above.
 */
function uprightTrackLayout(v: View, lv: number, cols: number): TrackLayout {
  const colW = Math.min(150, 700 / cols);
  const w = colW * cols;
  const sx = (v.w - w) / 2;
  const n = lv >= 3 ? 4 : lv === 2 ? 3 : 2;
  const gap = 14;
  const bottom = v.h - 34;
  const boardTop = bottom - SLOT_H;
  const bx = v.w - 34 - SLOT_W / 2;
  const cardTop = boardTop - 20 - CARD_H;
  const slack = Math.max(0, cardTop - 585);
  const practice = { x: sx, y: 215 + slack * 0.4, w, h: STRIP_H };
  const mud = { x: sx, y: practice.y + STRIP_H + 8, w, h: STRIP_H };
  const span = n * CARD_W + (n - 1) * gap;
  const cx0 = (v.w - span) / 2 + CARD_W / 2;
  const rowY0 = cardTop + CARD_H / 2;
  const cards = Array.from({ length: n }, (_, i) => ({ x: cx0 + i * (CARD_W + gap), y: rowY0 }));
  return {
    practice,
    mud,
    colW,
    cards,
    plays: cards.map((p) => ({ x: p.x, y: p.y + CARD_H / 2 - PLAY_R - 10 })),
    slot: { x: bx, y: boardTop + SLOT_H / 2 },
    check: { x: bx - SLOT_W - gap, y: boardTop + SLOT_H - CHECK_H / 2 },
    lens: { x: v.w / 2, y: Math.max(LENS_R + 6, practice.y + STRIP_H / 2 - 10) },
  };
}
