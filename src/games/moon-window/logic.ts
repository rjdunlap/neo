// Moon Window's rules: eight stops of one lit-fraction cycle, the views a round shows, two-card boards and the layout.
// Levels 1–3 claim nothing about why the Moon changes: they show views drawn from the model and ask her to look, match
// and compare how much of the Moon is lit. Definition: docs/definitions/moon-window.md.
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/** Eight samples of one smooth cycle, `k = 0..7`, about 3.7 days apart; not eight named phases and not eight nights. */
export const STOPS = 8;
/** The Moon's angle from the Sun direction at stop `k`. */
const theta = (k: number) => (k * Math.PI) / 4;
/** How much of the Moon's face is lit at stop `k`: 0 at k 0, half at k 2 and 6, all at k 4. */
export const lit = (k: number) => (1 - Math.cos(theta(k))) / 2;
/** The next view, some days later; time only moves forward and wraps around. */
export const later = (k: number) => (k + 1) % STOPS;

/** The five amounts the game names; the words are fixed and never a phase name. */
export type Amount = 'none' | 'slice' | 'half' | 'most' | 'full';
export const AMOUNT_WORDS: Record<Amount, string> = {
  none: 'no light',
  slice: 'a little light',
  half: 'half',
  most: 'most',
  full: 'all',
};
export function amountOf(k: number): Amount {
  const f = lit(k);
  return f < 0.01 ? 'none' : f < 0.3 ? 'slice' : f < 0.7 ? 'half' : f < 0.99 ? 'most' : 'full';
}
/** The spoken line for a view. */
export const viewLine = (k: number) => `moonwindow.view.${amountOf(k)}` as const;

export interface Point {
  x: number;
  y: number;
}

/**
 * The lit region of a Moon of radius `r` at stop `k`, as a closed polygon around (0, 0): the half disk on the lit side
 * joined to half an ellipse whose horizontal semi-axis is `r × |cos theta|` (the projected terminator of a lit sphere,
 * never a straight pie wedge). The lit side is the right for k 1–3 and the left for k 5–7, one fixed convention.
 * Empty at k 0; the whole disk at k 4.
 */
export function moonShape(k: number, r: number, steps = 48): Point[] {
  const c = Math.cos(theta(k));
  if (lit(k) < 1e-9) return [];
  if (lit(k) > 1 - 1e-9)
    return Array.from({ length: steps * 2 }, (_, i) => ({
      x: r * Math.cos((i / (steps * 2)) * Math.PI * 2),
      y: r * Math.sin((i / (steps * 2)) * Math.PI * 2),
    }));
  const side = k < 4 ? 1 : -1;
  // A crescent's terminator bulges toward the lit side; a mostly lit Moon's bulges into the dark side.
  const bulge = c > 0 ? side : -side;
  const a = r * Math.abs(c);
  const pts: Point[] = [];
  // Down the outer edge on the lit side, from the top to the bottom.
  for (let i = 0; i <= steps; i++) {
    const phi = (i / steps) * Math.PI;
    pts.push({ x: side * r * Math.sin(phi), y: -r * Math.cos(phi) });
  }
  // Back up along the terminator ellipse, from the bottom to the top.
  for (let i = 1; i < steps; i++) {
    const phi = (i / steps) * Math.PI;
    pts.push({ x: bulge * a * Math.sin(phi), y: r * Math.cos(phi) });
  }
  return pts;
}

/** The signed area of a closed polygon, for the tests (shoelace). */
export function polygonArea(pts: Point[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    s += p.x * q.y - q.x * p.y;
  }
  return Math.abs(s) / 2;
}

// Levels ---------------------------------------------------------------------------------------------

export type Mode = 'look' | 'same' | 'compare' | 'record' | 'orbit' | 'mend' | 'maybe' | 'eclipse' | 'tilt';
export interface Plan {
  level: number;
  mode: Mode;
  name: string;
  description: string;
}
export const PLANS: readonly Plan[] = [
  {
    level: 1,
    mode: 'look',
    name: 'Look again',
    description: 'Look again: press Later three times and watch the Moon change',
  },
  {
    level: 2,
    mode: 'same',
    name: 'Same view',
    description: 'Same view: tap the card that matches the Moon in the window, two boards',
  },
  {
    level: 3,
    mode: 'compare',
    name: 'More light',
    description: 'More light: tap the Moon that shows more, or less, light; three comparisons',
  },
  {
    level: 4,
    mode: 'look',
    name: 'Big window',
    description: 'Big window: a touch anywhere turns the window to the Moon some days later, three times',
  },
  {
    level: 5,
    mode: 'record',
    name: 'Our record',
    description: 'Our record: put the missing Moon back in a strip of five, two strips',
  },
  {
    level: 6,
    mode: 'orbit',
    name: 'Make this view',
    description:
      'Make this view: move the Moon round the Earth until the window shows the asked-for Moon, three boards',
  },
  {
    level: 7,
    mode: 'mend',
    name: 'Mend the model',
    description: 'Mend the model: move the Moons until every note about how much was lit agrees, two boards',
  },
  {
    level: 8,
    mode: 'maybe',
    name: 'What could it be?',
    description:
      "What could it be?: say can't tell while two places fit, then open the note that decides, two cases",
  },
  {
    level: 9,
    mode: 'eclipse',
    name: 'Shadow or phase?',
    description: "Shadow or phase?: tell Moon phases apart from Earth's shadow, three boards",
  },
  {
    level: 10,
    mode: 'tilt',
    name: 'Why not every month?',
    description:
      "Why not every month?: find which two stops around the year line up the tilted Moon path with Earth's shadow, two rounds",
  },
];

/** Level 4, lap's opening before level 1 (after the ladder, so no saved level moves); toddler still starts at 1. */
export const BIG_LEVEL = 4;
/** Level 4 has no Later button: the whole view takes the touch, and the window is the big thing to look at. */
export const isBig = (level: number) => level === BIG_LEVEL;

export const LEVELS: BandLevels = {
  lap: { min: 1, max: BIG_LEVEL, order: [BIG_LEVEL, 1] },
  toddler: { min: 1, max: 2 },
  preschool: { min: 2, max: 3 },
  prek: { min: 3, max: 5, order: [3, 5] },
  school: { min: 5, max: 10, order: [5, 6, 7, 8, 9, 10] },
};
/** Levels 5–6, Linked views (docs/definitions/moon-window-linked-views.md). */
export const RECORD_LEVEL = 5;
export const ORBIT_LEVEL = 6;
export const isLinked = (level: number) => level === RECORD_LEVEL || level === ORBIT_LEVEL;
/** Levels 7–8, Notes and the model (docs/definitions/moon-window-evidence.md). */
export const MEND_LEVEL = 7;
export const MAYBE_LEVEL = 8;
export const isEvidence = (level: number) => level === MEND_LEVEL || level === MAYBE_LEVEL;
/** Levels 9–10, Eclipses (docs/definitions/moon-window-9-10.md). */
export const ECLIPSE_LEVEL = 9;
export const TILT_LEVEL = 10;
export const moonPlan = (level: number): Plan => PLANS[Math.min(Math.max(level, 1), PLANS.length) - 1];

/** Levels 1 and 4: a start stop and three Later presses (or touches), four views in model order. */
export const LOOK_PRESSES = 3;
export function lookViews(start: number): number[] {
  return Array.from({ length: LOOK_PRESSES + 1 }, (_, i) => (start + i) % STOPS);
}
/** The authored first round opens on a thin slice: 1 → 2 → 3 → 4 (slice, half, most, full). */
export const AUTHORED_LOOK = 1;
export function lookStart(rng: Rng, authored: boolean): number {
  if (authored) return AUTHORED_LOOK;
  // Any stop works: at most one view in a round is the unseen new Moon, so the first two views are never both empty.
  return rng.int(0, STOPS - 1);
}

