import { EVERYDAY_THREE } from '../../content/everyday-words';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Word Trails: a frog stands on a word laid across a little pocket map, and a friend waits on an empty square. She spells a
 * three-letter word with two letters from the rack and one letter already on the map, and the new word is laid across that
 * letter (down through an across word, across through a down word). Every letter on the map is a stepping stone; tap Go and the
 * frog hops along the stones. The trail is done when a stone lands on the friend's square.
 * The second word and arcade playtest prototype (docs/IDEAS.md#word-and-arcade-hybrids, READY "Word and arcade playtest builds").
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 6 } };

export const COLS = 5,
  ROWS = 5;

export type Dir = 'across' | 'down';
export type Cell = readonly [col: number, row: number];

/** A word on the map: its first letter's square and its direction. */
export interface Laid {
  word: string;
  col: number;
  row: number;
  dir: Dir;
}

/** The reviewed trail words (shared with Word Hop): only these lay a trail, so every accepted alternative is a word worth saying aloud. */
export const WORDS = EVERYDAY_THREE;

interface Authored {
  start: Laid;
  /** One friend at school; two at grown-up, and the trail has to reach both. */
  friends: Cell[];
  rack: string;
}

/** Two maps per level, so a replay is a fresh map (checked in logic.test.ts: solvable, and a crossing that does not reach). */
export const MAPS: Record<number, { name: string; maps: Authored[] }> = {
  1: {
    name: 'One crossing: a word up or down to the friend',
    maps: [
      { start: { word: 'SAND', col: 0, row: 2, dir: 'across' }, friends: [[2, 0]], rack: 'PATI' },
      { start: { word: 'PET', col: 1, row: 2, dir: 'across' }, friends: [[2, 4]], rack: 'ANDT' },
    ],
  },
  2: {
    name: 'The same word, a different place',
    maps: [
      { start: { word: 'MOSS', col: 0, row: 2, dir: 'across' }, friends: [[3, 4]], rack: 'UNBI' },
      { start: { word: 'BOOK', col: 0, row: 2, dir: 'across' }, friends: [[2, 3]], rack: 'PTHG' },
    ],
  },
  3: {
    name: 'Two crossings: up, then across',
    maps: [
      { start: { word: 'LOG', col: 0, row: 4, dir: 'across' }, friends: [[4, 2]], rack: 'PIANTU' },
      { start: { word: 'CUP', col: 0, row: 4, dir: 'across' }, friends: [[4, 2]], rack: 'TAMINE' },
    ],
  },
  // Grown-up: two friends on one map, and the trail has to reach both. Each map has an obvious word that reaches one friend
  // and spends a letter the other friend's crossing needs (checked in logic.test.ts).
  4: {
    name: 'Two friends: a word for each',
    maps: [
      // PAD down to one friend, TIN up to the other; PAT or PIT reaches the first and spends the T or I that TIN needs.
      {
        start: { word: 'POND', col: 1, row: 2, dir: 'across' },
        friends: [
          [1, 4],
          [3, 1],
        ],
        rack: 'ITARD',
      },
      // TUB up to one friend, APE or MAP down to the other; TAP or MAT spends the T that TUB needs.
      {
        start: { word: 'BOAT', col: 1, row: 2, dir: 'across' },
        friends: [
          [3, 3],
          [1, 1],
        ],
        rack: 'ETMPU',
      },
    ],
  },
  5: {
    name: 'Save a letter for the far friend',
    maps: [
      // HID down to the near friend; HOT, HOP or HAT get there too but spend a letter the far one needs: EAT down, then TOP across.
      {
        start: { word: 'HEN', col: 1, row: 2, dir: 'across' },
        friends: [
          [1, 4],
          [4, 4],
        ],
        rack: 'DITOAP',
      },
      // CAT down to the near friend; PAT or TAP get there too but spend the P the far one needs: DOT up, then PAD across.
      {
        start: { word: 'BOAT', col: 0, row: 2, dir: 'across' },
        friends: [
          [2, 3],
          [2, 0],
        ],
        rack: 'CPATDO',
      },
    ],
  },
  6: {
    name: 'Four words: the long way round',
    maps: [
      // COT or GOT down to the near friend (CAT, PAT or POT there spend a letter); the far one is TAN up, ANT across, then GAP or CAP down.
      {
        start: { word: 'NUT', col: 2, row: 3, dir: 'across' },
        friends: [
          [0, 0],
          [4, 2],
        ],
        rack: 'ATOGANCP',
      },
      // TAG down to the near friend; the far one is PIN down, NET across, then MAT down.
      {
        start: { word: 'TOP', col: 0, row: 1, dir: 'across' },
        friends: [
          [4, 1],
          [0, 2],
        ],
        rack: 'AMAEINGT',
      },
    ],
  },
};

