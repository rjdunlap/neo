import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/*
 * Fossil Dig: brush the dust off a stone in one of three dig squares until a leaf print shows, tap the flag of the
 * square it was found in, then pick the pinned reference leaf it looks like and Check. Level 1 compares the outline
 * (lobed or not); level 2 the edge (toothed or smooth) when both outlines agree. The leaves are invented island leaves.
 */

export type Outline = 'lobed' | 'unlobed';
export type Margin = 'toothed' | 'smooth';
export type Feature = 'outline' | 'margin';
export type LeafId = 'star' | 'ribbon' | 'saw-star';
export type FlagId = 'red' | 'blue' | 'yellow';
export type CaseId = 'L1-star' | 'L1-ribbon' | 'L2-saw' | 'L2-star';

export interface Pt {
  x: number;
  y: number;
}
export interface Leaf {
  id: LeafId;
  name: string;
  outline: Outline;
  margin: Margin;
}

export const LEAVES: readonly Leaf[] = [
  { id: 'star', name: 'star leaf', outline: 'lobed', margin: 'smooth' },
  { id: 'ribbon', name: 'ribbon leaf', outline: 'unlobed', margin: 'smooth' },
  { id: 'saw-star', name: 'saw-star leaf', outline: 'lobed', margin: 'toothed' },
];
export const leafOf = (id: LeafId): Leaf => LEAVES.find((l) => l.id === id)!;

export interface Case {
  id: CaseId;
  level: 1 | 2;
  find: LeafId;
  references: [LeafId, LeafId];
  feature: Feature;
}

export const CASES: readonly Case[] = [
  { id: 'L1-star', level: 1, find: 'star', references: ['star', 'ribbon'], feature: 'outline' },
  { id: 'L1-ribbon', level: 1, find: 'ribbon', references: ['star', 'ribbon'], feature: 'outline' },
  { id: 'L2-saw', level: 2, find: 'saw-star', references: ['saw-star', 'star'], feature: 'margin' },
  { id: 'L2-star', level: 2, find: 'star', references: ['saw-star', 'star'], feature: 'margin' },
];
export const caseOf = (id: CaseId): Case => CASES.find((c) => c.id === id)!;

/** The comparison: the find and a reference agree on the one feature asked about. A plain lookup, never a score. */
export const matches = (find: Leaf, reference: Leaf, feature: Feature): boolean =>
  find[feature] === reference[feature];

/** The reference that matches the find on the case's feature. */
export function answer(c: Case): LeafId {
  const find = leafOf(c.find);
  return c.references.find((r) => matches(find, leafOf(r), c.feature))!;
}

/** The three dig squares, left to right, each with a flag that differs from the others in colour and shape. */
export interface Flag {
  id: FlagId;
  shape: 'circle' | 'triangle' | 'square';
  name: string;
}
export const FLAGS: readonly Flag[] = [
  { id: 'red', shape: 'circle', name: 'red circle' },
  { id: 'blue', shape: 'triangle', name: 'blue triangle' },
  { id: 'yellow', shape: 'square', name: 'yellow square' },
];

/* The stone and its dust ------------------------------------------------------------------------- */

export const STONE_W = 400;
export const STONE_H = 300;
export const CELL = 50;
export const COLS = 8;
export const ROWS = 6;
/** A pat's reach in stone units at the least (the game widens it so a palm-sized touch clears a palm-sized disc). */
export const BRUSH = 55;
/** The share of the print's cells that must be cleared for the find to be shown. */
export const SHOWN_AT = 0.7;
/** How near a cell's centre must come to the print's outline to belong to the print. */
const NEAR = 25;

export const cellCenter = (i: number): Pt => ({
  x: -STONE_W / 2 + CELL / 2 + (i % COLS) * CELL,
  y: -STONE_H / 2 + CELL / 2 + Math.floor(i / COLS) * CELL,
});

