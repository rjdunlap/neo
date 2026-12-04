import type { BandLevels } from '../../progress/difficulty';
import type { View } from '../../engine/view';

/**
 * Zoom Walk (docs/definitions/zoom-walk.md): a slider pulls the view back from a garden ant to the Sun through seven
 * real things, each with one rounded model length checked against its sources on 2026-12-02. Levels 2–3 ask how many of
 * a smaller neighbour fit along the bigger one, in three buckets: a few, tens or hundreds. Levels 4–5
 * (docs/definitions/zoom-walk-galaxy-stops.md) run on past the Sun to the planets' paths, our galaxy and all the galaxies
 * we can see (sources checked 2026-12-03), with two more buckets: thousands and millions.
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 4 }, grownup: { min: 4, max: 5 } };

export const describeLevel = (level: number): string =>
  level <= 1
    ? 'Slide from a garden ant out to the Sun, tapping each thing to hear how it compares'
    : level === 2
      ? 'Guess how many of a smaller thing fit along a bigger one, then watch them line up (three pairs, never wrong)'
      : level === 3
        ? 'Pick how many fit (a few, tens or hundreds) and press the tick (three pairs)'
        : level === 4
          ? 'Slide on past the Sun to the planets\' paths, our galaxy and all the galaxies we can see, tapping each'
          : 'Pick how many fit, from a few to millions, and press the tick (three pairs, some past the Sun)';

/** What a level asks: slide and tap (1, 4), guess with no wrong answers (2) or pick and Check (3, 5). */
export type Mode = 'walk' | 'guess' | 'check';
export const modeOf = (level: number): Mode =>
  level === 1 || level === 4 ? 'walk' : level === 2 ? 'guess' : 'check';

export type Thing =
  'ant' | 'grownup' | 'whale' | 'mountain' | 'moon' | 'earth' | 'sun' | 'paths' | 'galaxy' | 'sky';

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

/** A light-year in metres, for the two figures given in light-years; never drawn or spoken. */
const LY = 9.4607e15;

/** The ten stops, smallest first (stop 1 is index 0); levels 1–3 use the first seven. */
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
  // Out to Neptune's path: twice its semimajor axis 4,514.953 million km; twice perihelion to twice aphelion (NASA NSSDC).
  {
    thing: 'paths',
    length: 9.03e12,
    range: [8.94210e12, 9.117714e12],
    axis: 'round',
    aspect: { w: 1, h: 1 },
  },
  // About 100,000 light-years across (NASA Science, NASA Imagine, Chandra: "the visible material at least"); the upper
  // end is an allowance for "at least", not a sourced figure, and no line uses it.
  { thing: 'galaxy', length: 1e5 * LY, range: [1e5 * LY, 2e5 * LY], axis: 'round', aspect: { w: 1, h: 1 } },
  // Approximately 93 billion light-years in diameter (Britannica, observable universe).
  { thing: 'sky', length: 93e9 * LY, range: [93e9 * LY, 93e9 * LY], axis: 'round', aspect: { w: 1, h: 1 } },
];

/** The stops on the slider: seven (the ant to the Sun) at levels 1–3, ten at levels 4–5. */
export const stopCount = (level: number): number => (level >= 4 ? STOPS.length : 7);
/** The Sun's stop, where level 4 starts. */
export const SUN = 7;

/** Prefix-stable: levels 2–3 use the first three cards, level 5 all five. */
export type Bucket = 'few' | 'tens' | 'hundreds' | 'thousands' | 'millions';
export const BUCKETS: readonly Bucket[] = ['few', 'tens', 'hundreds', 'thousands', 'millions'];
export const bucketsFor = (level: number): readonly Bucket[] => BUCKETS.slice(0, level >= 5 ? 5 : 3);

/** thousands and millions each span three powers of ten: past the Sun the honest question is which, not the decade. */
export function bucket(ratio: number): Bucket {
  if (ratio < 10) return 'few';
  if (ratio < 100) return 'tens';
  if (ratio < 1000) return 'hundreds';
  if (ratio < 1e6) return 'thousands';
  return 'millions';
}

/** The model ratio of a neighbour pair, `k` the smaller stop (1–9). */
export const ratio = (k: number): number => STOPS[k].length / STOPS[k - 1].length;

