import type { BandLevels } from '../../progress/difficulty';

/**
 * Rainbreak: spell helpers from one shared rack of letters, put them on the build circles, then make it rain. Each lane
 * carries water or blowing leaves down to the path at the bottom; a DAM stops water, a NET catches leaves in its own lane
 * and a FAN blows leaves out of its own lane and the next one along. The path stays clear when no water and no leaves reach it.
 * The first word and arcade playtest prototype (docs/IDEAS.md#word-and-arcade-hybrids, READY "Word and arcade playtest builds").
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 6 } };

export type Helper = 'dam' | 'net' | 'fan';
export const HELPERS: readonly Helper[] = ['dam', 'net', 'fan'];
export const WORD: Record<Helper, string> = { dam: 'DAM', net: 'NET', fan: 'FAN' };
export type Threat = 'water' | 'leaves';

/** One authored layout: what each lane carries, which lanes have a build circle, and the letters in the rack. */
export interface Plan {
  level: number;
  lanes: Threat[];
  /** The lane of each build circle, left to right. */
  spots: number[];
  rack: string[];
  /** The lane a fan pushes leaves into: +1 to the right, −1 to the left. */
  fanDir: 1 | -1;
  /** Grown-up layouts: each circle's height, 'high' above the upper path or 'low' below it (school: all 'low'). */
  rows: Row[];
  /** Grown-up layouts: the lanes a second, upper path crosses (empty at school). */
  upper: number[];
}

/** Where a circle sits: a helper acts from its circle down, so a high one guards both paths and a low one only the lower. */
export type Row = 'high' | 'low';

interface Authored {
  lanes: Threat[];
  spots: number[];
  rack: string;
  name: string;
  rows?: Row[];
  upper?: number[];
}

/** Three layouts, each with a different useful setup (checked in logic.test.ts). */
export const LAYOUTS: Record<number, Authored> = {
  1: { lanes: ['water', 'leaves'], spots: [0, 1], rack: 'DAMNET', name: 'Water and leaves: a dam and a net' },
  2: {
    lanes: ['leaves', 'leaves', 'water'],
    spots: [0, 2],
    rack: 'FANDAMET',
    name: 'Two leaf lanes: one fan for both',
  },
  3: { lanes: ['leaves', 'water'], spots: [0, 1], rack: 'DAMFNET', name: 'One A: spend it where it counts' },
  // Grown-up: a second path crosses some lanes higher up, so a helper's height decides which friends it keeps dry.
  // Each has one clear setup the rack can spell; the same three helpers at other heights leave a friend wet.
  4: {
    lanes: ['water', 'leaves', 'leaves'],
    spots: [0, 0, 2],
    rows: ['high', 'low', 'low'],
    upper: [0],
    rack: 'DAMFANNET',
    name: 'The high path crosses the stream: a dam up high',
  },
  5: {
    lanes: ['water', 'leaves', 'leaves'],
    spots: [0, 0, 2],
    rows: ['high', 'low', 'low'],
    upper: [1],
    rack: 'DAMFANNET',
    name: 'A fan up high reaches the next lane',
  },
  6: {
    lanes: ['water', 'leaves', 'leaves'],
    spots: [0, 0, 2],
    rows: ['high', 'low', 'high'],
    upper: [1, 2],
    rack: 'DAMFANNET',
    name: 'Two leaf lanes under the high path',
  },
};

export const describeLevel = (level: number) => LAYOUTS[level]?.name ?? LAYOUTS[1].name;

/** A seeded round: the layout, sometimes mirrored (with the fan blowing the other way), and the rack shuffled. */
export function planRound(level: number, rng: () => number): Plan {
  const a = LAYOUTS[level] ?? LAYOUTS[1];
  const mirror = rng() < 0.5;
  const n = a.lanes.length;
  const lanes = mirror ? [...a.lanes].reverse() : [...a.lanes];
  const flip = (lane: number) => (mirror ? n - 1 - lane : lane);
  // Circles stay paired with their heights, sorted left to right (high before low in one lane).
  const circles = a.spots
    .map((lane, i) => ({ lane: flip(lane), row: a.rows?.[i] ?? ('low' as Row) }))
    .sort((x, y) => x.lane - y.lane || (x.row === y.row ? 0 : x.row === 'high' ? -1 : 1));
  const spots = circles.map((c) => c.lane);
  const rows = circles.map((c) => c.row);
  const upper = (a.upper ?? []).map(flip).sort((x, y) => x - y);
  const rack = [...a.rack];
  for (let i = rack.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rack[i], rack[j]] = [rack[j], rack[i]];
  }
  return { level: LAYOUTS[level] ? level : 1, lanes, spots, rack, fanDir: mirror ? -1 : 1, rows, upper };
}