export const describeLevel = (level: number) => MAPS[level]?.name ?? MAPS[1].name;

export interface Plan {
  level: number;
  start: Laid;
  /** The frog's square: the starting word's first letter. */
  frog: Cell;
  /** Every friend the trail has to reach (one at school, two at grown-up). */
  friends: Cell[];
  rack: string[];
}

/** A seeded round: one of the level's maps with its rack shuffled. Words always read left to right and top to bottom. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = MAPS[level] ? level : 1;
  const maps = MAPS[lv].maps;
  const a = maps[Math.min(maps.length - 1, Math.floor(rng() * maps.length))];
  const rack = [...a.rack];
  for (let i = rack.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rack[i], rack[j]] = [rack[j], rack[i]];
  }
  return { level: lv, start: { ...a.start }, frog: [a.start.col, a.start.row], friends: a.friends, rack };
}

/** The squares a laid word covers, first letter first. */
export function cellsOf(w: Laid): Cell[] {
  return [...w.word].map((_, i) => (w.dir === 'across' ? [w.col + i, w.row] : [w.col, w.row + i]) as Cell);
}

const key = (c: Cell) => `${c[0]},${c[1]}`;
export const sameLaid = (a: Laid, b: Laid) =>
  a.word === b.word && a.col === b.col && a.row === b.row && a.dir === b.dir;

/** Every letter on the map, by square, with the words through it. */
export function board(words: readonly Laid[]) {
  const out = new Map<string, { letter: string; words: number[] }>();
  words.forEach((w, wi) =>
    cellsOf(w).forEach((c, i) => {
      const k = key(c);
      const at = out.get(k);
      if (at) at.words.push(wi);
      else out.set(k, { letter: w.word[i], words: [wi] });
    }),
  );
  return out;
}

/**
 * Where `word` goes when its letter `at` is the map's letter on square `cell`: across a down word, down an across word.
 * Null when that square is not a single word's letter, the letter differs, or the word runs off the map or onto another letter.
 */
export function layAt(words: readonly Laid[], cell: Cell, word: string, at: number): Laid | null {
  const b = board(words);
  const here = b.get(key(cell));
  if (!here || here.words.length !== 1 || here.letter !== word[at]) return null;
  const dir: Dir = words[here.words[0]].dir === 'across' ? 'down' : 'across';
  const laid: Laid = {
    word,
    dir,
    col: dir === 'across' ? cell[0] - at : cell[0],
    row: dir === 'down' ? cell[1] - at : cell[1],
  };
  const ok = cellsOf(laid).every(
    (c, i) => c[0] >= 0 && c[0] < COLS && c[1] >= 0 && c[1] < ROWS && (i === at || !b.has(key(c))),
  );
  return ok ? laid : null;
}

/** Can these letters spell the non-crossing letters of every word? */
export function spellable(letters: readonly string[], need: readonly string[]) {
  const left = new Map<string, number>();
  for (const l of letters) left.set(l, (left.get(l) ?? 0) + 1);
  for (const ch of need) {
    const k = left.get(ch) ?? 0;
    if (!k) return false;
    left.set(ch, k - 1);
  }
  return true;
}

