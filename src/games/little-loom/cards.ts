import type { ClothCreation } from '../../content/creations';
import {
  COLS,
  DARK,
  LIGHT,
  PEDALS,
  PEDALS5,
  ROWS,
  drawdown,
  rejection,
  type Lift,
  type Rejection,
} from './logic';

/**
 * Little Loom levels 6–7 (VA6, docs/definitions/little-loom.md#little-loom-67). Level 6 *Lift cards*: she punches one
 * card per row on a striped warp with a row-changing weft, weaves freely, and only a pressed Check can miss. Level 7
 * *Same cards, new yarns*: the cards are fixed (plain weave or twill) and she chooses the light and dark order of the
 * warp and the weft rack instead. Pure rules only; the scene is `plans.ts`.
 */
const ids = (s: string) => [...s].map((c) => (c === 'L' ? LIGHT : DARK));
const grid = (s: string) => s.split(' ').map(ids);

export interface CardTarget {
  readonly id: string;
  readonly warp: readonly number[];
  /** Weft yarn per row. */
  readonly weft: readonly number[];
  readonly rows: readonly (readonly number[])[];
}
export const CARD_TARGETS: readonly CardTarget[] = [
  {
    id: '6a',
    warp: ids('LLDDLL'),
    weft: ids('LLDDDDLL'),
    rows: grid('LLDDLL LLDDLL LDDDDL DLDDLD DLDDLD LDDDDL LLDDLL LLDDLL'),
  },
  {
    id: '6b',
    warp: ids('LLDDLL'),
    weft: ids('DDLLLLDD'),
    rows: grid('DDDDDD LDDDDL LLDDLL LLLDLL LLDLLL LLDDLL LDDDDL DDDDDD'),
  },
  {
    id: '6c',
    warp: ids('LLLDDD'),
    weft: ids('LLLLDDDD'),
    rows: grid('LLLDLL LLLLDL LLLLLD LLLLDL DLDDDD DDLDDD DLDDDD LDDDDD'),
  },
];

/** A fresh card's holes: the inverse of the card before, so the loom starts as plain weave. Row 0 is `101010`. */
export const prefill = (prev?: Lift): boolean[] => (prev ? prev.map((v) => !v) : [...PEDALS[0]]);
const key = (h: readonly Lift[]) => h.map((r) => r.map(Number).join('')).join('|');
const ALL_CARDS: readonly boolean[][] = Array.from({ length: 64 }, (_, n) =>
  Array.from({ length: COLS }, (_, c) => !!((n >> (COLS - 1 - c)) & 1)),
);
/** Whether a card weaves the target's row `r`. */
export const fits = (t: CardTarget, r: number, card: Lift) =>
  drawdown(t.warp, t.weft[r], card).every((c, i) => c === t.rows[r][i]);
/** The 64 cards that weave row `r`; a forced cell (warp and weft differ) fixes its hole, a free one does not. */
const candidates = (t: CardTarget, r: number) => ALL_CARDS.filter((card) => fits(t, r, card));

/**
 * The holding rule over a valid history only needs the last three rows: a repeat looks one back and a float is four in
 * a column. Counting and completion pass `rejection` that window, so they use the same code path as the loom.
 */
const passes = (h: readonly Lift[], card: Lift) => rejection(h.slice(-3), card) === null;

/** How many complete card sets weave the target and pass the holding rule at every row. */
export function countCardSets(t: CardTarget): number {
  const memo = new Map<string, number>();
  const rows = Array.from({ length: ROWS }, (_, r) => candidates(t, r));
  const walk = (r: number, h: readonly Lift[]): number => {
    if (r === ROWS) return 1;
    const k = `${r}:${key(h)}`;
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let n = 0;
    for (const card of rows[r]) if (passes(h, card)) n += walk(r + 1, [...h.slice(-2), card]);
    memo.set(k, n);
    return n;
  };
  return walk(0, []);
}

const distance = (a: Lift, b: Lift) => a.reduce((n, v, i) => n + (v === b[i] ? 0 : 1), 0);
/**
 * Cards for the rows after `history` that weave the rest of the target under the holding rule, or null when that history
 * cannot be finished. The first card is the one closest to `prefer` (her current card), each later card the one closest
 * to its prefill, so following it changes as few holes as possible.
 */
