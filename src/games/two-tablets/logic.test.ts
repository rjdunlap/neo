import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import {
  CASES,
  LEVELS,
  SIGNS,
  SOUNDS,
  WORDS,
  WORD_IDS,
  cribMap,
  consistent,
  describeLevel,
  hintGroup,
  judge,
  keys,
  makeRound,
  readingHint,
  readings,
  TRUE_KEY,
  type CaseDef,
  type WordId,
} from './logic';

/** Every bijection of the eight signs onto the eight sounds, by brute force: 8! = 40,320. */
function allKeys(): number[][] {
  const out: number[][] = [];
  const rec = (key: number[], left: number[]) => {
    if (!left.length) return void out.push(key);
    left.forEach((s, i) =>
      rec(
        [...key, s],
        left.filter((_, j) => j !== i),
      ),
    );
  };
  rec(
    [],
    SOUNDS.map((_, i) => i),
  );
  return out;
}
const ALL = allKeys();

/** The keys that agree with the crib, by filtering the full set (independent of `keys()`). */
const agreeing = (def: CaseDef) => {
  const fixed = cribMap(def);
  return ALL.filter((k) => [...fixed].every(([s, snd]) => k[s] === snd));
};

describe('the exhaustive counts', () => {
  it('enumerates all 8! bijections', () => expect(ALL.length).toBe(40320));

  it('level 1: the crib leaves exactly one key; level 2: exactly two', () => {
    expect(agreeing(CASES[1])).toHaveLength(1);
    expect(agreeing(CASES[2])).toHaveLength(2);
    expect(keys(CASES[1])).toHaveLength(1);
    expect(keys(CASES[2])).toHaveLength(2);
    expect(
      keys(CASES[2])
        .map((k) => `${k[6]}/${k[7]}`)
        .sort(),
    ).toEqual(['6/7', '7/6']);
  });

  it('keys() matches the brute-force filter at both levels', () => {
    [1, 2].forEach((l) => expect(keys(CASES[l]).sort()).toEqual(agreeing(CASES[l]).sort()));
  });

  it('every group has exactly one readable candidate and it is the answer; the others read in no key at all', () => {
    [1, 2].forEach((l) => {
      const def = CASES[l];
      const some = agreeing(def);
      def.groups.forEach((g) => {
        expect(readings(def, g)).toEqual([g.answer]);
        g.candidates
          .filter((c) => c !== g.answer)
          .forEach((c) => {
            expect(some.some((k) => g.signs.every((s, i) => k[s] === WORDS[c][i]))).toBe(false);
            expect(consistent(def, g, c)).toBe(false);
          });
      });
    });
  });

  it('level 2: the readings agree and both are in the true key, not the swapped one', () => {
    const def = CASES[2];
    const [first, second] = def.groups;
    const ks = keys(def);
    const trueKey = ks.find((k) => k[6] === 6)!;
    const swapped = ks.find((k) => k[6] === 7)!;
    expect(first.signs.every((s, i) => trueKey[s] === WORDS[first.answer][i])).toBe(true);
    expect(second.signs.every((s, i) => trueKey[s] === WORDS[second.answer][i])).toBe(true);
    [first, second].forEach((g) =>
      WORD_IDS.forEach((w) => expect(g.signs.every((s, i) => swapped[s] === WORDS[w][i])).toBe(false)),
    );
  });
});

describe('the cases', () => {
  it('the crib is aligned: one sign per sound, no crib sign is one the line marks unknown', () => {
    [1, 2].forEach((l) => {
      const def = CASES[l];
      def.crib.forEach((e) => expect(e.signs).toHaveLength(WORDS[e.word].length));
      const fixed = cribMap(def);
      expect(new Set(fixed.values()).size).toBe(fixed.size);
      expect(fixed.size).toBe(l === 1 ? 7 : 6);
      const unknown = Array.from({ length: SIGNS }, (_, s) => s).filter((s) => !fixed.has(s));
      expect(unknown).toEqual(l === 1 ? [7] : [6, 7]);
    });
  });

  it('every group offers three candidates including its answer, of the right length', () => {
    [1, 2].forEach((l) =>
      CASES[l].groups.forEach((g) => {
        expect(new Set(g.candidates).size).toBe(3);
        expect(g.candidates).toContain(g.answer);
        g.candidates.forEach((c) => expect(WORDS[c]).toHaveLength(g.signs.length));
      }),
    );
  });

  it('the ladder is six levels for grown-ups with descriptions', () => {
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] });
    expect(describeLevel(1)).not.toBe(describeLevel(2));
    expect(describeLevel(2)).not.toBe(describeLevel(3));
  });
});

