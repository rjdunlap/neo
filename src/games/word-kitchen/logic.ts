import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Word Kitchen: a hungry friend at the café counter would like one of two pictured orders, each two ingredients. She taps
 * an order, then spells its ingredients from one shared letter rack: letters go into the tray in any order, and a made
 * ingredient keeps its letters. When the tray holds the right letters in the wrong order (MILE for LIME), she taps two of
 * them to swap them. From level 2 the rack can serve only one of the two orders, so she plans around the second
 * ingredient. The grown-up rung (level 4) serves both orders from one rack: each order's second food has a swap, and only
 * one choice of swaps leaves letters for both. The seventh word and arcade playtest prototype
 * (docs/IDEAS.md#word-and-arcade-hybrids).
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 4 } };

/** The ingredients, by the word she spells. Each has a picture (art.ts). */
export const INGREDIENTS = [
  'TEA',
  'BUN',
  'NUT',
  'BEAN',
  'LIME',
  'ICE',
  'PIE',
  'PEA',
  'RICE',
  'CORN',
  'MELON',
  'PEAR',
  'PLUM',
] as const;
export type Ingredient = (typeof INGREDIENTS)[number];

/** Real words made from an ingredient's letters: spelled in the tray, they are a find, not a miss. */
export const SAME_LETTERS: Partial<Record<Ingredient, readonly string[]>> = {
  TEA: ['EAT', 'ATE'],
  LIME: ['MILE'],
  PEA: ['APE'],
  PEAR: ['REAP'],
  PLUM: ['LUMP'],
  MELON: ['LEMON'],
};

/** An order: two ingredients. */
export type Order = readonly [Ingredient, Ingredient];

interface Board {
  orders: readonly [Order, Order];
  rack: string;
  /** Level 4: each order's swap for its second food. Both orders are served, and one choice of swaps fits the rack. */
  swaps?: readonly [Ingredient, Ingredient];
}

/**
 * Two boards a level, so a replay is a fresh counter. What each level asks is checked in logic.test.ts: at level 1 the rack
 * can serve either order; at levels 2 and 3 only one, and each ingredient of the other can still be spelled on its own, so
 * the second ingredient is where the plan shows. Level 3's ingredients make other words from the same letters.
 */
export const LEVEL_BOARDS: Record<number, { name: string; boards: Board[] }> = {
  1: {
    name: 'Pick an order and spell it',
    boards: [
      {
        orders: [
          ['TEA', 'BUN'],
          ['NUT', 'BEAN'],
        ],
        rack: 'BENTRUAN',
      },
      {
        orders: [
          ['LIME', 'ICE'],
          ['PIE', 'ICE'],
        ],
        rack: 'PICELIME',
      },
    ],
  },
  2: {
    name: 'Which order can the letters make?',
    boards: [
      {
        orders: [
          ['PEA', 'NUT'],
          ['TEA', 'ICE'],
        ],
        rack: 'TCPEUAIN',
      },
      {
        orders: [
          ['RICE', 'BEAN'],
          ['CORN', 'BEAN'],
        ],
        rack: 'NOEBCIRAE',
      },
    ],
  },
  3: {
    name: 'Same letters, new words',
    boards: [
      {
        orders: [
          ['LIME', 'TEA'],
          ['PLUM', 'PEA'],
        ],
        rack: 'MTALUEIPE',
      },
      {
        orders: [
          ['MELON', 'PEA'],
          ['PEAR', 'PLUM'],
        ],
        rack: 'LEPMUONREA',
      },
    ],
  },
  4: {
    name: 'Two orders, one rack',
    boards: [
      {
        // BUN takes the U that NUT needs; PEA takes the P that PIE needs: TEA and PIE, NUT and BEAN.
        orders: [
          ['TEA', 'BUN'],
          ['NUT', 'PEA'],
        ],
        swaps: ['PIE', 'BEAN'],
        rack: 'NTEABPUEIANTE',
      },
      {
        // PIE and PLUM need three Ps between them and PEA; PLUM and LIME need two Ls: BUN and LIME, PEA and PEAR.
        orders: [
          ['BUN', 'PIE'],
          ['PEA', 'PLUM'],
        ],
        swaps: ['LIME', 'PEAR'],
        rack: 'PEMBRALIUENPAE',
      },
    ],
  },
};