export function completion(t: CardTarget, history: readonly Lift[], prefer?: Lift): boolean[][] | null {
  const dead = new Set<string>();
  const rows = Array.from({ length: ROWS }, (_, r) => candidates(t, r));
  const walk = (r: number, h: readonly Lift[], want: Lift): boolean[][] | null => {
    if (r === ROWS) return [];
    const k = `${r}:${key(h.slice(-3))}`;
    if (dead.has(k)) return null;
    const order = [...rows[r]].sort((a, b) => distance(a, want) - distance(b, want));
    for (const card of order) {
      if (!passes(h, card)) continue;
      const rest = walk(r + 1, [...h.slice(-2), card], prefill(card));
      if (rest) return [card, ...rest];
    }
    dead.add(k);
    return null;
  };
  const r = history.length;
  return walk(r, history.slice(-3), prefer ?? prefill(history.at(-1)));
}

/** Level 6: one round. Rows are woven freely; a slip is free; only Check counts a miss. */
export class CardRound {
  readonly level = 6;
  readonly target: CardTarget;
  readonly lifts: boolean[][] = [];
  /** The card each row index keeps, so Undo puts a row's card back and weaving again offers it. */
  readonly cards: (boolean[] | undefined)[] = Array<boolean[] | undefined>(ROWS).fill(undefined);
  misses = 0;
  hints = 0;
  wrongChecks = 0;
  /** Help is showing: Undo pulses back to the row to fix, then that row's holes to change glow. */
  helped = false;
  finished = false;
  destroyed = false;
  /** After a wrong Check: which of the 48 cells differ from the target, until the cloth changes. */
  diff: boolean[] | null = null;
  pending: { card: boolean[]; error: Rejection | null } | null = null;
  private readonly hinted = new Set<number>();
  constructor(targetIndex = 0) {
    this.target = CARD_TARGETS[Math.abs(Math.floor(targetIndex)) % CARD_TARGETS.length];
  }
  get warp() {
    return this.target.warp;
  }
  get rows() {
    return this.lifts.length;
  }
  get full() {
    return this.rows === ROWS;
  }
  get busy() {
    return !!this.pending;
  }
  /** The card in the slot now (the next row's), prefilled when the row has none yet. */
  get card(): boolean[] {
    if (this.full) return [];
    return (this.cards[this.rows] ??= prefill(this.lifts.at(-1)));
  }
  /** Earliest woven row that differs from the target, or -1. */
  get firstDiff() {
    return this.lifts.findIndex((card, r) => !fits(this.target, r, card));
  }
  /** What fixing needs now: 'undo' (a woven row differs, or the woven rows cannot be finished), holes to change, or null. */
  fix(): 'undo' | number[] | null {
    if (this.firstDiff >= 0) return 'undo';
    if (this.full) return null;
    const next = completion(this.target, this.lifts, this.card);
    if (!next) return 'undo';
    const holes = next[0].flatMap((v, c) => (v === this.card[c] ? [] : [c]));
    return holes.length ? holes : null;
  }
  /** What help glows while it shows. */
  get glow(): 'undo' | number[] | null {
    return this.helped && !this.busy && !this.finished ? this.fix() : null;
  }
  toggle(c: number) {
    if (
      this.busy ||
      this.full ||
      this.finished ||
      this.destroyed ||
      !Number.isInteger(c) ||
      c < 0 ||
      c >= COLS
    )
      return false;
    this.card[c] = !this.card[c];
    this.count();
    return true;
  }
  /** Sends the shuttle with the slot's card. A refused card slips back, free. */
  weave(): 'ignored' | 'slip' | 'throw' {
    if (this.busy || this.full || this.finished || this.destroyed) return 'ignored';
    const card = [...this.card];
    this.pending = { card, error: rejection(this.lifts, card) };
    return this.pending.error ? 'slip' : 'throw';
  }
  settle(): 'slip' | 'woven' | null {
    const p = this.pending;
    if (!p || this.destroyed) return null;
    this.pending = null;
    if (p.error) return 'slip';
    const r = this.rows;
    this.cards[r] = [...p.card];
    this.lifts.push([...p.card]);
    this.diff = null;
    if (this.helped && fits(this.target, r, p.card) && this.fix() !== 'undo') this.helped = false;
    this.count();
    return 'woven';
  }
  /** Unweaves the last row and puts its card back in the slot. Free at any depth. */
  undo() {
    if (this.busy || this.finished || this.destroyed || !this.rows) return false;
    this.lifts.pop();
    this.diff = null;
    this.count();
    return true;
  }
  /** Compares the whole cloth: a match finishes, a difference is one miss and shows the differing cells. */
  /** Ignored until the cloth changes after a wrong Check, so pressing it again never counts twice. */
  check(): 'ignored' | 'same' | 'differs' {
    if (!this.full || this.busy || this.finished || this.destroyed || this.diff) return 'ignored';
    const cells = this.cells();
    const want = this.target.rows.flat();
    this.diff = cells.map((c, i) => c !== want[i]);
    if (!this.diff.some(Boolean)) {
      this.diff = null;
      this.finished = true;
      this.helped = false;
      return 'same';
    }
    this.misses++;
    this.wrongChecks++;
    if (this.wrongChecks >= 2) this.help();
    return 'differs';
  }
  /** Shows help (after two wrong Checks, or Show a hint). True when a new row's holes glow, which counts one hint. */
  help() {
    if (this.finished || this.destroyed) return false;
    this.helped = true;
    return this.count();
  }
  /** A hint counts once per row index, when that row's holes first glow. */
  private count() {
    const g = this.glow;
    if (!Array.isArray(g) || this.hinted.has(this.rows)) return false;
    this.hinted.add(this.rows);
    this.hints++;
    return true;
  }
  cells(): number[] {
    return this.lifts.flatMap((card, r) => drawdown(this.warp, this.target.weft[r], card));
  }
  creation(): ClothCreation | null {
    return this.finished
      ? { kind: 'picture', medium: 'cloth', version: 1, cols: COLS, rows: ROWS, cells: this.cells() }
      : null;
  }
  destroy() {
    this.destroyed = true;
    this.pending = null;
  }
}

