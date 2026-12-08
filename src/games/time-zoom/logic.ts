import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import {
  DEEP_CARDS,
  deepCard,
  hangAt,
  pointOn,
  timeOn,
  WINDOW_PAD,
  windowOf,
  type DeepCard,
  type Pt,
  type Span,
} from '../../learning/deep-time/cards';
import { hinted, missOnRequest, newRequestTally, tally, type RequestTally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

// Time Zoom (docs/definitions/time-zoom.md): Earth's whole story on one line. A card's dates are too thin to hang at
// that scale, so she opens the piece of the line that holds them, twice, and hangs the card at the close view.

export type { Pt, Span };
export { hangAt };

/** Earth forms about 4,500 million years ago: the whole line's long-ago post. */
export const EARTH = 4500;
export const EARTH_SPAN: Span = { old: EARTH, young: 0 };
/** The last billion years, the first piece every level-3 card opens; its finish stops here before Earth's line. */
export const BILLION_SPAN: Span = { old: 1000, young: 0 };

/** The four paths through the zooms: every dinosaur, Arthropleura, Anomalocaris, Stromatolites. */
export type Path = 'dino' | 'arthropleura' | 'anomalocaris' | 'stromatolites';
export const PATHS: readonly Path[] = ['dino', 'arthropleura', 'anomalocaris', 'stromatolites'];

/** The six cards, oldest first, with each one's path and accepted pad at the close view. */
export interface ZoomCard {
  card: DeepCard;
  path: Path;
  pad: number;
}
/**
 * The dates (docs/definitions/time-zoom.md#the-dates-and-where-they-come-from): Stromatolites from the NHM and UC Berkeley,
 * Anomalocaris from the Royal Ontario Museum and the NHM, Arthropleura from two NHM pages
 * (docs/definitions/time-zoom-three-in-a-billion.md#the-new-card-and-its-dates), the dinosaurs from Timeline Trail level 8's sources.
 */
export const CARDS: readonly ZoomCard[] = [
  {
    card: {
      id: 'stromatolites',
      name: 'Stromatolites',
      from: 3500,
      to: 3500,
      face: 'about 3.5',
      unit: 'billion',
      dates: 'about 3 and a half billion years ago',
    },
    path: 'stromatolites',
    // An "about" date, so a wider window.
    pad: 50,
  },
  { card: deepCard('anomalocaris', 'Anomalocaris', 510, 505), path: 'anomalocaris', pad: WINDOW_PAD },
  { card: deepCard('arthropleura', 'Arthropleura', 346, 290), path: 'arthropleura', pad: WINDOW_PAD },
  ...DEEP_CARDS.map((card) => ({ card, path: 'dino' as const, pad: WINDOW_PAD })),
];

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 1, max: 3 } };
export const LEVEL_NAMES = ['Where did it live?', 'Older and older', 'Three in one billion'] as const;
export const levelName = (level: number) => LEVEL_NAMES[Math.min(3, Math.max(1, level)) - 1];

// ——— The three views ———

/** Which zoom a span is: Earth's whole line, an opened billion, or a close 200 million. */
export type ViewKind = 'earth' | 'billion' | 'close';
export const kindOf = (s: Span): ViewKind =>
  s.old - s.young >= 4000 ? 'earth' : s.old - s.young >= 1000 ? 'billion' : 'close';

/** The span's five pieces, oldest first: equal fifths, except Earth's line, whose oldest piece is the half billion. */
export function piecesOf(s: Span): Span[] {
  if (kindOf(s) === 'earth')
    return [4500, 4000, 3000, 2000, 1000].map((old, i, all) => ({ old, young: all[i + 1] ?? 0 }));
  if (kindOf(s) === 'close') return [];
  const step = (s.old - s.young) / 5;
  return [0, 1, 2, 3, 4].map((i) => ({ old: s.old - i * step, young: s.old - (i + 1) * step }));
}

/** The numbered marks shown on a span (not the *now* end): billions on Earth's line, every 200 then every 50 million. */
export function marksOf(s: Span): number[] {
  const kind = kindOf(s);
  if (kind === 'earth') return [4000, 3000, 2000, 1000];
  const step = kind === 'billion' ? 200 : 50;
  const out: number[] = [];
  for (let t = s.old; t >= s.young - 1e-6; t -= step) if (t > 0) out.push(t);
  return out;
}
/** Small ticks between the marks. */
export const tickOf = (s: Span) => ({ earth: 500, billion: 100, close: 10 })[kindOf(s)];