/** A leaf's outline in stone units, centred on the stone: five rounded lobes, or a narrow tilted lens; teeth if toothed. */
export function leafOutline(id: LeafId): Pt[] {
  const leaf = leafOf(id);
  const pts: Pt[] = [];
  if (leaf.outline === 'lobed') {
    const R = 128,
      n = 180;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      let r = R * (0.68 + 0.32 * Math.cos(5 * (a + Math.PI / 2)));
      if (leaf.margin === 'toothed') r -= k % 2 === 0 ? 8 : 0;
      pts.push({ x: Math.cos(a) * r * 1.25, y: 15 + Math.sin(a) * r });
    }
    return pts;
  }
  const L = 175,
    W = 62,
    tilt = -0.32,
    n = 90;
  const side = (t: number, s: number): Pt => {
    const x = L * t,
      y = s * W * (1 - t * t);
    return { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) };
  };
  for (let k = 0; k <= n; k++) pts.push(side(-1 + (2 * k) / n, -1));
  for (let k = n - 1; k > 0; k--) pts.push(side(-1 + (2 * k) / n, 1));
  return pts;
}

/** Where the magnifier looks on each leaf: a point on its edge (a lobe's tip, or the middle of the lens's upper side). */
export function edgePoint(id: LeafId): Pt {
  const pts = leafOutline(id);
  if (leafOf(id).outline === 'lobed') return pts.reduce((a, b) => (b.x > a.x ? b : a));
  return pts.reduce((a, b) => (b.y < a.y && Math.abs(b.x) < 60 ? b : a), pts[0]);
}

function insidePoly(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const cellsCache = new Map<LeafId, number[]>();
/** The cells the print occupies: those whose centre lies inside the outline or near its edge. */
export function leafCells(id: LeafId): number[] {
  let c = cellsCache.get(id);
  if (!c) {
    const poly = leafOutline(id);
    c = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      const p = cellCenter(i);
      if (insidePoly(p, poly) || poly.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < NEAR)) c.push(i);
    }
    cellsCache.set(id, c);
  }
  return c;
}

/** The print's cells with a neighbour outside the print: a bit of edge, for the pre-cleared start. */
export function edgeCells(id: LeafId): number[] {
  const set = new Set(leafCells(id));
  return [...set].filter((i) => {
    const x = i % COLS,
      y = Math.floor(i / COLS);
    return [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => {
      const nx = x + dx,
        ny = y + dy;
      return nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || !set.has(ny * COLS + nx);
    });
  });
}

/** The share of the print's cells cleared. */
export function revealed(cleared: readonly boolean[], find: LeafId): number {
  const cells = leafCells(find);
  return cells.filter((i) => cleared[i]).length / cells.length;
}

/** A pat at a point (stone units): every covered cell whose centre is within the reach is cleared. Returns those cells. */
export function patCells(cleared: boolean[], at: Pt, reach = BRUSH): number[] {
  const out: number[] = [];
  for (let i = 0; i < cleared.length; i++) {
    if (cleared[i]) continue;
    const c = cellCenter(i);
    if (Math.hypot(c.x - at.x, c.y - at.y) <= reach) {
      cleared[i] = true;
      out.push(i);
    }
  }
  return out;
}

/** The twelve cell corners on a 100-unit spacing: a pat on each clears one 2×2 block, and the twelve tile the stone. */
export const BRUSH_SPOTS: readonly Pt[] = Array.from({ length: 12 }, (_, k) => ({
  x: -150 + 100 * (k % 4),
  y: -100 + 100 * Math.floor(k / 4),
}));

/** The bot's next pat: the spot that clears the most of the print still covered, or null once the find is shown. */
export function nextBrush(cleared: readonly boolean[], find: LeafId): Pt | null {
  if (revealed(cleared, find) >= SHOWN_AT) return null;
  const cells = leafCells(find);
  let best: Pt | null = null,
    bestN = 0;
  for (const s of BRUSH_SPOTS) {
    const n = cells.filter(
      (i) => !cleared[i] && Math.hypot(cellCenter(i).x - s.x, cellCenter(i).y - s.y) <= BRUSH,
    ).length;
    if (n > bestN) {
      bestN = n;
      best = s;
    }
  }
  return best;
}

/* Levels and rounds ----------------------------------------------------------------------------- */

export interface Plan {
  id: 1 | 2 | 3;
  name: string;
  /** What the leaf is matched by; absent at level 3, where the place decides and there is no Like step. */
  feature?: Feature;
}
export const PLANS: readonly Plan[] = [
  { id: 1, name: 'A leaf left a clue: brush, mark where, match the shape', feature: 'outline' },
  { id: 2, name: 'Look more closely: brush, mark where, match the edge up close', feature: 'margin' },
  { id: 3, name: 'A place, not just a picture: two prints in two layers; the lower one was laid first' },
];

