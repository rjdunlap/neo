import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CASES,
  LEVELS,
  SOUNDS,
  SOUNDS3,
  TRUE_KEY,
  WORDS,
  chainFirst,
  consistent,
  describeLevel,
  hintTarget,
  keys,
  makeRound,
  readingHint,
  readings,
  type CaseDef,
  type ReadingHint,
  type WordId,
} from './logic';
import { HINTS_1_2 } from './hints-1-2.fixture';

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
  rec([], [0, 1, 2, 3, 4, 5, 6, 7]);
  return out;
}
const ALL = allKeys();

/** The crib's keys, filtered by groups read rightly, independent of `keys()`. */
const agree = (def: CaseDef, read: number[]) =>
  ALL.filter(
    (k) =>
      def.crib.every((e) => e.signs.every((s, i) => k[s] === WORDS[e.word][i])) &&
      read.every((g) => def.groups[g].signs.every((s, i) => k[s] === WORDS[def.groups[g].answer][i])),
  );
const fits = (def: CaseDef, ks: number[][], g: number, w: WordId) =>
  ks.some((k) => def.groups[g].signs.every((s, i) => k[s] === WORDS[w][i]));
const reads = (def: CaseDef, read: number[], g: number) =>
  def.groups[g].candidates.filter((c) => fits(def, agree(def, read), g, c)).sort();

/** Follow Show me presses the way the scene does; a glowed answer is read at once. Returns each press's hint. */
function walk(def: CaseDef, lagging: number): ReadingHint[] {
  const right = new Set<number>();
  const steps = def.groups.map(() => 0);
  const dimmed = def.groups.map(() => new Set<number>());
  let pointed = -1;
  const out: ReadingHint[] = [];
  for (let guard = 0; guard < 40 && right.size < def.groups.length; guard++) {
    const g = hintTarget(def, right, lagging, pointed);
    const h = readingHint(def, g, steps[g]++, right, dimmed[g]);
    out.push(h);
    if (h.kind === 'dim' || h.kind === 'used') dimmed[g].add(h.candidate);
    else if (h.kind === 'other') pointed = h.first;
    else right.add(g);
  }
  expect(right.size).toBe(def.groups.length);
  return out;
}
const word = (def: CaseDef, h: ReadingHint) =>
  'candidate' in h ? def.groups[h.group].candidates[h.candidate] : '';

