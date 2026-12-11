import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { missEvery, newTally } from '../../progress/coach';
import {
  KINDS,
  TWO_KINDS,
  LEVELS,
  NAMES,
  PLANKS,
  POOL_IDS,
  QUESTION_IDS,
  boardFor,
  hintLine,
  questionHintFor,
  reply,
  splits,
  splitters,
  type Asked,
  boardKey,
  check,
  countsAsMiss,
  cycle,
  fits,
  flat,
  hintFor,
  isSo,
  patterns,
  pool,
  propagates,
  roundPools,
  solutions,
  suppositionCount,
  words,
  code,
  type Board,
  type Domain,
  type Kind,
  type Plank,
  type PoolId,
} from './logic';

const S: Kind = 'straight';
const T: Kind = 'topsy';

/** Every mark state of a board: blank, Straight or Topsy for each islander. */
const markStates = (seats: number): Domain[][] =>
  [...Array(seats)].reduce<Domain[][]>(
    (all) => all.flatMap((m) => [null, ...TWO_KINDS].map((d) => [...m, d])),
    [[]],
  );

/** Levels 1–4's pools, with two kinds; level 5's `either` and level 6's `question` pools have their own blocks below. */
const TWO_POOLS = POOL_IDS.filter((id) => id !== 'either' && id !== 'question');

const boardOf = (id: PoolId, i: number): Board => {
  const pattern = pool(id)[i];
  return { seats: NAMES.slice(0, pattern.length), pattern, solution: solutions(pattern)[0] };
};

describe('Truth Bridge pools', () => {
  it('has the definition’s counts: 28 valid two-islander boards, 26 without a supposition, 16 flat and 10 chained', () => {
    const valid = patterns(2).filter((p) => solutions(p).length === 1);
    expect(patterns(2)).toHaveLength(49);
    expect(valid).toHaveLength(28);
    expect(valid.filter((p) => propagates(p))).toHaveLength(26);
    expect(pool('gate-flat')).toHaveLength(16);
    expect(pool('gate-chained')).toHaveLength(10);
  });

  it('has 1,191 chained three-islander boards and leaves out the 40 flat ones', () => {
    const zero = patterns(3).filter((p) => solutions(p).length === 1 && propagates(p));
    expect(zero.filter((p) => flat(p))).toHaveLength(40);
    expect(pool('bridge')).toHaveLength(1191);
  });

  it('gives every board exactly one marking where every sentence fits', () => {
    for (const id of TWO_POOLS)
      for (const pattern of pool(id)) {
        const found = solutions(pattern);
        expect(found).toHaveLength(1);
        expect(pattern.every((s, seat) => fits(s, seat, found[0].kinds, found[0].plank))).toBe(true);
      }
  });

  it('matches the 404 supposition boards and the plank split of 198 direct and 174 supposition boards', () => {
    expect(pool('suppose')).toHaveLength(404);
    expect(pool('suppose').every((p) => suppositionCount(p) === 1)).toBe(true);
    expect(pool('planks')).toHaveLength(372);
    expect(pool('planks').filter((p) => suppositionCount(p) === 0)).toHaveLength(198);
    expect(pool('planks').filter((p) => suppositionCount(p) === 1)).toHaveLength(174);
  });

  it('plays a flat board and then a chained one at level 1, and one board at each later level', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 2 }, grownup: { min: 1, max: 6 } });
    expect(roundPools(1)).toEqual(['gate-flat', 'gate-chained']);
    expect(roundPools(2)).toEqual(['bridge']);
    expect(roundPools(3)).toEqual(['suppose']);
    expect(roundPools(4)).toEqual(['planks']);
  });

  it('never asks for a supposition or a plank in school levels 1–2', () => {
    for (const id of [...roundPools(1), ...roundPools(2)]) {
      for (let i = 0; i < pool(id).length; i++) {
        const board = boardOf(id, i);
        expect(board.pattern.some((s) => s.k === 'plank')).toBe(false);
        expect(board.solution.plank).toBeNull();
        expect(suppositionCount(board.pattern)).toBe(0);
        for (const start of markStates(board.seats.length)) {
          const hint = hintFor(board, start);
          if (hint) {
            expect('seat' in hint).toBe(true);
            expect(hint.suppose).toBeUndefined();
          }
        }
      }
    }
  });
});