export const LEVELS: BandLevels = { prek: { min: 1, max: 2 }, school: { min: 3, max: 3 } };
export const planFor = (level: number): Plan => PLANS[Math.max(0, Math.min(PLANS.length - 1, level - 1))];

export interface Round {
  level: 1 | 2;
  caseId: CaseId;
  /** The dig square (0–2, left to right) that holds the stone. */
  site: number;
  /** The reference cards, left to right. */
  order: [LeafId, LeafId];
  /** One print cell cleared from the start, so a bit of the edge shows. */
  preCleared: number;
}

/** The definition's first rounds, played once per level per session (not by the demonstration). */
export function authored(level: 1 | 2): Round {
  if (level === 1)
    return { level, caseId: 'L1-star', site: 1, order: ['ribbon', 'star'], preCleared: edgeCells('star')[0] };
  return {
    level,
    caseId: 'L2-saw',
    site: 2,
    order: ['star', 'saw-star'],
    preCleared: edgeCells('saw-star')[0],
  };
}

/** A level 1–2 round (level 3 plays `makePlaceRound`). */
export function makeRound(level: number, rng: Rng, first = false): Round {
  const id: 1 | 2 = planFor(level).id === 1 ? 1 : 2;
  if (first) return authored(id);
  const c = rng.pick(CASES.filter((k) => k.level === id));
  return {
    level: id,
    caseId: c.id,
    site: rng.int(0, 2),
    order: rng.shuffle([...c.references]) as [LeafId, LeafId],
    preCleared: rng.pick(edgeCells(c.find)),
  };
}

/** The flag that marks where the find was: the flag of the stone's square. */
export const whereAnswer = (r: Round): FlagId => FLAGS[r.site].id;

/* One round's rules ----------------------------------------------------------------------------- */

export type Step = 'brush' | 'where' | 'like' | 'done';
export type HelpStep = 'where' | 'like';

/**
 * The scoring state. Brushing, looking, swapping or returning a leaf, and early taps are never counted. A wrong flag
 * or a wrong Check is a miss; two on one step glow its answer, which counts one hint for that step, as does asking.
 */
export interface DigState {
  round: Round;
  cleared: boolean[];
  shown: boolean;
  where: FlagId | null;
  like: LeafId | null;
  wrong: Record<HelpStep, number>;
  helped: Record<HelpStep, boolean>;
  misses: number;
  hints: number;
  done: boolean;
}

export function digState(round: Round): DigState {
  const cleared = new Array<boolean>(COLS * ROWS).fill(false);
  cleared[round.preCleared] = true;
  return {
    round,
    cleared,
    shown: false,
    where: null,
    like: null,
    wrong: { where: 0, like: 0 },
    helped: { where: false, like: false },
    misses: 0,
    hints: 0,
    done: false,
  };
}

export const findOf = (s: DigState): LeafId => caseOf(s.round.caseId).find;

export function stepOf(s: DigState): Step {
  if (s.done) return 'done';
  if (!s.shown) return 'brush';
  return s.where ? 'like' : 'where';
}

/** A pat: clears dust, and shows the find once enough of the print is clear. */
export function pat(s: DigState, at: Pt, reach = BRUSH): { cells: number[]; shownNow: boolean } {
  const cells = patCells(s.cleared, at, reach);
  const shownNow = !s.shown && revealed(s.cleared, findOf(s)) >= SHOWN_AT;
  if (shownNow) s.shown = true;
  return { cells, shownNow };
}

/** Help on the current step: its answer glows. Counts once per step; returns whether it counted. */
export function help(s: DigState): boolean {
  const step = stepOf(s);
  if (step !== 'where' && step !== 'like') return false;
  if (s.helped[step]) return false;
  s.helped[step] = true;
  s.hints++;
  return true;
}

export type FlagResult = 'early' | 'ignored' | 'right' | 'miss';

export function tapFlag(s: DigState, flag: FlagId): FlagResult {
  const step = stepOf(s);
  if (step === 'brush') return 'early';
  if (step !== 'where') return 'ignored';
  if (flag === whereAnswer(s.round)) {
    s.where = flag;
    return 'right';
  }
  s.misses++;
  if (++s.wrong.where >= 2) help(s);
  return 'miss';
}

export type LeafResult = 'early' | 'ignored' | 'placed' | 'returned';

