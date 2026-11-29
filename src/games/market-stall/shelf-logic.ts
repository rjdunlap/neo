import { fewest } from './logic';

/**
 * Market Stall G2, *The shelf you cannot pay* (level 18, grown-ups; docs/definitions/market-stall-g2-shelf.md): only
 * 3-shell and 5-shell coins, and a shelf of prices 1 to 15 in three trays of five. Each tag is judged "Can pay exactly"
 * or "Can't pay exactly"; the stallkeeper shows a payment, or a row for every number of fives that proves the gap.
 * The rules here are pure so the tests can check them against direct enumeration.
 */
export const SHELF_COINS = [3, 5] as const;

/** The fifteen prices, in three trays of five: 1–5, 6–10, 11–15. */
export const TRAYS: readonly (readonly number[])[] = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15],
];

/** Whether some whole number of threes and fives adds up to the price exactly. */
export const canPay = (price: number) => price > 0 && fewest(price, [...SHELF_COINS]).length > 0;

/** One exact payment to lay on the counter, largest coins first (the fewest coins); empty when there is none. */
export const payExample = (price: number): number[] =>
  price > 0 ? [...fewest(price, [...SHELF_COINS])].sort((a, b) => b - a) : [];

/** The running totals as the coins of a payment land: [5, 5, 3] counts 5, 10, 13. */
export function runningTotals(coins: readonly number[]): number[] {
  let t = 0;
  return coins.map((c) => (t += c));
}

/**
 * One row of the proof that a price cannot be paid: start with `fives` five-shell coins (none: an empty mat at 0), add
 * threes while the next one stays at or under the price, and show the next total, past the price, in outline.
 */
export interface GapRow {
  fives: number;
  /** The coins on the row, fives first. */
  coins: number[];
  /** Where the row stands before any coin (0 on the empty mat) and after each coin. */
  totals: number[];
  /** The total one more three would make, past the tag. */
  overshoot: number;
}

/** A row for every feasible number of fives (5 × fives no more than the price). */
export function gapRows(price: number): GapRow[] {
  const rows: GapRow[] = [];
  for (let fives = 0; fives * 5 <= price; fives++) {
    const coins = Array<number>(fives).fill(5);
    let total = fives * 5;
    while (total + 3 <= price) {
      coins.push(3);
      total += 3;
    }
    rows.push({ fives, coins, totals: [0, ...runningTotals(coins)], overshoot: total + 3 });
  }
  return rows;
}

/**
 * For a price wrongly called payable: the closest reachable positive total, the lower one on a tie (4 shows 3, 7 shows 6).
 */
export function nearestPayable(price: number): number {
  for (let d = 1; ; d++) {
    if (price - d > 0 && canPay(price - d)) return price - d;
    if (canPay(price + d)) return price + d;
  }
}

/**
 * What a wrong judgement shows: for a payable price wrongly rejected, its exact coins; for an unpayable price wrongly
 * accepted, the nearest reachable total's coins.
 */
export function nearbyAttempt(price: number): { total: number; coins: number[] } {
  const total = canPay(price) ? price : nearestPayable(price);
  return { total, coins: payExample(total) };
}

/** The prices no threes and fives can make, among 1–15: exactly 1, 2, 4 and 7. */
export const GAPS = TRAYS.flat().filter((p) => !canPay(p));

export type Judgement = 'can' | 'cannot';

export const rightJudgement = (price: number): Judgement => (canPay(price) ? 'can' : 'cannot');

/**
 * The state of one shelf round: which tags are checked, which tag is chosen, and the misses and help per price, which
 * follow the price when she switches tags. The round's score counts one miss per wrong judgement and one hint per tag on
 * its first full reveal.
 */
export class ShelfState {
  tray = 0;
  selected: number;
  readonly checked = new Set<number>();
  readonly missesOn = new Map<number, number>();
  readonly revealed = new Set<number>();
  misses = 0;
  hints = 0;

  constructor() {
    this.selected = TRAYS[0][0];
  }

  get prices() {
    return TRAYS[this.tray];
  }

  /** The first unanswered tag on this tray, or null when the tray is complete. */
  firstOpen(): number | null {
    return this.prices.find((p) => !this.checked.has(p)) ?? null;
  }

  get trayDone() {
    return this.firstOpen() === null;
  }

  get lastTray() {
    return this.tray === TRAYS.length - 1;
  }

  /** Tapping a tag is always free: it chooses that price (a checked one replays its evidence). */
  choose(price: number) {
    if (this.prices.includes(price)) this.selected = price;
  }

  /** Whether the answer buttons take a tap: a tag is chosen and it is still unanswered. */
  get canAnswer() {
    return !this.checked.has(this.selected);
  }

  /**
   * Judge the chosen tag. Right stamps it; wrong counts one miss and, at the second miss on the same price, reveals the
   * full evidence (the first reveal per price counts one hint).
   */
  answer(j: Judgement): 'right' | 'wrong' | 'reveal' | 'ignored' {
    if (!this.canAnswer) return 'ignored';
    const p = this.selected;
    if (j === rightJudgement(p)) {
      this.checked.add(p);
      return 'right';
    }
    this.misses++;
    const m = (this.missesOn.get(p) ?? 0) + 1;
    this.missesOn.set(p, m);
    if (m >= 2) {
      this.reveal();
      return 'reveal';
    }
    return 'wrong';
  }