/** The index of the piece that holds every year of the card's dates, or -1. */
export const rightPiece = (c: DeepCard, pieces: readonly Span[]) =>
  pieces.findIndex((p) => c.from <= p.old && c.to >= p.young);

/** The two pieces a card opens, at Earth's line and at the billion view. */
export function pathOf(c: DeepCard): [Span, Span] {
  const first = piecesOf(EARTH_SPAN)[rightPiece(c, piecesOf(EARTH_SPAN))];
  return [first, piecesOf(first)[rightPiece(c, piecesOf(first))]];
}

/** A card's accepted window at the close view. */
export const windowFor = (z: ZoomCard) => windowOf(z.card, z.pad);

// ——— Words ———

/** A time said aloud: "4 billion", "about 4 and a half billion", "800 million", "3,600 million". */
export function timeWords(t: number): string {
  if (t === EARTH) return 'about 4 and a half billion';
  if (t >= 1000 && t % 1000 === 0) return `${t / 1000} billion`;
  return `${t.toLocaleString('en-US')} million`;
}
/** A mark's number on the line, its unit under it. */
export function markText(t: number): { num: string; unit: string } {
  if (t >= 1000 && t % 1000 === 0) return { num: String(t / 1000), unit: 'billion' };
  return { num: t.toLocaleString('en-US'), unit: 'million' };
}
/** A piece said aloud: "2 billion to 1 billion years ago", or "1 billion years ago to now". */
export const pieceWords = (p: Span) =>
  p.young === 0
    ? `${timeWords(p.old)} years ago to now`
    : `${timeWords(p.old)} to ${timeWords(p.young)} years ago`;

// ——— Dealing ———

/** The three paths level 3 deals, one card each: all open the last billion, then split across neighbouring pieces. */
export const BILLION_PATHS: readonly Path[] = ['anomalocaris', 'arthropleura', 'dino'];

/**
 * Level 1's card on a path other than the last round's; level 2's two cards on different paths; level 3's Anomalocaris,
 * Arthropleura and one dinosaur. Each in seeded order.
 */
export function deal(level: number, rng: Rng, last: Path | null): number[] {
  const cardOn = (path: Path) =>
    rng.pick(CARDS.map((z, i) => (z.path === path ? i : -1)).filter((i) => i >= 0));
  if (level <= 1) return [cardOn(rng.pick(PATHS.filter((p) => p !== last)))];
  if (level >= 3) return rng.shuffle(BILLION_PATHS.map(cardOn));
  const paths = rng.shuffle([...PATHS]).slice(0, 2);
  return paths.map(cardOn);
}

/** The path of the session's last level-1 round, so the next one moves (Timeline Trail's session bag does the same). */
let lastPath: Path | null = null;
export function dealForSession(level: number, rng: Rng): number[] {
  const cards = deal(level, rng, lastPath);
  if (level <= 1) lastPath = CARDS[cards[0]].path;
  return cards;
}

// ——— The round ———

export type ZoomResult =
  | { kind: 'none' }
  | { kind: 'right'; to: Span }
  | { kind: 'wrong'; piece: Span; how: 'much' | 'bit' | 'young'; counted: boolean; hint: boolean };
export type HangResult =
  | { kind: 'empty' }
  | { kind: 'hung'; at: number }
  | { kind: 'miss'; mark: number; side: 'nearer' | 'older'; counted: boolean; hint: boolean };

/** Hints at most one per step, so three per card. */
export const STEPS = 3;

/**
 * One round's rules: which card, which view, the lit piece, where the card sits at the close view, and the misses and
 * hints. Only Zoom in on a wrong piece and Hang it outside the window count; a repeat of the same mistake counts nothing.
 * Two misses on a step glow its answer once, as does the pause sheet's hint.
 */
export class ZoomRound {
  readonly cards: number[];
  /** Which of the round's cards is in play. */
  at = 0;
  /** The views opened, Earth's line first. */
  spans: Span[] = [EARTH_SPAN];
  lit: number | null = null;
  /** Where the card sits at the close view (millions of years ago), or null in the tray. */
  placed: number | null = null;
  readonly t: RequestTally = newRequestTally();
  /** Steps whose answer glows for this card. */
  private helped = new Set<number>();
  private tried = new Set<string>();
  done = false;

