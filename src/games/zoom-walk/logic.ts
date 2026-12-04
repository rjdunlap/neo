import type { BandLevels } from '../../progress/difficulty';
import type { View } from '../../engine/view';

/**
 * Zoom Walk (docs/definitions/zoom-walk.md): a slider pulls the view back from a garden ant to the Sun through seven
 * real things, each with one rounded model length checked against its sources on 2026-12-02. Levels 2–3 ask how many of
 * a smaller neighbour fit along the bigger one, in three buckets: a few, tens or hundreds.
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 } };

export const describeLevel = (level: number): string =>
  level <= 1
    ? 'Slide from a garden ant out to the Sun, tapping each thing to hear how it compares'
    : level === 2
      ? 'Guess how many of a smaller thing fit along a bigger one, then watch them line up (three pairs, never wrong)'
      : 'Pick how many fit (a few, tens or hundreds) and press the tick (three pairs)';

export type Thing = 'ant' | 'grownup' | 'whale' | 'mountain' | 'moon' | 'earth' | 'sun';

/** How the model length lies: along the ground (length), up (height) or across a round body (width). */
export type Axis = 'along' | 'up' | 'round';

export interface StopFact {
  thing: Thing;
  /** The model length in metres: the longest dimension, rounded inside the sources' range. */
  length: number;
  /** The range the sources give, in metres (2026-12-02). */
  range: [number, number];
  axis: Axis;
  /** Drawn width and height as fractions of the drawn model length. */
  aspect: { w: number; h: number };
}

/** The seven stops, smallest first (stop 1 is index 0). */
export const STOPS: readonly StopFact[] = [
  // Black garden ant worker 3.5–5 mm (GBIF; NatureSpot 3.4–5 mm).
  { thing: 'ant', length: 0.004, range: [0.0035, 0.005], axis: 'along', aspect: { w: 1, h: 0.5 } },
  // US adults' measured average height, women about 161 cm, men about 175 cm (CDC NCHS FastStats).
  { thing: 'grownup', length: 1.7, range: [1.61, 1.75], axis: 'up', aspect: { w: 0.36, h: 1 } },
  // Up to about 27 m in the North Atlantic and North Pacific, about 33.5 m in the Antarctic (NOAA Fisheries).
  { thing: 'whale', length: 27, range: [27, 33.5], axis: 'along', aspect: { w: 1, h: 0.3 } },
  // Everest 8,848.86 m, the 2020 China–Nepal figure (Britannica; NPR).
  { thing: 'mountain', length: 8850, range: [8848.86, 8848.86], axis: 'up', aspect: { w: 1.3, h: 1 } },
  // Mean diameter about 3,475 km (NASA NSSDC; 3,474–3,476 km elsewhere).
  { thing: 'moon', length: 3_475_000, range: [3_474_000, 3_476_000], axis: 'round', aspect: { w: 1, h: 1 } },
  // Mean diameter 12,742 km, equatorial 12,756 km (NASA StarChild, HyperPhysics).
  {
    thing: 'earth',
    length: 12_742_000,
    range: [12_742_000, 12_756_000],
    axis: 'round',
    aspect: { w: 1, h: 1 },
  },
  // About 1.4 million km, 109 Earths across (NASA).
  {
    thing: 'sun',
    length: 1_392_000_000,
    range: [1_390_000_000, 1_393_000_000],
    axis: 'round',
    aspect: { w: 1, h: 1 },
  },
];

export const STOP_COUNT = STOPS.length;

export type Bucket = 'few' | 'tens' | 'hundreds';
export const BUCKETS: readonly Bucket[] = ['few', 'tens', 'hundreds'];

export function bucket(ratio: number): Bucket {
  if (ratio < 10) return 'few';
  if (ratio < 100) return 'tens';
  return 'hundreds';
}

/** The model ratio of a neighbour pair, `k` the smaller stop (1–6). */
export const ratio = (k: number): number => STOPS[k].length / STOPS[k - 1].length;

/** The ratio's range at both ends of the sources' figures. */
export const ratioRange = (k: number): [number, number] => [
  STOPS[k].range[0] / STOPS[k - 1].range[1],
  STOPS[k].range[1] / STOPS[k - 1].range[0],
];