describe('level 4, follow the trail', () => {
  const def = CASES[4];

  it('is grown-up level 4, its own text, with eight new sounds and seven new words', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 4 } });
    expect(describeLevel(4)).not.toBe(describeLevel(3));
    expect(describeLevel(4)).toMatch(/trail/i);
    expect(new Set(def.sounds).size).toBe(8);
    for (const s of def.sounds) {
      expect(SOUNDS as readonly string[]).not.toContain(s);
      expect(SOUNDS3 as readonly string[]).not.toContain(s);
    }
    const words = new Set([...def.crib.map((e) => e.word), ...def.groups.flatMap((g) => g.candidates)]);
    expect([...words].sort()).toEqual(
      ['football', 'footprint', 'handbag', 'handprint', 'snowball', 'snowflake', 'snowman'].sort(),
    );
    for (const l of [1, 2, 3])
      for (const g of CASES[l].groups) for (const c of g.candidates) expect(words.has(c)).toBe(false);
  });

  it('has an aligned crib, three cards a group including the answer, and uses all eight signs', () => {
    for (const e of def.crib) expect(e.signs).toEqual([...WORDS[e.word]]);
    for (const g of def.groups) {
      expect(g.candidates).toHaveLength(3);
      expect(g.candidates).toContain(g.answer);
      expect(g.signs.every((s, i) => TRUE_KEY[s] === WORDS[g.answer][i])).toBe(true);
    }
    const seen = new Set([...def.crib.flatMap((e) => e.signs), ...def.groups.flatMap((g) => g.signs)]);
    expect(seen.size).toBe(8);
  });

  it('matches every figure of the enumeration table', () => {
    const table: [number[], number, string[][]][] = [
      [[], 24, [['snowflake'], ['snowball', 'snowflake'], ['football', 'footprint']]],
      [[0], 6, [[], ['snowball'], ['football', 'footprint']]],
      [[1], 6, [['snowflake'], [], ['footprint']]],
      [[2], 2, [['snowflake'], ['snowball', 'snowflake'], []]],
      [[0, 1], 2, [[], [], ['footprint']]],
      [[0, 2], 1, [[], ['snowball'], []]],
      [[1, 2], 1, [['snowflake'], [], []]],
      [[0, 1, 2], 1, [[], [], []]],
    ];
    for (const [read, n, rs] of table) {
      expect(agree(def, read)).toHaveLength(n);
      expect(keys(def, new Set(read)).sort()).toEqual(agree(def, read).sort());
      rs.forEach((want, g) => {
        if (read.includes(g)) return;
        expect(reads(def, read, g)).toEqual(want);
        expect(readings(def, def.groups[g], new Set(read)).sort()).toEqual(want);
      });
    }
    expect(agree(def, [0, 1, 2])).toEqual([TRUE_KEY]);
  });

  it('has one joint reading, the true key, and the traps never stand with the other readings', () => {
    const joint = agree(def, []).filter((k) =>
      def.groups.every((g) => g.candidates.some((c) => g.signs.every((s, i) => k[s] === WORDS[c][i]))),
    );
    expect(joint).toEqual([TRUE_KEY]);
    const crib = agree(def, []);
    const reading = (k: number[], g: number, w: WordId) =>
      def.groups[g].signs.every((s, i) => k[s] === WORDS[w][i]);
    const bFlake = crib.filter((k) => reading(k, 1, 'snowflake'));
    expect(bFlake).toHaveLength(6);
    for (const k of bFlake) expect(def.groups[0].candidates.some((c) => reading(k, 0, c))).toBe(false);
    const cFoot = crib.filter((k) => reading(k, 2, 'football'));
    expect(cFoot).toHaveLength(2);
    for (const k of cFoot) expect(reading(k, 1, 'snowball')).toBe(false);
  });

  it('keeps the same counts for every seeded shape and card order', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = makeRound(4, new Rng(seed));
      expect(r.level).toBe(4);
      expect(keys(r.def)).toHaveLength(24);
      r.def.groups.forEach((g, i) =>
        expect([...g.candidates].sort()).toEqual([...def.groups[i].candidates].sort()),
      );
      expect(readings(r.def, r.def.groups[2]).sort()).toEqual(['football', 'footprint']);
      expect(readings(r.def, r.def.groups[2], new Set([1]))).toEqual(['footprint']);
    }
  });

  it('chainFirst follows the chain back to a group that reads one way', () => {
    expect(chainFirst(def, 2, new Set())).toBe(0);
    expect(chainFirst(def, 2, new Set([0]))).toBe(1);
    expect(chainFirst(def, 1, new Set())).toBe(0);
    expect(chainFirst(def, 0, new Set())).toBe(-1);
    expect(chainFirst(def, 2, new Set([0, 1]))).toBe(-1);
    expect(chainFirst(CASES[3], 2, new Set())).toBe(0);
  });

  it('hintTarget follows the pointed group while unread, then the lagging one, then the first unread', () => {
    expect(hintTarget(def, new Set(), 2, 0)).toBe(0);
    expect(hintTarget(def, new Set([0]), 2, 0)).toBe(2);
    expect(hintTarget(def, new Set([0]), -1, 0)).toBe(1);
    expect(hintTarget(def, new Set(), -1, -1)).toBe(0);
  });

  it('walks with no group lagging in 8 presses for every card order', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = makeRound(4, new Rng(seed));
      const w = walk(r.def, -1);
      expect(w.map((h) => `${h.group}:${h.kind}`)).toEqual([
        '0:dim',
        '0:crib',
        '1:dim',
        '1:used',
        '1:crib',
        '2:dim',
        '2:used',
        '2:crib',
      ]);
      expect(w.slice(1).map((h) => word(r.def, h))).toEqual([
        'snowflake',
        'snowman',
        'snowflake',
        'snowball',
        'handprint',
        'football',
        'footprint',
      ]);
      expect(['snowman', 'handbag']).toContain(word(r.def, w[0]));
      // A's glow is the snow sign in snowman on the first tablet; B's used glow is flake in A; C's is ball in B.
      expect(w[1]).toMatchObject({ kind: 'crib', entry: 0, pos: 0 });
      expect(w[3]).toMatchObject({ kind: 'used', sign: 6, from: 0 });
      expect(w[6]).toMatchObject({ kind: 'used', sign: 2, from: 1 });
      expect(w[7]).toMatchObject({ kind: 'crib', entry: -1, pos: -1 });
    }
  });

  it('walks with C lagging in 10 presses and with B lagging in 9', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = makeRound(4, new Rng(seed));
      expect(walk(r.def, 2).map((h) => `${h.group}:${h.kind}${h.kind === 'other' ? h.first : ''}`)).toEqual([
        '2:dim',
        '2:other0',
        '0:dim',
        '0:crib',
        '2:other1',
        '1:dim',
        '1:used',
        '1:crib',
        '2:used',
        '2:crib',
      ]);
      expect(walk(r.def, 1).map((h) => `${h.group}:${h.kind}${h.kind === 'other' ? h.first : ''}`)).toEqual([
        '1:dim',
        '1:other0',
        '0:dim',
        '0:crib',
        '1:used',
        '1:crib',
        '2:dim',
        '2:used',
        '2:crib',
      ]);
    }
  });

  it('at every level, every seed and lagging group finishes; no dim or used touches an answer; glows are right', () => {
    for (const level of [1, 2, 3, 4])
      for (let seed = 1; seed <= 100; seed++) {
        const r = makeRound(level, new Rng(seed));
        for (let lag = -1; lag < r.def.groups.length; lag++)
          for (const h of walk(r.def, lag)) {
            const g = r.def.groups[h.group];
            if (h.kind === 'dim' || h.kind === 'used') expect(g.candidates[h.candidate]).not.toBe(g.answer);
            if (h.kind === 'crib') expect(g.candidates[h.candidate]).toBe(g.answer);
            if (h.kind === 'other') expect(h.first).not.toBe(h.group);
          }
      }
  });

  it('never dims a trap on a first press; used names a sign outside the group with a sound the trap needs', () => {
    for (const level of [3, 4])
      for (let seed = 1; seed <= 30; seed++) {
        const r = makeRound(level, new Rng(seed));
        const n = r.def.groups.length;
        for (let rm = 0; rm < 1 << n; rm++)
          r.def.groups.forEach((g, gi) => {
            if (rm & (1 << gi)) return;
            const right = new Set([...Array(n).keys()].filter((i) => rm & (1 << i)));
            const h0 = readingHint(r.def, gi, 0, right);
            if (h0.kind === 'dim') expect(consistent(r.def, g, g.candidates[h0.candidate])).toBe(false);
            for (let dm = 0; dm < 8; dm++) {
              const dimmed = new Set([0, 1, 2].filter((i) => dm & (1 << i)));
              const h = readingHint(r.def, gi, 1, right, dimmed);
              if (h.kind === 'other') {
                expect(h.first).not.toBe(gi);
                expect(right.has(h.first)).toBe(false);
              }
              if (h.kind !== 'used') continue;
              const trap = WORDS[g.candidates[h.candidate]];
              const ans = WORDS[g.answer];
              expect(g.signs).not.toContain(h.sign);
              const at = trap.findIndex((snd, i) => snd === TRUE_KEY[h.sign] && ans[i] !== snd);
              expect(at).toBeGreaterThanOrEqual(0);
              if (h.from !== 'crib') {
                expect(right.has(h.from)).toBe(true);
                expect(r.def.groups[h.from].signs).toContain(h.sign);
              }
            }
          });
      }
  });
});