describe('seeded rounds', () => {
  it('the shape permutation covers every shape once and the counts do not change', () => {
    for (let seed = 1; seed <= 40; seed++) {
      [1, 2].forEach((l) => {
        const r = makeRound(l, new Rng(seed));
        expect([...r.shapes].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
        expect(keys(r.def)).toHaveLength(l);
        r.def.groups.forEach((g) => expect(readings(r.def, g)).toEqual([g.answer]));
      });
    }
  });

  it('the same seed gives the same round, and seeds differ', () => {
    expect(makeRound(2, new Rng(7))).toEqual(makeRound(2, new Rng(7)));
    const orders = new Set(Array.from({ length: 30 }, (_, i) => makeRound(2, new Rng(i + 1)).shapes.join()));
    expect(orders.size).toBeGreaterThan(5);
  });
});

describe('judging a commit', () => {
  it('judges only the groups with a pick', () => {
    const r = makeRound(2, new Rng(3));
    const right = r.def.groups.map((g) => g.candidates.indexOf(g.answer));
    expect(judge(r.def, right)).toEqual([true, true]);
    expect(judge(r.def, [-1, right[1]])).toEqual([null, true]);
    const wrong = right.map((c) => (c + 1) % 3);
    expect(judge(r.def, wrong)).toEqual([false, false]);
  });
});

describe('hints', () => {
  it('a first hint dims an unreadable candidate, never the right one; a second names the crib sign', () => {
    for (let seed = 1; seed <= 20; seed++) {
      [1, 2].forEach((l) => {
        const r = makeRound(l, new Rng(seed));
        r.def.groups.forEach((g, gi) => {
          const h0 = readingHint(r.def, gi, 0, new Set());
          expect(h0.kind).toBe('dim');
          if (h0.kind === 'dim') expect(g.candidates[h0.candidate]).not.toBe(g.answer);
          const h1 = readingHint(r.def, gi, 1, new Set(), new Set(h0.kind === 'dim' ? [h0.candidate] : []));
          if (h1.kind === 'crib') {
            expect(g.candidates[h1.candidate]).toBe(g.answer);
            expect(r.def.crib[h1.entry].signs[h1.pos]).toBe(
              g.signs.find((s) => cribMap(r.def).has(s) && r.def.crib[h1.entry].signs.includes(s)),
            );
          } else expect(h1.kind).toBe('other');
        });
      });
    }
  });

  it('the first hint reduces three candidates to two, then the crib hints lead to the answer, finishing both levels', () => {
    [1, 2].forEach((l) => {
      const r = makeRound(l, new Rng(11));
      const right = new Set<number>();
      for (let guard = 0; guard < 6 && right.size < r.def.groups.length; guard++) {
        const g = hintGroup(r.def, right);
        const dimmed = new Set<number>();
        let steps = 0;
        let last = readingHint(r.def, g, steps, right, dimmed);
        while (last.kind === 'dim') {
          dimmed.add(last.candidate);
          steps++;
          last = readingHint(r.def, g, steps, right, dimmed);
        }
        expect(dimmed.size).toBe(1);
        expect(last.kind === 'crib' || last.kind === 'other').toBe(true);
        right.add(g);
      }
      expect(right.size).toBe(r.def.groups.length);
    });
  });

  it('a group with no known sign points to the group that teaches one', () => {
    const r = makeRound(2, new Rng(2));
    // Group 1 ([g6, g7]) has no crib sign; once its candidates are dimmed the hint sends her to group 0.
    const h = readingHint(r.def, 1, 1, new Set(), new Set([0, 1, 2]));
    expect(h).toEqual({ kind: 'other', group: 1, first: 0 });
    // After group 0 is read, g6 is known, so group 1 gets a key-strip pointer, not a crib entry.
    const after = readingHint(r.def, 1, 1, new Set([0]), new Set([0, 1, 2]));
    expect(after.kind).toBe('crib');
    if (after.kind === 'crib') expect(after.entry).toBe(-1);
  });
});

describe('level 3, a new tablet', () => {
  const def = CASES[3];
  /** All 8! bijections, filtered by the crib and by any groups read: independent of `keys()`. */
  const agree = (read: number[]) =>
    ALL.filter(
      (k) =>
        def.crib.every((e) => e.signs.every((s, i) => k[s] === WORDS[e.word][i])) &&
        read.every((g) => def.groups[g].signs.every((s, i) => k[s] === WORDS[def.groups[g].answer][i])),
    );
  const fits = (ks: number[][], g: number, w: WordId) =>
    ks.some((k) => def.groups[g].signs.every((s, i) => k[s] === WORDS[w][i]));

  it('is grown-up level 3 with new sounds and words, eight sounds distinct', () => {
    expect(LEVELS.grownup?.min).toBe(1);
    expect(describeLevel(3)).toMatch(/new tablet/i);
    expect(new Set(def.sounds).size).toBe(8);
    expect(def.sounds.some((s) => (SOUNDS as readonly string[]).includes(s))).toBe(false);
    for (const g of def.groups)
      for (const c of g.candidates) expect(['ladder', 'table', 'baby', 'rider', 'river']).not.toContain(c);
  });

  it('leaves 24 keys after the crib (four unknown signs), matching the brute-force filter', () => {
    expect(agree([])).toHaveLength(24);
    expect(keys(def).sort()).toEqual(agree([]).sort());
    // Every sign is on a tablet: the crib or a group.
    const seen = new Set([...def.crib.flatMap((e) => e.signs), ...def.groups.flatMap((g) => g.signs)]);
    expect(seen.size).toBe(8);
  });

  it('reads groups 1 and 2 one way from the crib, group 3 two ways until group 1 is read, then one way', () => {
    const ks = agree([]);
    expect(def.groups[0].candidates.filter((c) => fits(ks, 0, c))).toEqual(['starfish']);
    expect(def.groups[1].candidates.filter((c) => fits(ks, 1, c))).toEqual(['pancake']);
    expect(def.groups[2].candidates.filter((c) => fits(ks, 2, c)).sort()).toEqual(['starfish', 'starlight']);
    expect(def.groups[2].candidates.filter((c) => fits(agree([0]), 2, c))).toEqual(['starlight']);
    expect(def.groups[2].candidates.filter((c) => fits(agree([1]), 2, c)).sort()).toEqual([
      'starfish',
      'starlight',
    ]);
    // readings() agrees with the brute force, with and without group 1 read.
    expect(readings(def, def.groups[2])).toEqual(def.groups[2].candidates.filter((c) => fits(ks, 2, c)));
    expect(readings(def, def.groups[2], new Set([0]))).toEqual(['starlight']);
    // Reading all three leaves exactly the true key.
    expect(agree([0, 1, 2])).toEqual([TRUE_KEY]);
  });

  it('hints: the third group points to the first; following hints reads every group', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = makeRound(3, new Rng(seed));
      const h = readingHint(r.def, 2, 1, new Set(), new Set([0, 1, 2]));
      expect(h).toEqual({ kind: 'other', group: 2, first: 0 });
      const right = new Set<number>();
      for (let guard = 0; guard < 10 && right.size < 3; guard++) {
        const g = hintGroup(r.def, right);
        const dimmed = new Set<number>();
        let step = 0;
        let last = readingHint(r.def, g, step, right, dimmed);
        while (last.kind === 'dim') {
          expect(r.def.groups[g].candidates[last.candidate]).not.toBe(r.def.groups[g].answer);
          dimmed.add(last.candidate);
          last = readingHint(r.def, g, ++step, right, dimmed);
        }
        if (last.kind === 'crib')
          expect(r.def.groups[g].candidates[last.candidate]).toBe(r.def.groups[g].answer);
        if (last.kind === 'other') expect(last.first).not.toBe(g);
        right.add(last.kind === 'other' ? last.first : g);
      }
      expect(right.size).toBe(3);
    }
  });
});
