import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Pack & Unpack: a delivery cart with one crate visits a row of stops. She stamps an action card on each stop (PACK, then
 * the word parts UN and RE make UNPACK and REPACK), each card previews what it will do, and Go sends the cart along. PACK
 * puts a stop's goods in the crate; UNPACK takes everything out, a friend takes what it wants and the rest lies loose on
 * the cart; REPACK puts the loose things back, which matters before the bumpy bridge. The eighth word and arcade playtest
 * prototype (docs/IDEAS.md#word-and-arcade-hybrids).
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 } };

/** The goods the cart carries. Each has a picture (art.ts). */
export const GOODS = ['APPLES', 'BUN', 'CARROTS', 'FISH'] as const;
export type Goods = (typeof GOODS)[number];

/** The friends who wait at a stop (drawn with src/art/critter.ts). */
export type Friend = 'bear' | 'dog' | 'bunny' | 'cat';

export type Stop =
  /** A place with goods to pick up: the orchard, the bakery, the market. */
  | { kind: 'give'; place: 'orchard' | 'bakery' | 'garden' | 'pond' | 'market'; goods: readonly Goods[] }
  /** A friend who wants goods. */
  | { kind: 'want'; friend: Friend; goods: readonly Goods[] }
  /** A bumpy bridge: anything loose on the cart falls off as it crosses. */
  | { kind: 'bridge' };

/** The action stamps: the word PACK and the two word parts. */
export const STAMPS = ['PACK', 'UN', 'RE'] as const;
export type Stamp = (typeof STAMPS)[number];
/** The cards a stop can hold. */
export type Card = 'PACK' | 'UNPACK' | 'REPACK';

interface Board {
  stops: readonly Stop[];
}

/**
 * Two boards a level, so a replay is a fresh road. What each level asks is checked in logic.test.ts: level 1 is two stops
 * and the stamps PACK and UN; level 2 is three or four stops, still PACK and UN, where where each card goes decides who
 * gets what; level 3 adds RE and the bumpy bridge, so goods unpacked for one friend must be repacked for the next.
 */
export const LEVEL_BOARDS: Record<number, { name: string; stamps: readonly Stamp[]; boards: Board[] }> = {
  1: {
    name: 'Pack, then unpack',
    stamps: ['PACK', 'UN'],
    boards: [
      {
        stops: [
          { kind: 'give', place: 'orchard', goods: ['APPLES'] },
          { kind: 'want', friend: 'bear', goods: ['APPLES'] },
        ],
      },
      {
        stops: [
          { kind: 'give', place: 'bakery', goods: ['BUN'] },
          { kind: 'want', friend: 'dog', goods: ['BUN'] },
        ],
      },
    ],
  },
  2: {
    name: 'Pick up and drop off',
    stamps: ['PACK', 'UN'],
    boards: [
      {
        stops: [
          { kind: 'give', place: 'orchard', goods: ['APPLES'] },
          { kind: 'give', place: 'bakery', goods: ['BUN'] },
          { kind: 'want', friend: 'bear', goods: ['APPLES', 'BUN'] },
        ],
      },
      {
        stops: [
          { kind: 'give', place: 'garden', goods: ['CARROTS'] },
          { kind: 'want', friend: 'bunny', goods: ['CARROTS'] },
          { kind: 'give', place: 'pond', goods: ['FISH'] },
          { kind: 'want', friend: 'cat', goods: ['FISH'] },
        ],
      },
    ],
  },
  3: {
    name: 'Pack it again',
    stamps: ['PACK', 'UN', 'RE'],
    boards: [
      {
        stops: [
          { kind: 'give', place: 'market', goods: ['BUN', 'APPLES'] },
          { kind: 'want', friend: 'bear', goods: ['BUN'] },
          { kind: 'bridge' },
          { kind: 'want', friend: 'dog', goods: ['APPLES'] },
        ],
      },
      {
        stops: [
          { kind: 'give', place: 'market', goods: ['FISH', 'CARROTS'] },
          { kind: 'want', friend: 'cat', goods: ['FISH'] },
          { kind: 'bridge' },
          { kind: 'want', friend: 'bunny', goods: ['CARROTS'] },
        ],
      },
    ],
  },
};

export const MAX_STOPS = Math.max(
  ...Object.values(LEVEL_BOARDS).flatMap((l) => l.boards.map((b) => b.stops.length)),
);

export const describeLevel = (level: number) => LEVEL_BOARDS[level]?.name ?? LEVEL_BOARDS[1].name;

export interface Plan {
  level: number;
  stops: readonly Stop[];
  stamps: readonly Stamp[];
}