describe('Truth Bridge fit rule', () => {
  it('reads each sentence kind as the table says', () => {
    expect(isSo({ k: 'is', x: 1, kind: T }, 0, [S, T])).toBe(true);
    expect(isSo({ k: 'is', x: 1, kind: S }, 0, [S, T])).toBe(false);
    expect(isSo({ k: 'mine', x: 1, same: true }, 0, [T, T])).toBe(true);
    expect(isSo({ k: 'mine', x: 1, same: false }, 0, [T, T])).toBe(false);
    expect(isSo({ k: 'pair', same: true }, 1, [S, T, S])).toBe(true);
    expect(isSo({ k: 'pair', same: false }, 0, [S, T, T])).toBe(false);
    expect(isSo({ k: 'all', kind: T }, 0, [T, T, T])).toBe(true);
    expect(isSo({ k: 'all', kind: S }, 0, [S, T])).toBe(false);
    expect(isSo({ k: 'some' }, 0, [S, S, S])).toBe(false);
    expect(isSo({ k: 'some' }, 0, [S, S, T])).toBe(true);
    expect(isSo({ k: 'count', n: 1 }, 0, [T, S, T])).toBe(true);
    expect(isSo({ k: 'count', n: 2 }, 0, [T, S, T])).toBe(false);
    for (const plank of PLANKS)
      for (const chosen of PLANKS)
        for (const sound of [true, false])
          expect(isSo({ k: 'plank', plank, sound }, 0, [T, S, T], chosen)).toBe((plank === chosen) === sound);
  });

  it('fits a true sentence to a straight speaker and a false one to a Topsy speaker', () => {
    const both = { k: 'all', kind: T } as const;
    // "Both of us are Topsy": the speaker cannot be straight, so the speaker is Topsy and the other speaks straight.
    expect(fits(both, 0, [S, S])).toBe(false);
    expect(fits(both, 0, [S, T])).toBe(false);
    expect(fits(both, 0, [T, T])).toBe(false);
    expect(fits(both, 0, [T, S])).toBe(true);
  });

  it('lets "X is my kind" from a Topsy speaker mean X differs from them', () => {
    const mine = { k: 'mine', x: 1, same: true } as const;
    expect(fits(mine, 0, [T, S])).toBe(true);
    expect(fits(mine, 0, [T, T])).toBe(false);
  });

  it('writes the sentences with two names in the fixed order', () => {
    expect(words(code({ k: 'pair', same: false }, 1, ['duck', 'cat', 'bear']))).toBe(
      'Bear and Duck are different kinds.',
    );
    expect(words(code({ k: 'all', kind: T }, 0, ['cat', 'bear']))).toBe('Both of us are Topsy.');
    expect(words(code({ k: 'all', kind: T }, 0, ['cat', 'bear', 'duck']))).toBe('All of us are Topsy.');
  });
});