/** The ratio's range at both ends of the sources' figures. */
export const ratioRange = (k: number): [number, number] => [
  STOPS[k].range[0] / STOPS[k - 1].range[1],
  STOPS[k].range[1] / STOPS[k - 1].range[0],
];

/** The answer for a pair: which bucket the bigger thing's length holds of the smaller one. */
export const pairBucket = (k: number): Bucket => bucket(ratio(k));

export const PAIRS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
/** The pairs a level can ask: up to the Sun at levels 2–3, all nine at level 5. */
export const pairsFor = (level: number): number[] => PAIRS.filter((k) => k < stopCount(level));

// ---- the view ----

const stopIndex = (p: number) => Math.min(STOPS.length, Math.max(1, p));

/** The length shown at 60% of the scene's height for slider position `p` (1–10), interpolated in log length. */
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

/** How far past the scene's height a bigger thing still coming into view is drawn: a cropped peek, never a huge scale. */
export const PEEK = 3;

/** The drawn model length of stop `i` (1–10) at position `p` in a scene `sceneH` tall. */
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
 * Lays the first `count` things (7 at levels 1–3, 10 at 4–5) out left to right on one ground line in `scene` at
 * slider position `p`, and the touch areas of the nearest stop's thing and the one just below it. The view is centred
 * between the nearest stops, a little right of the middle so the smaller neighbour has room on the left; a big thing
 * coming into view is cropped, and drawn no bigger than PEEK scene-heights (past the Sun the next thing is millions of
 * times bigger, far past what a drawing can scale to).
 */