/** A seeded round: one of the level's boards. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = LEVEL_BOARDS[level] ? level : 1;
  const { boards, stamps } = LEVEL_BOARDS[lv];
  const b = boards[Math.min(boards.length - 1, Math.floor(rng() * boards.length))];
  return { level: lv, stops: b.stops, stamps };
}

// ---- a trip ----

/** What happened at one stop of a trip, in order; the cart's load after it. */
export type StepResult =
  | { kind: 'packed'; goods: Goods[] }
  | { kind: 'repacked'; goods: Goods[] }
  /** Everything came out; the friend took `taken` and `loose` lies on the cart. */
  | { kind: 'unpacked'; taken: Goods[]; loose: Goods[] }
  /** The card had nothing to act on: PACK with no goods here, UNPACK with an empty crate, REPACK with nothing loose. */
  | { kind: 'idle'; card: Card }
  /** No card on this stop yet. */
  | { kind: 'empty' }
  /** Loose things fell off on the bridge. */
  | { kind: 'spilled'; goods: Goods[] }
  /** A friend was left without some goods it wanted. */
  | { kind: 'unmet'; friend: Friend; goods: Goods[] }
  /** Crossed the bridge with nothing loose. */
  | { kind: 'crossed' };

export interface Load {
  crate: Goods[];
  loose: Goods[];
}

export interface Step {
  stop: number;
  card: Card | null;
  result: StepResult;
  load: Load;
}

const STOPPING = new Set<StepResult['kind']>(['idle', 'empty', 'spilled', 'unmet']);
/** Whether a step ends the trip early (the cart comes back and the plan stays to revise). */
export const stops = (r: StepResult) => STOPPING.has(r.kind);

/**
 * Plays a plan through stop by stop until the trip ends or something goes wrong. A friend takes only what an UNPACK at its
 * stop brings out; everything else that came out lies loose. Pure, so the cart, the hint and the tests share it.
 */
export function runTrip(stopsOf: readonly Stop[], cards: readonly (Card | null)[]): Step[] {
  const crate: Goods[] = [];
  let loose: Goods[] = [];
  const steps: Step[] = [];
  const push = (stop: number, card: Card | null, result: StepResult) =>
    steps.push({ stop, card, result, load: { crate: [...crate], loose: [...loose] } });
  for (let i = 0; i < stopsOf.length; i++) {
    const s = stopsOf[i];
    const card = cards[i] ?? null;
    let got: Goods[] = [];
    if (!card) {
      // A bridge needs no card when nothing is loose; any other stop waits for one.
      if (s.kind !== 'bridge') {
        push(i, null, { kind: 'empty' });
        return steps;
      }
    } else if (card === 'PACK') {
      if (s.kind !== 'give') {
        push(i, card, { kind: 'idle', card });
        return steps;
      }
      crate.push(...s.goods);
      push(i, card, { kind: 'packed', goods: [...s.goods] });
    } else if (card === 'REPACK') {
      if (!loose.length) {
        push(i, card, { kind: 'idle', card });
        return steps;
      }
      const back = loose;
      crate.push(...back);
      loose = [];
      push(i, card, { kind: 'repacked', goods: back });
    } else {
      if (!crate.length) {
        push(i, card, { kind: 'idle', card });
        return steps;
      }
      const out = crate.splice(0);
      const wants = s.kind === 'want' ? s.goods : [];
      got = out.filter((g) => wants.includes(g));
      loose.push(...out.filter((g) => !wants.includes(g)));
      push(i, card, { kind: 'unpacked', taken: got, loose: [...loose] });
    }
    if (s.kind === 'bridge') {
      if (loose.length) {
        const fell = loose;
        loose = [];
        push(i, card, { kind: 'spilled', goods: fell });
        return steps;
      }
      if (!card) push(i, null, { kind: 'crossed' });
    }
    if (s.kind === 'want') {
      const missing = s.goods.filter((g) => !got.includes(g));
      if (missing.length) {
        push(i, card, { kind: 'unmet', friend: s.friend, goods: missing });
        return steps;
      }
    }
  }
  return steps;
}

/** Whether a plan delivers everything. */
export const delivers = (stopsOf: readonly Stop[], cards: readonly (Card | null)[]) => {
  const steps = runTrip(stopsOf, cards);
  return steps.length > 0 && !steps.some((s) => stops(s.result));
};

/**
 * The card each stop needs, worked out stop by stop the way a careful driver would: pick up at a give stop, unpack for a
 * friend, repack before the bridge when something is loose. Null for a stop that needs no card.
 */