describe('Truth Bridge Cross and hints', () => {
  const planksFor = (board: Board): (Plank | null)[] => (board.solution.plank ? [null, ...PLANKS] : [null]);

  it('names the first blank islander or missing plank, then the first sentence that breaks', () => {
    for (const id of TWO_POOLS)
      for (let i = 0; i < pool(id).length; i++) {
        const board = boardOf(id, i);
        for (const marks of markStates(board.seats.length))
          for (const plank of planksFor(board)) {
            const verdict = check(board, marks, plank);
            const blank = marks.indexOf(null);
            if (blank >= 0) expect(verdict).toEqual({ kind: 'blank', seat: blank });
            else if (board.solution.plank && !plank) expect(verdict.kind).toBe('choose-plank');
            else {
              const speaker = board.pattern.findIndex((s, seat) => !fits(s, seat, marks as Kind[], plank));
              expect(verdict).toEqual(speaker < 0 ? { kind: 'cross' } : { kind: 'wrong', speaker });
              if (speaker < 0) expect({ kinds: marks, plank }).toEqual(board.solution);
              if (
                plank !== board.solution.plank &&
                marks.every((m, seat) => m === board.solution.kinds[seat])
              )
                expect(board.pattern[speaker].k).toBe('plank');
            }
          }
      }
  });

  it.each(TWO_POOLS)('walks hints from every partial marking and plank choice in %s', (id) => {
    for (let i = 0; i < pool(id).length; i++) {
      const board = boardOf(id, i);
      const seats = board.seats.length;
      for (const start of markStates(seats))
        for (const initialPlank of planksFor(board)) {
          const marks = [...start];
          let plank = initialPlank;
          let steps = 0;
          for (let hint = hintFor(board, marks, plank); hint; hint = hintFor(board, marks, plank)) {
            if ('seat' in hint) {
              expect(marks[hint.seat]).not.toBe(board.solution.kinds[hint.seat]);
              expect(hint.kind).toBe(board.solution.kinds[hint.seat]);
              expect(hint.kind).not.toBe(hint.suppose);
              marks[hint.seat] = hint.kind;
            } else {
              expect(plank).not.toBe(board.solution.plank);
              expect(hint.plank).toBe(board.solution.plank);
              expect(hint.plank).not.toBe(hint.suppose);
              plank = hint.plank;
            }
            expect(++steps).toBeLessThanOrEqual(seats + Number(id === 'planks'));
          }
          expect({ kinds: marks, plank }).toEqual(board.solution);
          expect(check(board, marks, plank).kind).toBe('cross');
        }
    }
  });

  it('teaches a supposition on every level 3 board before finishing from blank marks', () => {
    for (let i = 0; i < pool('suppose').length; i++) {
      const board = boardOf('suppose', i);
      const marks: Domain[] = [null, null, null];
      let suppositions = 0;
      for (let hint = hintFor(board, marks); hint && 'seat' in hint; hint = hintFor(board, marks)) {
        if (hint.suppose) {
          expect(hint.suppose).toBe(hint.kind === S ? T : S);
          expect(board.pattern[hint.speaker]).toBeDefined();
          suppositions++;
        }
        marks[hint.seat] = hint.kind;
      }
      expect(suppositions).toBe(1);
    }
  });

  it('counts one miss per distinct wrong complete answer, and the second counted miss brings a hint', () => {
    const seen = new Set<string>();
    const counts = newTally();
    const cross = (at: number, marks: Domain[]) => countsAsMiss(seen, at, marks) && missEvery(counts);
    expect(cross(0, [S, S])).toBe(false);
    expect(cross(0, [S, S])).toBe(false);
    expect(counts.misses).toBe(1);
    expect(cross(0, [T, T])).toBe(true);
    expect(cross(0, [T, T])).toBe(false);
    expect(counts.misses).toBe(2);
    // The same marks on the round's second board are a different answer.
    expect(countsAsMiss(seen, 1, [S, S])).toBe(true);
    expect(countsAsMiss(seen, 1, [S, S], 'left')).toBe(true);
    expect(countsAsMiss(seen, 1, [S, S], 'middle')).toBe(true);
    expect(countsAsMiss(seen, 1, [S, S], 'left')).toBe(false);
  });

  it('cycles a mark blank, Straight, Topsy, blank', () => {
    expect([cycle(null), cycle(S), cycle(T)]).toEqual([S, T, null]);
  });
});

describe('Truth Bridge boards', () => {
  it('seats distinct islanders from the cast, is the same for the same seed, and never repeats the board to avoid', () => {
    for (const id of TWO_POOLS)
      for (let seed = 1; seed <= 40; seed++) {
        const board = boardFor(id, new Rng(seed));
        expect(board).toEqual(boardFor(id, new Rng(seed)));
        expect(board.seats).toHaveLength(id.startsWith('gate') ? 2 : 3);
        expect(new Set(board.seats).size).toBe(board.seats.length);
        expect(pool(id)).toContain(board.pattern);
        expect(board.solution).toEqual(solutions(board.pattern)[0]);
        const key = boardKey(board.seats, board.pattern);
        expect(
          boardKey(...(({ seats, pattern }) => [seats, pattern] as const)(boardFor(id, new Rng(seed), key))),
        ).not.toBe(key);
      }
  });
});

