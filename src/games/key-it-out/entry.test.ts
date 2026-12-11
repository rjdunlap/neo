import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  NAMES,
  PLANS,
  chain,
  countAnswers,
  describeLevel,
  draw,
  entryOf,
  exampleBoard,
  faultWorking,
  fitSets,
  hint,
  hintWorking,
  isQ,
  keeps,
  makeBoard,
  planFor,
  why,
  type Board,
} from './logic';

const SEEDS = 150;
const n = (name: string) => NAMES.indexOf(name as (typeof NAMES)[number]);
const orders = (xs: number[]): number[][] =>
  xs.length <= 1
    ? [xs]
    : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));

/** Draw as makeBoard does, counting the draws until one is kept. */
const drawsToKeep = (seed: number) => {
  const rng = new Rng(7000 + seed);
  for (let d = 1; d <= 200; d++) {
    const b = draw(6, rng);
    if (keeps(b)) return { b, d };
  }
  return null;
};

describe('level 6, Read the entry (school)', () => {
  it('has a plan that is level 5 with the entry flag, and a description', () => {
    expect(PLANS.filter((p) => p.school).map((p) => p.level)).toEqual([5, 6]);
    const { entry, name, ...rest } = planFor(6);
    const { name: _n, ...five } = planFor(5);
    expect(entry).toBe(true);
    expect(name).toBe('Read the entry');
    expect(rest).toEqual({ ...five, level: 6 });
    expect(planFor(5).entry).toBeUndefined();
    expect(describeLevel(6)).toContain('entry');
  });

  it('finds a kept board within 200 draws that has one answer and is solved by the chain', () => {
    for (let s = 0; s < SEEDS; s++) {
      const found = drawsToKeep(s);
      expect(found, `seed ${s}`).not.toBeNull();
      const b = found!.b;
      expect(b.level).toBe(6);
      expect(countAnswers(b)).toBe(1);
      const steps = chain(b);
      expect(steps).toHaveLength(4);
      for (const st of steps) expect(b.sketches[st.sketch].name).toBe(st.name);
      fitSets(b).forEach((set, i) => expect(set).toEqual([b.sketches[i].name]));
      expect(makeBoard(6, new Rng(7000 + s))).toEqual(b);
    }
  });

  it('makes the entry the last question, ending in two names, asking a new part, with a shared lead', () => {
    for (let s = 0; s < SEEDS; s++) {
      const b = drawsToKeep(s)!.b;
      const e = entryOf(b)!;
      expect(e).not.toBeNull();
      expect(e.q).toBe(b.key.length - 1);
      const q = b.key[e.q];
      expect(isQ(q.yes) || isQ(q.no)).toBe(false);
      expect(e.part).toBe(q.part);
      expect(e.value).toBe(q.value);
      expect(e.one).toBe((q.yes as { name: number }).name);
      expect(e.other).toBe((q.no as { name: number }).name);
      expect(e.one).not.toBe(e.other);
      // Its part is not asked on its path.
      expect(e.path.length).toBeGreaterThanOrEqual(1);
      for (const k of e.path) expect(b.key[k].part).not.toBe(e.part);
      // Its path is the path of both names, less the entry itself.
      for (const name of [e.one, e.other])
        expect(
          b.paths
            .get(name)!
            .slice(0, -1)
            .map((x) => x.q),
        ).toEqual([...e.path]);
      // The lead is shared by both names and is not the entry's part.
      expect(e.lead).not.toBeNull();
      expect(e.lead!.part).not.toBe(e.part);
      const look = (name: number) => b.guide.find((c) => c.name === name)!.look;
      expect(look(e.one)[e.lead!.part]).toBe(e.lead!.value);
      expect(look(e.other)[e.lead!.part]).toBe(e.lead!.value);
      // The first shared part other than the entry's.
      const first = [0, 1, 2, 3].find((p) => p !== e.part && look(e.one)[p] === look(e.other)[p]);
      expect(e.lead!.part).toBe(first);
      // The entry's own value tells the two names apart.
      expect(look(e.one)[e.part]).toBe(e.value);
      expect(look(e.other)[e.part]).not.toBe(e.value);
    }
  });

  it('has no entry on levels 1–5', () => {
    for (const level of [1, 2, 3, 4, 5]) expect(entryOf(makeBoard(level, new Rng(5)))).toBeNull();
  });

  it('leaves levels 1–5 alone and draws level 6 as level 5 does, apart from its level', () => {
    for (let s = 0; s < SEEDS; s++) {
      const five = draw(5, new Rng(s));
      const six = draw(6, new Rng(s));
      expect(six.level).toBe(6);
      expect(five.level).toBe(5);
      expect({ ...six, level: 5 }).toEqual(five);
      // Level 5's filter is untouched: it keeps what it kept, so its boards need no entry.
      expect(keeps(five)).toBe(true);
      // And level 6 keeps a subset.
      if (keeps(six)) expect(keeps(five)).toBe(true);
    }
    // Level 5 boards still come out as their own seeded boards, deterministic and not filtered by the entry.
    for (let s = 0; s < 40; s++) expect(makeBoard(5, new Rng(s))).toEqual(makeBoard(5, new Rng(s)));
  });

  it('gives the same level 6 board for the same seed', () => {
    for (let s = 0; s < 30; s++) {
      expect(makeBoard(6, new Rng(s))).toEqual(makeBoard(6, new Rng(s)));
    }
    const names = new Set(Array.from({ length: 60 }, (_, s) => JSON.stringify(makeBoard(6, new Rng(s)).key)));
    expect(names.size).toBeGreaterThan(30);
  });

  it("keeps the definition's example board in every page order, with the crest entry and a fanned tail lead", () => {
    for (const order of orders([0, 1, 2, 3])) {
      const b = exampleBoard(order, 6);
      expect(b.level).toBe(6);
      expect(keeps(b)).toBe(true);
      expect(countAnswers(b)).toBe(1);
      fitSets(b).forEach((set, i) => expect(set).toEqual([b.sketches[i].name]));
      const steps = chain(b);
      expect(steps).toHaveLength(4);
      for (const st of steps) expect(b.sketches[st.sketch].name).toBe(st.name);
      const e = entryOf(b)!;
      expect(e.q).toBe(2);
      expect(e.one).toBe(n('Dabbin'));
      expect(e.other).toBe(n('Fennow'));
      expect([e.part, e.value]).toEqual([0, 0]);
      expect(e.path).toEqual([0, 1]);
      expect(e.lead).toEqual({ part: 2, value: 0 });
    }
  });

  it('leaves the level 5 example alone', () => {
    const b = exampleBoard();
    expect(b.level).toBe(5);
    expect(entryOf(b)).toBeNull();
    expect(keeps(b)).toBe(true);
  });

  it("words an entry fault and hint as the definition's examples do", () => {
    const b = exampleBoard([0, 1, 2, 3], 6);
    const dabbin = n('Dabbin');
    const fennow = n('Fennow');
    // Sketch 2 shows horns and is Fennow; naming it Dabbin reaches the entry's "the one".
    const one = why(b, 1, dabbin)!;
    expect(faultWorking(one, b)).toBe(
      'Sketch 2 is named Dabbin. The entry says Dabbin is the one with a crest. This one has horns.',
    );
    // Sketch 1 shows a crest and is Dabbin; naming it Fennow reaches "the other one".
    const other = why(b, 0, fennow)!;
    expect(faultWorking(other, b)).toBe(
      'Sketch 1 is named Fennow. The entry says Fennow is the other one, so it has no crest. This one has a crest.',
    );
    // Without the board, or on a fault above the entry, the plain key wording stands.
    expect(faultWorking(one)).toContain('The key reaches Dabbin through a crest');
    const above = why(b, 2, n('Mollin'))!;
    expect(faultWorking(above, b)).toContain('The key reaches Mollin through');
    expect(faultWorking(above, b)).not.toContain('The entry says');
    // The hint that ends at the entry.
    const h = hint(b, { names: [dabbin, null, null, null], stamped: [false, false, false, false] })!;
    expect([h.sketch, h.name]).toEqual([1, fennow]);
    expect(hintWorking(b, h)).toBe(
      'Sketch 2 shows horns, spots, a fanned tail and claws. The key leads to the entry for Dabbin and Fennow. The entry says Dabbin is the one with a crest. Name sketch 2 Fennow.',
    );
  });

  it('words level 6 hints at the entry on every kept board and never elsewhere on level 5', () => {
    for (let s = 0; s < 60; s++) {
      const b: Board = makeBoard(6, new Rng(900 + s));
      const e = entryOf(b)!;
      const h = hint(b, { names: b.sketches.map(() => null), stamped: b.sketches.map(() => false) })!;
      const text = hintWorking(b, h);
      expect(text.includes('The key leads to the entry')).toBe(h.name === e.one || h.name === e.other);
      const five = makeBoard(5, new Rng(900 + s));
      const h5 = hint(five, {
        names: five.sketches.map(() => null),
        stamped: five.sketches.map(() => false),
      })!;
      expect(hintWorking(five, h5)).not.toContain('entry');
    }
  });
});
