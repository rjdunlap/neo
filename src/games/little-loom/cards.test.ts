import { describe, expect, it } from 'vitest';
import {
  CARD_TARGETS,
  CardRound,
  ORDER_TARGETS,
  OrderRound,
  acceptedOrders,
  cardFor,
  completion,
  countCardSets,
  fits,
  prefill,
  rackSize,
  weaveOrder,
} from './cards';
import { COLS, DARK, LIGHT, ROWS, drawdown, rejection, type Lift } from './logic';

const passesAll = (cards: readonly Lift[]) => cards.every((c, r) => rejection(cards.slice(0, r), c) === null);
const weaves = (t: (typeof CARD_TARGETS)[number], cards: readonly Lift[]) =>
  cards.length === ROWS && cards.every((c, r) => fits(t, r, c));
/** Whether cell (r, c) is forced: warp and weft differ, so the target's color decides the hole. */
const forced = (t: (typeof CARD_TARGETS)[number], r: number, c: number) => t.warp[c] !== t.weft[r];

describe('level 6 lift-card targets', () => {
  it('re-derive the definition: 42,336, 29,529 and 458,325 card sets, 24 forced and 24 free cells each', () => {
    expect(CARD_TARGETS.map(countCardSets)).toEqual([42336, 29529, 458325]);
    for (const t of CARD_TARGETS) {
      let n = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (forced(t, r, c)) n++;
      expect(n, t.id).toBe(24);
      // Free cells show the shared color whichever way the hole goes.
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) if (!forced(t, r, c)) expect(t.rows[r][c]).toBe(t.warp[c]);
    }
    // 6a and 6b share a warp: only the weft order turns a diamond into an hourglass.
    expect(CARD_TARGETS[0].warp).toEqual(CARD_TARGETS[1].warp);
  });

  it('Picture Bytes overlap: a mask of either color does not weave it, and free cells all down or all up break the rule', () => {
    for (const t of CARD_TARGETS) {
      for (const color of [DARK, LIGHT]) {
        const mask = t.rows.map((row) => row.map((c) => c === color));
        expect(weaves(t, mask), `${t.id} mask`).toBe(false);
      }
      for (const up of [false, true]) {
        const cards = t.rows.map((row, r) =>
          row.map((cell, c) => (forced(t, r, c) ? cell === t.warp[c] : up)),
        );
        expect(weaves(t, cards)).toBe(true);
        expect(passesAll(cards), `${t.id} free ${up ? 'up' : 'down'}`).toBe(false);
      }
    }
  });

  it('6c: the rule alone lifts row 3 thread 0 and row 4 thread 3 in every card set', () => {
    const t = CARD_TARGETS[2];
    expect(forced(t, 3, 0)).toBe(false);
    expect(forced(t, 4, 3)).toBe(false);
    // Pin each cell down: no card set survives.
    for (const [r, c] of [
      [3, 0],
      [4, 3],
    ]) {
      const pinned = { ...t, rows: t.rows } as typeof t;
      let found = false;
      const walk = (h: boolean[][]) => {
        if (found) return;
        if (h.length === ROWS) return void (found = true);
        const rr = h.length;
        for (let n = 0; n < 64; n++) {
          const card = Array.from({ length: COLS }, (_, i) => !!((n >> i) & 1));
          if (rr === r && card[c]) continue;
          if (fits(pinned, rr, card) && rejection(h.slice(-3), card) === null) walk([...h, card]);
        }
      };
      walk([]);
      expect(found, `row ${r} thread ${c}`).toBe(false);
    }
  });

  it('the prefill (inverse of the card before) always passes the rule after any valid row', () => {
    expect(prefill()).toEqual([true, false, true, false, true, false]);
    for (const t of CARD_TARGETS) {
      const sol = completion(t, [])!;
      for (let r = 1; r < ROWS; r++) expect(rejection(sol.slice(0, r), prefill(sol[r - 1]))).toBeNull();
    }
    // Every first row and every valid pair of rows.
    for (let a = 0; a < 64; a++) {
      const A = Array.from({ length: COLS }, (_, i) => !!((a >> i) & 1));
      if (rejection([], A)) continue;
      expect(rejection([A], prefill(A))).toBeNull();
      for (let b = 0; b < 64; b++) {
        const B = Array.from({ length: COLS }, (_, i) => !!((b >> i) & 1));
        if (rejection([A], B)) continue;
        expect(rejection([A, B], prefill(B))).toBeNull();
      }
    }
  });

  it('the bot plan from an empty loom weaves each target and passes the rule', () => {
    for (const t of CARD_TARGETS) {
      const sol = completion(t, [])!;
      expect(weaves(t, sol)).toBe(true);
      expect(passesAll(sol)).toBe(true);
    }
  });
});

