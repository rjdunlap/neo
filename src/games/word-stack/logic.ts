import { EVERYDAY_THREE } from '../../content/everyday-words';
import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Word Stack: a frog waits on a cliff, its friend on the far side of a gap. She spells words from a rack of letter tiles;
 * each word becomes a rigid block, one segment per letter, laid along the bridge from the near cliff, one after another.
 * Go settles the blocks: a block holds only when something holds it up on both sides of its middle (the cliffs, or a
 * post's top), so a short word can fill the space between two supports and a long word can span them. When every block
 * holds and the bridge reaches the far cliff, the frog crosses. The seventh word and arcade playtest prototype
 * (docs/IDEAS.md#word-and-arcade-hybrids, READY "Word and arcade playtest builds"): does she trade a word she saw first
 * for one whose length fits better?
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 4 } };

/**
 * Common three-letter sight words beside the shared picturable list, since this game is about length rather than
 * pictures: a player who reads THE or NOT on the rack hears it accepted.
 */
export const COMMON_THREE: ReadonlySet<string> = new Set(
  (
    'AGO AND ARE BOX BOY BUT DAY FOR GET HAS HER HIM HIS HOW LET MAY MET NEW NOD NOT NOW OAT OFF OLD ONE OUR OUT OWN ' +
    'PUT SAW SAY SEE SET SHE SON TEA THE TOO TWO USE WAS WAY WHO WHY YES YOU'
  ).split(' '),
);

/**
 * Reviewed everyday words of four and five letters a six-to-eight-year-old reads: picturable words, plurals and common
 * sight words. Any of them a rack can spell is accepted.
 */
export const LONGER: ReadonlySet<string> = new Set(
  (
    'ANTS AUNT BAGS BATS BEDS BEST BOAT BOTH BUGS BUNS BUSH CAKE CAMP CANS CAPS CARS CART CAST CATS COAT COLD COST ' +
    'COWS CUBS CUPS DOGS DONE DOTS DUCK DUST FARM FISH FROG GATE GOAT GOES GONE GUST HAND HATS HENS HERE HINT HOPS ' +
    'HUGS HUNT HUTS INTO JAMS JUMP JUST KIND LAMP LAND LAST LIKE LOGS LONG LOST MADE MAKE MANY MAPS MATS MOON MOPS ' +
    'MORE MOST MUST NAME NEAR NEST NETS NEXT NICE NONE NOSE NOTE NUTS OATS ONCE ONES ONTO OPEN OVER PANS PAST PETS ' +
    'PIGS PINE PINS POND POTS PUSH RAIN RATS ROAD ROOF RUGS SAID SAME SAND SEAT SENT SHIN SHIP SHOP SHUT SING SNOW ' +
    'SNUG SOAP SOCK SOME SONG SOON SOUP SPIN SPOT SPUN STAR STEP STOP STUB SUNS TACO TELL TENT THAN THAT THEM THEN ' +
    'THEY THIN THIS TOAD TOLD TOOK TOPS TOWN TOYS TUBE TUBS TUGS TUNA TUNE UNDO WAND WANT WENT WHAT WHEN WIND WING ' +
    'WITH ' +
    'ABOUT AFTER AGAIN BEING BOATS CAMPS COAST COATS DONUT FROGS GIANT GOATS GOING HOUSE MOUSE NIGHT OCEAN OTHER ' +
    'PAINT PANTS PLANT SNACK SNOUT SOUND SPENT SPINE SPOON STAMP STAND STONE TACOS THERE THESE THING THINK THOSE ' +
    'THREE TOADS TOAST TRAIN UNTIL WATER WHERE WHICH WHITE'
  ).split(' '),
);

/** Every word a block can be. */
export const WORDS: ReadonlySet<string> = new Set([...EVERYDAY_THREE, ...COMMON_THREE, ...LONGER]);

/** The shortest word a block can be. */
export const MIN_WORD = 3;