describe('Truth Bridge level 5, Either way', () => {
  const E: Kind = 'either';
  const either = pool('either');
  const boardAt = (i: number): Board => {
    const pattern = either[i];
    return { seats: [...NAMES], pattern, solution: solutions(pattern, true)[0], oneEach: true };
  };

  it('is a grown-up level only, with its own pool', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 2 }, grownup: { min: 1, max: 6 } });
    expect(roundPools(5)).toEqual(['either']);
  });

  it('lets an Either speaker say anything, and reads “not” and “I” sentences', () => {
    const kinds: Kind[] = [S, T, E];
    for (const s of patterns(3, false, true)
      .slice(0, 15)
      .map((p) => p[0]))
      expect(fits(s, 2, kinds)).toBe(true);
    expect(isSo({ k: 'not', x: 1, kind: T }, 0, kinds)).toBe(false);
    expect(isSo({ k: 'not', x: 2, kind: S }, 0, kinds)).toBe(true);
    expect(isSo({ k: 'self', kind: E }, 2, kinds)).toBe(true);
    // “I am Topsy” can only come from an Either islander.
    for (const kind of [S, T]) expect(fits({ k: 'self', kind: T }, 0, [kind, S, E])).toBe(false);
  });

  it('builds the pool the definition counts: 1,182 unique boards, 1,086 read directly, none flat', () => {
    const all = patterns(3, false, true);
    expect(all).toHaveLength(15 ** 3);
    const unique = all.filter((p) => solutions(p, true).length === 1);
    expect(unique).toHaveLength(1182);
    expect(unique.filter((p) => suppositionCount(p, true) === 1)).toHaveLength(96);
    expect(either).toHaveLength(1086);
    expect(either.filter((p) => flat(p, true))).toHaveLength(0);
    // Without the one-of-each rule nothing is unique: three Either islanders fit every sentence.
    expect(all.every((p) => p.every((s, seat) => fits(s, seat, [E, E, E])))).toBe(true);
  });

  it('names 21 sentences, each short enough to say', () => {
    const said = new Set(either.flatMap((p) => p.map((s, speaker) => words(code(s, speaker, NAMES)))));
    expect(said.size).toBe(21);
    expect([...said]).toContain('I am Topsy.');
    expect([...said]).toContain('Duck doesn’t go either way.');
  });

  it('asks for one of each kind before reading the sentences, and shows the first sentence that does not fit', () => {
    const board = boardAt(0);
    expect(check(board, [E, E, E])).toEqual({ kind: 'need-one-each' });
    expect(check(board, [S, S, T])).toEqual({ kind: 'need-one-each' });
    expect(check(board, [null, E, E])).toEqual({ kind: 'blank', seat: 0 });
    expect(check(board, board.solution.kinds)).toEqual({ kind: 'cross' });
  });

  it('a wrong one-of-each marking always names a Straight or Topsy speaker', () => {
    for (let i = 0; i < either.length; i += 7) {
      const board = boardAt(i);
      for (const marks of [
        [S, T, E],
        [S, E, T],
        [T, S, E],
        [T, E, S],
        [E, S, T],
        [E, T, S],
      ]) {
        const verdict = check(board, marks);
        if (verdict.kind === 'cross') expect(marks).toEqual(board.solution.kinds);
        else {
          expect(verdict.kind).toBe('wrong');
          if (verdict.kind === 'wrong') expect(marks[verdict.speaker]).not.toBe(E);
        }
      }
    }
  });

  it('Help settles one mark at a time from every one of the 64 mark states, ending at the answer', () => {
    const states = markStates3();
    for (let i = 0; i < either.length; i++) {
      const board = boardAt(i);
      for (const start of states) {
        let marks = [...start];
        for (let step = 0; step < 4; step++) {
          const hint = hintFor(board, marks);
          if (!hint) break;
          expect('seat' in hint && !hint.suppose).toBe(true);
          if ('seat' in hint) {
            expect(hint.kind).toBe(board.solution.kinds[hint.seat]);
            marks = marks.map((m, s) => (s === hint.seat ? hint.kind : m));
          }
        }
        expect(marks.map((m, s) => m === board.solution.kinds[s])).toEqual([true, true, true]);
      }
    }
  });

  it('cycles blank, Straight, Topsy, Either, blank', () => {
    expect([cycle(null, KINDS), cycle(S, KINDS), cycle(T, KINDS), cycle(E, KINDS)]).toEqual([S, T, E, null]);
    expect(cycle(T)).toBeNull();
  });

  it('deals seeded one-of-each boards', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const board = boardFor('either', new Rng(seed));
      expect(board.oneEach).toBe(true);
      expect(new Set(board.solution.kinds).size).toBe(3);
    }
  });
});

function markStates3(): Domain[][] {
  return [0, 1, 2].reduce<Domain[][]>(
    (all) => all.flatMap((m) => [null, ...KINDS].map((d) => [...m, d])),
    [[]],
  );
}