/** Two cards differ in how much is lit by at least this, so a board is never a mirrored twin or mostly lit against full. */
export const MIN_DIFFERENCE = 0.3;
export const differsEnough = (a: number, b: number) => Math.abs(lit(a) - lit(b)) >= MIN_DIFFERENCE - 1e-9;
/** The stops a card may show: every stop with some Moon to see. */
export const CARD_STOPS = [1, 2, 3, 4, 5, 6, 7] as const;

/** One two-card board: a target to match (level 2) or a request to compare (level 3), and which card answers it. */
export interface Board {
  cards: [number, number];
  answer: 0 | 1;
  /** Level 2: the stop in the window. */
  target?: number;
  /** Level 3: which Moon is wanted. */
  ask?: 'more' | 'less';
}

const partner = (rng: Rng, t: number) => rng.pick(CARD_STOPS.filter((d) => d !== t && differsEnough(t, d)));

/** Level 2: two boards with different targets; each pairs the target with a stop that differs enough in lit amount. */
export const AUTHORED_SAME: Board[] = [
  { cards: [1, 2], answer: 1, target: 2 },
  { cards: [4, 1], answer: 0, target: 4 },
];
export function sameBoards(rng: Rng, authored: boolean): Board[] {
  if (authored) return AUTHORED_SAME.map((b) => ({ ...b, cards: [...b.cards] as [number, number] }));
  const first = rng.pick(CARD_STOPS);
  const second = rng.pick(CARD_STOPS.filter((t) => t !== first));
  return [first, second].map((target) => {
    const other = partner(rng, target);
    const answer = rng.int(0, 1) as 0 | 1;
    const cards: [number, number] = answer === 0 ? [target, other] : [other, target];
    return { cards, answer, target };
  });
}

/** Which of two Moons answers a request: the larger lit amount for `more`, the smaller for `less`; unique because they differ enough. */
export function compareAnswer(cards: [number, number], ask: 'more' | 'less'): 0 | 1 {
  const more = lit(cards[0]) >= lit(cards[1]) ? 0 : 1;
  return ask === 'more' ? more : ((1 - more) as 0 | 1);
}

/** Level 3: three comparisons, at least one of each request, the answer's side not the same all three times. */
export const AUTHORED_COMPARE: Board[] = [
  { cards: [4, 1], answer: 0, ask: 'more' },
  { cards: [3, 2], answer: 1, ask: 'less' },
];
export const COMPARISONS = 3;
export function compareBoards(rng: Rng, authored: boolean): Board[] {
  const boards: Board[] = authored
    ? AUTHORED_COMPARE.map((b) => ({ ...b, cards: [...b.cards] as [number, number] }))
    : [];
  while (boards.length < COMPARISONS) {
    const a = rng.pick(CARD_STOPS);
    const b = partner(rng, a);
    const ask: 'more' | 'less' = rng.chance(0.5) ? 'more' : 'less';
    const cards: [number, number] = [a, b];
    boards.push({ cards, ask, answer: compareAnswer(cards, ask) });
  }
  // Both requests present: the last board flips if every ask is the same.
  if (boards.every((b) => b.ask === boards[0].ask)) {
    const last = boards[COMPARISONS - 1];
    last.ask = last.ask === 'more' ? 'less' : 'more';
    last.answer = compareAnswer(last.cards, last.ask);
  }
  // The answer is not always on the same side: the last board swaps its Moons if it is.
  if (boards.every((b) => b.answer === boards[0].answer)) {
    const last = boards[COMPARISONS - 1];
    last.cards = [last.cards[1], last.cards[0]];
    last.answer = compareAnswer(last.cards, last.ask!);
  }
  return boards;
}

// A round of boards and its accounting -----------------------------------------------------------------

export type TapResult = 'right' | 'wrong' | 'ignore';

/**
 * Levels 2–3: the boards in play with their misses and hints. A miss is a tap on the wrong card, once per board; after
 * it the right card glows, which counts no hint, because nothing is left to choose. Show a hint before any tap on a
 * board glows the right card and counts one hint, once per board.
 */
export class CardRound {
  index = 0;
  misses = 0;
  hints = 0;
  /** The wrong card has been tapped on the board in play. */
  missed = false;
  /** Show a hint was used on the board in play. */
  hinted = false;

  constructor(readonly boards: Board[]) {}

  get board(): Board {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  /** The right card glows: after a miss, or when a hint was asked for. */
  get glowing() {
    return !this.finished && (this.missed || this.hinted);
  }

  /** A tap on card `pick`; a right answer moves to the next board. */
  tap(pick: 0 | 1): TapResult {
    if (this.finished) return 'ignore';
    if (pick === this.board.answer) {
      this.index++;
      this.missed = this.hinted = false;
      return 'right';
    }
    if (this.missed) return 'ignore';
    this.missed = true;
    this.misses++;
    return 'wrong';
  }

  /** Show a hint from the pause sheet: counts once per board, and nothing once the glow is already on. */
  ask() {
    if (this.finished || this.glowing) return;
    this.hinted = true;
    this.hints++;
  }

  /** The card to tap: the right one. */
  hintFor(): 0 | 1 {
    return this.board.answer;
  }

  /** Start again: back to the first board; counts stay. */
  restart() {
    this.index = 0;
    this.missed = this.hinted = false;
  }
}

// Levels 5–6, Linked views ------------------------------------------------------------------------------

/** The stop that lights the same amount on the other side: 1 and 7, 2 and 6, 3 and 5 (0 and 4 are their own). */
export const mirrorOf = (k: number) => (STOPS - k) % STOPS;

/**
 * Where stop `k` sits in the orbit picture, seen from above the Earth's north pole with the Sun's light from the right
 * (+x): `theta` counterclockwise from +x, in screen units (y down). Stop 0 is on the Sun's side, 2 above the Earth, 4 on
 * the far side, 6 below; going later is counterclockwise, as the real Moon goes seen from the north.
 */
export function orbitPoint(k: number, R: number): Point {
  return { x: R * Math.cos(theta(k)), y: -R * Math.sin(theta(k)) };
}

/** Two stops that differ enough and are not mirror twins, so the lit amount alone tells them apart. */
const apart = (a: number, b: number) => a !== b && b !== mirrorOf(a) && differsEnough(a, b);
const ALL_STOPS = Array.from({ length: STOPS }, (_, k) => k);

/** Level 5: a strip of five views in model order, one frame empty, and three cards for it. */
export interface Strip {
  /** The five stops, left to right, `s, s+1, … s+4` (mod 8). */
  stops: number[];
  /** Which frame is empty: 1, 2 or 3 (never the first or last). */
  gap: number;
  /** Three cards; exactly one is the gap's stop. */
  cards: [number, number, number];
  answer: 0 | 1 | 2;
}
export const STRIP_LEN = 5;
export const STRIPS = 2;
export const stripOf = (s: number) => Array.from({ length: STRIP_LEN }, (_, i) => (s + i) % STOPS);
export const gapStop = (st: Strip) => st.stops[st.gap];

/** Two wrong cards for a gap at `g`: different lit amounts from it and from each other, never its mirror twin. */
function distractors(rng: Rng, g: number): [number, number] {
  const first = rng.pick(ALL_STOPS.filter((k) => apart(g, k)));
  const second = rng.pick(ALL_STOPS.filter((k) => apart(g, k) && Math.abs(lit(k) - lit(first)) > 1e-9));
  return [first, second];
}

/** The authored first round: slice, half, ?, full, most (the gap is most), then half, slice, ?, slice, half (sky only). */
export const AUTHORED_STRIPS: Strip[] = [
  { stops: stripOf(1), gap: 2, cards: [3, 1, 0], answer: 0 },
  { stops: stripOf(6), gap: 2, cards: [4, 0, 5], answer: 1 },
];
export function recordStrips(rng: Rng, authored: boolean): Strip[] {
  if (authored) return AUTHORED_STRIPS.map((s) => ({ ...s, stops: [...s.stops], cards: [...s.cards] }));
  const strips: Strip[] = [];
  let lastSlot = -1;
  for (let i = 0; i < STRIPS; i++) {
    const stops = stripOf(rng.int(0, STOPS - 1));
    const gap = rng.int(1, STRIP_LEN - 2);
    const g = stops[gap];
    const [a, b] = distractors(rng, g);
    const answer = rng.pick([0, 1, 2].filter((x) => x !== lastSlot)) as 0 | 1 | 2;
    lastSlot = answer;
    const rest = [a, b];
    const cards = [0, 1, 2].map((x) => (x === answer ? g : rest.shift()!)) as [number, number, number];
    strips.push({ stops, gap, cards, answer });
  }
  return strips;
}

/** Level 6: three open stops on the path, the look to make, and where the Moon starts. */
export interface OrbitBoard {
  open: [number, number, number];
  target: number;
  start: number;
  /** Board 3: the window stays shut while she moves; Check opens it. */
  predict: boolean;
}
export const ORBIT_BOARDS = 3;
export const AUTHORED_ORBIT: OrbitBoard[] = [
  { open: [0, 2, 4], target: 4, start: 0, predict: false },
  { open: [1, 2, 4], target: 2, start: 4, predict: false },
  { open: [0, 3, 6], target: 3, start: 6, predict: true },
];
export function orbitBoards(rng: Rng, authored: boolean): OrbitBoard[] {
  if (authored) return AUTHORED_ORBIT.map((b) => ({ ...b, open: [...b.open] }));
  const targets = rng.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, ORBIT_BOARDS);
  return targets.map((t, i) => {
    const [a, b] = rng.shuffle(ALL_STOPS.filter((k) => apart(t, k))).slice(0, 2);
    const open = [t, a, b].sort((x, y) => x - y) as [number, number, number];
    return { open, target: t, start: rng.pick([a, b]), predict: i === ORBIT_BOARDS - 1 };
  });
}

