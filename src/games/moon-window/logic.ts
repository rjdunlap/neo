// Moon Window's level plans, window rounds and shared layout. Later modes build on the same lunar cycle.
// Levels 1–3 claim nothing about why the Moon changes: they show views drawn from the model and ask her to look, match
// and compare how much of the Moon is lit. Definition: docs/definitions/moon-window.md.
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';
import { ALL_STOPS, differsEnough, lit, orbitPoint, STOPS, type Point } from './cycle';
import { STRIP_LEN } from './linked-rules';
import { YEAR_STOPS } from './eclipse-rules';

export {
  AMOUNT_WORDS,
  amountOf,
  differsEnough,
  later,
  lit,
  MIN_DIFFERENCE,
  mirrorOf,
  moonShape,
  orbitPoint,
  pathTo,
  polygonArea,
  STOPS,
  viewLine,
  type Amount,
  type Point,
} from './cycle';
export * from './linked-rules';
export * from './evidence-rules';
export * from './eclipse-rules';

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