export const describeLevel = (level: number) => LEVEL_BOARDS[level]?.name ?? LEVEL_BOARDS[1].name;

export interface Plan {
  level: number;
  orders: readonly [Order, Order];
  rack: string[];
  /** Level 4: both orders are served, and each order's second food may be swapped for this one. */
  swaps: readonly [Ingredient, Ingredient] | null;
}

/** A seeded round: one of the level's boards, its two orders (with their swaps) either way round. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = LEVEL_BOARDS[level] ? level : 1;
  const { boards } = LEVEL_BOARDS[lv];
  const b = boards[Math.min(boards.length - 1, Math.floor(rng() * boards.length))];
  const flip = rng() >= 0.5;
  const orders: readonly [Order, Order] = flip ? [b.orders[1], b.orders[0]] : b.orders;
  const swaps = b.swaps ? (flip ? ([b.swaps[1], b.swaps[0]] as const) : b.swaps) : null;
  return { level: lv, orders, rack: [...b.rack], swaps };
}

/** What can fill an order's slot: its food, or at level 4 the second slot's swap too. */
export function slotOptions(plan: Plan, order: number, slot: number): Ingredient[] {
  const food = plan.orders[order][slot];
  const swap = slot === 1 ? plan.swaps?.[order] : undefined;
  return swap ? [food, swap] : [food];
}

/**
 * Level 4's planning question: a choice of food for every slot still open (`open`, as [order, slot] pairs) whose letters
 * all fit in `letters`, main foods tried before swaps; null when none fits.
 */
export function fillOpen(
  plan: Plan,
  open: readonly (readonly [number, number])[],
  letters: Iterable<string>,
): Ingredient[] | null {
  const pool = [...letters];
  const pick = (k: number, chosen: Ingredient[]): Ingredient[] | null => {
    if (k === open.length) return fitsIn(chosen.join(''), pool) ? chosen : null;
    for (const w of slotOptions(plan, open[k][0], open[k][1])) {
      const got = pick(k + 1, [...chosen, w]);
      if (got) return got;
    }
    return null;
  };
  return pick(0, []);
}

// ---- letters as bags ----

function bag(letters: Iterable<string>) {
  const m = new Map<string, number>();
  for (const l of letters) m.set(l, (m.get(l) ?? 0) + 1);
  return m;
}

/** Whether every letter of `part` is in `whole`, as often. */
export function fitsIn(part: Iterable<string>, whole: Iterable<string>) {
  const w = bag(whole);
  for (const [l, n] of bag(part)) if ((w.get(l) ?? 0) < n) return false;
  return true;
}

const sameLetters = (a: string, b: string) => a.length === b.length && fitsIn(a, b);

/** Whether the rack's letters can make every ingredient of an order. */
export const canServe = (order: Order, rack: Iterable<string>) => fitsIn(order.join(''), rack);

/** The first letter an order needs more of than the rack has (for "there is no T left"), or null. */
export function missingLetter(words: readonly string[], letters: Iterable<string>): string | null {
  const have = bag(letters);
  for (const [l, n] of bag(words.join(''))) if ((have.get(l) ?? 0) < n) return l;
  return null;
}

// ---- outcomes ----

/** What a tap does next, for Show a hint and the ghost finger. */
export type Move = { order: number } | { tile: number } | { tray: number } | { back: true };

export type OrderOutcome =
  | { kind: 'none' }
  /** The order already chosen: it is said again. */
  | { kind: 'again'; order: number }
  /** A new choice; `cleared` when letters went back to the rack from the other order. */
  | { kind: 'choose'; order: number; cleared: boolean };

/** After the tray changes: what its letters make now. */
export type TrayResult =
  | { kind: 'partial' }
  /**
   * An ingredient made; `served` when it ends the round, `plated` (level 4) when it finished its order, `stuck` when the
   * rack cannot make what is left.
   */
  | {
      kind: 'made';
      word: Ingredient;
      served: boolean;
      plated?: boolean;
      stuck: { letter: string; word: Ingredient } | null;
    }
  /** The right letters in another order that is a word too (MILE for LIME). */
  | { kind: 'found'; found: string; word: Ingredient }
  /** The right letters in another order. */
  | { kind: 'jumble'; word: Ingredient };