/** Every word the letters left could lay now: a trail word crossing one letter on the map. */
export function moves(words: readonly Laid[], letters: readonly string[]): { laid: Laid; at: number }[] {
  const out: { laid: Laid; at: number }[] = [];
  for (const [k, here] of board(words)) {
    if (here.words.length !== 1) continue;
    const cell = k.split(',').map(Number) as unknown as Cell;
    for (const word of WORDS)
      for (let at = 0; at < word.length; at++) {
        if (word[at] !== here.letter) continue;
        if (
          !spellable(
            letters,
            [...word].filter((_, i) => i !== at),
          )
        )
          continue;
        const laid = layAt(words, cell, word, at);
        if (laid) out.push({ laid, at });
      }
  }
  return out;
}

/** The squares the frog can hop to from `from` (its own square), letter to letter (up, down, left, right). */
export function reachable(plan: Plan, words: readonly Laid[], from: Cell = plan.frog) {
  const b = board(words);
  const seen = new Map<string, string | null>([[key(from), null]]);
  const queue: Cell[] = [from];
  while (queue.length) {
    const [c, r] = queue.shift()!;
    for (const n of [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ] as Cell[]) {
      const k = key(n);
      if (b.has(k) && !seen.has(k)) {
        seen.set(k, key([c, r]));
        queue.push(n);
      }
    }
  }
  return seen;
}

/** The friends the stones reach from the frog's square. */
export const friendsReached = (plan: Plan, words: readonly Laid[]) => {
  const seen = reachable(plan, words);
  return plan.friends.filter((f) => seen.has(key(f)));
};

/** The trail is done when the stones reach every friend. */
export const reaches = (plan: Plan, words: readonly Laid[]) =>
  friendsReached(plan, words).length === plan.friends.length;

/**
 * The frog's hops: to each friend the stones reach, nearest first, then on toward the nearest friend still out of reach,
 * stopping on the reachable stone closest to it. First square is the frog's own.
 */
export function hops(plan: Plan, words: readonly Laid[]): Cell[] {
  const all = reachable(plan, words);
  const dist = (k: string, to: Cell) => {
    const [c, r] = k.split(',').map(Number);
    return Math.abs(c - to[0]) + Math.abs(r - to[1]);
  };
  const path: Cell[] = [plan.frog];
  let at: Cell = plan.frog;
  const left = [...plan.friends];
  while (left.length) {
    // The next stop: the nearest friend the stones reach (by hops), or the stone nearest the nearest friend left.
    const seen = reachable(plan, words, at);
    const near = left
      .filter((f) => all.has(key(f)))
      .sort((a, b) => legOf(seen, a).length - legOf(seen, b).length)[0];
    let end: string;
    if (near) {
      end = key(near);
      left.splice(left.indexOf(near), 1);
    } else {
      const goal = left.reduce((a, b) => (dist(key(at), a) <= dist(key(at), b) ? a : b));
      end = key(at);
      for (const k of seen.keys()) if (dist(k, goal) < dist(end, goal)) end = k;
      left.length = 0;
    }
    const leg = legOf(seen, end.split(',').map(Number) as unknown as Cell);
    path.push(...leg.slice(1));
    at = path[path.length - 1];
  }
  return path;
}

/** The hops from a breadth-first search's start to `to`, start first. */
function legOf(seen: Map<string, string | null>, to: Cell): Cell[] {
  const path: Cell[] = [];
  for (let k: string | null = key(to); k; k = seen.get(k) ?? null)
    path.unshift(k.split(',').map(Number) as unknown as Cell);
  return path;
}

/**
 * Every set of laid words that reaches every friend from the full rack, each as the order it can be laid in. Each word takes
 * two rack letters, so the search goes no deeper than the rack allows.
 */