/** Does this plan have a second, upper path (the grown-up rung)? */
export const twoPaths = (plan: Plan) => plan.upper.length > 0;

/** Per lane, what still comes down past the helpers in the given rows (null = empty circle). */
function passing(plan: Plan, placed: readonly (Helper | null)[], rows: readonly Row[]) {
  const water = plan.lanes.map((t) => t === 'water');
  const leaves = plan.lanes.map((t) => t === 'leaves');
  plan.spots.forEach((lane, i) => {
    if (!rows.includes(plan.rows[i] ?? 'low')) return;
    const h = placed[i];
    if (h === 'dam') water[lane] = false;
    if (h === 'net') leaves[lane] = false;
    if (h === 'fan') {
      leaves[lane] = false;
      const next = lane + plan.fanDir;
      if (next >= 0 && next < plan.lanes.length) leaves[next] = false;
    }
  });
  return { water, leaves };
}

/**
 * The lanes still carrying water and leaves down to the (lower) path, and, on a two-path layout, to the upper path,
 * where only the high circles have acted yet. `upperWater`/`upperLeaves` are all false on a one-path layout.
 */
export function reaching(plan: Plan, placed: readonly (Helper | null)[]) {
  const { water, leaves } = passing(plan, placed, ['high', 'low']);
  const high = passing(plan, placed, ['high']);
  const crosses = (lane: number) => plan.upper.includes(lane);
  const upperWater = high.water.map((w, lane) => w && crosses(lane));
  const upperLeaves = high.leaves.map((w, lane) => w && crosses(lane));
  return { water, leaves, upperWater, upperLeaves };
}

/** Nothing reaches either path. */
export const clearOf = (r: ReturnType<typeof reaching>) =>
  ![...r.water, ...r.leaves, ...r.upperWater, ...r.upperLeaves].some(Boolean);

export const clears = (plan: Plan, placed: readonly (Helper | null)[]) => clearOf(reaching(plan, placed));

/** Where a lane's water or leaves stop: at a high circle, a low one, or nowhere (it reaches the path). */
export function stoppedAt(plan: Plan, placed: readonly (Helper | null)[], lane: number): Row | null {
  const t = plan.lanes[lane];
  const pick = (r: ReturnType<typeof passing>) => (t === 'water' ? r.water[lane] : r.leaves[lane]);
  if (!pick(passing(plan, placed, ['high']))) return 'high';
  return pick(passing(plan, placed, ['high', 'low'])) ? null : 'low';
}

/** Can this multiset of letters spell all these words at once? */
export function spellable(letters: readonly string[], words: readonly string[]) {
  const left = new Map<string, number>();
  for (const l of letters) left.set(l, (left.get(l) ?? 0) + 1);
  for (const w of words)
    for (const ch of w) {
      const k = left.get(ch) ?? 0;
      if (!k) return false;
      left.set(ch, k - 1);
    }
  return true;
}

/** Every way to fill the circles that clears the path and that the rack can spell, one helper per circle. */
export function solutions(plan: Plan): Helper[][] {
  const out: Helper[][] = [];
  const walk = (acc: Helper[]) => {
    if (acc.length === plan.spots.length) {
      if (
        clears(plan, acc) &&
        spellable(
          plan.rack,
          acc.map((h) => WORD[h]),
        )
      )
        out.push(acc);
      return;
    }
    for (const h of HELPERS) walk([...acc, h]);
  };
  walk([]);
  return out;
}

/** What a tap does next, for Help and the ghost finger. */
export type Move =
  | { tile: number }
  | { word: number }
  | { held: true }
  | { spot: number }
  | { placed: number }
  | { cloud: true };

export type SpellOutcome =
  | { kind: 'letter'; letter: string }
  | { kind: 'made'; helper: Helper }
  | { kind: 'notword'; word: string }
  | { kind: 'none' };