describe('Truth Bridge level 6, Ask a question', () => {
  const question = pool('question');
  /** Both ways of a board, each as the true one. */
  const boardsAt = (i: number): Board[] => {
    const pattern = question[i];
    const [a, b] = solutions(pattern);
    return [
      { seats: [...NAMES], pattern, solution: a, other: b },
      { seats: [...NAMES], pattern, solution: b, other: a },
    ];
  };
  const asksFor = (board: Board): Asked[] =>
    splitters(board.solution.kinds, board.other!.kinds).map(({ q, seat }) => ({
      q,
      seat,
      answer: reply(q, seat, board.solution.kinds),
    }));

  it('is a grown-up level only, with its own pool', () => {
    expect(roundPools(6)).toEqual(['question']);
  });

  it('answers Yes when the question is so for a straight speaker, or not so for a Topsy one', () => {
    expect(reply('all-straight', 0, [S, S, S])).toBe(true);
    expect(reply('all-straight', 0, [T, S, S])).toBe(true);
    expect(reply('all-straight', 1, [T, S, S])).toBe(false);
    expect(reply('others-same', 0, [T, S, S])).toBe(false);
    expect(reply('others-same', 1, [T, S, S])).toBe(false);
    expect(reply('one-straight', 2, [T, T, S])).toBe(true);
    expect(reply('one-straight', 0, [T, T, S])).toBe(false);
  });

  it('builds the pool the definition counts: 411 two-way boards, each with 4 to 6 splitting questions', () => {
    expect(question).toHaveLength(411);
    const splitting = question.map((p) => {
      const [a, b] = solutions(p);
      return splitters(a.kinds, b.kinds);
    });
    for (const s of splitting) {
      expect(s.length).toBeGreaterThanOrEqual(4);
      expect(s.length).toBeLessThanOrEqual(6);
      // Some question and islander always gets the same answer both ways, a trap that costs no turn.
      expect(s.length).toBeLessThan(QUESTION_IDS.length * 3);
    }
    expect(splitting.filter((s) => s.some(({ q }) => q === 'others-same'))).toHaveLength(294);
    expect(splitting.every((s) => s.some(({ q }) => q === 'one-straight'))).toBe(true);
    expect(splitting.every((s) => s.some(({ q }) => q === 'all-straight'))).toBe(true);
  });

  it('settles a board by direct reading once any splitting question is answered, either way true', () => {
    for (let i = 0; i < question.length; i++)
      for (const board of boardsAt(i)) {
        expect(solutions(board.pattern)).toHaveLength(2);
        for (const asked of asksFor(board)) {
          expect(splits(board, asked.q, asked.seat)).toBe(true);
          expect(suppositionCount(board.pattern, false, asked)).toBe(0);
        }
      }
  });

  it('Help before asking names a question and islander whose answer splits the two ways', () => {
    for (let i = 0; i < question.length; i++)
      for (const board of boardsAt(i)) {
        const next = questionHintFor(board)!;
        expect(splits(board, next.q, next.seat)).toBe(true);
      }
  });

  it('Cross names a broken sentence first, then an answer the other way could not give', () => {
    for (let i = 0; i < question.length; i += 7)
      for (const board of boardsAt(i))
        for (const asked of asksFor(board)) {
          expect(check(board, board.solution.kinds, null, asked)).toEqual({ kind: 'cross' });
          // The other way fits every sentence; only the answer rules it out.
          expect(check(board, board.other!.kinds, null, asked)).toEqual({
            kind: 'wrong-answer',
            speaker: asked.seat,
          });
          for (const marks of markStates(3)) {
            const verdict = check(board, marks, null, asked);
            if (marks.includes(null)) expect(verdict.kind).toBe('blank');
            else if (verdict.kind === 'cross') expect(marks).toEqual(board.solution.kinds);
          }
        }
  });

  it('walks hints from every partial marking to the answer, with a spoken line for each', () => {
    let fromAnswer = 0;
    for (let i = 0; i < question.length; i++)
      for (const board of boardsAt(i))
        for (const asked of asksFor(board))
          for (const start of markStates(3)) {
            const marks = [...start];
            let steps = 0;
            for (
              let hint = hintFor(board, marks, null, asked);
              hint;
              hint = hintFor(board, marks, null, asked)
            ) {
              if (!('seat' in hint)) throw new Error('no planks at level 6');
              expect(hint.suppose).toBeUndefined();
              expect(hint.kind).toBe(board.solution.kinds[hint.seat]);
              if (hint.asked) {
                fromAnswer++;
                expect(hint.speaker).toBe(asked.seat);
                expect(hintLine(board, hint, asked)).toMatch(/^bridgeask\.ahint\./);
              }
              marks[hint.seat] = hint.kind;
              expect(++steps).toBeLessThanOrEqual(3);
            }
            expect(marks).toEqual(board.solution.kinds);
            expect(check(board, marks, null, asked).kind).toBe('cross');
          }
    expect(fromAnswer).toBeGreaterThan(0);
  });

  it('deals seeded boards where either way may be the true one', () => {
    const truths = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const board = boardFor('question', new Rng(seed));
      expect(board).toEqual(boardFor('question', new Rng(seed)));
      expect(question).toContain(board.pattern);
      const sols = solutions(board.pattern);
      expect([board.solution, board.other]).toEqual(expect.arrayContaining(sols));
      truths.add(
        String(
          sols.findIndex((s) => s === board.solution || JSON.stringify(s) === JSON.stringify(board.solution)),
        ),
      );
      const key = boardKey(board.seats, board.pattern);
      const next = boardFor('question', new Rng(seed), key);
      expect(boardKey(next.seats, next.pattern)).not.toBe(key);
    }
    expect(truths).toEqual(new Set(['0', '1']));
  });
});