export function solve(stopsOf: readonly Stop[]): (Card | null)[] {
  const out: (Card | null)[] = [];
  let loose = 0;
  for (const s of stopsOf) {
    if (s.kind === 'give') out.push('PACK');
    else if (s.kind === 'want') {
      out.push('UNPACK');
      loose = 1;
    } else {
      out.push(loose ? 'REPACK' : null);
      loose = 0;
    }
  }
  return out;
}

/** What stamping a card does: PACK sets the card; UN and RE need a card there and make UNPACK or REPACK. */
export function stampOn(card: Card | null, stamp: Stamp): Card | null {
  if (stamp === 'PACK') return 'PACK';
  if (!card) return null;
  return stamp === 'UN' ? 'UNPACK' : 'REPACK';
}

// ---- the round ----

/** What a tap does next, for Show a hint and the ghost finger. */
export type Move = { stamp: Stamp } | { slot: number } | { go: true };

export type StampOutcome = { kind: 'none' } | { kind: 'pick'; stamp: Stamp } | { kind: 'drop' };

export type SlotOutcome =
  | { kind: 'none' }
  /** No stamp is picked: the card says its word (and a tap again with no stamp takes it off). */
  | { kind: 'say'; card: Card | null }
  /** A word part on an empty stop: put PACK there first (free). */
  | { kind: 'needs-pack'; stamp: Stamp }
  | { kind: 'stamped'; card: Card; was: Card | null }
  | { kind: 'off'; was: Card };

export type GoOutcome =
  | { kind: 'none' }
  /** The whole trip: `delivered` when every friend got its goods; `miss` when it ended at a stop holding a card. */
  | { kind: 'trip'; steps: Step[]; delivered: boolean; miss: boolean; glow: boolean };

/** The round's state, free of Pixi. */
export class PackRound implements Tally {
  /** The card on each stop. */
  cards: (Card | null)[];
  /** The stamp in hand, or null. */
  stamp: Stamp | null = null;
  /** The stop whose card was last tapped with no stamp, so a second tap takes it off. */
  private said = -1;
  trips = 0;
  misses = 0;
  hints = 0;
  done = false;
  /** A hint is showing (after a due miss or Show a hint) until the next change. */
  glowing = false;

  constructor(readonly plan: Plan) {
    this.cards = plan.stops.map(() => null);
  }

  get answer() {
    return solve(this.plan.stops);
  }

  /** Tap a stamp: it is picked (or put down when it was already in hand). */
  tapStamp(s: Stamp): StampOutcome {
    if (this.done || !this.plan.stamps.includes(s)) return { kind: 'none' };
    this.said = -1;
    if (this.stamp === s) {
      this.stamp = null;
      return { kind: 'drop' };
    }
    this.stamp = s;
    return { kind: 'pick', stamp: s };
  }

  /** Tap a stop's card slot: the stamp in hand stamps it; with none, it says its card, and a second tap takes it off. */
  tapSlot(i: number): SlotOutcome {
    if (this.done || i < 0 || i >= this.cards.length) return { kind: 'none' };
    const was = this.cards[i];
    if (!this.stamp) {
      if (was && this.said === i) {
        // UNPACK and REPACK lose their word part first, then PACK comes off.
        this.cards[i] = was === 'PACK' ? null : 'PACK';
        this.said = this.cards[i] ? i : -1;
        this.glowing = false;
        return { kind: 'off', was };
      }
      this.said = i;
      return { kind: 'say', card: was };
    }
    this.said = -1;
    const card = stampOn(was, this.stamp);
    if (!card) return { kind: 'needs-pack', stamp: this.stamp };
    this.cards[i] = card;
    this.glowing = false;
    return { kind: 'stamped', card, was };
  }