export function solutions(plan: Plan, depth = Math.floor(plan.rack.length / 2)): Laid[][] {
  const out: Laid[][] = [];
  const seen = new Set<string>();
  const walk = (laid: Laid[], letters: string[]) => {
    const words = [plan.start, ...laid];
    if (reaches(plan, words)) {
      const id = laid
        .map((l) => `${l.word}@${l.col},${l.row},${l.dir}`)
        .sort()
        .join('|');
      if (!seen.has(id)) {
        seen.add(id);
        out.push(laid);
      }
      return;
    }
    if (laid.length >= depth) return;
    for (const m of moves(words, letters)) walk([...laid, m.laid], spend(letters, m));
  };
  walk([], plan.rack);
  return out;
}

/** Can the letters left still lay a trail that reaches every friend from the map as it is now? */
export function canFinish(plan: Plan, words: readonly Laid[], letters: readonly string[]): boolean {
  if (reaches(plan, words)) return true;
  return moves(words, letters).some((m) => canFinish(plan, [...words, m.laid], spend(letters, m)));
}

/** The letters left after laying a move: its letters bar the one it crosses. */
export function spend(letters: readonly string[], m: { laid: Laid; at: number }) {
  const left = [...letters];
  [...m.laid.word].forEach((ch, i) => {
    if (i !== m.at) left.splice(left.indexOf(ch), 1);
  });
  return left;
}

/** One space of the word line: a rack tile, or the map letter the word crosses. */
export type Entry = { tile: number } | { cell: Cell };

/** What a tap does next, for Help and the ghost finger. */
export type Move = { tile: number } | { cell: Cell } | { word: number } | { undo: true } | { go: true };

export type SpellOutcome =
  | { kind: 'letter'; letter: string }
  | { kind: 'needtrail' }
  | { kind: 'onetrail' }
  | { kind: 'crossed' }
  | { kind: 'notword' }
  | { kind: 'noroom'; word: string }
  /** `reaches`: every friend now; `more`: the word brought another friend within reach (with two friends, one of them). */
  | { kind: 'placed'; word: string; reaches: boolean; more: boolean }
  | { kind: 'none' };

/** The round's state, free of Pixi. Rack letters are tiles by index into `plan.rack`. */
export class TrailRound {
  line: Entry[] = [];
  /** Words she laid, in order, each with the rack tiles it took. */
  laid: { laid: Laid; tiles: number[] }[] = [];
  misses = 0;
  hints = 0;
  /** Walks in a row that stopped short with no word left to lay, for the glow after two. */
  streak = 0;
  done = false;
  private sols: Laid[][] | null = null;

  constructor(readonly plan: Plan) {}

  get words(): Laid[] {
    return [this.plan.start, ...this.laid.map((l) => l.laid)];
  }

  /** Tiles not in the word line or laid on the map. */
  free(tile: number) {
    if (this.line.some((e) => 'tile' in e && e.tile === tile)) return false;
    return !this.laid.some((l) => l.tiles.includes(tile));
  }

  get lettersLeft() {
    return this.plan.rack.filter((_, t) => this.free(t));
  }

  letterOf(e: Entry) {
    if ('tile' in e) return this.plan.rack[e.tile];
    return board(this.words).get(key(e.cell))?.letter ?? '?';
  }

  /** Squares that can be crossed: a letter on the map that only one word goes through. */
  crossable(cell: Cell) {
    const here = board(this.words).get(key(cell));
    return !!here && here.words.length === 1;
  }

  private get hasCell() {
    return this.line.some((e) => 'cell' in e);
  }

  /** Tap a rack tile: it joins the word line (the third space waits for a map letter if the word has none yet). */
  tapTile(tile: number): SpellOutcome {
    if (this.done || !this.free(tile) || this.line.length >= 3) return { kind: 'none' };
    if (this.line.length === 2 && !this.hasCell) return { kind: 'needtrail' };
    this.line.push({ tile });
    return this.complete() ?? { kind: 'letter', letter: this.plan.rack[tile] };
  }