const weaveAll = (r: CardRound, cards: readonly Lift[]) => {
  for (const card of cards) {
    card.forEach((v, c) => {
      if (r.card[c] !== v) r.toggle(c);
    });
    expect(r.weave()).toBe('throw');
    expect(r.settle()).toBe('woven');
  }
};

describe('level 6 round', () => {
  it('weaves freely, finishes only at a matching Check, and keeps 48 cells', () => {
    const r = new CardRound(0);
    expect(r.card).toEqual(prefill());
    weaveAll(r, completion(r.target, [])!);
    expect(r.full).toBe(true);
    expect(r.check()).toBe('same');
    expect(r.finished).toBe(true);
    expect(r.misses + r.hints).toBe(0);
    expect(r.creation()?.cells).toEqual(r.target.rows.flat());
  });

  it('a slip is free and keeps the card; a woven row is never judged until Check', () => {
    const r = new CardRound(1);
    r.card.forEach((_, c) => r.card[c] && r.toggle(c));
    expect(r.weave()).toBe('slip');
    expect(r.settle()).toBe('slip');
    expect(r.rows).toBe(0);
    expect(r.misses).toBe(0);
    // A wrong first row weaves without a miss.
    r.toggle(0);
    r.toggle(2);
    expect(r.weave()).toBe('throw');
    expect(r.settle()).toBe('woven');
    expect(fits(r.target, 0, r.lifts[0])).toBe(false);
    expect(r.misses).toBe(0);
    expect(r.check()).toBe('ignored');
  });

  it('a fresh card is the inverse of the row before; Undo puts the card back and weaving again offers it', () => {
    const r = new CardRound(0);
    r.toggle(1);
    const first = [...r.card];
    r.weave();
    r.settle();
    expect(r.card).toEqual(prefill(first));
    r.toggle(0);
    const second = [...r.card];
    r.weave();
    r.settle();
    expect(r.undo()).toBe(true);
    expect(r.card).toEqual(second);
    expect(r.undo()).toBe(true);
    expect(r.card).toEqual(first);
    expect(r.misses + r.hints).toBe(0);
  });

  it('Check accounting: one miss per wrong Check, the differing cells show, and two wrong Checks bring one hint per row', () => {
    const r = new CardRound(0);
    const sol = completion(r.target, [])!;
    // Row 2 wrong on one forced hole (the first flip the rule allows), the rows after it finished by the rule.
    const hole = [0, 1, 2, 3, 4, 5].find((c) => {
      if (!forced(r.target, 2, c)) return false;
      const flip = sol[2].map((v, i) => (i === c ? !v : v));
      return !rejection(sol.slice(0, 2), flip) && completion(r.target, [...sol.slice(0, 2), flip]);
    })!;
    expect(hole).toBeDefined();
    const flip = sol[2].map((v, i) => (i === hole ? !v : v));
    const bad = [...sol.slice(0, 2), flip, ...completion(r.target, [...sol.slice(0, 2), flip])!];
    expect(passesAll(bad)).toBe(true);
    weaveAll(r, bad);
    expect(r.check()).toBe('differs');
    expect(r.misses).toBe(1);
    expect(r.diff?.filter(Boolean).length).toBe(1);
    expect(r.hints).toBe(0);
    // Pressing Check again on the same cloth is ignored; undoing and re-weaving the kept card lets it compare again.
    expect(r.check()).toBe('ignored');
    expect(r.misses).toBe(1);
    r.undo();
    r.weave();
    r.settle();
    expect(r.check()).toBe('differs');
    expect(r.misses).toBe(2);
    // Help: Undo pulses back to row 2, then its hole glows, counted once.
    expect(r.glow).toBe('undo');
    expect(r.hints).toBe(0);
    while (r.rows > 3) r.undo();
    expect(r.glow).toBe('undo');
    r.undo();
    expect(r.glow).toEqual([hole]);
    expect(r.hints).toBe(1);
    expect(r.help()).toBe(false);
    r.undo();
    r.weave();
    r.settle();
    expect(r.hints).toBe(1);
    r.toggle(hole);
    expect(r.glow).toBeNull();
    r.weave();
    r.settle();
    expect(r.helped).toBe(false);
    expect(r.hints).toBe(1);
  });

  it('Show a hint before any Check glows the holes to change at the slot, once per row index', () => {
    const r = new CardRound(2);
    const want = completion(r.target, [], r.card)![0];
    expect(r.help()).toBe(r.card.some((v, c) => v !== want[c]));
    const hints = r.hints;
    expect(r.help()).toBe(false);
    expect(r.hints).toBe(hints);
  });

  it('help asked while the slot is right counts once the holes glow after a change', () => {
    const r = new CardRound(0);
    const want = completion(r.target, [], r.card)![0];
    want.forEach((v, c) => v !== r.card[c] && r.toggle(c));
    expect(r.help()).toBe(false);
    expect(r.glow).toBeNull();
    // Change a forced hole: it now glows, and that is the row's one hint.
    const forcedHole = [0, 1, 2, 3, 4, 5].find((c) => forced(r.target, 0, c))!;
    r.toggle(forcedHole);
    expect(Array.isArray(r.glow) && r.glow.includes(forcedHole)).toBe(true);
    expect(r.hints).toBe(1);
    r.toggle(forcedHole);
    r.toggle(forcedHole);
    expect(r.hints).toBe(1);
  });
});