/** The answer for a pair: which bucket the bigger thing's length holds of the smaller one. */
export const pairBucket = (k: number): Bucket => bucket(ratio(k));

export const PAIRS = [1, 2, 3, 4, 5, 6] as const;

// ---- the view ----

const stopIndex = (p: number) => Math.min(STOP_COUNT, Math.max(1, p));

/** The length shown at 60% of the scene's height for slider position `p` (1–7), interpolated in log length. */
export function viewLength(p: number): number {
  const q = stopIndex(p);
  const lo = Math.floor(q);
  const hi = Math.ceil(q);
  const f = q - lo;
  return STOPS[lo - 1].length ** (1 - f) * STOPS[hi - 1].length ** f;
}

/** The stop nearest to a slider position. */
export const nearestStop = (p: number): number => Math.round(stopIndex(p));

/** The smallest drawn size: a thing smaller than this is a dot with a ring, so she can see it is there. */
export const DOT = 4;
/** The drawn model length of the thing at the view's stop, as a fraction of the scene's height. */
export const FILL = 0.6;
/** The smallest touch area of a thing in view, whatever its drawn size. */
export const TOUCH = 120;
/** The space between neighbours on the ground line, in scene units. */
const GAP = 70;

/** The drawn model length of stop `i` (1–7) at position `p` in a scene `sceneH` tall. */
export function drawnLength(i: number, p: number, sceneH: number): number {
  return (FILL * sceneH * STOPS[i - 1].length) / viewLength(p);
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A box by its centre. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Placed {
  stop: number;
  /** The drawn model length (never under DOT). */
  size: number;
  /** True when it is drawn as a dot. */
  dot: boolean;
  /** Its drawn bounds: left, bottom (on the ground line), width and height. */
  left: number;
  bottom: number;
  w: number;
  h: number;
}

export interface RowView {
  things: Placed[];
  /** The things she can tap at the nearest stop: that stop's thing and the one just below it. */
  touch: { stop: number; box: Box }[];
  ground: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Lays the seven things out left to right on one ground line in `scene` at slider position `p`, and the touch areas
 * of the nearest stop's thing and the one just below it. The view is centred between the nearest stops, a little
 * right of the middle so the smaller neighbour has room on the left; a big thing coming into view is cropped.
 */
export function row(scene: Rect, p: number): RowView {
  const q = stopIndex(p);
  const ground = scene.y + scene.h - 26;
  const sizes = STOPS.map((_, i) => Math.max(DOT, drawnLength(i + 1, q, scene.h)));
  const dims = STOPS.map((s, i) => {
    const d = sizes[i];
    if (d <= DOT) return { w: DOT, h: DOT };
    return { w: d * s.aspect.w, h: d * s.aspect.h };
  });
  // Lay out from 0, then shift so the focus sits where it should.
  const lefts: number[] = [];
  let x = 0;
  dims.forEach((d) => {
    lefts.push(x);
    x += d.w + GAP;
  });
  // The focus: between the anchors of the two stops either side of p, each at most a full view-size from its left edge.
  const lo = Math.floor(q);
  const hi = Math.ceil(q);
  const f = q - lo;
  const anchor = (i: number) => {
    const s = STOPS[i - 1];
    return lefts[i - 1] + Math.min(dims[i - 1].w, FILL * scene.h * s.aspect.w) / 2;
  };
  const focus = anchor(lo) * (1 - f) + anchor(hi) * f;
  let shift = scene.x + scene.w * 0.58 - focus;

  const k = nearestStop(q);
  const touchOf = (i: number, sh: number): Box => {
    const d = dims[i - 1];
    const l = lefts[i - 1] + sh;
    // The part of it inside the scene.
    const x0 = Math.max(scene.x, l);
    const x1 = Math.min(scene.x + scene.w, l + d.w);
    const y1 = ground;
    const y0 = Math.max(scene.y, ground - d.h);
    const w = Math.max(TOUCH, x1 - x0);
    const h = Math.max(TOUCH, y1 - y0);
    const cx = clamp((x0 + x1) / 2, scene.x + w / 2, scene.x + scene.w - w / 2);
    const cy = clamp((y0 + y1) / 2, scene.y + h / 2, scene.y + scene.h - h / 2);
    return { x: cx, y: cy, w, h };
  };
  // Keep the smaller neighbour's touch area inside the scene: slide the row right if it would leave on the left.
  if (k > 1) {
    const b = touchOf(k - 1, shift);
    const l = lefts[k - 2] + shift + dims[k - 2].w / 2 - b.w / 2;
    if (l < scene.x + 4) shift += scene.x + 4 - l;
  }
  const things: Placed[] = STOPS.map((_, i) => ({
    stop: i + 1,
    size: sizes[i],
    dot: sizes[i] <= DOT,
    left: lefts[i] + shift,
    bottom: ground,
    w: dims[i].w,
    h: dims[i].h,
  }));
  const touch = [{ stop: k, box: touchOf(k, shift) }];
  if (k > 1) {
    const big = touch[0].box;
    const b = touchOf(k - 1, shift);
    // The smaller neighbour's area is centred on it; trimmed away from the bigger one's if they would meet.
    const right = big.x - big.w / 2 - 6;
    if (b.x + b.w / 2 > right) b.x = right - b.w / 2;
    touch.push({ stop: k - 1, box: b });
  }
  return { things, touch, ground };
}

/** Which touchable thing is under a point, the nearer stop first. */
export function thingAt(r: RowView, x: number, y: number): number | null {
  for (const t of r.touch) {
    const b = t.box;
    if (Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2) return t.stop;
  }
  return null;
}

/** Where the side-by-side note starts: the round bodies sit on a dark band from the Moon on. */
export const SPACE_FROM = 5;

// ---- the fit line ----

export interface FitLine {
  /** How many whole copies, the last one hanging past the end (few), or none for a strip. */
  copies: number;
  /** Each copy's drawn length. */
  each: number;
  /** Drawn as a fine ticked strip, since each copy would be under the dot size. */
  strip: boolean;
}

/** The copies of thing `k` laid along thing `k + 1` at the bigger one's stop in a scene `sceneH` tall. */
export function fitLine(k: number, sceneH: number): FitLine {
  const each = drawnLength(k, k + 1, sceneH);
  const copies = Math.ceil(ratio(k));
  return { copies, each, strip: each < DOT };
}

// ---- rounds ----

export interface RoundPlan {
  level: number;
  /** The smaller stop of each pair (levels 2–3); empty at level 1. */
  pairs: number[];
}

/** Level 1 walks the whole slider; levels 2–3 open on an authored pair and add two seeded ones. */
export function planRound(level: number, rnd: () => number): RoundPlan {
  if (level <= 1) return { level: 1, pairs: [] };
  const first = level === 2 ? 1 : 5;
  const rest = PAIRS.filter((k) => k !== first);
  for (;;) {
    const pool = [...rest];
    const pick: number[] = [];
    for (let i = 0; i < 2; i++) pick.push(pool.splice(Math.floor(rnd() * pool.length) % pool.length, 1)[0]);
    const pairs = [first, ...pick];
    if (new Set(pairs.map(pairBucket)).size >= 2) return { level: Math.min(3, level), pairs };
  }
}

export type GuessOutcome =
  { kind: 'none' } | { kind: 'shown'; bucket: Bucket; answer: Bucket; last: boolean };
export type CheckOutcome =
  | { kind: 'none' }
  | { kind: 'nopick' }
  | { kind: 'wrong'; pick: Bucket; answer: Bucket; glow: boolean }
  | { kind: 'right'; answer: Bucket; last: boolean };

/** One round's state and accounting: misses only from a wrong Check at level 3, at most one hint per pair. */
export class ZoomRound {
  /** Which pair is up (levels 2–3). */
  index = 0;
  misses = 0;
  hints = 0;
  /** Misses on the pair that is up. */
  pairMisses = 0;
  /** The card picked at level 3, waiting for Check. */
  pick: Bucket | null = null;
  /** Level 2: the fit line already ran from a hint, so her next guess just moves on. */
  shown = false;
  /** Level 1: the farthest stop reached and whether the round is over. */
  reached = 1;
  done = false;
  private hinted = new Set<number>();

  constructor(readonly plan: RoundPlan) {}

  get level() {
    return this.plan.level;
  }

  /** The smaller stop of the pair up now. */
  get pair(): number {
    return this.plan.pairs[this.index];
  }

  get answer(): Bucket {
    return pairBucket(this.pair);
  }

  /** The right card glows after two misses on one pair. */
  get glowing(): boolean {
    return this.level === 3 && this.pairMisses >= 2;
  }

  /** Level 1: the handle came to rest at a stop. */
  rest(stop: number) {
    this.reached = Math.max(this.reached, stop);
  }

  /** Level 1: a tap on a thing. Returns true when it ends the round (the Sun at the Sun's stop). */
  tapThing(stop: number, at: number): boolean {
    if (this.level !== 1 || this.done) return false;
    if (stop === STOP_COUNT && at === STOP_COUNT) this.done = true;
    return this.done;
  }

  /** Level 2: a guess is a prediction and never a miss; the fit line then shows the answer. */
  guess(b: Bucket): GuessOutcome {
    if (this.level !== 2 || this.done) return { kind: 'none' };
    const out: GuessOutcome = { kind: 'shown', bucket: b, answer: this.answer, last: this.index === 2 };
    this.next();
    return out;
  }

  /** Level 3: picking a card is free. */
  choose(b: Bucket) {
    if (this.level !== 3 || this.done) return;
    this.pick = b;
  }

  /** Level 3: only Check counts. */
  check(): CheckOutcome {
    if (this.level !== 3 || this.done) return { kind: 'none' };
    if (!this.pick) return { kind: 'nopick' };
    const answer = this.answer;
    if (this.pick !== answer) {
      this.misses++;
      this.pairMisses++;
      const out: CheckOutcome = { kind: 'wrong', pick: this.pick, answer, glow: this.pairMisses === 2 };
      this.pick = null;
      return out;
    }
    const last = this.index === 2;
    this.next();
    return { kind: 'right', answer, last };
  }

  private next() {
    this.pick = null;
    this.pairMisses = 0;
    this.shown = false;
    if (this.index >= 2) this.done = true;
    else this.index++;
  }

  /** Show a hint: counts at most once per pair (once per round at level 1); asking again repeats the help free. */
  takeHint(): { counted: boolean } {
    if (this.done) return { counted: false };
    const key = this.level === 1 ? 0 : this.index;
    const counted = !this.hinted.has(key);
    if (counted) {
      this.hinted.add(key);
      this.hints++;
    }
    if (this.level === 2) this.shown = true;
    return { counted };
  }

  /** What the help points at: level 1 the next stop out, levels 2–3 the right card. */
  helpFor(at: number): { stop: number } | { card: Bucket } | { check: true } | null {
    if (this.done) return null;
    if (this.level === 1) return { stop: Math.min(STOP_COUNT, Math.max(1, Math.round(at)) + 1) };
    if (this.level === 3 && this.pick === this.answer) return { check: true };
    return { card: this.answer };
  }
}

// ---- layout ----

export interface ZoomLayout {
  upright: boolean;
  scene: Rect;
  /** The handle's centre runs from x0 to x1 along y. */
  track: { x0: number; x1: number; y: number };
  handle: number;
  /** a few, tens, hundreds (levels 2–3). */
  cards: Box[];
  check: Box | null;
}

const HANDLE = 120;
const CARD = { w: 180, h: 120 };
const CHECK = 120;
const MIN_TRACK = 560;
const MIN_SCENE = { w: 600, h: 420 };
/** The guide's corner and Home's column, kept clear of every target. */
const GUIDE = { w: 150, h: 170 };
const HOME = { w: 115, h: 210 };

export const tickX = (l: ZoomLayout, stop: number) =>
  l.track.x0 + ((l.track.x1 - l.track.x0) * (stop - 1)) / (STOP_COUNT - 1);

export const positionAt = (l: ZoomLayout, x: number) =>
  1 + ((clamp(x, l.track.x0, l.track.x1) - l.track.x0) / (l.track.x1 - l.track.x0)) * (STOP_COUNT - 1);

/** The screen for a level in a view: null rather than any target under its size. */
export function zoomLayout(view: Pick<View, 'w' | 'h'>, level: number): ZoomLayout | null {
  const { w, h } = view;
  const upright = h > w;
  const cards = level >= 2;
  const check = level >= 3;
  let out: ZoomLayout;
  if (upright) {
    // The slider sits just above the guide's corner, so it can run the full width.
    const sy = h - GUIDE.h - HANDLE / 2 - 14;
    const track = { x0: 30 + HANDLE / 2, x1: w - 30 - HANDLE / 2, y: sy };
    // Room above the track for its tick pictures.
    let bottom = sy - HANDLE / 2 - 64;
    const cardBoxes: Box[] = [];
    let checkBox: Box | null = null;
    if (cards) {
      const n = check ? 4 : 3;
      const total = 3 * CARD.w + (check ? CHECK : 0);
      const gap = Math.min(24, (w - 40 - total) / (n - 1));
      let x = (w - total - gap * (n - 1)) / 2;
      const cy = bottom - CARD.h / 2;
      for (let i = 0; i < 3; i++) {
        cardBoxes.push({ x: x + CARD.w / 2, y: cy, w: CARD.w, h: CARD.h });
        x += CARD.w + gap;
      }
      if (check) checkBox = { x: x + CHECK / 2, y: cy, w: CHECK, h: CHECK };
      bottom = cy - CARD.h / 2 - 24;
    }
    // Below Home's column when there is room; a short upright view (an iPad) puts the scene beside it instead.
    const below = bottom - (HOME.h + 10) >= MIN_SCENE.h;
    const top = below ? HOME.h + 10 : 20;
    const sx = below ? 20 : HOME.w + 14;
    // A tall view hangs the block from the bottom with sky above: the scene is never taller than it is wide.
    const sw = w - 20 - sx;
    const sh = Math.min(bottom - top, sw * 0.85);
    out = {
      upright,
      scene: { x: sx, y: bottom - sh, w: sw, h: sh },
      track,
      handle: HANDLE,
      cards: cardBoxes,
      check: checkBox,
    };
  } else {
    const sy = h - HANDLE / 2 - 20;
    const right = w - 24;
    const track = { x0: GUIDE.w + 10 + HANDLE / 2, x1: right - HANDLE / 2, y: sy };
    const column = cards ? CARD.w + 24 : 0;
    const cardBoxes: Box[] = [];
    let checkBox: Box | null = null;
    // Clear of the guide's corner, which reaches 170 up from the bottom.
    const bottom = Math.min(sy - HANDLE / 2 - 44, h - GUIDE.h - 6);
    if (cards) {
      const n = check ? 4 : 3;
      const total = 3 * CARD.h + (check ? CHECK : 0);
      const gap = Math.min(20, (bottom - 20 - total) / (n - 1));
      let y = bottom - total - gap * (n - 1);
      const cx = right - CARD.w / 2;
      for (let i = 0; i < 3; i++) {
        cardBoxes.push({ x: cx, y: y + CARD.h / 2, w: CARD.w, h: CARD.h });
        y += CARD.h + gap;
      }
      if (check) checkBox = { x: cx, y: y + CHECK / 2, w: CHECK, h: CHECK };
    }
    const sx = HOME.w + 14;
    const top = 20;
    const sw = right - column - sx;
    out = {
      upright,
      scene: { x: sx, y: top, w: sw, h: Math.min(bottom - top, sw * 0.85) },
      track,
      handle: HANDLE,
      cards: cardBoxes,
      check: checkBox,
    };
    out.scene.y = bottom - out.scene.h;
  }
  if (out.track.x1 - out.track.x0 < MIN_TRACK) return null;
  if (out.scene.w < MIN_SCENE.w || out.scene.h < MIN_SCENE.h) return null;
  if (out.cards.some((c) => c.w < CARD.w || c.h < CARD.h) || (out.check && out.check.w < CHECK)) return null;
  if (out.cards.some((c) => c.x - c.w / 2 < 0)) return null;
  return out;
}
