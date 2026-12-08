import type { ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';
import { ART_R, DECIDING, featureOf, fitAt, MAX_ART_SCALE, STOPS, type FeatureId, type Stop } from './basics';
import {
  decidingStop,
  greenDeciding,
  SORT_SAMPLES,
  wallDeciding,
  type GreenDropId,
  type PairId,
  type SortSampleId,
  type WallSlideId,
} from './cells';
import {
  closingStop,
  FIRST_SPOT,
  measuringStop,
  stagedHelp,
  type FileCase,
  type MeasuredId,
  type Side,
  type Spot,
  type Staged,
} from './files';

/**
 * Puddle Lens: a lens over one fixed slide (a leaf, a drop from the puddle, a pinch of sand). What you can see, and so what you can
 * tell, depends on how close you look. Four stops, never a number: eyes, hand lens, microscope, closer microscope. Each feature of a
 * sample is drawn whole inside its window of stops, not at all below it, and cropped past the view's edge above it.
 *
 * This file holds levels 1–4, help, layout, the tally and the plans. The stops, features and level 3's swimmers are in `basics.ts`,
 * levels 5–8 in `cells.ts` and levels 9–12 in `files.ts`; all three are re-exported here, so importers read everything from `logic`.
 */

export * from './basics';
export * from './cells';
export * from './files';

// ----- level 4: the questions -----

export interface Question {
  sample: 'leaf' | 'drop' | 'sand';
  feature: FeatureId;
  /** The thing that no longer fits when she looks too close ("The whole {thing} doesn't fit!"). */
  thing: string;
  /** Said when it is shown: "There {what}!" */
  what: string;
}

export const QUESTIONS: readonly Question[] = [
  { sample: 'leaf', feature: 'leaf', thing: 'leaf', what: 'is the whole leaf' },
  { sample: 'leaf', feature: 'leaf-hairs', thing: 'hair', what: 'are the tiny hairs' },
  { sample: 'leaf', feature: 'boxes', thing: 'box', what: 'are the little boxes' },
  { sample: 'leaf', feature: 'beads', thing: 'bead', what: 'are the green beads' },
  { sample: 'drop', feature: 'drop', thing: 'drop', what: 'is the whole drop' },
  { sample: 'drop', feature: 'specks', thing: 'speck', what: 'are the specks' },
  { sample: 'drop', feature: 'swimmers', thing: 'swimmer', what: 'are the swimmers' },
  { sample: 'drop', feature: 'swimmer-hairs', thing: 'swimmer', what: "are the swimmer's tiny hairs" },
  { sample: 'sand', feature: 'pinch', thing: 'pinch of sand', what: 'is the whole pinch of sand' },
  { sample: 'sand', feature: 'grains', thing: 'grain', what: 'are the separate grains' },
  { sample: 'sand', feature: 'grain-bumps', thing: 'grain', what: 'are the bumps on the grain' },
];

export const windowOf = (q: Question) => featureOf(q.sample, q.feature).window;
/** The stops that show what a question asks for. */
export const acceptedStops = (q: Question): Stop[] =>
  STOPS.filter((s) => fitAt(featureOf(q.sample, q.feature), s) === 'fits');
export const canBeTooClose = (q: Question) => windowOf(q)[1] < 4;

export type ViewVerdict = 'ok' | 'too-small' | 'too-close';
export function judgeView(q: Question, stop: Stop): ViewVerdict {
  const f = fitAt(featureOf(q.sample, q.feature), stop);
  return f === 'fits' ? 'ok' : f;
}

const questionsOf = (sample: Question['sample']) => QUESTIONS.filter((q) => q.sample === sample);
const goodRound = (qs: Question[]) => qs.some(canBeTooClose) && qs.some((q) => windowOf(q)[0] >= 3);

/** Three questions on one sample, one that can be too close and one that needs stop 3 or closer. The authored round is the leaf: boxes, then the whole leaf. */
export function questionsFor(rng: Rng, authored: boolean): Question[] {
  if (authored) {
    const leaf = questionsOf('leaf');
    const third = rng.pick(leaf.filter((q) => q.feature !== 'boxes' && q.feature !== 'leaf'));
    return [leaf.find((q) => q.feature === 'boxes')!, leaf.find((q) => q.feature === 'leaf')!, third];
  }
  const all = questionsOf(rng.pick(['leaf', 'drop', 'sand'] as const));
  for (;;) {
    const qs = rng.shuffle([...all]).slice(0, 3);
    if (goodRound(qs)) return qs;
  }
}

// ----- levels 1–2 -----

export const THINGS: readonly ('leaf' | 'drop' | 'sand')[] = ['leaf', 'drop', 'sand'];

/** Level 2: a thing counts as looked at once the glass's centre has stayed this close for this long. */
export const LOOK_NEAR = 50;
export const LOOK_TIME = 0.6;

/** Level 2's looking: which things have been looked at, each once. */
export class LookTracker {
  readonly looked = new Set<number>();
  private at = -1;
  private held = 0;
  /** The glass is at `glass`; returns a thing just looked at, or null. */
  update(
    dt: number,
    glass: { x: number; y: number },
    things: readonly { x: number; y: number }[],
  ): number | null {
    const near = things.findIndex((t) => Math.hypot(t.x - glass.x, t.y - glass.y) <= LOOK_NEAR);
    if (near !== this.at) {
      this.at = near;
      this.held = 0;
    }
    if (near < 0 || this.looked.has(near)) return null;
    this.held += dt;
    if (this.held < LOOK_TIME) return null;
    this.looked.add(near);
    return near;
  }
  get done() {
    return this.looked.size >= 3;
  }
}

// ----- help -----

/**
 * Level 1 at lap: what a touch anywhere does. Swollen, it shrinks and the next thing comes (her touch, not a timer,
 * moves on); while the lens is still moving it only gets a sound; otherwise it swells the lens.
 */
export type LapTouch = 'swell' | 'shrink' | 'sound';
export function lapLensTouch(s: { swollen: boolean; moving: boolean }): LapTouch {
  if (s.swollen) return 'shrink';
  return s.moving ? 'sound' : 'swell';
}

export type Help =
  | { do: 'tap-lens' }
  | { do: 'glide'; to: number }
  | { do: 'turn'; stop: Stop }
  | { do: 'move'; toward: Side };

/**
 * What Show a hint does: tap the lens (1), glide to the nearest thing not yet looked at (2), turn to the stop that decides (3 and 5–8)
 * or closes the file (9 and 11; at 12 once the slide is moved to the thing), the stop that shows both ends beside the bar (10), or the lowest that shows the asked thing (4).
 */
export function helpFor(
  level: number,
  s: {
    glass?: { x: number; y: number };
    things?: readonly { x: number; y: number }[];
    looked?: ReadonlySet<number>;
    question?: Question;
    pair?: PairId;
    sample?: SortSampleId;
    wall?: WallSlideId;
    green?: GreenDropId;
    file?: FileCase;
    measure?: MeasuredId;
    staged?: Staged;
    spot?: Spot;
  },
): Help | null {
  if (level === 1) return { do: 'tap-lens' };
  if (level === 12) return s.staged ? stagedHelp(s.staged, s.spot ?? FIRST_SPOT) : null;
  if (level === 10) return s.measure ? { do: 'turn', stop: measuringStop(s.measure) } : null;
  if (level === 9 || level === 11) return s.file ? { do: 'turn', stop: closingStop(s.file) } : null;
  if (level === 7) return s.wall ? { do: 'turn', stop: wallDeciding(s.wall) } : null;
  if (level === 8) return s.green ? { do: 'turn', stop: greenDeciding(s.green) } : null;
  if (level === 5) return s.pair ? { do: 'turn', stop: decidingStop(s.pair) } : null;
  if (level === 6) return s.sample ? { do: 'turn', stop: SORT_SAMPLES[s.sample].deciding } : null;
  if (level === 3) return { do: 'turn', stop: DECIDING };
  if (level === 4) return s.question ? { do: 'turn', stop: windowOf(s.question)[0] } : null;
  const { glass, things = [], looked = new Set() } = s;
  let best = -1;
  let bestD = Infinity;
  things.forEach((t, i) => {
    if (looked.has(i)) return;
    const d = glass ? Math.hypot(t.x - glass.x, t.y - glass.y) : i;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best < 0 ? null : { do: 'glide', to: best };
}

// ----- variety -----

export type LeafKind = 'round' | 'long' | 'maple';
export interface Looks {
  leaf: LeafKind;
  sand: ColorName[];
}
export const looksFor = (rng: Rng, authored: boolean): Looks => ({
  leaf: authored ? 'round' : rng.pick(['round', 'long', 'maple'] as const),
  sand: rng.shuffle(['yellow', 'orange', 'brown', 'white', 'red'] as ColorName[]).slice(0, 3),
});

// ----- layout -----

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Ring {
  x: number;
  y: number;
  r: number;
}

/** The home and ? buttons (top left) and the guide (bottom left). */
export const HOME_CORNER = { w: 130, h: 215 };
export const PET_CORNER = { w: 160, h: 170 };
export const STOP_SIZE = 110;
export const ANSWER_SIZE = 120;
/** Level 9's three cards and can't tell yet where four full-size answers do not fit: four in the space of three (grown-up targets may be 64 or more). */
export const CARD_SIZE = 87;
/** Level 12's stage arrows. */
export const STAGE_SIZE = 110;
export const MIN_GROWNUP = 64;
export const MIN_LENS = 360;
export const MIN_LENS_1 = 300;
export const THING_SIZE = 160;
export const THING_GAP = 60;
export const GLASS_R = 125;
const M = 20;
const GAP = 12;

export interface LensLayout {
  /** The lens view (levels 1, 3 and 4). */
  lens: Ring;
  /** Levels 3–10: the four stop buttons; levels 3–4: the answer button; levels 5–8 and 10: the three answers or trays; level 9: four. */
  stops: Rect[];
  answer: Rect | null;
  choices: Rect[];
  /** Level 2: the three things on the table, the hand lens's resting place and the area its glass stays inside. */
  things: Ring[];
  rest: { x: number; y: number } | null;
  table: Rect | null;
  /** The companion's paw, outside the lens view (levels 2–4), or null where there is no room. */
  paw: Ring | null;
  /** Level 12: the stage's two arrows (left, then right), below the lens at its left and right edges. */
  stage: Rect[];
}

export const corners = (v: View): Rect[] => [
  { x: 0, y: 0, ...HOME_CORNER },
  { x: 0, y: v.h - PET_CORNER.h, ...PET_CORNER },
];

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, v: View) => a.x >= 0 && a.y >= 0 && a.x + a.w <= v.w && a.y + a.h <= v.h;
export const ringBox = (c: Ring): Rect => ({ x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 });
/** A ring overlaps a rectangle (exactly, not by its box). */
export function ringHits(c: Ring, r: Rect): boolean {
  const nx = Math.max(r.x, Math.min(c.x, r.x + r.w));
  const ny = Math.max(r.y, Math.min(c.y, r.y + r.h));
  return Math.hypot(nx - c.x, ny - c.y) < c.r;
}

/**
 * Where everything goes, or null rather than a button under 110, a lens under 360 (300 at level 1), a level-2 thing under 160 or a
 * level-9 card under 87.
 */
export function lensLayout(v: View, level: number): LensLayout | null {
  const wide = v.w >= v.h;
  const none = {
    stops: [],
    answer: null,
    choices: [],
    things: [],
    rest: null,
    table: null,
    paw: null,
    stage: [] as Rect[],
  };
  const ok = (l: LensLayout) => {
    const rects = [
      ...l.stops,
      ...(l.answer ? [l.answer] : []),
      ...l.choices,
      ...l.things.map(ringBox),
      ...(l.paw ? [ringBox(l.paw)] : []),
      ...l.stage,
    ];
    if (!rects.every((r) => inside(r, v))) return null;
    if (rects.some((r) => corners(v).some((k) => overlaps(r, k)))) return null;
    if (rects.some((a, i) => rects.some((b, j) => i < j && overlaps(a, b)))) return null;
    if (level !== 2) {
      if (!inside(ringBox(l.lens), v) || corners(v).some((k) => ringHits(l.lens, k))) return null;
      if (rects.some((r) => ringHits(l.lens, r))) return null;
    }
    return l;
  };
  const maxR = ART_R * MAX_ART_SCALE;
  if (level === 1) {
    const area = { x: PET_CORNER.w + 10, y: M, w: v.w - 2 * (PET_CORNER.w + 10), h: v.h - 2 * M };
    const r = Math.min(maxR, (Math.min(area.w, area.h) - 40) / 2);
    if (r * 2 < MIN_LENS_1) return null;
    return ok({ ...none, lens: { x: v.w / 2, y: v.h / 2, r } });
  }
  if (level === 2) {
    const rowY = v.h * (wide ? 0.62 : 0.6);
    // A tall view has no room beside the guide's column, so its table runs the whole width between the corners above and
    // below, and the row closes up until the glass can rest centred on the outer things (an upright phone is 768 wide).
    const step = Math.min(THING_SIZE + 100, (v.w - 2 * M - (wide ? THING_SIZE : 2 * GLASS_R)) / 2);
    if (step < THING_SIZE + THING_GAP) return null;
    const things = [-1, 0, 1].map((k) => ({ x: v.w / 2 + k * step, y: rowY, r: THING_SIZE / 2 }));
    const paw = { x: v.w / 2, y: rowY + THING_SIZE / 2 + 70, r: 55 };
    const rest = { x: v.w / 2, y: rowY - THING_SIZE / 2 - 40 - GLASS_R };
    const top = HOME_CORNER.h + 10;
    const table = wide
      ? { x: PET_CORNER.w + 10, y: M, w: v.w - PET_CORNER.w - 10 - M, h: v.h - 2 * M }
      : { x: M, y: top, w: v.w - 2 * M, h: v.h - PET_CORNER.h - 10 - top };
    if (rest.y - GLASS_R < table.y) return null;
    return ok({ ...none, lens: { ...rest, r: GLASS_R }, things, rest, table, paw });
  }
  // Levels 9, 11 and 12 have four answers (three cards and can't tell yet): full-size where the row or column fits, otherwise four in
  // the space of three, which a grown-up's targets allow.
  const cards = level === 9 || level >= 11;
  // Level 12's stage takes a row from the bottom of the lens's room, never from a target: the lens shrinks first.
  const stageRow = level === 12 ? STAGE_SIZE + GAP : 0;
  const place = (size: number): LensLayout | null => {
    let stops: Rect[];
    let answer: Rect | null = null;
    let choices: Rect[] = [];
    let area: Rect;
    const three = level >= 5;
    const n = cards ? 4 : 3;
    if (size < MIN_GROWNUP) return null;
    const each = Array.from({ length: n }, (_, i) => i);
    const row = n * size + (n - 1) * GAP;
    if (three && wide) {
      // Two columns at the right: the stops, and the three answers or trays beside them.
      const cx = v.w - M - ANSWER_SIZE / 2;
      const sx = cx - ANSWER_SIZE / 2 - GAP - STOP_SIZE;
      const stopsH = 4 * STOP_SIZE + 3 * GAP;
      stops = STOPS.map((_, i) => ({
        x: sx,
        y: (v.h - stopsH) / 2 + i * (STOP_SIZE + GAP),
        w: STOP_SIZE,
        h: STOP_SIZE,
      }));
      choices = each.map((i) => ({
        x: cx - size / 2,
        y: (v.h - row) / 2 + i * (size + GAP),
        w: size,
        h: size,
      }));
      area = { x: PET_CORNER.w + 10, y: M, w: sx - 2 * M - PET_CORNER.w - 10, h: v.h - 2 * M };
    } else if (three) {
      // The answers along the bottom edge right of the guide's corner, the stops above them.
      const ax = Math.max(PET_CORNER.w + 10, (v.w - row) / 2);
      const ay = v.h - M - size;
      choices = each.map((i) => ({ x: ax + i * (size + GAP), y: ay, w: size, h: size }));
      const stopsW = 4 * STOP_SIZE + 3 * GAP;
      const sx = Math.max(PET_CORNER.w + 10, (v.w - stopsW) / 2);
      const sy = ay - GAP - STOP_SIZE;
      stops = STOPS.map((_, i) => ({ x: sx + i * (STOP_SIZE + GAP), y: sy, w: STOP_SIZE, h: STOP_SIZE }));
      const top = HOME_CORNER.h + 10;
      area = { x: M, y: top, w: v.w - 2 * M, h: sy - M - top };
    } else if (wide) {
      const total = 4 * STOP_SIZE + 3 * GAP + 20 + ANSWER_SIZE;
      const top = (v.h - total) / 2;
      const cx = v.w - M - ANSWER_SIZE / 2;
      stops = STOPS.map((_, i) => ({
        x: cx - STOP_SIZE / 2,
        y: top + i * (STOP_SIZE + GAP),
        w: STOP_SIZE,
        h: STOP_SIZE,
      }));
      answer = { x: cx - ANSWER_SIZE / 2, y: top + total - ANSWER_SIZE, w: ANSWER_SIZE, h: ANSWER_SIZE };
      area = { x: PET_CORNER.w + 10, y: M, w: v.w - ANSWER_SIZE - 3 * M - PET_CORNER.w - 10, h: v.h - 2 * M };
    } else {
      const total = 4 * STOP_SIZE + 4 * GAP + ANSWER_SIZE;
      const x0 = (v.w - total) / 2;
      const bottom = v.h - PET_CORNER.h - 10;
      stops = STOPS.map((_, i) => ({
        x: x0 + i * (STOP_SIZE + GAP),
        y: bottom - STOP_SIZE - (ANSWER_SIZE - STOP_SIZE) / 2,
        w: STOP_SIZE,
        h: STOP_SIZE,
      }));
      answer = { x: x0 + total - ANSWER_SIZE, y: bottom - ANSWER_SIZE, w: ANSWER_SIZE, h: ANSWER_SIZE };
      const top = HOME_CORNER.h + 10;
      area = { x: M, y: top, w: v.w - 2 * M, h: bottom - ANSWER_SIZE - M - top };
    }
    const stageY = area.y + area.h - STAGE_SIZE;
    area = { ...area, h: area.h - stageRow };
    const r = Math.min(maxR, (Math.min(area.w, area.h) - 40) / 2);
    if (r * 2 < MIN_LENS) return null;
    const lens = { x: area.x + area.w / 2, y: area.y + area.h / 2, r };
    const stage = stageRow
      ? [lens.x - r, lens.x + r - STAGE_SIZE].map((sx) => ({
          x: sx,
          y: stageY,
          w: STAGE_SIZE,
          h: STAGE_SIZE,
        }))
      : [];
    // The paw rests just outside the lens, down and to the left, where there is room.
    const d = (r + 70) / Math.SQRT2;
    const paw = { x: lens.x - d, y: lens.y + d, r: 45 };
    const withPaw = ok({ ...none, lens, stops, answer, choices, paw, stage });
    return withPaw ?? ok({ ...none, lens, stops, answer, choices, stage });
  };
  if (!cards) return place(ANSWER_SIZE);
  return place(ANSWER_SIZE) ?? place(CARD_SIZE);
}

/** The glass stays on the table. */
export function clampGlass(p: { x: number; y: number }, table: Rect): { x: number; y: number } {
  return {
    x: Math.min(table.x + table.w - GLASS_R, Math.max(table.x + GLASS_R, p.x)),
    y: Math.min(table.y + table.h - GLASS_R, Math.max(table.y + GLASS_R, p.y)),
  };
}

// ----- the round's tally -----

/** Misses and hints, at most one hint per question (thing, drop or view), and the misses on the question in hand for the glow. */
export class LensTally {
  misses = 0;
  hints = 0;
  here = 0;
  private hinted = false;
  next() {
    this.here = 0;
    this.hinted = false;
  }
  miss() {
    this.misses++;
    this.here++;
  }
  /** Returns whether this hint counts (the first on this question). */
  hint(): boolean {
    if (this.hinted) return false;
    this.hinted = true;
    this.hints++;
    return true;
  }
  /** Two misses on this question: the glow shows. */
  get glow() {
    return this.here >= 2;
  }
}

export interface PlanInfo {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  name: string;
}
export const PLANS: readonly PlanInfo[] = [
  { level: 1, name: 'Look closer: tap the lens and each thing looks bigger' },
  { level: 2, name: 'Lens over: slide a hand lens over three things' },
  { level: 3, name: 'Anyone there? Turn the dial to find swimmers in a drop' },
  { level: 4, name: 'Just enough: set the dial to just the view asked for' },
  { level: 5, name: "Alive or can't tell yet: look closer, then say if the ringed speck is alive" },
  {
    level: 6,
    name: 'One cell or many: look closer, then sort each slide into one cell, many cells or not cells',
  },
  {
    level: 7,
    name: "Wall clue: look closer, then say plant cells, animal cells or can't tell yet; the wall is the clue, not the colour",
  },
  {
    level: 8,
    name: "Why green? Look closer, then say if the green is tiny living things, all through the water, or can't tell yet",
  },
  { level: 9, name: 'Name the slide: look closer, then tap the card the view leaves standing' },
  { level: 10, name: 'Measure it: look closer, then read its length from the scale bar' },
  { level: 11, name: 'Open cases: name the slide, or close the file as not enough evidence' },
  { level: 12, name: 'Move the slide: find the thing on the slide, then name it or close the file' },
];

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 1 },
  toddler: { min: 1, max: 2 },
  preschool: { min: 2, max: 3 },
  prek: { min: 3, max: 4 },
  school: { min: 4, max: 8 },
  grownup: { min: 9, max: 12 },
};
export const planFor = (level: number): PlanInfo =>
  PLANS[Math.min(PLANS.length, Math.max(1, Math.round(level))) - 1];