/** Tap a reference: into the Like slot, swapping any there; tapping the one in the slot returns it. Free. */
export function pickLeaf(s: DigState, leaf: LeafId): LeafResult {
  const step = stepOf(s);
  if (step === 'done') return 'ignored';
  if (step !== 'like') return 'early';
  if (s.like === leaf) {
    s.like = null;
    return 'returned';
  }
  s.like = leaf;
  return 'placed';
}

export function returnLeaf(s: DigState): boolean {
  if (s.done || !s.like) return false;
  s.like = null;
  return true;
}

export type CheckResult = 'early' | 'ignored' | 'empty' | 'right' | 'miss';

export function check(s: DigState): CheckResult {
  const step = stepOf(s);
  if (step === 'done') return 'ignored';
  if (step !== 'like') return 'early';
  if (!s.like) return 'empty';
  if (s.like === answer(caseOf(s.round.caseId))) {
    s.done = true;
    return 'right';
  }
  s.misses++;
  s.like = null;
  if (++s.wrong.like >= 2) help(s);
  return 'miss';
}

/** What a step's help points at: the stone's flag for Where, the matching reference for Like. */
export function glowTarget(round: Round, step: HelpStep): FlagId | LeafId {
  return step === 'where' ? whereAnswer(round) : answer(caseOf(round.caseId));
}

/** What glows now, if help has been shown on the current step. */
export function glowing(s: DigState): FlagId | LeafId | null {
  const step = stepOf(s);
  if ((step === 'where' || step === 'like') && s.helped[step]) return glowTarget(s.round, step);
  return null;
}

/* Layout ---------------------------------------------------------------------------------------- */

export const FLAG = 104;
export const CARD = 130;
export const BADGE_R = 50;
export const SLOT = 110;
export const CHECK_R = 52;
export const MAG_R = 140;
export const RECORD_W = 420;
export const RECORD_H = 200;
export const BOOK_W = 110;
export const BOOK_H = 80;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DigLayout {
  portrait: boolean;
  /** The three dig squares. */
  squares: Rect[];
  /** Each square's flag, centred. */
  flags: Pt[];
  /** The stone's scale on screen; it sits at the centre of its square. */
  scale: number;
  cards: Pt[];
  badges: Pt[];
  record: Rect;
  whereSlot: Pt;
  likeSlot: Pt;
  check: Pt;
  /** The field notebook the record card slides into. */
  book: Rect;
  /** Where the magnifier opens for each site, kept off the stone. */
  magnifier: Pt[];
}

export const petCorner = (v: View): Rect => ({ x: 0, y: v.h - 205, w: 200, h: 205 });
export const shellButtons = (v: View): Rect[] => [
  { x: 0, y: 0, w: 130, h: 130 },
  { x: v.w - 130, y: 0, w: 130, h: 130 },
];
export const stoneAt = (L: DigLayout, site: number): Pt => ({
  x: L.squares[site].x + L.squares[site].w / 2,
  y: L.squares[site].y + L.squares[site].h / 2,
});

/** Every rectangle of the screen. The level is accepted so a later level can rearrange; levels 1 and 2 share one plan. */
export function digLayout(v: View, _level: number): DigLayout {
  const portrait = v.h > v.w;
  const sqW = portrait ? 236 : 290,
    sqH = portrait ? 200 : 230,
    gap = portrait ? 10 : 16;
  const left = (v.w - (3 * sqW + 2 * gap)) / 2;
  // On a tall phone the dig site, its cards and the magnifier sit lower, a fifth of the way down, rather than crowding the
  // top and leaving the middle empty above the record card.
  const flagY = portrait ? Math.max(270, Math.round(v.h * 0.2)) : 150;
  const top = flagY + FLAG / 2 + 10;
  const squares = [0, 1, 2].map((i) => ({ x: left + i * (sqW + gap), y: top, w: sqW, h: sqH }));
  const flags = squares.map((s) => ({ x: s.x + s.w / 2, y: flagY }));
  const scale = Math.min((sqW - 8) / STONE_W, (sqH - 14) / STONE_H);
  const right = v.w - 30;
  const record = portrait
    ? { x: right - RECORD_W, y: v.h - 40 - RECORD_H, w: RECORD_W, h: RECORD_H }
    : { x: right - RECORD_W, y: 500, w: RECORD_W, h: RECORD_H };
  const midY = record.y + RECORD_H / 2 + 10;
  const whereSlot = { x: record.x + 80, y: midY };
  const likeSlot = { x: record.x + 220, y: midY };
  const check = { x: record.x + RECORD_W - 70, y: midY };
  const cardY = portrait ? top + sqH + 40 + CARD / 2 : 570;
  const cardX = portrait ? [200, 360] : [Math.max(300, record.x - 290), Math.max(450, record.x - 140)];
  const cards = cardX.map((x) => ({ x, y: cardY }));
  const badges = cards.map((c) => ({ x: c.x, y: c.y + CARD / 2 + 10 + BADGE_R }));
  const book = { x: v.w - 140 - BOOK_W - 20, y: 10, w: BOOK_W, h: BOOK_H };
  const magnifier = portrait
    ? [0, 1, 2].map(() => ({ x: v.w - 30 - MAG_R, y: top + sqH + 20 + MAG_R }))
    : [0, 1, 2].map((site) => {
        const s = squares[site === 2 ? 0 : 2];
        return { x: s.x + s.w / 2, y: s.y + s.h / 2 + 5 };
      });
  return {
    portrait,
    squares,
    flags,
    scale,
    cards,
    badges,
    record,
    whereSlot,
    likeSlot,
    check,
    book,
    magnifier,
  };
}