export type TileOutcome =
  | { kind: 'none' }
  /** No order is chosen yet. */
  | { kind: 'choose-first' }
  /** The tray already holds a whole ingredient's letters out of order: swap them first (free). */
  | { kind: 'full'; word: Ingredient }
  | ({ kind: 'letter'; letter: string } & { result: TrayResult })
  /** No ingredient still to make has this letter (as often): a miss, and a glow when a hint is due. */
  | { kind: 'wrong'; letter: string; glow: boolean };

export type TrayOutcome =
  | { kind: 'none' }
  | { kind: 'lift'; pos: number }
  | { kind: 'drop' }
  | { kind: 'swap'; a: number; b: number; result: TrayResult };

export type BackOutcome =
  | { kind: 'none' }
  | { kind: 'nothing' }
  | { kind: 'letter' }
  | { kind: 'unmade'; word: Ingredient }
  | { kind: 'unchoose' };

/** The round's state, free of Pixi. */
export class KitchenRound implements Tally {
  /** The order she is making, or -1. */
  chosen = -1;
  /** Ingredients made, in order, with the order and slot each fills and the rack tiles each used. */
  made: { word: Ingredient; tiles: number[]; order: number; slot: number }[] = [];
  /** Rack tiles in the tray, in the order they stand. */
  tray: number[] = [];
  /** A tray position lifted to swap, or -1. */
  lifted = -1;
  /** Other words she found from the same letters. */
  found = new Set<string>();
  misses = 0;
  hints = 0;
  done = false;
  /** A hint is showing (after a due miss or Show a hint) until the next good tap or a step back. */
  glowing = false;

  constructor(readonly plan: Plan) {}

  get rack() {
    return this.plan.rack;
  }

  get spelled() {
    return this.tray.map((i) => this.rack[i]).join('');
  }

  get order(): Order | null {
    return this.chosen < 0 ? null : this.plan.orders[this.chosen];
  }

  /** Level 4: both orders are served from the one rack. */
  get both() {
    return this.plan.swaps !== null;
  }

  /** An order's slots not filled yet. */
  openSlots(order: number): number[] {
    return [0, 1].filter((k) => !this.made.some((m) => m.order === order && m.slot === k));
  }

  /** Whether every slot of an order is filled. */
  plated(order: number) {
    return order >= 0 && this.openSlots(order).length === 0;
  }

  /** The chosen order's ingredients not made yet (at level 4, either food of an open slot with a swap). */
  get needed(): Ingredient[] {
    if (this.chosen < 0) return [];
    return this.openSlots(this.chosen).flatMap((k) => slotOptions(this.plan, this.chosen, k));
  }

  /** Every open slot of both orders, as [order, slot] pairs (level 4). */
  private allOpen(): [number, number][] {
    return [0, 1].flatMap((o) => this.openSlots(o).map((k): [number, number] => [o, k]));
  }

  /** Level 4: foods for every open slot that the letters not yet made into food can still spell, or null. */
  plan4(): Ingredient[] | null {
    return fillOpen(this.plan, this.allOpen(), this.unmade());
  }

  /** Whether a rack tile is in the tray or in a made ingredient. */
  used(i: number) {
    return this.tray.includes(i) || this.made.some((m) => m.tiles.includes(i));
  }

  /** The rack letters not in a made ingredient (the tray's included). */
  private unmade() {
    return this.rack.filter((_, i) => !this.made.some((m) => m.tiles.includes(i)));
  }

  /** Which orders the rack can serve, from the start. */
  get servable(): boolean[] {
    return this.plan.orders.map((o) => canServe(o, this.rack));
  }