/** The round's state, free of Pixi. Letters are tiles by index into `plan.rack`. */
export class RainRound {
  /** Tiles in the word line, in order. */
  word: number[] = [];
  /** A spelled helper waiting to be placed, and the tiles it took. */
  held: { helper: Helper; tiles: number[] } | null = null;
  /** Per circle: its helper and tiles. */
  placed: ({ helper: Helper; tiles: number[] } | null)[];
  misses = 0;
  hints = 0;
  /** Unclear full tries in a row, for the glow after two. */
  streak = 0;
  done = false;

  constructor(readonly plan: Plan) {
    this.placed = plan.spots.map(() => null);
  }

  /** Tiles not in the word, held or on a circle. */
  free(tile: number) {
    if (this.word.includes(tile)) return false;
    if (this.held?.tiles.includes(tile)) return false;
    return !this.placed.some((p) => p?.tiles.includes(tile));
  }

  get helpers(): (Helper | null)[] {
    return this.placed.map((p) => p?.helper ?? null);
  }

  get full() {
    return this.placed.every(Boolean);
  }

  /** Tap a rack tile: it joins the word; at three letters the word becomes a helper or goes back. */
  tapTile(tile: number): SpellOutcome {
    if (this.done || !this.free(tile) || this.held || this.word.length >= 3) return { kind: 'none' };
    this.word.push(tile);
    if (this.word.length < 3) return { kind: 'letter', letter: this.plan.rack[tile] };
    const spelled = this.word.map((t) => this.plan.rack[t]).join('');
    const helper = HELPERS.find((h) => WORD[h] === spelled);
    const tiles = this.word;
    this.word = [];
    if (!helper) return { kind: 'notword', word: spelled };
    this.held = { helper, tiles };
    return { kind: 'made', helper };
  }

  /** Tap a letter in the word line: it goes back to the rack (with the ones after it, so the word stays in order). */
  tapWord(i: number) {
    if (this.done || i < 0 || i >= this.word.length) return false;
    this.word = this.word.slice(0, i);
    return true;
  }

  /** Tap the held helper: its letters go back. */
  unspell() {
    if (this.done || !this.held) return false;
    this.held = null;
    return true;
  }

  /** Tap a circle: the held helper goes there (one on it already goes back to the rack first). */
  tapSpot(i: number): 'placed' | 'empty' | 'none' {
    if (this.done || i < 0 || i >= this.placed.length) return 'none';
    if (!this.held) return this.placed[i] ? 'none' : 'empty';
    this.placed[i] = this.held;
    this.held = null;
    return 'placed';
  }

  /** Tap a placed helper with nothing held: it comes off and its letters go back. */
  takeBack(i: number) {
    if (this.done || this.held || !this.placed[i]) return false;
    this.placed[i] = null;
    return true;
  }

  /**
   * Make it rain. A try with every circle filled that leaves water or leaves on the path counts one miss; a try with an
   * empty circle is a free preview.
   */
  rain() {
    const r = reaching(this.plan, this.helpers);
    const clear = clearOf(r);
    if (clear && this.full) this.done = true;
    else if (this.full) {
      this.misses++;
      this.streak++;
    }
    return { ...r, clear: clear && this.full, counted: !clear && this.full };
  }

  /** After two unclear tries in a row the next helpful touch glows until a try clears. */
  get glowing() {
    return this.streak >= 2;
  }

  takeHint(): Move | null {
    const m = this.nextMove();
    if (m) this.hints++;
    return m;
  }

  /** The solution closest to what is on the circles now (most circles already right). */
  target(): Helper[] | null {
    const all = solutions(this.plan);
    if (!all.length) return null;
    const now = this.helpers;
    const score = (s: Helper[]) => s.filter((h, i) => now[i] === h).length;
    return all.reduce((best, s) => (score(s) > score(best) ? s : best), all[0]);
  }