  /** Tap a letter on the map: it joins the word line as the letter the new word crosses. */
  tapCell(cell: Cell): SpellOutcome {
    if (this.done || this.line.length >= 3) return { kind: 'none' };
    const here = board(this.words).get(key(cell));
    if (!here) return { kind: 'none' };
    if (here.words.length !== 1) return { kind: 'crossed' };
    if (this.hasCell) return { kind: 'onetrail' };
    this.line.push({ cell: [cell[0], cell[1]] });
    return this.complete() ?? { kind: 'letter', letter: here.letter };
  }

  /** Three letters: lay the word across its map letter, or give the letters back. */
  private complete(): SpellOutcome | null {
    if (this.line.length < 3) return null;
    const word = this.line.map((e) => this.letterOf(e)).join('');
    const at = this.line.findIndex((e) => 'cell' in e);
    const cell = (this.line[at] as { cell: Cell }).cell;
    const tiles = this.line.flatMap((e) => ('tile' in e ? [e.tile] : []));
    this.line = [];
    if (!WORDS.has(word)) return { kind: 'notword' };
    const laid = layAt(this.words, cell, word, at);
    if (!laid) return { kind: 'noroom', word };
    const before = friendsReached(this.plan, this.words).length;
    this.laid.push({ laid, tiles });
    const more = friendsReached(this.plan, this.words).length > before;
    return { kind: 'placed', word, reaches: reaches(this.plan, this.words), more };
  }

  /** Tap a space of the word line: that letter and the ones after it go back. */
  tapWord(i: number) {
    if (this.done || i < 0 || i >= this.line.length) return false;
    this.line = this.line.slice(0, i);
    return true;
  }

  /** The back arrow: the last word laid comes off the map and its letters go back. */
  undo() {
    if (this.done || !this.laid.length) return null;
    this.line = [];
    return this.laid.pop()!.laid.word;
  }

  /**
   * Go: the frog hops along the stones. Reaching the friend ends the round. Stopping short is free while another word could
   * still be laid; stopping short with no word left to lay counts one miss.
   */
  go() {
    const words = this.words;
    const path = hops(this.plan, words);
    const reached = reaches(this.plan, words);
    if (reached) this.done = true;
    const counted = !reached && moves(words, this.lettersLeft).length === 0;
    if (counted) {
      this.misses++;
      this.streak++;
    }
    this.line = [];
    return { path, reached, counted };
  }

  /** After two counted walks in a row the next helpful touch glows until the trail reaches. */
  get glowing() {
    return this.streak >= 2;
  }

  takeHint(): Move | null {
    const m = this.nextMove();
    if (m) this.hints++;
    return m;
  }

  /** The solution that keeps the most of what is on the map now (and, of those, the fewest words). */
  target(): Laid[] | null {
    // The plan never changes, so the search runs once per round (the glow asks for the next move every frame).
    const all = (this.sols ??= solutions(this.plan));
    if (!all.length) return null;
    const now = this.laid.map((l) => l.laid);
    const kept = (s: Laid[]) => now.filter((w) => s.some((x) => sameLaid(x, w))).length;
    return all.reduce((best, s) => {
      const d = kept(s) - kept(best);
      return d > 0 || (d === 0 && s.length < best.length) ? s : best;
    }, all[0]);
  }