export type CardKind = 'plain' | 'twill';
export interface OrderTarget {
  readonly id: string;
  readonly card: CardKind;
  readonly rows: readonly (readonly number[])[];
}
const repeat = (s: string) =>
  grid(Array.from({ length: ROWS }, (_, r) => s.split(' ')[r % s.split(' ').length]).join(' '));
export const ORDER_TARGETS: readonly OrderTarget[] = [
  { id: '7a', card: 'plain', rows: repeat('LDLDLD') },
  { id: '7b', card: 'plain', rows: repeat('LLLLLL DDDDDD') },
  { id: '7c', card: 'plain', rows: repeat('LLDLLL LLLDLL LDDDLD DLDDDL') },
  { id: '7d', card: 'twill', rows: repeat('DLLDLL DLDDLD DDLDDL') },
];
/** The fixed card of row `r`: plain weave alternates level 3's two pedals, twill repeats level 5's three. */
export const cardFor = (kind: CardKind, r: number): Lift =>
  kind === 'plain' ? PEDALS[r % 2] : PEDALS5[r % 3];
/** Weft rack length: four at plain weave (so two-and-two orders exist), three at twill (one per card). */
export const rackSize = (kind: CardKind) => (kind === 'plain' ? 4 : 3);
/** The eight rows a warp order and weft rack weave on a fixed card. */
export const weaveOrder = (kind: CardKind, warp: readonly number[], weft: readonly number[]) =>
  Array.from({ length: ROWS }, (_, r) => drawdown(warp, weft[r % weft.length], cardFor(kind, r)));
const sameRows = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) =>
  a.every((row, r) => row.every((c, i) => c === b[r][i]));
const orders = (n: number) =>
  Array.from({ length: 1 << n }, (_, m) =>
    Array.from({ length: n }, (_, i) => ((m >> (n - 1 - i)) & 1 ? DARK : LIGHT)),
  );