describe('levels 1 and 2 hints are unchanged', () => {
  it('every group, step, read set and dimmed set gives the hint it gave before level 4', () => {
    const before = HINTS_1_2 as Record<string, ReadingHint>;
    expect(Object.keys(before).length).toBeGreaterThan(100);
    for (const [k, want] of Object.entries(before)) {
      const [l, g, step, rm, dm] = k.split('/').map(Number);
      const n = CASES[l].groups.length;
      const right = new Set([...Array(n).keys()].filter((i) => rm & (1 << i)));
      const dimmed = new Set([0, 1, 2].filter((i) => dm & (1 << i)));
      expect(readingHint(CASES[l], g, step, right, dimmed), k).toEqual(want);
    }
  });
});

describe('level 3 third group, the deliberate change', () => {
  it('first dims sunlight (never starfish), points to group 1, then rules starfish out by the fish sign in group 1', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = makeRound(3, new Rng(seed));
      const g = r.def.groups[2];
      const h0 = readingHint(r.def, 2, 0, new Set());
      expect(word(r.def, h0)).toBe('sunlight');
      const dimmed = new Set([g.candidates.indexOf('sunlight')]);
      expect(readingHint(r.def, 2, 1, new Set(), dimmed)).toEqual({ kind: 'other', group: 2, first: 0 });
      const h2 = readingHint(r.def, 2, 2, new Set([0]), dimmed);
      expect(h2).toMatchObject({ kind: 'used', sign: 5, from: 0 });
      expect(word(r.def, h2)).toBe('starfish');
    }
  });
});