  /** Show me (or a second miss): the full evidence for the chosen tag; only the first reveal per price is a hint. */
  reveal(): boolean {
    const p = this.selected;
    if (this.checked.has(p) || this.revealed.has(p)) return false;
    this.revealed.add(p);
    this.hints++;
    return true;
  }

  /** Next shelf: only once every tag on the tray is checked. Chooses the new tray's first tag. */
  nextTray(): boolean {
    if (!this.trayDone || this.lastTray) return false;
    this.tray++;
    this.selected = this.prices[0];
    return true;
  }

  get allDone() {
    return this.lastTray && this.trayDone;
  }
}

/** Layout, in view units: five tags, the evidence panel, the answer row and the Next shelf / Finish button. */
export const SHELF_TAG = 104;
export const SHELF_TAG_STEP = 122;
export const ANSWER = { w: 200, h: 104 };
export const SHOW_ME = 104;
export const EVIDENCE = { w: 592, h: 300 };

export interface ShelfLayout {
  tags: { x: number; y: number }[];
  evidence: { x: number; y: number };
  can: { x: number; y: number };
  cannot: { x: number; y: number };
  show: { x: number; y: number };
  next: { x: number; y: number };
  /** The awning's band across the top, with the stallkeeper and the two coins. */
  awning: { x: number; y: number; w: number };
  coins: { x: number; y: number }[];
  keeper: { x: number; y: number };
}

/**
 * Upright (768 wide): awning, tags, evidence, answers, then Next shelf, top to bottom, centered on the spare height.
 * Sideways: tags along the top, evidence on the left and the controls in a column on the right.
 */
export function shelfLayout(v: { w: number; h: number; upright?: true }): ShelfLayout {
  const cx = v.w / 2;
  const row = (y: number, x = cx) => [-2, -1, 0, 1, 2].map((i) => ({ x: x + i * SHELF_TAG_STEP, y }));
  if (v.upright || v.h > v.w) {
    const top = Math.max(0, Math.min(300, (v.h - 1024) / 2));
    return {
      awning: { x: cx, y: top + 220, w: 640 },
      coins: [
        { x: cx + 60, y: top + 275 },
        { x: cx + 160, y: top + 275 },
      ],
      keeper: { x: cx + 260, y: top + 300 },
      tags: row(top + 400),
      evidence: { x: cx, y: top + 620 },
      can: { x: cx - 112, y: top + 830 },
      cannot: { x: cx + 112, y: top + 830 },
      show: { x: cx - 160, y: top + 950 },
      next: { x: cx + 112, y: top + 950 },
    };
  }
  const left = Math.max(120, cx - 400);
  const evX = left + EVIDENCE.w / 2;
  const colX = Math.min(v.w - 120, evX + EVIDENCE.w / 2 + 150);
  const top = Math.max(0, Math.min(100, (v.h - 768) / 2));
  return {
    awning: { x: cx, y: top + 48, w: Math.min(v.w - 40, 900) },
    coins: [
      { x: colX - 50, y: top + 160 },
      { x: colX + 50, y: top + 160 },
    ],
    keeper: { x: colX + 50, y: top + 70 },
    tags: row(top + 160, evX),
    evidence: { x: evX, y: top + 420 },
    can: { x: colX, y: top + 300 },
    cannot: { x: colX, y: top + 420 },
    show: { x: colX - 48, y: top + 540 },
    next: { x: colX, y: top + 670 },
  };
}

/** The running count said as a payment lands: "5, 10, 13". */
export const countWords = (coins: readonly number[]) => runningTotals(coins).join(', ');

/** A payment said coin by coin: "5 plus 5 plus 3". */
export const coinWords = (coins: readonly number[]) => coins.join(' plus ');

/**
 * Why a price cannot be paid, one sentence per row of the proof and one for the fives that do not fit. At 7: "Threes
 * reach 6, then jump to 9. With one five, the next coin takes us to 8. Two fives already make 10."
 */
export function gapWords(price: number): string {
  const said: string[] = [];
  for (const row of gapRows(price)) {
    const reached = row.totals[row.totals.length - 1];
    if (row.fives === 0)
      said.push(
        reached === 0
          ? `Even one three makes 3, more than ${price}.`
          : `Threes reach ${reached}, then jump to ${row.overshoot}.`,
      );
    else
      said.push(
        `With ${row.fives === 1 ? 'one five' : `${row.fives} fives`}, the next coin takes us to ${row.overshoot}.`,
      );
  }
  const tooMany = Math.floor(price / 5) + 1;
  said.push(
    tooMany === 1
      ? `A five is already more than ${price}.`
      : `${tooMany === 2 ? 'Two fives' : `${tooMany} fives`} already make ${tooMany * 5}.`,
  );
  return said.join(' ');
}