export type CheckResult = 'right' | 'wrong' | 'ignore';

/**
 * The accounting both linked levels share: one miss per wrong choice per board (the same wrong choice again is
 * ignored); after two misses only the answer is left, so it glows and that counts no hint; Show a hint before that glows
 * the answer and counts one hint per board.
 */
class ChoiceRound<B> {
  index = 0;
  misses = 0;
  hints = 0;
  readonly tried = new Set<number>();
  hinted = false;

  constructor(
    readonly boards: B[],
    private readonly answerOf: (b: B) => number,
  ) {}

  get board(): B {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && (this.hinted || this.tried.size >= 2);
  }
  /** The answer: the card slot (level 5) or the stop (level 6). */
  hintFor(): number {
    return this.answerOf(this.board);
  }
  protected choose(pick: number): CheckResult {
    if (this.finished) return 'ignore';
    if (pick === this.hintFor()) {
      this.index++;
      this.tried.clear();
      this.hinted = false;
      return 'right';
    }
    if (this.tried.has(pick)) return 'ignore';
    this.tried.add(pick);
    this.misses++;
    return 'wrong';
  }
  ask() {
    if (this.finished || this.glowing) return;
    this.hinted = true;
    this.hints++;
  }
  restart() {
    this.index = 0;
    this.tried.clear();
    this.hinted = false;
  }
}

/** Level 5's round: a card slot placed into the gap. */
export class RecordRound extends ChoiceRound<Strip> {
  constructor(strips: Strip[]) {
    super(strips, (s) => s.answer);
  }
  place(slot: number): CheckResult {
    return this.choose(slot);
  }
}

/** Level 6's round: the Moon moves freely among the open stops; only Check can miss. */
export class OrbitRound extends ChoiceRound<OrbitBoard> {
  at: number;
  constructor(boards: OrbitBoard[]) {
    super(boards, (b) => b.target);
    this.at = boards[0].start;
  }
  /** Move the Moon to an open stop; never counted. */
  move(k: number): boolean {
    if (this.finished || !this.board.open.includes(k) || k === this.at) return false;
    this.at = k;
    return true;
  }
  check(): CheckResult {
    const out = this.choose(this.at);
    if (out === 'right' && !this.finished) this.at = this.board.start;
    return out;
  }
  restart() {
    super.restart();
    this.at = this.board.start;
  }
}

/** The stops the Moon passes going forward (counterclockwise) from `from` to `to`, `to` included. */
export function pathTo(from: number, to: number): number[] {
  const out: number[] = [];
  for (let k = later(from); out.length < STOPS; k = later(k)) {
    out.push(k);
    if (k === to) break;
  }
  return out;
}

// Layout ---------------------------------------------------------------------------------------------

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface WindowLayout {
  /** The round window's bounding box; its Moon sits at the center at `moonR`. */
  window: Box;
  moonR: number;
  /** Level 1's big Later button. */
  later: Box;
  /** Levels 2–3's two cards and the Moon radius inside them (the window's at level 3, smaller at level 2). */
  cards: [Box, Box];
  cardMoonR: number;
  /** Level 3's request card above the cards. */
  request: Box;
  /** Level 1's replay ribbon: one slot per view, in order. */
  ribbon: Box[];
  /** Level 5: the strip, Watch again and the three cards (the window is `window`). */
  record?: RecordLayout;
  /** Level 6: the orbit picture, the request card and Check (the window is `window`). */
  orbit?: OrbitLayout;
  /** Levels 7–8: the orbit picture, the notes and their controls (the window is `window`). */
  evidence?: EvidenceLayout;
  /** Level 10: the year view, the edge-on view and their controls (the window is the edge-on frame). */
  tilt?: TiltLayout;
}
export interface EvidenceLayout {
  earth: Point;
  R: number;
  stops: Box[];
  earthBox: Box;
  sun: Box;
  /** Level 7: the three notes in tag order. Level 8: the first note only. */
  notes: Box[];
  /** Level 7's Check. */
  check: Box;
  /** Level 8: the tick and the magnifier, the two envelopes (an opened note shows in its envelope's box), and the small window. */
  tick: Box;
  cant: Box;
  envelopes: Box[];
  small: Box;
}
export interface RecordLayout {
  frames: Box[];
  replay: Box;
  cards: Box[];
  cardMoonR: number;
  frameMoonR: number;
}
export interface OrbitLayout {
  /** The Earth's center and the path's radius. */
  earth: Point;
  R: number;
  /** All eight stops' hit boxes, by stop. */
  stops: Box[];
  /** The Earth's own hit box and the sunlight band at the right of the picture. */
  earthBox: Box;
  sun: Box;
  request: Box;
  check: Box;
  /** Go round, beside Check. */
  replay: Box;
}

/** The guide's bottom-left corner and the corner buttons, kept clear. */
export const PET = { w: 230, h: 230 };
export const CORNER = 120;
const WINDOW = 340;
const MOON_R = 90;
/** Level 4's window and Moon: bigger, since the window is the thing to look at and nothing stands beside it. */
const BIG_WINDOW = 440;
const BIG_MOON_R = 120;
const LATER = 160;
const CARD = 220;
const RIBBON = 120;
const RIBBON_GAP = 15;
const UPRIGHT_RIBBON_GAP = 10;