  /** The next helpful touch toward a clear path. */
  nextMove(): Move | null {
    if (this.done) return null;
    const goal = this.target();
    if (!goal) return null;
    // A wrong helper on a circle comes off first (only when nothing is held or half spelled).
    const wrong = this.placed.findIndex((p, i) => p && p.helper !== goal[i]);
    if (this.held) {
      const spot = goal.findIndex((h, i) => h === this.held!.helper && this.placed[i]?.helper !== h);
      return spot >= 0 ? { spot } : { held: true };
    }
    // The helper still needed first, left to right.
    const need = goal.findIndex((h, i) => this.placed[i]?.helper !== h);
    if (need < 0) return this.word.length ? { word: 0 } : { cloud: true };
    const want = WORD[goal[need]];
    const sofar = this.word.map((t) => this.plan.rack[t]).join('');
    if (this.word.length && !want.startsWith(sofar)) return { word: 0 };
    if (wrong >= 0 && !this.word.length) return { placed: wrong };
    const ch = want[sofar.length];
    const tile = this.plan.rack.findIndex((l, t) => l === ch && this.free(t));
    if (tile >= 0) return { tile };
    // Its letter is on a circle that does not need it: take that helper back.
    const holder = this.placed.findIndex((p, i) => p && p.helper !== goal[i]);
    if (holder >= 0) return this.word.length ? { word: 0 } : { placed: holder };
    return this.word.length ? { word: 0 } : null;
  }
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const TILE = 104;
export const SPOT = 132;
/** Circles on a two-path (grown-up) layout, two to a lane: still well over the grown-up band's 64. */
export const SPOT_TWO = 104;
const HOME_W = 115,
  GUIDE_W = 150,
  GUIDE_H = 170;

export interface RainLayout {
  upright: boolean;
  /** The garden: cloud strip, lanes and the path. */
  scene: Box;
  cloud: Box;
  /** Lane centres, left to right. */
  laneX: number[];
  pathY: number;
  spots: Box[];
  /** The centre height of each row of circles (both the same on a one-path layout). */
  rowY: Record<Row, number>;
  /** The bridge, the upper path across `plan.upper`'s lanes, on a two-path layout. */
  bridge: Box | null;
  /** The three helper cards (a picture and its word), left to right in HELPERS order. */
  book: Box[];
  /** The three letter spaces of the word line. */
  word: Box[];
  tiles: Box[];
}

function row(n: number, cx: number, y: number, w: number, h: number, gap: number) {
  const total = n * w + (n - 1) * gap;
  return Array.from({ length: n }, (_, i) => box(cx - total / 2 + w / 2 + i * (w + gap), y, w, h));
}

/** Rack tiles in rows of `per` (four, or five for a long rack held upright). */
function rack(n: number, cx: number, top: number, gap: number, per = 4) {
  const out: Box[] = [];
  const rows = Math.ceil(n / per);
  for (let r = 0; r < rows; r++) {
    const k = Math.min(per, n - r * per);
    out.push(...row(k, cx, top + TILE / 2 + r * (TILE + gap), TILE, TILE, gap));
  }
  return out;
}

/**
 * The circles and the bridge inside the garden. One path: one row at `oneY`. Two paths: a high row under the cloud, a low
 * row above the path, and the bridge between them across its lanes.
 */
function circles(
  plan: Plan,
  laneX: number[],
  laneGap: number,
  cloudBottom: number,
  pathY: number,
  oneY: number,
) {
  if (!twoPaths(plan)) {
    const spots = plan.spots.map((l) => box(laneX[l], oneY, SPOT, SPOT));
    return { spots, rowY: { high: oneY, low: oneY }, bridge: null };
  }
  const s = SPOT_TWO;
  const high = cloudBottom + 10 + s / 2;
  const low = pathY - 26 - 10 - s / 2;
  const rowY: Record<Row, number> = { high, low };
  const spots = plan.spots.map((l, i) => box(laneX[l], rowY[plan.rows[i]], s, s));
  const a = Math.min(...plan.upper),
    b = Math.max(...plan.upper);
  const x0 = laneX[a] - laneGap / 2 + 8,
    x1 = laneX[b] + laneGap / 2 - 8;
  const bridge = box((x0 + x1) / 2, (high + low) / 2, x1 - x0, 34);
  return { spots, rowY, bridge };
}

/** Lays the round out from the view: upright, the garden on top and the letters below; sideways, side by side. */
export function rainLayout(view: { w: number; h: number }, plan: Plan): RainLayout | null {
  const { w, h } = view;
  const lanes = plan.lanes.length;
  const two = twoPaths(plan);
  if (h > w) {
    // A long rack (the grown-up nine) goes five to a row upright, so it stays two rows.
    const per = plan.rack.length > 8 ? 5 : 4;
    const rows = Math.ceil(plan.rack.length / per);
    const left = HOME_W + 15,
      right = w - 18;
    const sceneW = right - left;
    const rackH = rows * TILE + (rows - 1) * 14;
    const rest = 26 + 112 + 24 + TILE + 30 + rackH;
    // The garden gives up height first on a short upright screen (an iPad held upright).
    const sceneH = Math.max(440, Math.min(560, h - 24 - 14 - rest));
    const slack = Math.max(0, h - 24 - 14 - sceneH - rest);
    const s = Math.min(slack / 5, 70);
    const sceneTop = 24 + s * 0.5;
    const scene = box(left + sceneW / 2, sceneTop + sceneH / 2, sceneW, sceneH);
    const laneGap = sceneW / lanes;
    const laneX = plan.lanes.map((_, i) => left + laneGap * (i + 0.5));
    // Two paths: a lower cloud strip leaves room for both rows of circles.
    const cloud = two
      ? box(left + sceneW / 2 + 20, sceneTop + 60, Math.min(360, sceneW - 60), 100)
      : box(left + sceneW / 2 + 20, sceneTop + 78, Math.min(360, sceneW - 60), 120);
    const pathY = sceneTop + sceneH - 60;
    const { spots, rowY, bridge } = circles(
      plan,
      laneX,
      laneGap,
      cloud.y + cloud.h / 2,
      pathY,
      sceneTop + sceneH * 0.54,
    );
    const cx = (GUIDE_W + w - 10) / 2;
    const bookY = scene.y + sceneH / 2 + 26 + s + 56;
    const book = row(3, (left + right) / 2, bookY, 176, 112, 14);
    const wordY = bookY + 56 + 24 + s + TILE / 2;
    const word = row(3, cx, wordY, TILE, TILE, 12);
    const tiles = rack(plan.rack.length, cx, wordY + TILE / 2 + 30 + s, 14, per);
    const bottom = tiles[tiles.length - 1].y + TILE / 2;
    if (bottom > h - 6 || book[0].x - 88 < HOME_W - 1e-6 || sceneTop < 0) return null;
    if (bridge && rowY.low - rowY.high < SPOT_TWO + bridge.h) return null;
    return { upright: true, scene, cloud, laneX, pathY, spots, rowY, bridge, book, word, tiles };
  }
  // Sideways: the garden on the left, the book, word line and rack on the right.
  const rows = Math.ceil(plan.rack.length / 4);
  const colW = 4 * TILE + 3 * 10;
  const sceneW = Math.min(560, w - HOME_W - 20 - colW - 40 - 10);
  const left = Math.max(HOME_W + 15, (w - (sceneW + 40 + colW)) / 2);
  const sceneTop = 16;
  const sceneH = Math.min(h - 32, 600);
  const scene = box(left + sceneW / 2, sceneTop + sceneH / 2, sceneW, sceneH);
  const laneGap = sceneW / lanes;
  const laneX = plan.lanes.map((_, i) => left + laneGap * (i + 0.5));
  const cloud = box(left + sceneW / 2, sceneTop + 70, Math.min(320, sceneW - 40), 110);
  const pathY = sceneTop + sceneH - 70;
  const { spots, rowY, bridge } = circles(
    plan,
    laneX,
    laneGap,
    cloud.y + cloud.h / 2,
    pathY,
    sceneTop + sceneH * 0.52,
  );
  const colX = left + sceneW + 40 + colW / 2;
  const rackH = rows * TILE + (rows - 1) * 10;
  const used = 104 + 22 + TILE + 26 + rackH;
  const top = Math.max(20, (h - used) / 2);
  const book = row(3, colX, top + 52, 136, 104, 10);
  const word = row(3, colX, top + 104 + 22 + TILE / 2, TILE, TILE, 12);
  const tiles = rack(plan.rack.length, colX, top + 104 + 22 + TILE + 26, 10);
  const rightEdge = colX + colW / 2;
  const bottom = tiles[tiles.length - 1].y + TILE / 2;
  if (sceneW < 300 || rightEdge > w - 8 || bottom > h - 8) return null;
  if (bridge && rowY.low - rowY.high < SPOT_TWO + bridge.h) return null;
  // The guide's corner: the path may run behind it, but no circle may.
  if (spots.some((b) => b.x - b.w / 2 < GUIDE_W && b.y + b.h / 2 > h - GUIDE_H)) return null;
  return { upright: false, scene, cloud, laneX, pathY, spots, rowY, bridge, book, word, tiles };
}

/** A sticker's look from its seed: which helper stands in the rain. */
export const stickerHelper = (seed: number): Helper => HELPERS[Math.abs(Math.floor(seed)) % 3];