  constructor(cards: readonly number[]) {
    this.cards = [...cards];
  }
  get zc(): ZoomCard {
    return CARDS[this.cards[this.at]];
  }
  get card(): DeepCard {
    return this.zc.card;
  }
  get span(): Span {
    return this.spans[this.spans.length - 1];
  }
  get step(): number {
    return this.spans.length - 1;
  }
  get pieces(): Span[] {
    return piecesOf(this.span);
  }
  get right(): number {
    return rightPiece(this.card, this.pieces);
  }
  /** The current step's answer glows. */
  get glowing(): boolean {
    return this.helped.has(this.step);
  }
  get result() {
    return tally(this.t);
  }

  light(i: number) {
    if (this.step < 2 && i >= 0 && i < this.pieces.length) this.lit = i;
  }

  private enter() {
    this.t.roundMisses = 0;
    this.t.helped = this.helped.has(this.step);
    this.tried.clear();
  }

  /** A miss on this step; true when it brings this step's glow. */
  private miss(key: string): { counted: boolean; hint: boolean } {
    if (this.tried.has(key)) return { counted: false, hint: false };
    this.tried.add(key);
    const hint = missOnRequest(this.t);
    if (hint) {
      this.helped.add(this.step);
      hinted(this.t);
    }
    return { counted: true, hint };
  }

  /** Zoom in on the lit piece. */
  zoom(): ZoomResult {
    if (this.step >= 2 || this.lit === null) return { kind: 'none' };
    const i = this.lit,
      piece = this.pieces[i],
      right = this.right;
    if (i === right) {
      this.spans.push(piece);
      this.lit = null;
      this.enter();
      return { kind: 'right', to: piece };
    }
    const how = i > right ? 'young' : right - i === 1 ? 'bit' : 'much';
    return { kind: 'wrong', piece, how, ...this.miss(`piece${i}`) };
  }

  /** Back out one view, before the hang; the piece she came from stays lit. Never counted. */
  back(): boolean {
    if (this.step === 0 || this.done) return false;
    const from = this.spans.pop()!;
    this.lit = this.pieces.findIndex((p) => p.old === from.old && p.young === from.young);
    this.placed = null;
    this.enter();
    return true;
  }

  /** Put the card on the close view's line at `t`, or back in the tray (null). Free. */
  place(t: number | null) {
    if (this.step === 2) this.placed = t;
  }

  /** Hang it: inside the window it hangs at its range's middle; outside it is a miss told against the nearest mark. */
  hang(): HangResult {
    if (this.step < 2 || this.placed === null) return { kind: 'empty' };
    const t = this.placed,
      c = this.card,
      w = windowFor(this.zc);
    if (t <= w.old && t >= w.young) return { kind: 'hung', at: hangAt(c) };
    const marks = marksOf(this.span).filter((m) => m > c.from || m < c.to);
    const mark = marks.reduce((best, m) => (Math.abs(m - t) < Math.abs(best - t) ? m : best), marks[0]);
    const side = hangAt(c) < mark ? 'nearer' : 'older';
    return { kind: 'miss', mark, side, ...this.miss(`${mark}${side}`) };
  }

  /** The pause sheet's hint: glow this step's answer, once. True when it was shown now. */
  askHint(): boolean {
    if (this.done || this.helped.has(this.step)) return false;
    this.helped.add(this.step);
    this.t.helped = true;
    hinted(this.t);
    return true;
  }

  /** Levels 2–3: a card hung, the next starts on Earth's line. False when there is none (the round is done). */
  next(): boolean {
    if (this.at + 1 >= this.cards.length) {
      this.done = true;
      return false;
    }
    this.at++;
    this.spans = [EARTH_SPAN];
    this.lit = null;
    this.placed = null;
    this.helped = new Set();
    this.enter();
    return true;
  }
}

/**
 * The finish line's key and names, for the round's cards: level 1's card's path, level 2's two oldest first, level 3's
 * three oldest first (Anomalocaris, Arthropleura, then the dinosaur the line names).
 */
export function finishLine(cards: readonly number[]): {
  key: Path | 'two' | 'three';
  names: string[];
} {
  const names = cards
    .map((i) => CARDS[i].card)
    .sort((x, y) => y.from - x.from)
    .map((c) => c.name);
  if (cards.length === 1) return { key: CARDS[cards[0]].path, names };
  return { key: cards.length === 2 ? 'two' : 'three', names };
}