/* Level 3: two prints in two layers of one cliff (docs/definitions/fossil-dig-3.md) ------------------------------ */

export type Layer = 'lower' | 'upper';
export const LAYERS: readonly Layer[] = ['lower', 'upper'];
export type LayerCaseId = 'L3-ribbon-under' | 'L3-star-under' | 'L3-same';

/** A cliff of two undisturbed layers, each holding one print. */
export interface LayerCase {
  id: LayerCaseId;
  level: 3;
  lower: LeafId;
  upper: LeafId;
}

export const LAYER_CASES: readonly LayerCase[] = [
  { id: 'L3-ribbon-under', level: 3, lower: 'ribbon', upper: 'star' },
  { id: 'L3-star-under', level: 3, lower: 'star', upper: 'ribbon' },
  // The two rubbings are identical: only the Where stamps tell which record is older.
  { id: 'L3-same', level: 3, lower: 'star', upper: 'star' },
];
export const layerCaseOf = (id: LayerCaseId): LayerCase => LAYER_CASES.find((c) => c.id === id)!;

export interface PlaceRound {
  level: 3;
  caseId: LayerCaseId;
  /** Each layer's flag: [lower, upper], two different flags. */
  flags: [FlagId, FlagId];
  /** The record tray's slots, left to right, by the layer each record came from. */
  tray: [Layer, Layer];
  /** One edge cell of each print cleared from the start: [lower, upper]. */
  preCleared: [number, number];
}

const li = (layer: Layer) => (layer === 'lower' ? 0 : 1);
export const leafIn = (r: PlaceRound, layer: Layer): LeafId => layerCaseOf(r.caseId)[layer];
export const flagOf = (r: PlaceRound, layer: Layer): FlagId => r.flags[li(layer)];
export const flagName = (id: FlagId): string => FLAGS.find((f) => f.id === id)!.name;

/** The definition's first round: the ribbon under the star, blue below and yellow above, the older card on the right. */
export function authoredPlace(): PlaceRound {
  return {
    level: 3,
    caseId: 'L3-ribbon-under',
    flags: ['blue', 'yellow'],
    tray: ['upper', 'lower'],
    preCleared: [edgeCells('ribbon')[0], edgeCells('star')[0]],
  };
}

export function makePlaceRound(rng: Rng, first = false): PlaceRound {
  if (first) return authoredPlace();
  const c = rng.pick(LAYER_CASES);
  const [lowerFlag, upperFlag] = rng.shuffle(FLAGS.map((f) => f.id));
  return {
    level: 3,
    caseId: c.id,
    flags: [lowerFlag, upperFlag],
    tray: rng.shuffle<Layer>(['lower', 'upper']) as [Layer, Layer],
    preCleared: [rng.pick(edgeCells(c.lower)), rng.pick(edgeCells(c.upper))],
  };
}

/** A record's identity is the layer it came from, fixed when its card is made: never its tray slot or its picture. */
export interface PlaceRecord {
  layer: Layer;
  leaf: LeafId;
  where: FlagId | null;
}