  /**
   * Tap an order card: it is chosen; letters from the other order go back to the rack. At level 4 both orders keep their
   * foods, and only the tray's letters go back; a plated order is said again.
   */
  tapOrder(o: number): OrderOutcome {
    if (this.done || o < 0 || o > 1) return { kind: 'none' };
    if (o === this.chosen || (this.both && this.plated(o))) return { kind: 'again', order: o };
    if (this.both) {
      const cleared = this.tray.length > 0;
      this.chosen = o;
      this.tray = [];
      this.lifted = -1;
      this.glowing = false;
      return { kind: 'choose', order: o, cleared };
    }
    const cleared = this.made.length > 0 || this.tray.length > 0;
    this.chosen = o;
    this.made = [];
    this.tray = [];
    this.lifted = -1;
    this.glowing = false;
    return { kind: 'choose', order: o, cleared };
  }

  /** Tap a rack tile: it goes in the tray when an ingredient still to make has that letter. */
  tapTile(i: number): TileOutcome {
    if (this.done || i < 0 || i >= this.rack.length || this.used(i)) return { kind: 'none' };
    if (!this.order) return { kind: 'choose-first' };
    const whole = this.needed.find((w) => sameLetters(this.spelled, w));
    if (whole) return { kind: 'full', word: whole };
    const letter = this.rack[i];
    const next = this.spelled + letter;
    if (!this.needed.some((w) => next.length <= w.length && fitsIn(next, w))) {
      const glow = missEvery(this);
      if (glow) {
        hinted(this);
        this.glowing = true;
      }
      return { kind: 'wrong', letter, glow };
    }
    this.tray.push(i);
    this.lifted = -1;
    this.glowing = false;
    return { kind: 'letter', letter, result: this.settle() };
  }

  /** Tap a letter in the tray: the first tap lifts it, a tap on another swaps the two, a tap on the same puts it down. */
  tapTray(pos: number): TrayOutcome {
    if (this.done || pos < 0 || pos >= this.tray.length) return { kind: 'none' };
    if (this.lifted < 0) {
      this.lifted = pos;
      return { kind: 'lift', pos };
    }
    if (this.lifted === pos) {
      this.lifted = -1;
      return { kind: 'drop' };
    }
    const a = this.lifted;
    [this.tray[a], this.tray[pos]] = [this.tray[pos], this.tray[a]];
    this.lifted = -1;
    this.glowing = false;
    return { kind: 'swap', a, b: pos, result: this.settle() };
  }

  /** What the tray makes now; a whole ingredient is made and leaves the tray. */
  private settle(): TrayResult {
    const s = this.spelled;
    const word = this.needed.find((w) => sameLetters(s, w));
    if (!word) return { kind: 'partial' };
    if (s !== word) {
      if (SAME_LETTERS[word]?.includes(s)) {
        this.found.add(s);
        return { kind: 'found', found: s, word };
      }
      return { kind: 'jumble', word };
    }
    const order = this.chosen;
    const slot = this.openSlots(order).find((k) => slotOptions(this.plan, order, k).includes(word))!;
    this.made.push({ word, tiles: this.tray, order, slot });
    this.tray = [];
    if (this.both) return this.settleBoth(word, order);
    const left = this.needed;
    if (!left.length) {
      this.done = true;
      return { kind: 'made', word, served: true, stuck: null };
    }
    const letter = missingLetter(left, this.unmade());
    return { kind: 'made', word, served: false, stuck: letter ? { letter, word: left[0] } : null };
  }

  /**
   * Level 4, after a food is made: a plated order hands the counter to the other one; both plated serve the round. When no
   * choice of swaps can fill what is left, `stuck` names a letter it runs out of (free: the back arrow takes food apart).
   */
  private settleBoth(word: Ingredient, order: number): TrayResult {
    const plated = this.plated(order);
    if (plated && this.plated(1 - order)) {
      this.done = true;
      return { kind: 'made', word, served: true, plated, stuck: null };
    }
    if (plated) this.chosen = 1 - order;
    if (this.plan4()) return { kind: 'made', word, served: false, plated, stuck: null };
    // Nothing fits: name the first letter the main foods (then the swaps) run out of.
    const open = this.allOpen();
    const letters = this.unmade();
    for (const choice of [0, 1]) {
      const words = open.map(([o, k]) => {
        const opts = slotOptions(this.plan, o, k);
        return opts[Math.min(choice, opts.length - 1)];
      });
      const letter = missingLetter(words, letters);
      if (letter) {
        const short = words.find((w) => w.includes(letter))!;
        return { kind: 'made', word, served: false, plated, stuck: { letter, word: short } };
      }
    }
    return { kind: 'made', word, served: false, plated, stuck: null };
  }