/**
 * A gap: `gap` letters wide between the near cliff (everything left of 0) and the far cliff (from `gap` on), with posts
 * whose tops stand at the given places along it.
 */
export interface Span {
  gap: number;
  posts: number[];
}

/**
 * A board: the gap (its top span), the letters in the order shown, and for the grown-up rung a second gap below that is
 * bridged after the first from the letters left over.
 */
export interface Board extends Span {
  rack: string;
  lower?: Span;
}

/** The board's spans, top first. */
export const spansOf = (b: Board): Span[] => (b.lower ? [b, b.lower] : [b]);

/** Room past the far cliff's edge: the bridge may run on along the cliff this many letters. */
export const SPARE = 3;

/**
 * Two boards per level, so a replay is a fresh gap. Every board is solvable, and its rack spells a word first, left to
 * right, that does not fit where it would go (checked in logic.test.ts).
 */
export const BOARDS: Record<number, { name: string; boards: Board[] }> = {
  1: {
    name: 'One gap: a word long enough to span it',
    boards: [
      { gap: 2, posts: [], rack: 'CATSON' },
      { gap: 2, posts: [], rack: 'BUSOAT' },
    ],
  },
  2: {
    name: 'A post in the middle: two words, the right one first',
    boards: [
      { gap: 5, posts: [2], rack: 'BOATSUNP' },
      { gap: 5, posts: [2], rack: 'FROGSUNT' },
    ],
  },
  3: {
    name: 'Two posts: words that fit between them',
    boards: [
      { gap: 7, posts: [2, 5], rack: 'CATSDOGUNE' },
      { gap: 7, posts: [2, 5], rack: 'PIGSHENBUT' },
    ],
  },
  4: {
    // The grown-up rung: a top gap of three that only a five-letter word spans, then a lower gap of five with a post,
    // from the letters left. The rack reads first a five-letter word that spans the top but strands the lower gap.
    name: 'Two gaps, one rack: save letters for the lower bridge',
    boards: [
      { gap: 3, posts: [], rack: 'COATSPWONSOC', lower: { gap: 5, posts: [2] } },
      { gap: 3, posts: [], rack: 'THREEPBGAWES', lower: { gap: 5, posts: [2] } },
    ],
  },
};

export const describeLevel = (level: number) => BOARDS[level]?.name ?? BOARDS[1].name;

export interface Plan {
  level: number;
  board: Board;
}

/** A seeded round: one of the level's boards. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = BOARDS[level] ? level : 1;
  const { boards } = BOARDS[lv];
  return { level: lv, board: boards[Math.min(boards.length - 1, Math.floor(rng() * boards.length))] };
}

/** Where the bridge starts: one letter back on the near cliff, so the first block rests on it. */
export const START = -1;

/** The farthest the bridge may reach (its end), on the far cliff. */
export const reachLimit = (b: Span) => b.gap + SPARE;

/** Where each block lies, by its start: one after another from the near cliff. */
export function starts(lengths: readonly number[]): number[] {
  let at = START;
  return lengths.map((n) => {
    const s = at;
    at += n;
    return s;
  });
}

/** What holds a block up: the lowest and highest places something touches it, or null when nothing does. */
export function supports(b: Span, start: number, length: number): { lo: number; hi: number } | null {
  const end = start + length;
  const at: number[] = [];
  // The near cliff, where the block overlaps it.
  if (start < 0) at.push(start, Math.min(0, end));
  // The far cliff, where the block overlaps it.
  if (end > b.gap) at.push(Math.max(start, b.gap), end);
  // A post's top, anywhere under the block, its ends included (two blocks can share a post).
  for (const p of b.posts) if (p >= start && p <= end) at.push(p);
  return at.length ? { lo: Math.min(...at), hi: Math.max(...at) } : null;
}

/** A rigid block holds when its middle is strictly between its lowest and highest supports. */
export function holds(b: Span, start: number, length: number) {
  const s = supports(b, start, length);
  const mid = start + length / 2;
  return !!s && s.lo < mid && mid < s.hi;
}