// ——— Layout ———

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const centre = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const around = (p: Pt, w: number, h: number): Rect => ({ x: p.x - w / 2, y: p.y - h / 2, w, h });

export const CARD = 150;
/** Zoom in / Hang it, and Back out. */
export const BTN = { w: 180, h: 110 } as const;
export const BACK = { w: 140, h: 100 } as const;
/** A piece's hit area across the line, and the long-ago post that the oldest piece takes in on Earth's line. */
export const ACROSS = 240;
export const POST = 110;
/** A drop counts on the line when the card's centre is this far from it (the hung side reaches the hung row). */
export const DROP_BAND = 120;
export const HUNG_OFF = 30 + CARD / 2;
/** The line must be long enough that the narrowest window at the close view is 100 units: Tyrannosaurus's 26 million. */
export const MIN_LINE = 200 * (100 / 26);

export interface ZoomLayout {
  wide: boolean;
  /** The long-ago end and the now end of the main line. */
  a: Pt;
  b: Pt;
  /** The long-ago post's picture and the *now* post's picture. */
  oldPost: Rect;
  nowPost: Rect;
  /** The two overview lines, outermost (Earth's) first: from, to. */
  overview: [Pt, Pt][];
  tray: Rect;
  button: Rect;
  back: Rect;
}

/**
 * Upright: the line runs down at x = 260 from y = 210 to 200 above the bottom, numbers to its left, the overviews down the
 * left edge, the tray and buttons in a column on the right. Landscape: across at y = 300 from x = 170 to 80 from the right,
 * numbers above, the overviews across the top between the corner buttons, the hung row below the line and the tray and
 * buttons in a row under it. Null when the close view would squeeze a window under 100 units.
 */
export function zoomLayout(v: Pick<View, 'w' | 'h'>): ZoomLayout | null {
  const wide = v.w >= v.h;
  if (wide) {
    const y = 300;
    const a = { x: 170, y },
      b = { x: v.w - 80, y };
    if (b.x - a.x < MIN_LINE || v.h < 660) return null;
    const row = y + HUNG_OFF + CARD / 2 + 20 + CARD / 2;
    const tray = around({ x: 300, y: row }, CARD, CARD);
    const button = around({ x: 300 + CARD / 2 + 30 + BTN.w / 2, y: row }, BTN.w, BTN.h);
    const back = around({ x: button.x + BTN.w + 30 + BACK.w / 2, y: row }, BACK.w, BACK.h);
    return {
      wide,
      a,
      b,
      oldPost: around({ x: a.x - 62, y }, 100, 100),
      nowPost: around({ x: b.x, y: y - 100 }, 90, 90),
      overview: [
        [
          { x: 160, y: 48 },
          { x: v.w - 160, y: 48 },
        ],
        [
          { x: 160, y: 92 },
          { x: v.w - 160, y: 92 },
        ],
      ],
      tray,
      button,
      back,
    };
  }
  const x = 260;
  const a = { x, y: 210 },
    b = { x, y: v.h - 200 };
  if (b.y - a.y < MIN_LINE || v.w < 700) return null;
  const cx = v.w - 120;
  const tray = around({ x: cx, y: 320 }, CARD, CARD);
  const button = around({ x: cx, y: tray.y + CARD + 30 + BTN.h / 2 }, BTN.w, BTN.h);
  const back = around({ x: cx, y: button.y + BTN.h + 30 + BACK.h / 2 }, BACK.w, BACK.h);
  return {
    wide,
    a,
    b,
    oldPost: around({ x, y: a.y - 58 }, 100, 100),
    nowPost: around({ x, y: b.y + 62 }, 90, 90),
    overview: [
      [
        { x: 50, y: 240 },
        { x: 50, y: v.h - 200 },
      ],
      [
        { x: 95, y: 240 },
        { x: 95, y: v.h - 200 },
      ],
    ],
    tray,
    button,
    back,
  };
}

export const along = (l: ZoomLayout, s: Span, t: number): Pt => pointOn(l.a, l.b, s, t);
export const timeAlong = (l: ZoomLayout, s: Span, p: Pt) => timeOn(l.a, l.b, s, l.wide, p);
/** Units per million years on the main line at span `s`. */
export const perOf = (l: ZoomLayout, s: Span) => (l.wide ? l.b.x - l.a.x : l.b.y - l.a.y) / (s.old - s.young);