  /** The back arrow: the last letter leaves the tray; with the tray empty, the last ingredient comes apart. */
  back(): BackOutcome {
    if (this.done) return { kind: 'none' };
    this.glowing = false;
    this.lifted = -1;
    if (this.tray.length) {
      this.tray.pop();
      return { kind: 'letter' };
    }
    const last = this.made.pop();
    if (last) {
      // Level 4: the food comes off its own order, which is the one being made again.
      if (this.both) this.chosen = last.order;
      return { kind: 'unmade', word: last.word };
    }
    if (this.chosen >= 0) {
      this.chosen = -1;
      return { kind: 'unchoose' };
    }
    return { kind: 'nothing' };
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
   * The next helpful touch: an order the rack can serve, then each ingredient's next letter; two tray letters to swap when
   * the tray holds the right letters out of order; back when the tray spells something no ingredient starts with.
   */
  nextMove(): Move | null {
    if (this.done) return null;
    if (this.both) return this.nextMove4();
    const o = this.order;
    const good = this.servable.findIndex(Boolean);
    if (!o || !canServe(o, this.rack)) return good >= 0 && good !== this.chosen ? { order: good } : null;
    const s = this.spelled;
    const word = this.needed.find((w) => sameLetters(s, w));
    if (word) {
      // The right letters, out of order: lift the first one out of place, then the one that belongs there.
      const p = [...s].findIndex((l, k) => l !== word[k]);
      if (this.lifted >= 0 && this.lifted !== p) return { tray: this.lifted };
      if (this.lifted === p) {
        const q = [...s].findIndex((l, k) => k > p && l === word[p]);
        return { tray: q };
      }
      return { tray: p };
    }
    const target = this.needed.find((w) => w.startsWith(s));
    if (!target) return { back: true };
    const letter = target[s.length];
    const tile = this.rack.findIndex((l, i) => l === letter && !this.used(i));
    return tile < 0 ? { back: true } : { tile };
  }

  /**
   * Level 4's next helpful touch: with no choice of swaps left that fills both orders, back (a tray letter, then the last
   * food); otherwise an open order, then the planned food's letters, swapping a jumble back as at level 3.
   */
  private nextMove4(): Move | null {
    // The tray's letters count as free here; a plan that needs them back is still a plan.
    const fill = this.plan4();
    if (!fill) return { back: true };
    if (this.chosen < 0 || this.plated(this.chosen)) {
      const open = [0, 1].find((o) => !this.plated(o));
      return open === undefined ? null : { order: open };
    }
    const open = this.allOpen();
    const targets = fill.filter((_, k) => open[k][0] === this.chosen);
    const s = this.spelled;
    const word = targets.find((w) => sameLetters(s, w));
    if (word) {
      const p = [...s].findIndex((l, k) => l !== word[k]);
      if (this.lifted >= 0 && this.lifted !== p) return { tray: this.lifted };
      if (this.lifted === p) return { tray: [...s].findIndex((l, k) => k > p && l === word[p]) };
      return { tray: p };
    }
    const target = targets.find((w) => w.startsWith(s));
    if (!target) return { back: true };
    const tile = this.rack.findIndex((l, i) => l === target[s.length] && !this.used(i));
    return tile < 0 ? { back: true } : { tile };
  }

  /** A free tile a tap would count as a miss (a scripted play's wrong tap), or null. */
  wrongTile(): number | null {
    if (this.done || !this.order) return null;
    const s = this.spelled;
    const i = this.rack.findIndex(
      (l, j) => !this.used(j) && !this.needed.some((w) => s.length < w.length && fitsIn(s + l, w)),
    );
    return i < 0 ? null : i;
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

const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150,
  GUIDE_H = 170;
export const TILE = 104;
export const BACK = 110;
const GAP = 14;
/** The most letters an ingredient has, so the tray has a slot for each. */
export const TRAY_SLOTS = Math.max(...INGREDIENTS.map((w) => w.length));

export interface KitchenLayout {
  upright: boolean;
  /** The two order cards. */
  cards: [Box, Box];
  /** Where the friend stands (its feet), and how tall it is drawn. */
  friend: { x: number; y: number; size: number };
  /** The tray's slots, left to right. */
  slots: Box[];
  back: Box;
  tiles: Box[];
}

/**
 * Lays the counter out from the view, top to bottom: the two order cards (right of Home), the friend, the tray with the
 * back arrow, and the rack. Upright the friend stands between the cards and the tray; sideways it stands right of the
 * cards. Null when a target would not fit.
 */
export function kitchenLayout(view: { w: number; h: number }, rackSize: number): KitchenLayout | null {
  const { w, h } = view;
  const upright = h > w;
  const perRow = Math.min(
    rackSize,
    Math.max(1, Math.floor((w - GUIDE_W - 20) / (TILE + GAP))),
    upright ? 5 : 6,
  );
  const rows = Math.ceil(rackSize / perRow);
  const cardH = 230;
  const friendH = upright ? 210 : 0;
  const content = cardH + GAP + friendH + GAP + TILE + 2 * GAP + rows * (TILE + GAP) - GAP;
  const top = Math.max(24, Math.min(h - content - 24, (h - content) / 2));
  if (top < 16) return null;
  const left = HOME_W + 12;
  const cardW = upright ? (w - left - 16 - GAP) / 2 : Math.min(320, (w - left - 280 - GAP) / 2);
  const cy = top + cardH / 2;
  const cards: [Box, Box] = [
    box(left + cardW / 2, cy, cardW, cardH),
    box(left + cardW * 1.5 + GAP, cy, cardW, cardH),
  ];
  const friend = upright
    ? { x: w / 2, y: top + cardH + GAP + friendH, size: friendH }
    : { x: Math.min(w - 120, left + 2 * cardW + GAP + 150), y: top + cardH, size: cardH - 10 };
  const trayY = top + cardH + GAP + friendH + GAP + TILE / 2;
  const trayW = TRAY_SLOTS * (TILE + 8) - 8;
  const rowW = perRow * (TILE + GAP) - GAP;
  const rackY0 = trayY + TILE / 2 + 2 * GAP + TILE / 2;
  // A row that reaches down into the guide's corner moves right of it.
  const centre = (width: number, bottom: number) =>
    bottom > h - GUIDE_H ? Math.max(w / 2, GUIDE_W + 16 + width / 2) : w / 2;
  const trayRow = trayW + GAP + BACK;
  const slots: Box[] = [];
  const sx = centre(trayRow, trayY + TILE / 2) - trayRow / 2 + TILE / 2;
  for (let i = 0; i < TRAY_SLOTS; i++) slots.push(box(sx + i * (TILE + 8), trayY, TILE, TILE));
  const back = box(sx + trayW - TILE / 2 + GAP + BACK / 2, trayY, BACK, BACK);
  const mid = centre(rowW, rackY0 + (rows - 1) * (TILE + GAP) + TILE / 2);
  const tiles: Box[] = [];
  for (let i = 0; i < rackSize; i++) {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, rackSize - row * perRow);
    const col = i - row * perRow;
    tiles.push(box(mid + (col - (inRow - 1) / 2) * (TILE + GAP), rackY0 + row * (TILE + GAP), TILE, TILE));
  }
  if (cardW < 200) return null;
  for (const t of [...cards, ...slots, back, ...tiles]) {
    const [l, r, t0, b] = [t.x - t.w / 2, t.x + t.w / 2, t.y - t.h / 2, t.y + t.h / 2];
    if (l < 0 || r > w || t0 < 0 || b > h) return null;
    if (l < HOME_W && t0 < HOME_H) return null;
    if (l < GUIDE_W && b > h - GUIDE_H) return null;
  }
  return { upright, cards, friend, slots, back, tiles };
}

/** A sticker's look from its seed: which ingredient sits on the plate. */
export const stickerFood = (seed: number): Ingredient =>
  INGREDIENTS[Math.abs(Math.floor(seed)) % INGREDIENTS.length];