/** The older record: the lower layer's. A lookup on the stated rule (undisturbed layers, lower laid first). */
export const olderAnswer = (_r: PlaceRound): Layer => 'lower';

export type PlaceStep = 'brush' | 'where' | 'first' | 'done';
export type PlaceHelp = Layer | 'first';

/**
 * Level 3's scoring state. A wrong flag for the waiting card or a Check on the upper record is a miss; two on one step
 * glow its answer, one hint for that step, as does asking. Where is a step per card and First one more.
 */
export interface PlaceState {
  round: PlaceRound;
  cleared: Record<Layer, boolean[]>;
  /** The layers whose print is shown, in the order they were shown. */
  shown: Layer[];
  where: Record<Layer, FlagId | null>;
  first: Layer | null;
  wrong: Record<PlaceHelp, number>;
  helped: Record<PlaceHelp, boolean>;
  misses: number;
  hints: number;
  done: boolean;
}

export function placeState(round: PlaceRound): PlaceState {
  const grid = (i: number) => {
    const g = new Array<boolean>(COLS * ROWS).fill(false);
    g[round.preCleared[i]] = true;
    return g;
  };
  return {
    round,
    cleared: { lower: grid(0), upper: grid(1) },
    shown: [],
    where: { lower: null, upper: null },
    first: null,
    wrong: { lower: 0, upper: 0, first: 0 },
    helped: { lower: false, upper: false, first: false },
    misses: 0,
    hints: 0,
    done: false,
  };
}

export const records = (s: PlaceState): PlaceRecord[] =>
  LAYERS.map((layer) => ({ layer, leaf: leafIn(s.round, layer), where: s.where[layer] }));

/** The shown card still waiting for its Where stamp, the earlier-shown first. */
export const waitingCard = (s: PlaceState): Layer | null => s.shown.find((l) => !s.where[l]) ?? null;

export function placeStep(s: PlaceState): PlaceStep {
  if (s.done) return 'done';
  if (waitingCard(s)) return 'where';
  return s.where.lower && s.where.upper ? 'first' : 'brush';
}

/** A pat on one layer's stone: clears its dust only, and shows that print once enough of it is clear. */
export function patLayer(
  s: PlaceState,
  layer: Layer,
  at: Pt,
  reach = BRUSH,
): { cells: number[]; shownNow: boolean } {
  const cells = patCells(s.cleared[layer], at, reach);
  const shownNow = !s.shown.includes(layer) && revealed(s.cleared[layer], leafIn(s.round, layer)) >= SHOWN_AT;
  if (shownNow) s.shown.push(layer);
  return { cells, shownNow };
}

/** The step help is about: the waiting card's Where, or First. */
function helpKey(s: PlaceState): PlaceHelp | null {
  const step = placeStep(s);
  return step === 'where' ? waitingCard(s) : step === 'first' ? 'first' : null;
}

/** Help on the current step: its answer glows. Counts once per step; returns whether it counted. */
export function helpPlace(s: PlaceState): boolean {
  const k = helpKey(s);
  if (!k || s.helped[k]) return false;
  s.helped[k] = true;
  s.hints++;
  return true;
}

function missOn(s: PlaceState, k: PlaceHelp) {
  s.misses++;
  if (++s.wrong[k] >= 2) helpPlace(s);
}

/** A layer flag: stamps the waiting card when it is that card's layer. Free while no card waits. */
export function tapLayerFlag(s: PlaceState, flag: FlagId): FlagResult {
  const step = placeStep(s);
  if (step === 'brush') return 'early';
  if (step !== 'where') return 'ignored';
  const layer = waitingCard(s)!;
  if (flag === flagOf(s.round, layer)) {
    s.where[layer] = flag;
    return 'right';
  }
  missOn(s, layer);
  return 'miss';
}

/** Tap a record card: into the First slot, swapping any there; tapping the one in the slot returns it. Free. */
export function pickCard(s: PlaceState, layer: Layer): LeafResult {
  const step = placeStep(s);
  if (step === 'done') return 'ignored';
  if (step !== 'first') return 'early';
  if (s.first === layer) {
    s.first = null;
    return 'returned';
  }
  s.first = layer;
  return 'placed';
}

export function returnCard(s: PlaceState): boolean {
  if (s.done || !s.first) return false;
  s.first = null;
  return true;
}