  /** The next helpful touch toward a trail that reaches the friend. */
  nextMove(): Move | null {
    if (this.done) return null;
    const goal = this.target();
    if (!goal) return null;
    const now = this.words;
    // A word that is not part of the plan comes off first (the last one laid; the line empties with it).
    if (this.laid.some((l) => !goal.some((g) => sameLaid(g, l.laid)))) return { undo: true };
    const next = goal.find((g) => !this.laid.some((l) => sameLaid(l.laid, g)) && this.crossingOf(g, now));
    if (!next) return this.line.length ? { word: 0 } : { go: true };
    const cross = this.crossingOf(next, now)!;
    // The taps that spell it, letter by letter: rack tiles, and the map letter in its place.
    const used = new Set<number>();
    const taps: Move[] = [...next.word].map((ch, i) => {
      if (i === cross.at) return { cell: cross.cell };
      const tile = this.plan.rack.findIndex(
        (l, t) => l === ch && !used.has(t) && !this.laid.some((x) => x.tiles.includes(t)),
      );
      used.add(tile);
      return { tile };
    });
    if (taps.some((m) => 'tile' in m && m.tile < 0)) return this.line.length ? { word: 0 } : null;
    // Keep what is already right in the word line.
    const same = (a: Entry, m: Move) =>
      'tile' in a && 'tile' in m
        ? this.plan.rack[a.tile] === this.plan.rack[m.tile]
        : 'cell' in a && 'cell' in m && key(a.cell) === key(m.cell);
    const good = this.line.findIndex((e, i) => !same(e, taps[i]));
    if (good >= 0) return { word: good };
    const m = taps[this.line.length];
    if ('tile' in m) {
      // The same letter may sit on another tile: take a free one.
      const ch = this.plan.rack[m.tile];
      return { tile: this.plan.rack.findIndex((l, t) => l === ch && this.free(t)) };
    }
    return m;
  }