/** Every warp and weft order that weaves the target (the definition finds exactly one for each). */
export function acceptedOrders(t: OrderTarget) {
  const out: { warp: number[]; weft: number[] }[] = [];
  for (const warp of orders(COLS))
    for (const weft of orders(rackSize(t.card)))
      if (sameRows(weaveOrder(t.card, warp, weft), t.rows)) out.push({ warp, weft });
  return out;
}

export type Tile = { set: 'warp' | 'weft'; i: number };
/** Level 7: one round. Tiles, weaving and replay are free; only Check counts a miss. */
export class OrderRound {
  readonly level = 7;
  readonly target: OrderTarget;
  readonly answer: { warp: number[]; weft: number[] };
  readonly warp: number[] = Array<number>(COLS).fill(LIGHT);
  readonly weft: number[];
  woven = false;
  misses = 0;
  hints = 0;
  wrongChecks = 0;
  finished = false;
  destroyed = false;
  diff: boolean[] | null = null;
  /** The tile help points at, until it matches the accepted order. */
  hintTile: Tile | null = null;
  private readonly hinted = new Set<string>();
  constructor(targetIndex = 0) {
    this.target = ORDER_TARGETS[Math.abs(Math.floor(targetIndex)) % ORDER_TARGETS.length];
    this.answer = acceptedOrders(this.target)[0];
    this.weft = Array<number>(rackSize(this.target.card)).fill(LIGHT);
  }
  get kind() {
    return this.target.card;
  }
  tile(t: Tile) {
    return t.set === 'warp' ? this.warp[t.i] : this.weft[t.i];
  }
  /** The first tile, warp left to right then weft top to bottom, that differs from the accepted order. */
  firstWrong(): Tile | null {
    const w = this.warp.findIndex((c, i) => c !== this.answer.warp[i]);
    if (w >= 0) return { set: 'warp', i: w };
    const f = this.weft.findIndex((c, i) => c !== this.answer.weft[i]);
    return f >= 0 ? { set: 'weft', i: f } : null;
  }
  get glow(): Tile | null {
    const t = this.hintTile;
    return t && !this.finished && this.tile(t) !== this.answer[t.set][t.i] ? t : null;
  }
  /** Flips a tile light or dark. A woven cloth goes back to bare warp, free. */
  toggle(t: Tile) {
    const list = t.set === 'warp' ? this.warp : this.weft;
    if (this.finished || this.destroyed || !Number.isInteger(t.i) || t.i < 0 || t.i >= list.length)
      return false;
    list[t.i] = list[t.i] === LIGHT ? DARK : LIGHT;
    this.woven = false;
    this.diff = null;
    return true;
  }
  /** The cloth the current order weaves (all eight rows; the scene reveals them row by row). */
  cloth() {
    return weaveOrder(this.kind, this.warp, this.weft);
  }
  weave() {
    if (this.woven || this.finished || this.destroyed) return false;
    this.woven = true;
    return true;
  }
  /** Ignored until a tile changes and the cloth is woven again after a wrong Check. */
  check(): 'ignored' | 'same' | 'differs' {
    if (!this.woven || this.finished || this.destroyed || this.diff) return 'ignored';
    const want = this.target.rows.flat();
    this.diff = this.cloth()
      .flat()
      .map((c, i) => c !== want[i]);
    if (!this.diff.some(Boolean)) {
      this.diff = null;
      this.finished = true;
      return 'same';
    }
    this.misses++;
    this.wrongChecks++;
    if (this.wrongChecks >= 2) this.help();
    return 'differs';
  }
  /** One wrong tile glows; a hint counts once per tile. True when it counted. */
  help() {
    if (this.finished || this.destroyed) return false;
    const t = this.firstWrong();
    this.hintTile = t;
    if (!t) return false;
    const k = `${t.set}${t.i}`;
    if (this.hinted.has(k)) return false;
    this.hinted.add(k);
    this.hints++;
    return true;
  }
  creation(): ClothCreation | null {
    return this.finished
      ? { kind: 'picture', medium: 'cloth', version: 1, cols: COLS, rows: ROWS, cells: this.cloth().flat() }
      : null;
  }
  destroy() {
    this.destroyed = true;
  }
}