export function checkFirst(s: PlaceState): CheckResult {
  const step = placeStep(s);
  if (step === 'done') return 'ignored';
  if (step !== 'first') return 'early';
  if (!s.first) return 'empty';
  if (s.first === olderAnswer(s.round)) {
    s.done = true;
    return 'right';
  }
  s.first = null;
  missOn(s, 'first');
  return 'miss';
}

/** What glows now, if help has been shown on the current step: the waiting card's flag, or the older record. */
export function placeGlowing(s: PlaceState): { flag: FlagId } | { record: Layer } | null {
  const k = helpKey(s);
  if (!k || !s.helped[k]) return null;
  return k === 'first' ? { record: olderAnswer(s.round) } : { flag: flagOf(s.round, k) };
}

/* Level 3 layout ------------------------------------------------------------------------------------------------ */

export const RECORD_CARD_W = 140;
export const RECORD_CARD_H = 180;
export const SIGN_W = 220;
export const SIGN_H = 100;

export interface PlaceLayout {
  portrait: boolean;
  wall: Rect;
  bands: Record<Layer, Rect>;
  /** Each layer's stone centre; the stone is drawn at `scale`. */
  stones: Record<Layer, Pt>;
  scale: number;
  layerFlags: Record<Layer, Pt>;
  /** The rule sign on the wall's top edge (a tap repeats the rule). */
  sign: Rect;
  /** The record tray's two card slots, left to right. */
  tray: [Pt, Pt];
  /** The notebook page under the tray, holding the First slot and Check. */
  page: Rect;
  firstSlot: Pt;
  check: Pt;
  book: Rect;
}

/** Level 3's screen: one cliff wall of two layers, the record tray, and the First slot with Check. */
export function placeLayout(v: View): PlaceLayout {
  const portrait = v.h > v.w;
  const book = { x: v.w - 140 - BOOK_W - 20, y: 10, w: BOOK_W, h: BOOK_H };
  const cardGap = 14,
    trayW = 2 * RECORD_CARD_W + cardGap;
  let wall: Rect, bandH: number, scale: number, trayX: number, trayY: number, pageY: number;
  const seam = 10;
  if (portrait) {
    // A tall phone moves the whole column down a little rather than crowding the top.
    const top = 120 + Math.max(0, v.h - 1024) * 0.45;
    bandH = 220;
    scale = 0.65;
    wall = { x: 20, y: top + SIGN_H + 5, w: v.w - 40, h: 2 * bandH + seam };
    trayX = (v.w - trayW) / 2;
    trayY = wall.y + wall.h + 15;
    pageY = trayY + RECORD_CARD_H + 10;
  } else {
    bandH = 250;
    scale = 0.7;
    const left = Math.max(230, (v.w - (440 + 40 + trayW)) / 2);
    wall = { x: left, y: 210, w: 440, h: 2 * bandH + seam };
    trayX = left + 440 + 40;
    trayY = 210;
    pageY = 455;
  }
  const bands = {
    upper: { x: wall.x, y: wall.y, w: wall.w, h: bandH },
    lower: { x: wall.x, y: wall.y + bandH + seam, w: wall.w, h: bandH },
  };
  const flagX = wall.x + 10 + FLAG / 2;
  const stoneX = (flagX + FLAG / 2 + 10 + wall.x + wall.w) / 2;
  const mid = (b: Rect) => b.y + b.h / 2;
  const page = { x: trayX, y: pageY, w: trayW, h: SLOT + 30 };
  return {
    portrait,
    wall,
    bands,
    stones: { upper: { x: stoneX, y: mid(bands.upper) }, lower: { x: stoneX, y: mid(bands.lower) } },
    scale,
    layerFlags: { upper: { x: flagX, y: mid(bands.upper) }, lower: { x: flagX, y: mid(bands.lower) } },
    sign: { x: wall.x + wall.w / 2 - SIGN_W / 2, y: wall.y - SIGN_H - 5, w: SIGN_W, h: SIGN_H },
    tray: [
      { x: trayX + RECORD_CARD_W / 2, y: trayY + RECORD_CARD_H / 2 },
      { x: trayX + trayW - RECORD_CARD_W / 2, y: trayY + RECORD_CARD_H / 2 },
    ],
    page,
    firstSlot: { x: trayX + 20 + SLOT / 2, y: pageY + page.h / 2 },
    check: { x: trayX + trayW - 20 - CHECK_R, y: pageY + page.h / 2 },
    book,
  };
}