/** The bridge reaches the far side when its end rests a letter or more on the far cliff. */
export const reaches = (b: Span, lengths: readonly number[]) =>
  START + lengths.reduce((a, n) => a + n, 0) >= b.gap + 1;

/** Whether the rack's letters (each used once) can spell every word given. */
export function spellable(rack: string, words: readonly string[]) {
  const left = [...rack];
  for (const ch of words.join('')) {
    const i = left.indexOf(ch);
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

/** The words a rack can spell, longest first, then alphabetical. */
export function rackWords(rack: string): string[] {
  return [...WORDS]
    .filter((w) => spellable(rack, [w]))
    .sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
}

/** Whether a row of words bridges a span: every block holds, it fits, and it reaches. */
export function spanned(s: Span, words: readonly string[]) {
  const lengths = words.map((w) => w.length);
  const total = START + lengths.reduce((a, n) => a + n, 0);
  return (
    total <= reachLimit(s) &&
    reaches(s, lengths) &&
    starts(lengths).every((at, i) => holds(s, at, lengths[i]))
  );
}

/** Whether a row of words is a finished bridge over the board's top span, spelled from its rack. */
export const finished = (b: Board, words: readonly string[]) => spanned(b, words) && spellable(b.rack, words);

/** The rack's letters left once the words are spelled from it (each used once). */
export function leftOver(rack: string, words: readonly string[]) {
  const left = [...rack];
  for (const ch of words.join('')) {
    const i = left.indexOf(ch);
    if (i >= 0) left.splice(i, 1);
  }
  return left.join('');
}

/**
 * Every bridge over a span spelled from the rack that begins with the words already laid, fewest blocks first. Blocks
 * rest only on cliffs and posts, never on each other, so each one holds or not by itself and a row stops growing at
 * the first that tips.
 */
export function* bridges(s: Span, rack: string, laid: readonly string[] = [], maxBlocks = 4) {
  const laidStarts = starts(laid.map((w) => w.length));
  if (!spellable(rack, laid) || laid.some((w, i) => !holds(s, laidStarts[i], w.length))) return;
  const words = rackWords(rack);
  let level: string[][] = [[...laid]];
  for (let depth = laid.length; depth <= maxBlocks && level.length; depth++) {
    for (const row of level) if (row.length > 0 && spanned(s, row)) yield row;
    if (depth === maxBlocks) return;
    const next: string[][] = [];
    for (const row of level) {
      const at = START + row.reduce((a, w) => a + w.length, 0);
      for (const w of words) {
        if (at + w.length > reachLimit(s) || !holds(s, at, w.length) || !spellable(rack, [...row, w]))
          continue;
        next.push([...row, w]);
      }
    }
    level = next;
  }
}

/** The fewest-block bridge over the board's top span that begins with the words already laid, or null when none does. */
export function solve(b: Board, laid: readonly string[] = [], maxBlocks = 4): string[] | null {
  for (const row of bridges(b, b.rack, laid, maxBlocks)) return row;
  return null;
}

/**
 * The fewest-block pair of bridges (one row per span) that keeps the words already laid on each, or null when none
 * does. Once the top bridge is crossed it stays as laid; until then the lower one is empty.
 */
export function solveAll(
  b: Board,
  laid: readonly (readonly string[])[] = [],
  crossed = false,
): string[][] | null {
  const [top, lower] = spansOf(b);
  if (!lower) {
    const row = solve(b, laid[0] ?? []);
    return row ? [row] : null;
  }
  const topLaid = laid[0] ?? [];
  const tops = crossed
    ? spanned(top, topLaid) && spellable(b.rack, topLaid)
      ? [topLaid]
      : []
    : bridges(top, b.rack, topLaid);
  let best: string[][] | null = null;
  for (const row of tops) {
    const total = best ? best[0].length + best[1].length : Infinity;
    if (row.length + 1 >= total) break;
    const rest = leftOver(b.rack, row);
    for (const below of bridges(lower, rest, crossed ? (laid[1] ?? []) : [])) {
      if (row.length + below.length < total) best = [[...row], below];
      break;
    }
  }
  return best;
}

/** What a tap does next, for Help and the ghost finger: a rack tile, the block button, the back arrow or Go. */
export type Move = { tile: number } | { make: true } | { back: true } | { go: true };

export type MakeOutcome =
  | { kind: 'none' }
  | { kind: 'empty' }
  | { kind: 'short' }
  | { kind: 'notword'; word: string }
  | { kind: 'noroom'; word: string }
  | { kind: 'made'; word: string };

export type BackOutcome =
  | { kind: 'none' }
  | { kind: 'nothing' }
  | { kind: 'letter' }
  /** A block came back; `uncross` when it was the crossed top bridge's last, so its frog comes back too. */
  | { kind: 'unmake'; word: string; uncross: boolean };

export type GoOutcome =
  | { kind: 'none' }
  | { kind: 'noblocks' }
  /** The first block that tips, which comes back with every block after it; a miss, with a glow when a hint is due. */
  | { kind: 'tip'; at: number; word: string; after: number; glow: boolean }
  /** Every block holds but the bridge stops short of the far cliff: free. */
  | { kind: 'short' }
  /** The top bridge holds and reaches: its frog crosses, and the lower span is next (grown-up rung). */
  | { kind: 'crossed' }
  | { kind: 'across' };

/** One block on a bridge: its word, the rack tiles it used and the span it lies over (0 the top). */
export interface Block {
  word: string;
  tiles: number[];
  span: number;
  /** Settled by Go and still holding. */
  settled: boolean;
}

/** The round's state, free of Pixi. */
export class StackRound implements Tally {
  readonly board: Board;
  readonly spans: Span[];
  /** Rack tiles in the spelling tray, in order. */
  tray: number[] = [];
  /** Every block laid, the top span's first. */
  blocks: Block[] = [];
  /** The top bridge held and its frog crossed, so blocks now go over the lower span (grown-up rung). */
  crossed = false;
  misses = 0;
  hints = 0;
  done = false;
  /** A hint is showing (after a due miss or Show a hint) until the next good step or a step back. */
  glowing = false;

  constructor(readonly plan: Plan) {
    this.board = plan.board;
    this.spans = spansOf(plan.board);
  }

  get rack() {
    return this.board.rack;
  }

  /** Every block's word, the top span's first. */
  get words() {
    return this.blocks.map((b) => b.word);
  }

  /** The span the next block goes over: the lower one once the top bridge is crossed. */
  get span() {
    return this.crossed ? 1 : 0;
  }

  /** The words laid over one span, in order. */
  wordsOf(span: number) {
    return this.blocks.filter((b) => b.span === span).map((b) => b.word);
  }

  get trayWord() {
    return this.tray.map((i) => this.rack[i]).join('');
  }

  /** Where the next block would start. */
  get at() {
    return START + this.wordsOf(this.span).reduce((a, w) => a + w.length, 0);
  }

  /** A rack tile is free when no block and not the tray holds it. */
  free(i: number) {
    return !this.tray.includes(i) && !this.blocks.some((b) => b.tiles.includes(i));
  }

  /** Tap a rack tile: a free one joins the tray; one in the tray is said again (nothing else). */
  tapTile(i: number): boolean {
    if (this.done || i < 0 || i >= this.rack.length || !this.free(i)) return false;
    this.tray.push(i);
    this.glowing = false;
    return true;
  }

  /** The block button: the tray's word becomes a block at the end of the bridge being built. */
  make(): MakeOutcome {
    if (this.done) return { kind: 'none' };
    const word = this.trayWord;
    if (!word) return { kind: 'empty' };
    if (word.length < MIN_WORD) return { kind: 'short' };
    if (!WORDS.has(word)) return { kind: 'notword', word };
    if (this.at + word.length > reachLimit(this.spans[this.span])) return { kind: 'noroom', word };
    this.blocks.push({ word, tiles: this.tray, settled: false, span: this.span });
    this.tray = [];
    this.glowing = false;
    return { kind: 'made', word };
  }

  /**
   * The back arrow: the tray's last letter comes back; with an empty tray, the last block does. With nothing over the
   * lower span yet, the top bridge's last block comes back and its frog with it.
   */
  back(): BackOutcome {
    if (this.done) return { kind: 'none' };
    this.glowing = false;
    if (this.tray.length) {
      this.tray.pop();
      return { kind: 'letter' };
    }
    const uncross = this.crossed && !this.wordsOf(1).length;
    if (uncross) this.crossed = false;
    const b = this.blocks.pop();
    return b ? { kind: 'unmake', word: b.word, uncross } : { kind: 'nothing' };
  }

  /** Go: the blocks over the span being built settle. The first that tips comes back with every block after it. */
  go(): GoOutcome {
    if (this.done) return { kind: 'none' };
    const span = this.span;
    const mine = this.blocks.filter((b) => b.span === span);
    if (!mine.length) return { kind: 'noblocks' };
    const s = this.spans[span];
    const lengths = mine.map((b) => b.word.length);
    const at = starts(lengths).findIndex((x, i) => !holds(s, x, lengths[i]));
    if (at >= 0) {
      const word = mine[at].word;
      const after = mine.length - at - 1;
      this.blocks = [...this.blocks.filter((b) => b.span !== span), ...mine.slice(0, at)];
      for (const b of this.blocks) b.settled = true;
      const glow = missEvery(this);
      if (glow) {
        hinted(this);
        this.glowing = true;
      }
      return { kind: 'tip', at, word, after, glow };
    }
    for (const b of this.blocks) b.settled = true;
    if (!reaches(s, lengths)) return { kind: 'short' };
    this.glowing = false;
    if (span + 1 < this.spans.length) {
      this.crossed = true;
      return { kind: 'crossed' };
    }
    this.done = true;
    return { kind: 'across' };
  }

  /** Show a hint: counts one and lights the next helpful touch. */
  takeHint(): Move | null {
    const m = this.nextMove();
    if (m) {
      hinted(this);
      this.glowing = true;
    }
    return m;
  }

  /**
   * The next helpful touch toward the fewest-block bridges that keep the blocks already laid: a block or letter that
   * leaves no such bridge (on the grown-up rung, none that leaves letters enough for the lower span) comes back first.
   */
  nextMove(): Move | null {
    if (this.done) return null;
    const plan = solveAll(this.board, [this.wordsOf(0), this.wordsOf(1)], this.crossed);
    if (!plan) return { back: true };
    const row = plan[this.span];
    const laid = this.wordsOf(this.span).length;
    if (row.length === laid) return this.tray.length ? { back: true } : { go: true };
    const want = row[laid];
    const word = this.trayWord;
    if (!want.startsWith(word)) return { back: true };
    if (word === want) return { make: true };
    const ch = want[word.length];
    const tile = [...this.rack].findIndex((c, i) => c === ch && this.free(i));
    return tile < 0 ? { back: true } : { tile };
  }

  /** A block that would tip, for a scripted play's wrong Go: the rack's first word that does not hold where it goes. */
  wrongWord(): string | null {
    if (this.done) return null;
    const s = this.spans[this.span];
    return (
      rackWords(this.rack)
        .reverse()
        .find(
          (w) =>
            spellable(this.rack, [...this.words, w]) &&
            this.at + w.length <= reachLimit(s) &&
            !holds(s, this.at, w.length),
        ) ?? null
    );
  }
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const TILE = 104;
const PITCH = 116;
export const BUTTON = 120;
export const GO = 140;
const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150;

export interface StackLayout {
  upright: boolean;
  /** The rack's tiles, by index. */
  tiles: Box[];
  /** Where the spelled letters show, between the back arrow and the block button. */
  tray: Box;
  back: Box;
  make: Box;
  go: Box;
  /** The scene: cliffs, gap and bridge. */
  scene: Box;
  /** One letter's width along the bridge, and where place 0 (the near cliff's edge) and the top span's deck are. */
  cell: number;
  x0: number;
  deck: number;
  /** Each span's deck, top first; a second row below the first on the grown-up rung. */
  decks: number[];
}

/**
 * Lays the round out from the view. Go sits in the bottom right; the rack's rows above it when upright and beside it
 * when sideways; the tray row (back arrow, spelled letters, block button) above the rack; the scene above that.
 * Null when a target would not fit.
 */
export function stackLayout(view: { w: number; h: number }, b: Board): StackLayout | null {
  const { w, h } = view;
  const upright = h > w;
  const go = box(w - 30 - GO / 2, h - 28 - GO / 2, GO, GO);
  // The rack: rows of tiles, the lowest row's foot above Go when upright, beside Go (clear of the guide) when sideways.
  const left = upright ? 14 : GUIDE_W + 16;
  const right = upright ? w - 14 : go.x - GO / 2 - 24;
  const foot = upright ? go.y - GO / 2 - 20 : h - 28;
  const perRow = Math.floor((right - left + PITCH - TILE) / PITCH);
  const n = b.rack.length;
  const rows = Math.ceil(n / perRow);
  // The grown-up rung's twelve letters may take a third row sideways, and its two spans share the scene's height.
  const twoSpans = !!b.lower;
  if (perRow < 1 || rows > (twoSpans ? 3 : 2)) return null;
  const tiles: Box[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, n - row * perRow);
    const col = i - row * perRow;
    const x = (left + right) / 2 + (col - (inRow - 1) / 2) * PITCH;
    const y = foot - TILE / 2 - (rows - 1 - row) * PITCH;
    tiles.push(box(x, y, TILE, TILE));
  }
  const rackTop = foot - TILE - (rows - 1) * PITCH;
  // The tray row.
  const ty = rackTop - 24 - BUTTON / 2;
  const back = box(left + BUTTON / 2, ty, BUTTON, BUTTON);
  const make = box(right - GO / 2, ty, GO, BUTTON);
  const tray = box(
    (back.x + BUTTON / 2 + make.x - GO / 2) / 2,
    ty,
    make.x - GO / 2 - back.x - BUTTON / 2 - 24,
    BUTTON,
  );
  // The scene: below Home and help when upright, right of them when sideways.
  const sTop = upright ? HOME_H + 10 : 16;
  const sLeft = upright ? 14 : HOME_W + 20;
  const sBottom = ty - BUTTON / 2 - 20;
  const scene = box((sLeft + w - 14) / 2, (sTop + sBottom) / 2, w - 14 - sLeft, sBottom - sTop);
  // Two letters of near cliff, the widest gap, and the far cliff's spare run plus a letter; one row per span, each a
  // little shorter when there are two (frogs above the deck, a short cliff below).
  const spans = spansOf(b);
  const cells = 2 + Math.max(...spans.map((s) => s.gap)) + SPARE + 1;
  const cell = Math.min(110, scene.w / cells, scene.h / (twoSpans ? 5.4 : 3.4));
  if (cell < (twoSpans ? 40 : 44) || tray.w < 3 * 60 || scene.h < 150) return null;
  const x0 = scene.x - (cells * cell) / 2 + 2 * cell;
  // Each deck a little below its row's middle: room for the frogs above it, cliffs below.
  const rowH = scene.h / spans.length;
  const decks = spans.map((_, i) => scene.y - scene.h / 2 + rowH * (i + 0.5) + cell * 0.3);
  return { upright, tiles, tray, back, make, go, scene, cell, x0, deck: decks[0], decks };
}

/** A sticker's look from its seed: the word on its little bridge. */
export const STICKER_WORDS = ['BOAT', 'FROG', 'CATS'] as const;
export const stickerWord = (seed: number) => STICKER_WORDS[Math.abs(Math.floor(seed)) % STICKER_WORDS.length];