export function row(scene: Rect, p: number, count = 7): RowView {
  const stops = STOPS.slice(0, count);
  const q = Math.min(count, Math.max(1, p));
  const ground = scene.y + scene.h - 26;
  const sizes = stops.map((_, i) => Math.min(PEEK * scene.h, Math.max(DOT, drawnLength(i + 1, q, scene.h))));
  const dims = stops.map((s, i) => {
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
    const s = stops[i - 1];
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
  const things: Placed[] = stops.map((_, i) => ({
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
  /** The smaller stop of each pair (levels 2, 3 and 5); empty at the walking levels. */
  pairs: number[];
}

/**
 * Levels 1 and 4 walk the slider; levels 2, 3 and 5 open on an authored pair and add two seeded ones. Level 5 opens on
 * the Sun and the planets' paths and includes a pair before the Sun.
 */
export function planRound(level: number, rnd: () => number): RoundPlan {
  const lv = Math.min(5, Math.max(1, Math.round(level)));
  if (modeOf(lv) === 'walk') return { level: lv, pairs: [] };
  const first = lv === 2 ? 1 : lv === 3 ? 5 : SUN;
  const rest = pairsFor(lv).filter((k) => k !== first);
  // Level 5: three buckets, unless it asks pair 9 (galaxy to all we can see), the only other thousands pair; with a
  // pair before the Sun required, three buckets alone would never ask it.
  const fair = (pairs: number[]) =>
    lv === 5
      ? pairs.some((k) => k < SUN) && (pairs.includes(9) || new Set(pairs.map(pairBucket)).size >= 3)
      : new Set(pairs.map(pairBucket)).size >= 2;
  for (;;) {
    const pool = [...rest];
    const pick: number[] = [];
    for (let i = 0; i < 2; i++) pick.push(pool.splice(Math.floor(rnd() * pool.length) % pool.length, 1)[0]);
    const pairs = [first, ...pick];
    if (fair(pairs)) return { level: lv, pairs };
  }
}

export type GuessOutcome =
  { kind: 'none' } | { kind: 'shown'; bucket: Bucket; answer: Bucket; last: boolean };
export type CheckOutcome =
  | { kind: 'none' }
  | { kind: 'nopick' }
  | { kind: 'wrong'; pick: Bucket; answer: Bucket; glow: boolean }
  | { kind: 'right'; answer: Bucket; last: boolean };

/** One round's state and accounting: misses only from a wrong Check (levels 3 and 5), at most one hint per pair. */
export class ZoomRound {
  /** Which pair is up (levels 2, 3 and 5). */
  index = 0;
  misses = 0;
  hints = 0;
  /** Misses on the pair that is up. */
  pairMisses = 0;
  /** The card picked at levels 3 and 5, waiting for Check. */
  pick: Bucket | null = null;
  /** Level 2: the fit line already ran from a hint, so her next guess just moves on. */
  shown = false;
  /** Levels 1 and 4: the farthest stop reached; and whether the round is over. */
  reached: number;
  done = false;
  private hinted = new Set<number>();

  constructor(readonly plan: RoundPlan) {
    this.reached = plan.level === 4 ? SUN : 1;
  }

  get level() {
    return this.plan.level;
  }

  get mode(): Mode {
    return modeOf(this.plan.level);
  }

  /** The stops on this level's slider. */
  get stops(): number {
    return stopCount(this.plan.level);
  }

  /** Where the handle starts: the ant, the Sun (level 4) or the first pair's bigger thing. */
  get startStop(): number {
    return this.mode === 'walk' ? (this.level === 4 ? SUN : 1) : this.plan.pairs[0] + 1;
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
    return this.mode === 'check' && this.pairMisses >= 2;
  }

  /** Walking levels: the handle came to rest at a stop. */
  rest(stop: number) {
    this.reached = Math.max(this.reached, stop);
  }

  /** Walking levels: a tap on a thing. Returns true when it ends the round (the last thing at the last stop). */
  tapThing(stop: number, at: number): boolean {
    if (this.mode !== 'walk' || this.done) return false;
    if (stop === this.stops && at === this.stops) this.done = true;
    return this.done;
  }

  /** Level 2: a guess is a prediction and never a miss; the fit line then shows the answer. */
  guess(b: Bucket): GuessOutcome {
    if (this.level !== 2 || this.done) return { kind: 'none' };
    const out: GuessOutcome = { kind: 'shown', bucket: b, answer: this.answer, last: this.index === 2 };
    this.next();
    return out;
  }

  /** Levels 3 and 5: picking a card is free. */
  choose(b: Bucket) {
    if (this.mode !== 'check' || this.done || !bucketsFor(this.level).includes(b)) return;
    this.pick = b;
  }

  /** Levels 3 and 5: only Check counts. */
  check(): CheckOutcome {
    if (this.mode !== 'check' || this.done) return { kind: 'none' };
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

  /** Show a hint: counts at most once per pair (once per round when walking); asking again repeats the help free. */
  takeHint(): { counted: boolean } {
    if (this.done) return { counted: false };
    const key = this.mode === 'walk' ? 0 : this.index;
    const counted = !this.hinted.has(key);
    if (counted) {
      this.hinted.add(key);
      this.hints++;
    }
    if (this.level === 2) this.shown = true;
    return { counted };
  }

  /** What the help points at: walking, the next stop out; otherwise the right card (then Check). */
  helpFor(at: number): { stop: number } | { card: Bucket } | { check: true } | null {
    if (this.done) return null;
    if (this.mode === 'walk') return { stop: Math.min(this.stops, Math.max(1, Math.round(at)) + 1) };
    if (this.mode === 'check' && this.pick === this.answer) return { check: true };
    return { card: this.answer };
  }
}

// ---- layout ----

export interface ZoomLayout {
  upright: boolean;
  /** The ticks on the slider: 7 at levels 1–3, 10 at levels 4–5. */
  stops: number;
  scene: Rect;
  /** The handle's centre runs from x0 to x1 along y. */
  track: { x0: number; x1: number; y: number };
  handle: number;
  /** In BUCKETS order: three cards at levels 2–3, five at level 5. */
  cards: Box[];
  check: Box | null;
}

const HANDLE = 120;
const CARD = { w: 180, h: 120 };
/** Level 5's five cards: grown-up only, so under the 100 minimum is allowed (64); kept at least 120 × 96. */
export const SMALL_CARD = { w: 120, h: 96 };
const CHECK = 120;
const MIN_TRACK = 560;
const MIN_SCENE = { w: 600, h: 420 };
/** The guide's corner and Home's column, kept clear of every target. */
const GUIDE = { w: 150, h: 170 };
const HOME = { w: 115, h: 210 };

export const tickX = (l: ZoomLayout, stop: number) =>
  l.track.x0 + ((l.track.x1 - l.track.x0) * (stop - 1)) / (l.stops - 1);

export const positionAt = (l: ZoomLayout, x: number) =>
  1 + ((clamp(x, l.track.x0, l.track.x1) - l.track.x0) / (l.track.x1 - l.track.x0)) * (l.stops - 1);

/**
 * The screen for a level in a view: null rather than any target under its size. Level 5's five cards sit in one row
 * under the scene upright, with Check in the bottom-right corner under the slider (beside the guide); sideways they
 * make a two-column grid at the right, Check last. (The definition put Check above the last card upright and the cards
 * in one column sideways; neither leaves a 420-high scene on an iPad or a 600-wide one at 1024 × 768.)
 */
export function zoomLayout(view: Pick<View, 'w' | 'h'>, level: number): ZoomLayout | null {
  const { w, h } = view;
  const upright = h > w;
  const mode = modeOf(level);
  const nCards = mode === 'walk' ? 0 : bucketsFor(level).length;
  const five = nCards === 5;
  const check = mode === 'check';
  const stops = stopCount(level);
  let out: ZoomLayout;
  if (upright) {
    // The slider sits just above the guide's corner, so it can run the full width.
    const sy = h - GUIDE.h - HANDLE / 2 - 14;
    const track = { x0: 30 + HANDLE / 2, x1: w - 30 - HANDLE / 2, y: sy };
    // Room above the track for its tick pictures.
    let bottom = sy - HANDLE / 2 - 64;
    const cardBoxes: Box[] = [];
    let checkBox: Box | null = null;
    if (five) {
      const gap = 16;
      const cw = Math.min(150, (w - 40 - 4 * gap) / 5);
      const cy = bottom - SMALL_CARD.h / 2;
      let x = (w - 5 * cw - 4 * gap) / 2;
      for (let i = 0; i < 5; i++) {
        cardBoxes.push({ x: x + cw / 2, y: cy, w: cw, h: SMALL_CARD.h });
        x += cw + gap;
      }
      checkBox = { x: w - 20 - CHECK / 2, y: h - 20 - CHECK / 2, w: CHECK, h: CHECK };
      bottom = cy - SMALL_CARD.h / 2 - 24;
    } else if (nCards) {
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
      stops,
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
    const cardBoxes: Box[] = [];
    let checkBox: Box | null = null;
    // Clear of the guide's corner, which reaches 170 up from the bottom.
    const bottom = Math.min(sy - HANDLE / 2 - 44, h - GUIDE.h - 6);
    let column = 0;
    if (five) {
      // Two columns: few and tens, hundreds and thousands, millions and Check.
      const gap = 12;
      column = 2 * SMALL_CARD.w + gap + 18;
      const rows = [SMALL_CARD.h, SMALL_CARD.h, CHECK];
      let y = bottom - rows.reduce((a, b) => a + b, 0) - 2 * gap;
      const cx = [right - SMALL_CARD.w * 1.5 - gap, right - SMALL_CARD.w / 2];
      rows.forEach((rh, r) => {
        const cy = y + rh / 2;
        for (let c = 0; c < 2; c++) {
          if (r === 2 && c === 1) checkBox = { x: cx[1], y: cy, w: CHECK, h: CHECK };
          else cardBoxes.push({ x: cx[c], y: cy, w: SMALL_CARD.w, h: SMALL_CARD.h });
        }
        y += rh + gap;
      });
    } else if (nCards) {
      column = CARD.w + 24;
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
      stops,
      scene: { x: sx, y: top, w: sw, h: Math.min(bottom - top, sw * 0.85) },
      track,
      handle: HANDLE,
      cards: cardBoxes,
      check: checkBox,
    };
    out.scene.y = bottom - out.scene.h;
  }
  const card = five ? SMALL_CARD : CARD;
  if (out.track.x1 - out.track.x0 < MIN_TRACK) return null;
  if (out.scene.w < MIN_SCENE.w || out.scene.h < MIN_SCENE.h) return null;
  if (out.cards.some((c) => c.w < card.w || c.h < card.h) || (out.check && out.check.w < CHECK)) return null;
  if (out.cards.some((c) => c.x - c.w / 2 < 0 || c.y - c.h / 2 < 0)) return null;
  return out;
}
