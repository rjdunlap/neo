import { describe, expect, it } from 'vitest';
import {
  INGREDIENTS,
  KitchenRound,
  LEVELS,
  LEVEL_BOARDS,
  SAME_LETTERS,
  canServe,
  describeLevel,
  fillOpen,
  fitsIn,
  planRound,
  slotOptions,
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
  it('school plays 1–3 and grown-ups 4, each described', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 3 });
    expect(LEVELS.grownup).toEqual({ min: 4, max: 4 });
    expect(describeLevel(4)).toBe('Two orders, one rack');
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

describe('Word Kitchen level 4, two orders from one rack', () => {
  const ps = plans(4);
  const choices = (p: Plan) =>
    [0, 1].flatMap((a) =>
      [0, 1].map((b) => [p.orders[0][0], slotOptions(p, 0, 1)[a], p.orders[1][0], slotOptions(p, 1, 1)[b]]),
    );
  const spell = (r: KitchenRound, word: string) => {
    let last;
    for (const l of word) last = r.tapTile(r.rack.findIndex((x, j) => x === l && !r.used(j)));
    return last;
  };

  it('two boards, both orders either way round, each with a swap for its second food', () => {
    expect(new Set(ps.map((p) => p.rack.join(''))).size).toBe(2);
    for (const p of ps) {
      expect(p.swaps).not.toBeNull();
      expect(p.rack.length).toBeLessThanOrEqual(14);
      const foods = [...p.orders.flat(), ...p.swaps!];
      expect(new Set(foods).size, 'six different foods').toBe(6);
    }
  });

  it('exactly one choice of swaps fits the rack, and it uses every letter', () => {
    for (const p of ps) {
      const fit = choices(p).filter((c) => fitsIn(c.join(''), p.rack));
      expect(fit.length, p.rack.join('')).toBe(1);
      expect(fit[0].join('').length).toBe(p.rack.length);
      // The first-listed foods are not that choice, so the plan shows.
      expect(fit[0]).not.toEqual([p.orders[0][0], p.orders[0][1], p.orders[1][0], p.orders[1][1]]);
    }
  });

  it('every food alone, and either order alone either way, fits the rack: the clash shows only across both', () => {
    for (const p of ps)
      for (const o of [0, 1])
        for (const w of slotOptions(p, o, 1)) expect(fitsIn(p.orders[o][0] + w, p.rack)).toBe(true);
  });

  it('a food that strands the other order is made, then named stuck, and costs no miss', () => {
    for (const p of ps) {
      const r = new KitchenRound(p);
      const fit = fillOpen(
        p,
        [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ],
        p.rack,
      )!;
      // Make the first order's second food the one the plan does not use.
      const o = 0;
      const trap = slotOptions(p, o, 1).find((w) => w !== fit[1])!;
      r.tapOrder(o);
      const out = spell(r, trap);
      expect(out).toMatchObject({ kind: 'letter', result: { kind: 'made', word: trap, served: false } });
      const stuck = (out as { result: { stuck: { letter: string; word: Ingredient } | null } }).result.stuck;
      expect(stuck, `${trap} on ${p.rack.join('')}`).not.toBeNull();
      expect(r.misses).toBe(0);
      expect(r.nextMove()).toEqual({ back: true });
      expect(r.back()).toEqual({ kind: 'unmade', word: trap });
      playOut(r);
      expect(r.done).toBe(true);
      expect([r.misses, r.hints]).toEqual([0, 0]);
    }
  });

  it('switching orders keeps both orders’ foods; a plated order hands the counter to the other', () => {
    const p = ps[0];
    const r = new KitchenRound(p);
    const plan = fillOpen(
      p,
      [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      p.rack,
    )!;
    r.tapOrder(0);
    spell(r, plan[0]);
    expect(r.tapOrder(1)).toEqual({ kind: 'choose', order: 1, cleared: false });
    spell(r, plan[2]);
    expect(r.made.map((m) => m.word)).toEqual([plan[0], plan[2]]);
    r.tapOrder(0);
    const out = spell(r, plan[1]);
    expect(out).toMatchObject({ result: { kind: 'made', plated: true, served: false, stuck: null } });
    expect(r.chosen).toBe(1);
    expect(r.tapOrder(0)).toEqual({ kind: 'again', order: 0 });
    expect(spell(r, plan[3])).toMatchObject({ result: { kind: 'made', served: true } });
    expect(r.done).toBe(true);
  });

  it('a letter neither open food of the chosen order needs is a miss', () => {
    // On each board, at least one order has a rack letter none of its foods (or swaps) use.
    const p = ps[0];
    const r = new KitchenRound(p);
    const o = [0, 1].find((k) => {
      const t = new KitchenRound(p);
      t.tapOrder(k);
      return t.wrongTile() !== null;
    })!;
    r.tapOrder(o);
    const i = r.wrongTile();
    expect(i).not.toBeNull();
    expect(r.tapTile(i!)).toMatchObject({ kind: 'wrong' });
    expect(r.misses).toBe(1);
  });

  it('the next moves serve both orders from the start, and from a jumbled tray, with no miss', () => {
    for (const p of ps) {
      const r = playOut(new KitchenRound(p));
      expect(r.done).toBe(true);
      expect([r.plated(0), r.plated(1)]).toEqual([true, true]);
      expect(r.misses).toBe(0);
      for (const o of [0, 1]) {
        const j = new KitchenRound(p);
        j.tapOrder(o);
        for (const l of [...p.orders[o][0]].reverse())
          j.tapTile(j.rack.findIndex((x, k) => x === l && !j.used(k)));
        playOut(j);
        expect(j.done, `${p.rack.join('')} order ${o}`).toBe(true);
        expect(j.misses).toBe(0);
      }
    }
  });
});