  /**
   * Go: the cart runs the plan. A trip that ends at a stop holding a card is one miss (every second one lights the next
   * step); a trip that ends at a stop with no card yet is free.
   */
  go(): GoOutcome {
    if (this.done) return { kind: 'none' };
    this.said = -1;
    this.trips++;
    const steps = runTrip(this.plan.stops, this.cards);
    const last = steps.at(-1);
    const delivered = !!last && !steps.some((s) => stops(s.result));
    const miss = !delivered && !!last && last.result.kind !== 'empty' && !!this.cards[last.stop];
    let glow = false;
    if (delivered) this.done = true;
    else if (miss) {
      glow = missEvery(this);
      if (glow) {
        hinted(this);
        this.glowing = true;
      }
    }
    return { kind: 'trip', steps, delivered, miss, glow };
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
   * The next helpful touch: the first stop whose card is not the one it needs gets it (PACK first, then the word part),
   * a card on a stop that needs none comes off, then Go.
   */
  nextMove(): Move | null {
    if (this.done) return null;
    const want = this.answer;
    const i = want.findIndex((c, k) => c !== this.cards[k]);
    if (i < 0) return { go: true };
    const need = want[i];
    const have = this.cards[i];
    if (!need) {
      // Take the card off: no stamp in hand, then tap until it is gone.
      if (this.stamp) return { stamp: this.stamp };
      return { slot: i };
    }
    const stamp: Stamp = need === 'PACK' || !have ? 'PACK' : need === 'UNPACK' ? 'UN' : 'RE';
    return this.stamp === stamp ? { slot: i } : { stamp };
  }

  /** A card a scripted play can place for one miss: PACK on the first stop that is not a give stop. */
  wrongSlot(): number | null {
    const i = this.plan.stops.findIndex((s) => s.kind !== 'give');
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
const GAP = 14;
const STAMP_W = 150;
const GO_W = 170;

export interface PackLayout {
  upright: boolean;
  /** Each stop's picture (the place, the friend or the bridge). */
  places: Box[];
  /** Each stop's card slot, under its picture. */
  slots: Box[];
  /** The road's height, under the pictures, and where the cart waits before the first stop. */
  roadY: number;
  cartStart: number;
  cartSize: number;
  stamps: Box[];
  go: Box;
}

/**
 * Lays the road out from the view, top to bottom: the stops' pictures with the road under them, a card slot under each
 * stop, then the stamps and Go. The rows start right of Home when they would reach up beside it, and the bottom row moves
 * right of the guide when it would reach its corner. Null when a target would not fit.
 */
export function packLayout(
  view: { w: number; h: number },
  stopCount: number,
  stampCount: number,
): PackLayout | null {
  const { w, h } = view;
  const upright = h > w;
  // Upright the stops grow into the phone's height, so the friends and the cart are big enough to watch.
  const PLACE_H = upright ? Math.max(190, Math.min(380, h * 0.24)) : 190;
  const SLOT_H = upright ? 136 : 116;
  const BTN_H = upright ? 128 : 112;
  const content = PLACE_H + GAP + SLOT_H + 2 * GAP + BTN_H;
  // Upright there is room below Home; sideways the rows sit beside it.
  const top = upright
    ? Math.max(HOME_H + 20, Math.min((h - content) / 2, h - GUIDE_H - content - 20))
    : (h - content) / 2;
  if (top < 16) return null;
  const left = top < HOME_H ? HOME_W + 16 : 16;
  const rowW = w - left - 16;
  const colW = Math.min(240, (rowW - (stopCount - 1) * GAP) / stopCount);
  const span = stopCount * colW + (stopCount - 1) * GAP;
  const x0 = left + (rowW - span) / 2 + colW / 2;
  const placeY = top + PLACE_H / 2;
  const slotY = top + PLACE_H + GAP + SLOT_H / 2;
  const places: Box[] = [];
  const slots: Box[] = [];
  for (let i = 0; i < stopCount; i++) {
    const x = x0 + i * (colW + GAP);
    places.push(box(x, placeY, colW, PLACE_H));
    slots.push(box(x, slotY, colW, SLOT_H));
  }
  const btnY = slotY + SLOT_H / 2 + 2 * GAP + BTN_H / 2;
  const btnW = stampCount * (STAMP_W + GAP) + GO_W;
  const bottom = btnY + BTN_H / 2;
  const mid = bottom > h - GUIDE_H ? Math.max(w / 2, GUIDE_W + 16 + btnW / 2) : w / 2;
  const bx = mid - btnW / 2;
  const stamps: Box[] = [];
  for (let i = 0; i < stampCount; i++)
    stamps.push(box(bx + i * (STAMP_W + GAP) + STAMP_W / 2, btnY, STAMP_W, BTN_H));
  const go = box(bx + stampCount * (STAMP_W + GAP) + GO_W / 2, btnY, GO_W, BTN_H);
  if (colW < 140) return null;
  const cartSize = Math.min(upright ? 170 : 130, colW * 0.75);
  for (const t of [...places, ...slots, ...stamps, go]) {
    const [l, r, t0, b] = [t.x - t.w / 2, t.x + t.w / 2, t.y - t.h / 2, t.y + t.h / 2];
    if (l < 0 || r > w || t0 < 0 || b > h) return null;
    if (l < HOME_W && t0 < HOME_H) return null;
    if (l < GUIDE_W && b > h - GUIDE_H) return null;
  }
  return {
    upright,
    places,
    slots,
    roadY: top + PLACE_H - 30,
    cartStart: Math.max(cartSize / 2 + 8, places[0].x - colW / 2 - 10),
    cartSize,
    stamps,
    go,
  };
}

/** A sticker's look from its seed: which goods sit in the crate. */
export const stickerGoods = (seed: number): Goods => GOODS[Math.abs(Math.floor(seed)) % GOODS.length];