/** The hung cards' name chips: 22-unit words, each one step further out across the line than the one hung before. */
export const CHIP = { size: 22, h: 30, off: 52, step: 40 } as const;
/** A chip's width: the font's widest letters are about 0.62 of its size, so this errs long. */
export const chipW = (name: string) => Math.ceil(name.length * CHIP.size * 0.62);

/** A point `d` units across the line from `p`: below it sideways, to its right upright. */
export const acrossFrom = (l: ZoomLayout, p: Pt, d: number): Pt =>
  l.wide ? { x: p.x, y: p.y + d } : { x: p.x + d, y: p.y };

/**
 * The hung cards' dots and name chips on span `s`, in hanging order; the `k`th chip stands `k` steps out across the line.
 * Sideways each chip is centred under its dot, and the steps keep them apart. Upright each starts at its anchor and reads
 * rightwards, so chips whose dots sit closer than a chip's height are nudged apart along the line, towards long ago
 * (level 3's three dots on Earth's line are about 30 units apart there).
 */
export function dotChips(
  l: ZoomLayout,
  s: Span,
  cards: readonly DeepCard[],
): { dot: Pt; at: Pt; chip: Rect }[] {
  const out = cards.map((c, k) => {
    const dot = along(l, s, hangAt(c));
    return { dot, at: acrossFrom(l, dot, CHIP.off + k * CHIP.step), w: chipW(c.name) };
  });
  if (!l.wide) {
    const gap = CHIP.h + 4;
    const up = [...out].sort((a, b) => b.at.y - a.at.y);
    up.forEach((o, i) => {
      if (i > 0) o.at = { x: o.at.x, y: Math.min(o.at.y, up[i - 1].at.y - gap) };
    });
  }
  return out.map(({ dot, at, w }) => ({
    dot,
    at,
    chip: l.wide
      ? { x: at.x - w / 2, y: at.y - CHIP.h / 2, w, h: CHIP.h }
      : { x: at.x, y: at.y - CHIP.h / 2, w, h: CHIP.h },
  }));
}

/** Each piece's hit area: along the line, `ACROSS` across it; Earth's oldest takes in the long-ago post. */
export function pieceRects(l: ZoomLayout, s: Span): Rect[] {
  return piecesOf(s).map((p, i) => {
    const q = along(l, s, p.old),
      r = along(l, s, p.young);
    const ext = i === 0 && kindOf(s) === 'earth' ? POST : 0;
    if (l.wide) return { x: q.x - ext, y: l.a.y - ACROSS / 2, w: r.x - q.x + ext, h: ACROSS };
    return { x: l.a.x - ACROSS / 2, y: q.y - ext, w: ACROSS, h: r.y - q.y + ext };
  });
}

/** The card's place on the hung row for a time on the close view, kept inside the line's ends. */
export function hungRect(l: ZoomLayout, s: Span, t: number): Rect {
  const p = along(l, s, Math.min(s.old, Math.max(s.young, t)));
  if (l.wide) {
    const x = Math.min(l.b.x - CARD / 2 + 40, Math.max(l.a.x + CARD / 2 - 40, p.x));
    return around({ x, y: l.a.y + HUNG_OFF }, CARD, CARD);
  }
  const y = Math.min(l.b.y - CARD / 2 + 40, Math.max(l.a.y + CARD / 2 - 40, p.y));
  return around({ x: l.a.x + HUNG_OFF, y }, CARD, CARD);
}

/** A card let go with its centre at `p` on the close view: its time on the line, or null when off the line's band. */
export function dropTime(l: ZoomLayout, s: Span, p: Pt): number | null {
  const { t, off } = timeAlong(l, s, p);
  if (off < -DROP_BAND || off > HUNG_OFF + CARD / 2 + 20) return null;
  if (t > s.old + 2 || t < s.young - 2) return null;
  return Math.min(s.old, Math.max(s.young, t));
}

/** Where the ghost finger drops the card: on the hung row at its hang point. */
export const botDrop = (l: ZoomLayout, z: ZoomCard, s: Span): Pt => centre(hungRect(l, s, hangAt(z.card)));
