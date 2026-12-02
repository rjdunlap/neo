import type { BandLevels } from '../../progress/difficulty';

/**
 * Rainbreak: spell helpers from one shared rack of letters, put them on the build circles, then make it rain. Each lane
 * carries water or blowing leaves down to the path at the bottom; a DAM stops water, a NET catches leaves in its own lane
 * and a FAN blows leaves out of its own lane and the next one along. The path stays clear when no water and no leaves reach it.
 * The first word and arcade playtest prototype (docs/IDEAS.md#word-and-arcade-hybrids, READY "Word and arcade playtest builds").
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 } };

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
}

interface Authored {
  lanes: Threat[];
  spots: number[];
  rack: string;
  name: string;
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
};

export const describeLevel = (level: number) => LAYOUTS[level]?.name ?? LAYOUTS[1].name;

/** A seeded round: the layout, sometimes mirrored (with the fan blowing the other way), and the rack shuffled. */
export function planRound(level: number, rng: () => number): Plan {
  const a = LAYOUTS[level] ?? LAYOUTS[1];
  const mirror = rng() < 0.5;
  const n = a.lanes.length;
  const lanes = mirror ? [...a.lanes].reverse() : [...a.lanes];
  const spots = (mirror ? a.spots.map((s) => n - 1 - s) : [...a.spots]).sort((x, y) => x - y);
  const rack = [...a.rack];
  for (let i = rack.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rack[i], rack[j]] = [rack[j], rack[i]];
  }
  return { level: LAYOUTS[level] ? level : 1, lanes, spots, rack, fanDir: mirror ? -1 : 1 };
}

/** The lanes still carrying water and leaves down to the path, with these helpers on the circles (null = empty). */
export function reaching(plan: Plan, placed: readonly (Helper | null)[]) {
  const water = plan.lanes.map((t) => t === 'water');
  const leaves = plan.lanes.map((t) => t === 'leaves');
  plan.spots.forEach((lane, i) => {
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

export const clears = (plan: Plan, placed: readonly (Helper | null)[]) => {
  const r = reaching(plan, placed);
  return !r.water.some(Boolean) && !r.leaves.some(Boolean);
};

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
    const clear = !r.water.some(Boolean) && !r.leaves.some(Boolean);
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

/** Rack tiles in rows of four. */
function rack(n: number, cx: number, top: number, gap: number) {
  const out: Box[] = [];
  const rows = Math.ceil(n / 4);
  for (let r = 0; r < rows; r++) {
    const k = Math.min(4, n - r * 4);
    out.push(...row(k, cx, top + TILE / 2 + r * (TILE + gap), TILE, TILE, gap));
  }
  return out;
}

/** Lays the round out from the view: upright, the garden on top and the letters below; sideways, side by side. */
export function rainLayout(view: { w: number; h: number }, plan: Plan): RainLayout | null {
  const { w, h } = view;
  const lanes = plan.lanes.length;
  const rows = Math.ceil(plan.rack.length / 4);
  if (h > w) {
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
    const cloud = box(left + sceneW / 2 + 20, sceneTop + 78, Math.min(360, sceneW - 60), 120);
    const spotY = sceneTop + sceneH * 0.54;
    const spots = plan.spots.map((l) => box(laneX[l], spotY, SPOT, SPOT));
    const pathY = sceneTop + sceneH - 60;
    const cx = (GUIDE_W + w - 10) / 2;
    const bookY = scene.y + sceneH / 2 + 26 + s + 56;
    const book = row(3, (left + right) / 2, bookY, 176, 112, 14);
    const wordY = bookY + 56 + 24 + s + TILE / 2;
    const word = row(3, cx, wordY, TILE, TILE, 12);
    const tiles = rack(plan.rack.length, cx, wordY + TILE / 2 + 30 + s, 14);
    const bottom = tiles[tiles.length - 1].y + TILE / 2;
    if (bottom > h - 6 || book[0].x - 88 < HOME_W - 1e-6 || sceneTop < 0) return null;
    return { upright: true, scene, cloud, laneX, pathY, spots, book, word, tiles };
  }
  // Sideways: the garden on the left, the book, word line and rack on the right.
  const colW = 4 * TILE + 3 * 10;
  const sceneW = Math.min(560, w - HOME_W - 20 - colW - 40 - 10);
  const left = Math.max(HOME_W + 15, (w - (sceneW + 40 + colW)) / 2);
  const sceneTop = 16;
  const sceneH = Math.min(h - 32, 600);
  const scene = box(left + sceneW / 2, sceneTop + sceneH / 2, sceneW, sceneH);
  const laneGap = sceneW / lanes;
  const laneX = plan.lanes.map((_, i) => left + laneGap * (i + 0.5));
  const cloud = box(left + sceneW / 2, sceneTop + 70, Math.min(320, sceneW - 40), 110);
  const spotY = sceneTop + sceneH * 0.52;
  const spots = plan.spots.map((l) => box(laneX[l], spotY, SPOT, SPOT));
  const pathY = sceneTop + sceneH - 70;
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
  // The guide's corner: the path may run behind it, but no circle may.
  if (spots.some((b) => b.x - b.w / 2 < GUIDE_W && b.y + b.h / 2 > h - GUIDE_H)) return null;
  return { upright: false, scene, cloud, laneX, pathY, spots, book, word, tiles };
}

/** A sticker's look from its seed: which helper stands in the rain. */
export const stickerHelper = (seed: number): Helper => HELPERS[Math.abs(Math.floor(seed)) % 3];