/** Where everything goes for a view; null if it cannot fit without shrinking (the test fails rather than the layout). */
export function windowLayout(view: View, level: number): WindowLayout | null {
  if (isEvidence(level)) return checked(view, level, evidenceLayout(view, level));
  if (level === TILT_LEVEL) return checked(view, level, tiltLayout(view));
  if (isLinked(level) || level === ECLIPSE_LEVEL) return checked(view, level, linkedLayout(view, level));
  const portrait = view.h > view.w;
  const cardMoonR = moonPlan(level).mode === 'compare' ? MOON_R : 70;
  // Upright, a little higher, so a slot's thumbnail card (drawn a few units past its slot) stays on screen.
  const ribbonY = view.h - (view.upright ? 16 : 10) - RIBBON;
  // An upright phone's 768 width fits the four slots right of the guide's corner only a little closer together.
  const gap = view.upright ? UPRIGHT_RIBBON_GAP : RIBBON_GAP;
  // Upright, the window and what goes with it come down off the top, toward the middle of the tall view.
  const down = view.upright ? Math.max(0, (view.h - 1024) * 0.4) : 0;
  const ribbon = Array.from({ length: LOOK_PRESSES + 1 }, (_, i) => ({
    x: PET.w + 20 + i * (RIBBON + gap),
    y: ribbonY,
    w: RIBBON,
    h: RIBBON,
  }));
  let L: WindowLayout;
  if (isBig(level)) {
    // The window stands alone in the middle of the space above the row; no Later button, no cards.
    const cx = view.w / 2;
    const cy = portrait
      ? CORNER + BIG_WINDOW / 2 + down
      : Math.min(ribbonY - 20 - BIG_WINDOW / 2, view.h / 2 - 40);
    const window = { x: cx - BIG_WINDOW / 2, y: cy - BIG_WINDOW / 2, w: BIG_WINDOW, h: BIG_WINDOW };
    const off = { x: -1000, y: -1000, w: 0, h: 0 };
    L = {
      window,
      moonR: BIG_MOON_R,
      later: off,
      cards: [off, off],
      cardMoonR,
      request: off,
      ribbon,
    };
  } else if (portrait) {
    const cx = view.w / 2;
    const window = { x: cx - WINDOW / 2, y: CORNER - 60 + down, w: WINDOW, h: WINDOW };
    const cardY = window.y + WINDOW + 190;
    L = {
      window,
      moonR: MOON_R,
      later: { x: cx - LATER / 2, y: window.y + WINDOW + 80, w: LATER, h: LATER },
      cards: [
        { x: cx - CARD - 40, y: cardY, w: CARD, h: CARD },
        { x: cx + 40, y: cardY, w: CARD, h: CARD },
      ],
      cardMoonR,
      request: { x: cx - 100, y: window.y + WINDOW + 30, w: 200, h: 130 },
      ribbon,
    };
  } else {
    const cy = 330;
    const window = { x: 60, y: cy - WINDOW / 2, w: WINDOW, h: WINDOW };
    const left = window.x + WINDOW + 70;
    L = {
      window,
      moonR: MOON_R,
      later: { x: left, y: cy - LATER / 2, w: LATER, h: LATER },
      cards: [
        { x: left, y: cy - CARD / 2, w: CARD, h: CARD },
        { x: left + CARD + 30, y: cy - CARD / 2, w: CARD, h: CARD },
      ],
      cardMoonR,
      request: { x: left + CARD + 15 - 100, y: cy - CARD / 2 - 160, w: 200, h: 130 },
      ribbon,
    };
  }
  return checked(view, level, L);
}

/** The layout if every shown box is inside the view, clear of the corners and apart from the others; null otherwise. */
function checked(view: View, level: number, L: WindowLayout): WindowLayout | null {
  const boxes = shownBoxes(L, level);
  const clear = [
    petCorner(view),
    { x: 0, y: 0, w: CORNER, h: CORNER },
    { x: view.w - CORNER, y: 0, w: CORNER, h: CORNER },
  ];
  for (const b of boxes) {
    if (!inside(b, view)) return null;
    if (clear.some((c) => overlaps(b, c))) return null;
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) if (overlaps(boxes[i], boxes[j])) return null;
  return L;
}

const FRAME = 120;
const FRAME_GAP = 12;
const LINKED_CARD = 170;
const REPLAY = 120;
const LINKED_WINDOW = 260;
const ORBIT_R = 170;
const STOP_HIT = 120;
const EARTH_HIT = 110;
const SUN_W = 110;
const ORBIT_WINDOW = 240;
const REQUEST = 200;
const CHECK = 140;

/** Levels 5–6 (and level 9, which reuses level 6's orbit picture): the shapes of the linked views, upright first and sideways; `windowLayout` checks them. */
function linkedLayout(view: View, level: number): WindowLayout {
  const portrait = view.h > view.w;
  const down = portrait ? Math.max(0, (view.h - 1024) * 0.4) : 0;
  const ox = Math.max(0, (view.w - (portrait ? 768 : 1024)) / 2);
  const off = { x: -1000, y: -1000, w: 0, h: 0 };
  const sq = (cx: number, cy: number, d: number): Box => ({ x: cx - d / 2, y: cy - d / 2, w: d, h: d });
  const base = {
    later: off,
    cards: [off, off] as [Box, Box],
    cardMoonR: 70,
    request: off,
    ribbon: [] as Box[],
  };
  if (level === RECORD_LEVEL) {
    const stripW = STRIP_LEN * FRAME + (STRIP_LEN - 1) * FRAME_GAP;
    // Upright the strip starts right of Home and help; sideways it is centered between the corner buttons.
    const sx = portrait ? ox + 118 : ox + (1024 - stripW) / 2;
    const sy = portrait ? 130 + down : 20;
    const frames = Array.from({ length: STRIP_LEN }, (_, i) => ({
      x: sx + i * (FRAME + FRAME_GAP),
      y: sy,
      w: FRAME,
      h: FRAME,
    }));
    const record = { frames, cardMoonR: 60, frameMoonR: 40 } as RecordLayout;
    let window: Box;
    if (portrait) {
      const wy = sy + FRAME + 30;
      window = { x: ox + 200, y: wy, w: LINKED_WINDOW, h: LINKED_WINDOW };
      record.replay = sq(ox + 200 + LINKED_WINDOW + 40 + REPLAY / 2, wy + LINKED_WINDOW / 2, REPLAY);
      const cy = wy + LINKED_WINDOW + 30 + LINKED_CARD / 2;
      record.cards = [0, 1, 2].map((i) => sq(ox + 384 + (i - 1) * (LINKED_CARD + 20), cy, LINKED_CARD));
    } else {
      window = { x: ox + 60, y: 170, w: 280, h: 280 };
      record.cards = [0, 1, 2].map((i) => sq(ox + 685 + (i - 1) * (LINKED_CARD + 15), 290, LINKED_CARD));
      record.replay = sq(ox + 685, 290 + LINKED_CARD / 2 + 30 + REPLAY / 2, REPLAY);
    }
    return { ...base, window, moonR: window.w * 0.27, record };
  }
  // Levels 6 and 9.
  let earth: Point;
  let window: Box;
  let request: Box;
  let check: Box;
  let replay: Box;
  if (portrait) {
    earth = { x: ox + 360, y: 300 + down };
    window = { x: ox + 240, y: earth.y + ORBIT_R + STOP_HIT / 2 + 30, w: ORBIT_WINDOW, h: ORBIT_WINDOW };
    request = sq(ox + 240 + ORBIT_WINDOW + 30 + REQUEST / 2, window.y + ORBIT_WINDOW / 2, REQUEST);
    const by = window.y + ORBIT_WINDOW + 20 + CHECK / 2;
    check = sq(ox + 360, by, CHECK);
    replay = sq(ox + 360 + CHECK / 2 + 30 + REPLAY / 2, by, REPLAY);
  } else {
    earth = { x: ox + 360, y: 350 };
    window = { x: ox + 760, y: 130, w: ORBIT_WINDOW, h: ORBIT_WINDOW };
    request = sq(ox + 880, 130 + ORBIT_WINDOW + 20 + REQUEST / 2, REQUEST);
    const by = request.y + REQUEST + 15 + CHECK / 2;
    check = sq(ox + 880 - 80, by, CHECK);
    replay = sq(ox + 880 - 80 + CHECK / 2 + 20 + REPLAY / 2, by, REPLAY);
  }
  const stops = ALL_STOPS.map((k) => {
    const p = orbitPoint(k, ORBIT_R);
    return sq(earth.x + p.x, earth.y + p.y, STOP_HIT);
  });
  const sun = { x: earth.x + ORBIT_R + STOP_HIT / 2 + 20, y: earth.y - ORBIT_R, w: SUN_W, h: ORBIT_R * 2 };
  const orbit: OrbitLayout = {
    earth,
    R: ORBIT_R,
    stops,
    earthBox: sq(earth.x, earth.y, EARTH_HIT),
    sun,
    request,
    check,
    replay,
  };
  return { ...base, window, moonR: window.w * 0.3, orbit };
}