describe('level 7 orders', () => {
  it('plain weave row 0 is 101010: warp LLDDLL with a light weft gives LLDLLL', () => {
    expect(drawdown([LIGHT, LIGHT, DARK, DARK, LIGHT, LIGHT], LIGHT, cardFor('plain', 0))).toEqual([
      LIGHT,
      LIGHT,
      DARK,
      LIGHT,
      LIGHT,
      LIGHT,
    ]);
  });

  it('every target has exactly one accepted order, as the definition states', () => {
    const want = [
      ['LDLDLD', 'DLDL'],
      ['LDLDLD', 'LDLD'],
      ['LLDDLL', 'LLDD'],
      ['DLLDLL', 'LDD'],
    ];
    const s = (xs: readonly number[]) => xs.map((c) => (c === LIGHT ? 'L' : 'D')).join('');
    ORDER_TARGETS.forEach((t, i) => {
      const all = acceptedOrders(t);
      expect(all, t.id).toHaveLength(1);
      expect([s(all[0].warp), s(all[0].weft)]).toEqual(want[i]);
      expect(all[0].weft).toHaveLength(rackSize(t.card));
    });
  });

  it('Pattern Train overlap: no accepted order is both a row of the target and a column of it', () => {
    for (const t of ORDER_TARGETS) {
      const { warp, weft } = acceptedOrders(t)[0];
      const isRow = t.rows.some((row) => row.every((c, i) => c === warp[i]));
      const column = (c: number) => t.rows.map((row) => row[c]);
      const isColumn = Array.from({ length: COLS }, (_, c) => column(c)).some((col) =>
        col.every((v, r) => v === weft[r % weft.length]),
      );
      expect(isRow && isColumn, t.id).toBe(false);
    }
  });

  it('the fixed cards pass the holding rule', () => {
    for (const kind of ['plain', 'twill'] as const) {
      const cards = Array.from({ length: ROWS }, (_, r) => cardFor(kind, r));
      expect(passesAll(cards)).toBe(true);
    }
  });
});

describe('level 7 round', () => {
  it('tiles start light, weaving is free, a tile change clears the cloth, and the accepted order finishes', () => {
    const r = new OrderRound(2);
    expect([...r.warp, ...r.weft].every((c) => c === LIGHT)).toBe(true);
    expect(r.check()).toBe('ignored');
    expect(r.weave()).toBe(true);
    expect(r.check()).toBe('differs');
    expect(r.misses).toBe(1);
    r.toggle({ set: 'warp', i: 0 });
    expect(r.woven).toBe(false);
    expect(r.diff).toBeNull();
    r.toggle({ set: 'warp', i: 0 });
    r.answer.warp.forEach((c, i) => c !== r.warp[i] && r.toggle({ set: 'warp', i }));
    r.answer.weft.forEach((c, i) => c !== r.weft[i] && r.toggle({ set: 'weft', i }));
    expect(r.cloth()).toEqual(weaveOrder(r.kind, r.answer.warp, r.answer.weft));
    r.weave();
    expect(r.check()).toBe('same');
    expect(r.creation()?.cells).toEqual(r.target.rows.flat());
    expect(r.misses).toBe(1);
    expect(r.hints).toBe(0);
  });

  it('two wrong Checks glow the first wrong tile; a hint counts once per tile', () => {
    const r = new OrderRound(0);
    r.weave();
    r.check();
    expect(r.glow).toBeNull();
    expect(r.check()).toBe('ignored');
    r.toggle({ set: 'weft', i: 1 });
    r.toggle({ set: 'weft', i: 1 });
    r.weave();
    r.check();
    expect(r.misses).toBe(2);
    expect(r.glow).toEqual({ set: 'warp', i: 1 });
    expect(r.hints).toBe(1);
    expect(r.help()).toBe(false);
    r.toggle({ set: 'warp', i: 1 });
    expect(r.glow).toBeNull();
    r.toggle({ set: 'warp', i: 1 });
    expect(r.help()).toBe(false);
    expect(r.hints).toBe(1);
    r.toggle({ set: 'warp', i: 1 });
    expect(r.help()).toBe(true);
    expect(r.glow).toEqual({ set: 'warp', i: 3 });
    expect(r.hints).toBe(2);
  });
});
