import { describe, expect, it } from 'vitest';
import {
  INGREDIENTS,
  KitchenRound,
  LEVELS,
  LEVEL_BOARDS,
  SAME_LETTERS,
  canServe,
  describeLevel,
  fitsIn,
  planRound,
  type Ingredient,
  type Plan,
} from './logic';

const plans = (level: number): Plan[] =>
  LEVEL_BOARDS[level].boards.flatMap((_, b) =>
    [0.2, 0.8].map((flip) => {
      const rolls = [(b + 0.5) / LEVEL_BOARDS[level].boards.length, flip];
      return planRound(level, () => rolls.shift()!);
    }),
  );
const levels = [1, 2, 3];

/** Plays a round by its own next moves (what Show a hint and the ghost finger touch), returning the round. */
function playOut(r: KitchenRound, limit = 80) {
  for (let k = 0; k < limit && !r.done; k++) {
    const m = r.nextMove();
    if (!m) throw new Error('no next move');
    if ('order' in m) r.tapOrder(m.order);
    else if ('tile' in m) r.tapTile(m.tile);
    else if ('tray' in m) r.tapTray(m.tray);
    else r.back();
  }
  return r;
}

describe('Word Kitchen levels', () => {
  it('school plays 1–3, each described', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 3 });
    for (const lv of levels) expect(describeLevel(lv)).toBe(LEVEL_BOARDS[lv].name);
  });

  it('every ingredient and every same-letters word is real and the right letters', () => {
    for (const w of INGREDIENTS) expect(w).toMatch(/^[A-Z]{3,5}$/);
    for (const [w, others] of Object.entries(SAME_LETTERS))
      for (const o of others!) {
        expect(o).not.toBe(w);
        expect([...o].sort().join('')).toBe([...w].sort().join(''));
      }
  });

  it.each(levels)('level %i: two boards, both orders either way round', (lv) => {
    const ps = plans(lv);
    expect(new Set(ps.map((p) => p.rack.join(''))).size).toBe(2);
    expect(new Set(ps.map((p) => p.orders[0].join()))).toHaveProperty('size', 4);
  });

  it.each(levels)(
    'level %i: the rack is phone-sized and no order needs two words of the same letters',
    (lv) => {
      for (const { orders, rack } of LEVEL_BOARDS[lv].boards) {
        expect(rack.length).toBeGreaterThanOrEqual(8);
        expect(rack.length).toBeLessThanOrEqual(10);
        for (const [a, b] of orders) expect([...a].sort().join('')).not.toBe([...b].sort().join(''));
      }
    },
  );

  it('level 1: the rack serves either order', () => {
    for (const { orders, rack } of LEVEL_BOARDS[1].boards)
      for (const o of orders) expect(canServe(o, rack)).toBe(true);
  });

  it.each([2, 3])(
    'level %i: the rack serves one order; the other fails on its second ingredient, not its first',
    (lv) => {
      for (const { orders, rack } of LEVEL_BOARDS[lv].boards) {
        expect(orders.map((o) => canServe(o, rack))).toEqual([true, false]);
        // Each ingredient of the order that cannot be served is spellable alone, so choosing it looks fine at first.
        for (const w of orders[1]) expect(fitsIn(w, rack)).toBe(true);
      }
    },
  );

  it('level 3: every board has ingredients whose letters make another word', () => {
    for (const { orders } of LEVEL_BOARDS[3].boards) {
      const withWords = orders.flat().filter((w) => SAME_LETTERS[w]);
      expect(withWords.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('every rack has a letter that is a miss for each order', () => {
    for (const lv of levels)
      for (const p of plans(lv))
        for (const o of [0, 1]) {
          const r = new KitchenRound(p);
          r.tapOrder(o);
          expect(r.wrongTile(), `${lv} ${p.rack.join('')} ${o}`).not.toBeNull();
        }
  });
});

describe('Word Kitchen rules', () => {
  const lime = () => {
    const p = planRound(1, () => 0.9);
    // Board 2: LIME + ICE or PIE + ICE.
    expect(p.rack.join('')).toBe('PICELIME');
    const r = new KitchenRound(p);
    const o = p.orders.findIndex((x) => x.includes('LIME'));
    return { r, o };
  };
  const tap = (r: KitchenRound, word: string) => {
    for (const l of word) {
      const i = r.rack.findIndex((x, j) => x === l && !r.used(j));
      expect(i, l).toBeGreaterThanOrEqual(0);
      const out = r.tapTile(i);
      expect(out.kind, `${l} in ${word}`).toBe('letter');
    }
  };

  it('a letter before any order is chosen is free', () => {
    const { r } = lime();
    expect(r.tapTile(0)).toEqual({ kind: 'choose-first' });
    expect(r.misses).toBe(0);
  });

  it('spelling an ingredient makes it; the last one serves the order', () => {
    const { r, o } = lime();
    r.tapOrder(o);
    tap(r, 'LIM');
    const i = r.rack.findIndex((x, j) => x === 'E' && !r.used(j));
    const out = r.tapTile(i);
    expect(out).toMatchObject({
      kind: 'letter',
      result: { kind: 'made', word: 'LIME', served: false, stuck: null },
    });
    expect(r.tray).toEqual([]);
    tap(r, 'IC');
    const e = r.rack.findIndex((x, j) => x === 'E' && !r.used(j));
    expect(r.tapTile(e)).toMatchObject({ result: { kind: 'made', word: 'ICE', served: true } });
    expect(r.done).toBe(true);
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it('MILE is a find, not a miss; one swap in the tray makes LIME', () => {
    const { r, o } = lime();
    r.tapOrder(o);
    tap(r, 'MIL');
    const e = r.rack.findIndex((x, j) => x === 'E' && !r.used(j));
    expect(r.tapTile(e)).toMatchObject({ result: { kind: 'found', found: 'MILE', word: 'LIME' } });
    expect(r.found.has('MILE')).toBe(true);
    // A further letter is free while the tray holds a whole word's letters.
    expect(r.tapTile(r.rack.indexOf('P'))).toEqual({ kind: 'full', word: 'LIME' });
    expect(r.tapTray(0)).toEqual({ kind: 'lift', pos: 0 });
    expect(r.tapTray(2)).toMatchObject({ kind: 'swap', result: { kind: 'made', word: 'LIME' } });
    expect(r.misses).toBe(0);
  });

  it('letters out of order that are no word are a jumble, also free', () => {
    const { r, o } = lime();
    r.tapOrder(o);
    tap(r, 'EMI');
    const l = r.rack.indexOf('L');
    expect(r.tapTile(l)).toMatchObject({ result: { kind: 'jumble', word: 'LIME' } });
    expect(r.misses).toBe(0);
  });

  it('a letter no ingredient still needs is a miss, and every second one glows', () => {
    const { r, o } = lime();
    r.tapOrder(o);
    const p = r.rack.indexOf('P');
    expect(r.tapTile(p)).toEqual({ kind: 'wrong', letter: 'P', glow: false });
    expect(r.tapTile(p)).toEqual({ kind: 'wrong', letter: 'P', glow: true });
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    expect(r.tray).toEqual([]);
  });

  it('the back arrow takes a letter, then an ingredient apart, then the choice', () => {
    const { r, o } = lime();
    r.tapOrder(o);
    tap(r, 'LIME');
    tap(r, 'I');
    expect(r.back()).toEqual({ kind: 'letter' });
    expect(r.back()).toEqual({ kind: 'unmade', word: 'LIME' });
    expect(r.made).toEqual([]);
    expect(r.rack.every((_, i) => !r.used(i))).toBe(true);
    expect(r.back()).toEqual({ kind: 'unchoose' });
    expect(r.back()).toEqual({ kind: 'nothing' });
    expect(r.misses).toBe(0);
  });

  it('the order that cannot be served gets stuck after its first ingredient; switching orders is free', () => {
    const p = planRound(2, () => 0.2);
    const r = new KitchenRound(p);
    const bad = r.servable.indexOf(false);
    r.tapOrder(bad);
    const first = p.orders[bad][0];
    tap(r, first.slice(0, -1));
    const last = first.at(-1)!;
    const out = r.tapTile(r.rack.findIndex((x, j) => x === last && !r.used(j)));
    expect(out).toMatchObject({ kind: 'letter', result: { kind: 'made', served: false } });
    const stuck = (out as { result: { stuck: { letter: string; word: Ingredient } | null } }).result.stuck;
    expect(stuck).not.toBeNull();
    expect(stuck!.word).toBe(p.orders[bad][1]);
    expect(r.nextMove()).toEqual({ order: 1 - bad });
    expect(r.tapOrder(1 - bad)).toEqual({ kind: 'choose', order: 1 - bad, cleared: true });
    expect(r.made).toEqual([]);
    expect(r.misses).toBe(0);
  });

  it.each(levels)('level %i: the next moves serve an order from the start, with no miss', (lv) => {
    for (const p of plans(lv)) {
      const r = playOut(new KitchenRound(p));
      expect(r.done).toBe(true);
      expect(r.misses).toBe(0);
      expect(canServe(r.order!, p.rack)).toBe(true);
    }
  });

  it.each(levels)('level %i: the next moves still lead home from a wrong start and a jumbled tray', (lv) => {
    for (const p of plans(lv))
      for (const o of [0, 1]) {
        const r = new KitchenRound(p);
        r.tapOrder(o);
        // Put a whole ingredient's letters in reversed, a jumble the hint must swap back.
        const w = r.needed[0];
        for (const l of [...w].reverse()) {
          const i = r.rack.findIndex((x, j) => x === l && !r.used(j));
          r.tapTile(i);
        }
        playOut(r);
        expect(r.done, `${p.rack.join('')} order ${o}`).toBe(true);
      }
  });

  it('Show a hint counts one and lights a move', () => {
    const { r } = lime();
    expect(r.takeHint()).toMatchObject({ order: expect.any(Number) });
    expect([r.hints, r.glowing]).toEqual([1, true]);
  });
});