/** The controls a level shows: the window and Later button with the ribbon (1), the cards (2), the cards and the request (3). */
export function shownBoxes(L: WindowLayout, level: number): Box[] {
  const mode = moonPlan(level).mode;
  if (L.evidence) {
    const e = L.evidence;
    const common = [L.window, ...e.stops, e.earthBox, e.sun, ...e.notes];
    if (level === MEND_LEVEL) return [...common, e.check];
    return [...common, e.tick, e.cant, ...e.envelopes, e.small];
  }
  if (L.record) return [L.window, ...L.record.frames, L.record.replay, ...L.record.cards];
  if (L.tilt) {
    const t = L.tilt;
    return [L.window, ...t.stops, t.sun, t.mark, t.check];
  }
  if (L.orbit) {
    const o = L.orbit;
    // Level 9 has no Go round: the window and the shadow are the things to watch.
    const replay = level === ECLIPSE_LEVEL ? [] : [o.replay];
    return [L.window, ...o.stops, o.earthBox, o.sun, o.request, o.check, ...replay];
  }
  if (isBig(level)) return [L.window, ...L.ribbon];
  if (mode === 'look') return [L.window, L.later, ...L.ribbon];
  if (mode === 'same') return [L.window, ...L.cards];
  return [L.window, ...L.cards, L.request];
}

/** Where a wrong level-2 card slides so it shows beside the window without covering the other card: left of the window in portrait, below the cards in landscape. */
export function missSpot(view: View, L: WindowLayout): Box {
  const portrait = view.h > view.w;
  const w = center(L.window);
  return portrait
    ? { x: L.window.x - CARD - 10, y: w.y - CARD / 2 + 20, w: CARD, h: CARD }
    : { x: L.cards[0].x, y: L.cards[0].y + CARD + 10, w: CARD, h: CARD };
}

export const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const inside = (b: Box, view: View) =>
  b.x >= 0 && b.y >= 0 && b.x + b.w <= view.w && b.y + b.h <= view.h;
export const petCorner = (view: View): Box => ({ x: 0, y: view.h - PET.h, w: PET.w, h: PET.h });
export const center = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

// Levels 7–8, Notes and the model ------------------------------------------------------------------------

/** A note records only how much of the Moon was lit, never which side, so both mirror places fit it. */
export const fits = (k: number, note: Amount) => amountOf(k) === note;
/** The view some days before: one place back along the path. */
export const before = (k: number) => (k + STOPS - 1) % STOPS;
/** The places that fit a note. */
export const placesFitting = (note: Amount) => ALL_STOPS.filter((k) => fits(k, note));
/** A representative lit amount for a note, for `differsEnough`-style comparisons. */
const noteLit = (note: Amount) => lit(placesFitting(note)[0]);
const NOTES: Amount[] = ['none', 'slice', 'half', 'most', 'full'];

export const TAGS = ['red', 'blue', 'yellow'] as const;
export type Tag = (typeof TAGS)[number];

/** Level 7: three Moons at three places, each with its note; one, the odd Moon, disagrees. */
export interface MendBoard {
  places: [number, number, number];
  notes: [Amount, Amount, Amount];
  odd: 0 | 1 | 2;
}
export const MEND_BOARDS = 2;
export const AUTHORED_MEND: MendBoard[] = [
  { places: [1, 3, 4], notes: ['slice', 'most', 'half'], odd: 2 },
  { places: [2, 6, 5], notes: ['half', 'full', 'most'], odd: 1 },
];

/** Every Moon's place fits its note (places are always distinct: a Moon only moves to an empty place). */
export const agrees = (places: readonly number[], notes: readonly Amount[]) =>
  places.every((k, i) => fits(k, notes[i]));
/** The first Moon, in tag order, whose place does not fit its note; -1 if all agree. */
export const firstDisagreeing = (places: readonly number[], notes: readonly Amount[]) =>
  places.findIndex((k, i) => !fits(k, notes[i]));

export function mendBoards(rng: Rng, authored: boolean): MendBoard[] {
  if (authored)
    return AUTHORED_MEND.map((b) => ({ ...b, places: [...b.places], notes: [...b.notes] }) as MendBoard);
  const boards: MendBoard[] = [];
  while (boards.length < MEND_BOARDS) {
    const places = rng.shuffle([...ALL_STOPS]).slice(0, 3) as [number, number, number];
    const odd = rng.int(0, 2) as 0 | 1 | 2;
    const k = places[odd];
    const empty = ALL_STOPS.filter((s) => !places.includes(s));
    const choices = NOTES.filter(
      (n) =>
        n !== 'none' &&
        Math.abs(noteLit(n) - lit(k)) >= MIN_DIFFERENCE - 1e-9 &&
        empty.some((s) => fits(s, n)),
    );
    if (!choices.length) continue;
    const note = rng.pick(choices);
    const prev = boards[0];
    if (prev && (prev.notes[prev.odd] === note || prev.odd === odd)) continue;
    const notes = places.map((s, i) => (i === odd ? note : amountOf(s))) as [Amount, Amount, Amount];
    boards.push({ places, notes, odd });
  }
  return boards;
}

/**
 * The next move toward an agreeing arrangement from `places`: the fewest single moves to empty places (breadth-first
 * over every arrangement), so it still leads somewhere after she has moved Moons about. Null once they agree.
 */
export function mendHint(
  places: readonly number[],
  notes: readonly Amount[],
): { moon: number; to: number } | null {
  if (agrees(places, notes)) return null;
  const key = (p: readonly number[]) => p.join(',');
  const firstStep = new Map<string, { moon: number; to: number } | null>([[key(places), null]]);
  let frontier: number[][] = [[...places]];
  while (frontier.length) {
    const next: number[][] = [];
    for (const p of frontier) {
      for (let i = 0; i < p.length; i++)
        for (const to of ALL_STOPS) {
          if (p.includes(to)) continue;
          const q = [...p];
          q[i] = to;
          if (firstStep.has(key(q))) continue;
          const step = firstStep.get(key(p)) ?? { moon: i, to };
          firstStep.set(key(q), step);
          if (agrees(q, notes)) return step;
          next.push(q);
        }
    }
    frontier = next;
  }
  return null;
}

export type ClaimResult = 'right' | 'wrong' | 'ignore';