  /** Where a planned word crosses the map as it is now: the square and which of its letters sits there. */
  private crossingOf(g: Laid, words: readonly Laid[]) {
    const b = board(words);
    const cells = cellsOf(g);
    for (let at = 0; at < cells.length; at++) {
      if (!b.has(key(cells[at]))) continue;
      const laid = layAt(words, cells[at], g.word, at);
      if (laid && sameLaid(laid, g)) return { cell: cells[at], at };
    }
    return null;
  }
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const CELL = 104;
export const TILE = 104;
export const BUTTON = 116;
const HOME_W = 115,
  GUIDE_W = 150,
  GUIDE_H = 170;

export interface TrailLayout {
  upright: boolean;
  /** Sizes this layout drew at: map squares, letter tiles and the round buttons. */
  cell: number;
  tile: number;
  button: number;
  /** The pocket map. */
  map: Box;
  /** Square centres, by [col][row]. */
  cells: Box[][];
  go: Box;
  undo: Box;
  /** The three spaces of the word line. */
  word: Box[];
  tiles: Box[];
}

function row(n: number, cx: number, y: number, w: number, h: number, gap: number) {
  const total = n * w + (n - 1) * gap;
  return Array.from({ length: n }, (_, i) => box(cx - total / 2 + w / 2 + i * (w + gap), y, w, h));
}

function rack(n: number, per: number, cx: number, top: number, tile: number, gap: number) {
  const out: Box[] = [];
  for (let r = 0; r * per < n; r++) {
    const k = Math.min(per, n - r * per);
    out.push(...row(k, cx, top + tile / 2 + r * (tile + gap), tile, tile, gap));
  }
  return out;
}

function grid(left: number, top: number, cell: number) {
  return Array.from({ length: COLS }, (_, c) =>
    Array.from({ length: ROWS }, (_, r) => box(left + cell * (c + 0.5), top + cell * (r + 0.5), cell, cell)),
  );
}

/**
 * Lays the round out from the view: upright, the map on top and the letters below, growing to fill a tall phone;
 * sideways, side by side at the base sizes.
 */
export function trailLayout(view: { w: number; h: number }, plan: Plan): TrailLayout | null {
  const { w, h } = view;
  const n = plan.rack.length;
  if (h > w) {
    const rows = Math.ceil(n / 4);
    const base = ROWS * CELL + BUTTON + rows * TILE + (rows - 1) * 14;
    // A tall phone gets bigger squares and letters, up to what the width allows beside Home.
    const k = Math.max(1, Math.min(1.2, (w - HOME_W - 22) / (COLS * CELL), (h - 360) / base));
    // Whole units, so neighbouring squares meet exactly rather than overlap by a rounding error.
    const cell = Math.floor(CELL * k),
      tile = Math.floor(TILE * k),
      button = Math.floor(BUTTON * k);
    const mapW = COLS * cell,
      mapH = ROWS * cell;
    const rackH = rows * tile + (rows - 1) * 14;
    const rest = mapH + 34 + button + 30 + rackH;
    const slack = Math.max(0, h - 40 - rest);
    const s = Math.min(slack / 4, 120);
    const left = Math.round(Math.max(HOME_W + 12, (w - mapW) / 2));
    const top = Math.round(26 + s);
    const map = box(left + mapW / 2, top + mapH / 2, mapW, mapH);
    const lineY = top + mapH + 34 + s + button / 2;
    // The word line sits between the back arrow and Go, centred under the map (well clear of Home and the guide).
    const word = row(3, w / 2, lineY, tile, tile, 10);
    const undo = box(word[0].x - tile / 2 - 22 - button / 2, lineY, button, button);
    const go = box(word[2].x + tile / 2 + 22 + button / 2, lineY, button, button);
    // The rack keeps right of the guide's corner.
    const tiles = rack(n, 4, (GUIDE_W + w - 10) / 2, lineY + button / 2 + 30 + s, tile, 14);
    const bottom = tiles[tiles.length - 1].y + tile / 2;
    if (bottom > h - 6 || go.x + button / 2 > w - 6 || undo.x - button / 2 < 6) return null;
    return { upright: true, cell, tile, button, map, cells: grid(left, top, cell), go, undo, word, tiles };
  }
  // Sideways: the map on the left, clear of the guide's corner; the buttons, word line and rack on the right.
  const mapW = COLS * CELL,
    mapH = ROWS * CELL;
  const colW = 3 * TILE + 2 * 10;
  const total = mapW + 36 + colW;
  const left = Math.round(Math.max(HOME_W + 12, (w - total) / 2));
  const top = Math.round(Math.max(16, Math.min((h - mapH) / 2, left < GUIDE_W ? h - GUIDE_H - mapH - 4 : h)));
  const map = box(left + mapW / 2, top + mapH / 2, mapW, mapH);
  const colX = left + mapW + 36 + colW / 2;
  const rows = Math.ceil(n / 3);
  const rackH = rows * TILE + (rows - 1) * 10;
  const used = BUTTON + 22 + TILE + 24 + rackH;
  const ctop = Math.max(12, (h - used) / 2);
  const go = box(colX + BUTTON / 2 + 20, ctop + BUTTON / 2, BUTTON, BUTTON);
  const undo = box(colX - BUTTON / 2 - 20, ctop + BUTTON / 2, BUTTON, BUTTON);
  const word = row(3, colX, ctop + BUTTON + 22 + TILE / 2, TILE, TILE, 10);
  const tiles = rack(n, 3, colX, ctop + BUTTON + 22 + TILE + 24, TILE, 10);
  const bottom = tiles[tiles.length - 1].y + TILE / 2;
  if (top < 0 || colX + colW / 2 > w - 8 || bottom > h - 8) return null;
  return {
    upright: false,
    cell: CELL,
    tile: TILE,
    button: BUTTON,
    map,
    cells: grid(left, top, CELL),
    go,
    undo,
    word,
    tiles,
  };
}

/** A sticker's look from its seed: which word crosses the little map. */
export const STICKER_WORDS = ['MAP', 'SUN', 'POT'] as const;
export const stickerWord = (seed: number) => STICKER_WORDS[Math.abs(Math.floor(seed)) % STICKER_WORDS.length];