/**
 * Level 7's round: Moons move freely; Check while some Moon disagrees is one miss per distinct arrangement. After two
 * misses on a board the next move glows and counts one hint (several places are open, so the glow is real help); Show
 * a hint before that does the same. At most one hint per board.
 */
export class MendRound {
  index = 0;
  misses = 0;
  hints = 0;
  places: number[];
  hinted = false;
  private boardMisses = 0;
  private readonly checked = new Set<string>();

  constructor(readonly boards: MendBoard[]) {
    this.places = [...boards[0].places];
  }
  get board(): MendBoard {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  get agreeing() {
    return !this.finished && agrees(this.places, this.board.notes);
  }
  /** Move a Moon to an empty place; never counted. */
  move(moon: number, to: number): boolean {
    if (this.finished || to < 0 || to >= STOPS || this.places.includes(to)) return false;
    this.places[moon] = to;
    return true;
  }
  check(): ClaimResult {
    if (this.finished) return 'ignore';
    if (agrees(this.places, this.board.notes)) {
      this.index++;
      this.resetBoard();
      return 'right';
    }
    const k = this.places.join(',');
    if (this.checked.has(k)) return 'ignore';
    this.checked.add(k);
    this.misses++;
    this.boardMisses++;
    if (this.boardMisses >= 2) this.glow();
    return 'wrong';
  }
  ask() {
    if (this.finished) return;
    this.glow();
  }
  hintFor() {
    return this.finished ? null : mendHint(this.places, this.board.notes);
  }
  restart() {
    this.index = 0;
    this.resetBoard();
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  private resetBoard() {
    this.hinted = false;
    this.boardMisses = 0;
    this.checked.clear();
    if (!this.finished) this.places = [...this.board.places];
  }
}

/** Level 8: a first note two places fit, the direction of the deciding note, and the true place. */
export interface MaybeCase {
  first: Amount;
  truth: number;
  dir: 'before' | 'after';
  /** Which envelope (0 or 1) holds the deciding note; the other holds a note from the same time. */
  decidingSlot: 0 | 1;
}
export const MAYBE_CASES = 2;
export const decidingNote = (c: MaybeCase) => amountOf(c.dir === 'before' ? before(c.truth) : later(c.truth));
/** The neighbour a deciding note shows for place `k`: one back (some days before) or one on (some days after). */
export const neighbour = (k: number, dir: MaybeCase['dir']) => (dir === 'before' ? before(k) : later(k));
/** The places that fit everything opened so far. */
export const candidates = (c: MaybeCase, decided: boolean) =>
  placesFitting(c.first).filter((k) => !decided || fits(neighbour(k, c.dir), decidingNote(c)));

/** All ten cases: a first note two places fit, either direction, never a deciding note of none. */
export const ALL_MAYBE: MaybeCase[] = (['slice', 'half', 'most'] as Amount[]).flatMap((first) =>
  placesFitting(first).flatMap((truth) =>
    (['before', 'after'] as const)
      .map((dir) => ({ first, truth, dir, decidingSlot: 1 as 0 | 1 }))
      .filter((c) => decidingNote(c) !== 'none'),
  ),
);
export const AUTHORED_MAYBE: MaybeCase[] = [
  { first: 'half', truth: 2, dir: 'before', decidingSlot: 1 },
  { first: 'most', truth: 5, dir: 'after', decidingSlot: 1 },
];
export function maybeCases(rng: Rng, authored: boolean): MaybeCase[] {
  if (authored) return AUTHORED_MAYBE.map((c) => ({ ...c }));
  const a = rng.pick(ALL_MAYBE);
  const b = rng.pick(ALL_MAYBE.filter((c) => c.first !== a.first));
  return [a, b].map((c) => ({ ...c, decidingSlot: rng.int(0, 1) as 0 | 1 }));
}

export type MaybeStep = 'first' | 'hunt' | 'decided';
export type MaybeAction =
  { kind: 'cant' } | { kind: 'open'; slot: 0 | 1 } | { kind: 'place'; k: number } | { kind: 'tick' };
export type TickResult = 'right' | 'might' | 'wrong' | 'ignore';
export type CantResult = 'right' | 'still' | 'wrong' | 'ignore';

/**
 * Level 8's round. Trying places and opening envelopes are free. While two places fit, Can't tell is right and the tick
 * on a fitting place is free; the tick on a place that does not fit, the wrong place once the deciding note is open, and
 * Can't tell after it each count one miss, once. Two misses in a case glow the next action and count one hint; Show a
 * hint before that does the same; at most one hint per case.
 */
export class MaybeRound {
  index = 0;
  misses = 0;
  hints = 0;
  step: MaybeStep = 'first';
  tried: number | null = null;
  readonly opened = new Set<0 | 1>();
  hinted = false;
  private caseMisses = 0;
  private readonly missed = new Set<string>();

  constructor(readonly cases: MaybeCase[]) {}
  get case(): MaybeCase {
    return this.cases[this.index];
  }
  get finished() {
    return this.index >= this.cases.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  /** Try a place: the window shows it. Free. Returns whether it fits the first note. */
  tryPlace(k: number): boolean {
    if (this.finished) return false;
    this.tried = k;
    return fits(k, this.case.first);
  }
  /** Open an envelope (only once Can't tell has been said). Free. Returns whether it decides. */
  open(slot: 0 | 1): 'same' | 'decide' | 'ignore' {
    if (this.finished || this.step === 'first') return 'ignore';
    this.opened.add(slot);
    if (slot !== this.case.decidingSlot) return 'same';
    this.step = 'decided';
    return 'decide';
  }
  cantTell(): CantResult {
    if (this.finished) return 'ignore';
    if (this.step === 'first') {
      this.step = 'hunt';
      return 'right';
    }
    if (this.step === 'hunt') return 'still';
    return this.miss('cant');
  }
  tick(): TickResult {
    if (this.finished || this.tried === null) return 'ignore';
    const k = this.tried;
    if (!fits(k, this.case.first)) return this.miss(`tick${k}`);
    if (this.step !== 'decided') return 'might';
    if (k !== this.case.truth) return this.miss(`tick${k}`);
    this.index++;
    this.resetCase();
    return 'right';
  }
  /** The next helpful action: Can't tell, then the deciding envelope, then the true place and the tick. */
  hintAction(): MaybeAction | null {
    if (this.finished) return null;
    if (this.step === 'first') return { kind: 'cant' };
    if (this.step === 'hunt') return { kind: 'open', slot: this.case.decidingSlot };
    return this.tried === this.case.truth ? { kind: 'tick' } : { kind: 'place', k: this.case.truth };
  }
  ask() {
    if (this.finished) return;
    this.glow();
  }
  restart() {
    this.index = 0;
    this.resetCase();
  }
  private miss(key: string): 'wrong' | 'ignore' {
    if (this.missed.has(key)) return 'ignore';
    this.missed.add(key);
    this.misses++;
    this.caseMisses++;
    if (this.caseMisses >= 2) this.glow();
    return 'wrong';
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  private resetCase() {
    this.step = 'first';
    this.tried = null;
    this.opened.clear();
    this.hinted = false;
    this.caseMisses = 0;
    this.missed.clear();
  }
}

const NOTE_W = 120;
const NOTE_H = 170;
const EV_WINDOW = 220;
const EV_GAP = 16;
const ENVELOPE_W = 160;
const SMALL = 120;

/** Levels 7–8: the orbit picture of level 6 with all eight places, and the notes and controls; upright first. */
function evidenceLayout(view: View, level: number): WindowLayout {
  const portrait = view.h > view.w;
  const down = portrait ? Math.max(0, (view.h - 1024) * 0.4) : 0;
  const ox = Math.max(0, (view.w - (portrait ? 768 : 1024)) / 2);
  const off = { x: -1000, y: -1000, w: 0, h: 0 };
  const sq = (x: number, y: number, d: number): Box => ({ x, y, w: d, h: d });
  const note = (x: number, y: number): Box => ({ x, y, w: NOTE_W, h: NOTE_H });
  const env = (x: number, y: number): Box => ({ x, y, w: ENVELOPE_W, h: NOTE_H });
  let earth: Point;
  let window: Box;
  let notes: Box[];
  let check = off;
  let tick = off;
  let cant = off;
  let envelopes: Box[] = [];
  let small = off;
  if (portrait) {
    earth = { x: ox + 360, y: 290 + down };
    const y = earth.y + ORBIT_R + STOP_HIT / 2 + 10;
    if (level === MEND_LEVEL) {
      const x0 = ox + (768 - (EV_WINDOW + 3 * NOTE_W + 3 * EV_GAP)) / 2;
      window = sq(x0, y, EV_WINDOW);
      notes = [0, 1, 2].map((i) => note(x0 + EV_WINDOW + EV_GAP + i * (NOTE_W + EV_GAP), y + 25));
      check = sq(notes[1].x + NOTE_W / 2 - CHECK / 2, y + EV_WINDOW + EV_GAP, CHECK);
    } else {
      const x0 = ox + (768 - (EV_WINDOW + NOTE_W + 2 * CHECK + 3 * EV_GAP)) / 2;
      window = sq(x0, y, EV_WINDOW);
      notes = [note(x0 + EV_WINDOW + EV_GAP, y + 25)];
      tick = sq(notes[0].x + NOTE_W + EV_GAP, y + 40, CHECK);
      cant = sq(tick.x + CHECK + EV_GAP, y + 40, CHECK);
      const y2 = y + EV_WINDOW + EV_GAP;
      envelopes = [0, 1].map((i) => env(ox + 240 + i * (ENVELOPE_W + EV_GAP), y2));
      small = sq(envelopes[1].x + ENVELOPE_W + EV_GAP, y2 + 25, SMALL);
    }
  } else {
    earth = { x: ox + 290, y: 305 };
    window = sq(ox + 660, 130, EV_WINDOW);
    if (level === MEND_LEVEL) {
      notes = [0, 1, 2].map((i) => note(ox + 240 + i * (NOTE_W + EV_GAP), 560));
      check = sq(ox + 700, 400, CHECK);
    } else {
      notes = [note(ox + 896, 130)];
      tick = sq(ox + 660, 370, CHECK);
      cant = sq(ox + 816, 370, CHECK);
      envelopes = [0, 1].map((i) => env(ox + 240 + i * (ENVELOPE_W + EV_GAP), 560));
      small = sq(ox + 660, 530, SMALL);
    }
  }
  const stops = ALL_STOPS.map((k) => {
    const p = orbitPoint(k, ORBIT_R);
    return sq(earth.x + p.x - STOP_HIT / 2, earth.y + p.y - STOP_HIT / 2, STOP_HIT);
  });
  const sun = { x: earth.x + ORBIT_R + STOP_HIT / 2 + 20, y: earth.y - ORBIT_R, w: SUN_W, h: ORBIT_R * 2 };
  const evidence: EvidenceLayout = {
    earth,
    R: ORBIT_R,
    stops,
    earthBox: sq(earth.x - EARTH_HIT / 2, earth.y - EARTH_HIT / 2, EARTH_HIT),
    sun,
    notes,
    check,
    tick,
    cant,
    envelopes,
    small,
  };
  return {
    window,
    moonR: window.w * 0.3,
    later: off,
    cards: [off, off],
    cardMoonR: 70,
    request: off,
    ribbon: [],
    evidence,
  };
}

// Levels 9–10, Eclipses ------------------------------------------------------------------------------------------------

/** The stop where Earth's shadow falls (opposite the Sun) and the one between the Sun and Earth. */
export const SHADOW_STOP = 4;
export const SOLAR_STOP = 0;

/** What a level-9 record card asks for: an amount lit outside Earth's shadow, the eclipsed full Moon, or the solar line-up. */
export type EclipseTarget =
  { kind: 'phase'; amount: 'slice' | 'half' | 'most' } | { kind: 'lunar' } | { kind: 'solar' };
/** What the window shows from stop `k`: no Moon, the darkened copper full Moon in Earth's shadow, or an amount lit. */
export type EclipseView = 'none' | 'lunar' | Amount;
export function eclipseView(k: number): EclipseView {
  if (k === SOLAR_STOP) return 'none';
  if (k === SHADOW_STOP) return 'lunar';
  return amountOf(k);
}
/** Every stop whose arrangement fits the card: both mirror stops for an amount, stop 4 alone for the shadow, 0 alone for the Sun. */
export function matchingStops(t: EclipseTarget): number[] {
  if (t.kind === 'lunar') return [SHADOW_STOP];
  if (t.kind === 'solar') return [SOLAR_STOP];
  return ALL_STOPS.filter((k) => eclipseView(k) === t.amount);
}
export interface EclipseBoard {
  target: EclipseTarget;
  start: number;
}
export const ECLIPSE_BOARDS = 3;
export const AUTHORED_ECLIPSE: EclipseBoard[] = [
  { target: { kind: 'phase', amount: 'slice' }, start: 3 },
  { target: { kind: 'lunar' }, start: 2 },
  { target: { kind: 'solar' }, start: 6 },
];
const OUTSIDE = [1, 2, 3, 5, 6, 7];
export function eclipseBoards(rng: Rng, authored: boolean): EclipseBoard[] {
  if (authored) return AUTHORED_ECLIPSE.map((b) => ({ ...b, target: { ...b.target } }));
  const amount = rng.pick(['slice', 'half', 'most'] as const);
  const phase: EclipseTarget = { kind: 'phase', amount };
  const fits = matchingStops(phase);
  return [
    { target: phase, start: rng.pick(ALL_STOPS.filter((k) => !fits.includes(k) && k !== SHADOW_STOP)) },
    { target: { kind: 'lunar' }, start: rng.pick(OUTSIDE) },
    { target: { kind: 'solar' }, start: rng.pick(OUTSIDE) },
  ];
}
/** The matching stop the Moon reaches soonest going forward (lowest stop on a tie); where it is, if that fits. */
export function eclipseHint(b: EclipseBoard, pos: number): number {
  const fits = matchingStops(b.target);
  if (fits.includes(pos)) return pos;
  return [...fits].sort((a, c) => pathTo(pos, a).length - pathTo(pos, c).length || a - c)[0];
}

/** `again`: a wrong Check already counted on this board, said again without counting. */
export type EclipseCheck = 'right' | 'wrong' | 'again' | 'ignore';

/**
 * Level 9's round: the Moon moves freely to any stop; Check at a stop that does not fit is one miss per distinct stop per
 * board. Two misses (or Show a hint) glow the nearest fitting stop, which counts one hint, at most one per board.
 */
export class EclipseRound {
  index = 0;
  misses = 0;
  hints = 0;
  at: number;
  readonly checked = new Set<number>();
  hinted = false;
  constructor(readonly boards: EclipseBoard[]) {
    this.at = boards[0].start;
  }
  get board(): EclipseBoard {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  hintFor(): number {
    return eclipseHint(this.board, this.at);
  }
  move(k: number): boolean {
    if (this.finished || k === this.at || k < 0 || k >= STOPS) return false;
    this.at = k;
    return true;
  }
  check(): EclipseCheck {
    if (this.finished) return 'ignore';
    if (matchingStops(this.board.target).includes(this.at)) {
      this.index++;
      this.checked.clear();
      this.hinted = false;
      if (!this.finished) this.at = this.board.start;
      return 'right';
    }
    if (this.checked.has(this.at)) return 'again';
    this.checked.add(this.at);
    this.misses++;
    if (this.checked.size >= 2) this.glow();
    return 'wrong';
  }
  ask() {
    if (!this.finished) this.glow();
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  restart() {
    this.index = 0;
    this.checked.clear();
    this.hinted = false;
    this.at = this.board.start;
  }
}

/** Level 10: the four season stops around the Sun (0 right, 1 top, 2 left, 3 bottom). */
export const YEAR_STOPS = 4;
/** Which way the Moon path's tilt line (its nodes) points, fixed in space all year. */
export type TiltNodes = 'horizontal' | 'vertical';
/** The full Moon's height above (+) or below (−) the Sun–Earth plane at year stop `y`, in units of the tilt. */
export function fullMoonZ(y: number, nodes: TiltNodes): number {
  const phi = (y * Math.PI) / 2;
  const z = nodes === 'horizontal' ? Math.sin(phi) : -Math.cos(phi);
  return Math.abs(z) < 1e-6 ? 0 : z;
}
export const linesUp = (y: number, nodes: TiltNodes) => fullMoonZ(y, nodes) === 0;
export const matchingYearStops = (nodes: TiltNodes) =>
  Array.from({ length: YEAR_STOPS }, (_, y) => y).filter((y) => linesUp(y, nodes));
export interface TiltBoard {
  nodes: TiltNodes;
  start: number;
}
export const TILT_BOARDS = 2;
export const AUTHORED_TILT: TiltBoard[] = [
  { nodes: 'horizontal', start: 1 },
  { nodes: 'vertical', start: 0 },
];
export function tiltBoards(rng: Rng, authored: boolean): TiltBoard[] {
  if (authored) return AUTHORED_TILT.map((b) => ({ ...b }));
  const first: TiltNodes = rng.pick(['horizontal', 'vertical'] as const);
  const order: TiltNodes[] = [first, first === 'horizontal' ? 'vertical' : 'horizontal'];
  return order.map((nodes) => ({
    nodes,
    start: rng.pick([0, 1, 2, 3].filter((y) => !linesUp(y, nodes))),
  }));
}
export type TiltStep = { kind: 'visit'; y: number } | { kind: 'toggle' } | { kind: 'check' };
/** The next step toward the right marks: unmark a wrong stop, else mark a missing one (visiting it first), else Check. */
export function tiltHint(b: TiltBoard, cur: number, marked: ReadonlySet<number>): TiltStep {
  const fits = matchingYearStops(b.nodes);
  const extra = [...marked].sort((a, c) => a - c).find((y) => !fits.includes(y));
  const missing = fits.find((y) => !marked.has(y));
  const y = extra ?? missing;
  if (y === undefined) return { kind: 'check' };
  return y === cur ? { kind: 'toggle' } : { kind: 'visit', y };
}
export interface TiltCheck {
  out: 'right' | 'wrong' | 'again' | 'ignore';
  /** On a miss: a marked stop where the full Moon misses the shadow (Earth goes there), or none if too few are marked. */
  wrongStop?: number;
}

/** Level 10's round: visiting and marking are free; Check with the wrong marks is one miss per distinct mark set. */
export class TiltRound {
  index = 0;
  misses = 0;
  hints = 0;
  cur: number;
  readonly marked = new Set<number>();
  readonly checked = new Set<string>();
  hinted = false;
  constructor(readonly boards: TiltBoard[]) {
    this.cur = boards[0].start;
  }
  get board(): TiltBoard {
    return this.boards[this.index];
  }
  get finished() {
    return this.index >= this.boards.length;
  }
  get glowing() {
    return !this.finished && this.hinted;
  }
  hintFor(): TiltStep {
    return tiltHint(this.board, this.cur, this.marked);
  }
  visit(y: number): boolean {
    if (this.finished || y === this.cur || y < 0 || y >= YEAR_STOPS) return false;
    this.cur = y;
    return true;
  }
  toggle() {
    if (this.finished) return;
    if (this.marked.has(this.cur)) this.marked.delete(this.cur);
    else this.marked.add(this.cur);
  }
  check(): TiltCheck {
    if (this.finished) return { out: 'ignore' };
    const fits = matchingYearStops(this.board.nodes);
    const key = [...this.marked].sort((a, c) => a - c).join(',');
    if (key === fits.join(',')) {
      this.index++;
      this.marked.clear();
      this.checked.clear();
      this.hinted = false;
      if (!this.finished) this.cur = this.board.start;
      return { out: 'right' };
    }
    const wrongStop = [...this.marked].sort((a, c) => a - c).find((y) => !fits.includes(y));
    if (this.checked.has(key)) return { out: 'again', wrongStop };
    this.checked.add(key);
    this.misses++;
    if (this.checked.size >= 2) this.glow();
    if (wrongStop !== undefined) this.cur = wrongStop;
    return { out: 'wrong', wrongStop };
  }
  ask() {
    if (!this.finished) this.glow();
  }
  private glow() {
    if (this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  restart() {
    this.index = 0;
    this.marked.clear();
    this.checked.clear();
    this.hinted = false;
    this.cur = this.board.start;
  }
}

export interface TiltLayout {
  /** The Sun at the middle of the year ring and the ring's radius. */
  year: Point;
  R: number;
  /** The four season stops' hit boxes, by stop. */
  stops: Box[];
  sun: Box;
  mark: Box;
  check: Box;
}
const YEAR_R = 150;
const YEAR_STOP = 120;
const MARK_W = 180;
export const EDGE_W = 480;

/** Where year stop `y` sits around the Sun (screen y grows down, so stop 1 is above). */
export function yearPoint(y: number, R: number): Point {
  const a = (y * Math.PI) / 2;
  return { x: R * Math.cos(a), y: -R * Math.sin(a) };
}

/** Level 10: the year view and the edge-on frame, upright first and sideways; `windowLayout` checks them. */
function tiltLayout(view: View): WindowLayout {
  const portrait = view.h > view.w;
  const down = portrait ? Math.max(0, (view.h - 1024) * 0.4) : 0;
  const ox = Math.max(0, (view.w - (portrait ? 768 : 1024)) / 2);
  const off = { x: -1000, y: -1000, w: 0, h: 0 };
  const sq = (cx: number, cy: number, d: number): Box => ({ x: cx - d / 2, y: cy - d / 2, w: d, h: d });
  let year: Point;
  let window: Box;
  let mark: Box;
  let check: Box;
  if (portrait) {
    year = { x: ox + 384, y: 255 + down };
    window = { x: ox + 250, y: 490 + down, w: EDGE_W, h: 230 };
    mark = { x: ox + 270, y: 745 + down, w: MARK_W, h: 140 };
    check = { x: ox + 490, y: 745 + down, w: CHECK, h: CHECK };
  } else {
    year = { x: ox + 250, y: 310 };
    window = { x: ox + 500, y: 140, w: EDGE_W, h: 250 };
    mark = { x: ox + 550, y: 430, w: MARK_W, h: 140 };
    check = { x: ox + 770, y: 430, w: CHECK, h: CHECK };
  }
  const stops = Array.from({ length: YEAR_STOPS }, (_, y) => {
    const p = yearPoint(y, YEAR_R);
    return sq(year.x + p.x, year.y + p.y, YEAR_STOP);
  });
  return {
    window,
    moonR: 0,
    later: off,
    cards: [off, off],
    cardMoonR: 70,
    request: off,
    ribbon: [],
    tilt: { year, R: YEAR_R, stops, sun: sq(year.x, year.y, SUN_W), mark, check },
  };
}
