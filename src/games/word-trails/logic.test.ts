import { describe, expect, it } from 'vitest';
import { cpuNow } from '../../test-support/cpu-time';
import {
  COLS,
  LEVELS,
  MAPS,
  ROWS,
  TrailRound,
  WORDS,
  board,
  canFinish,
  cellsOf,
  describeLevel,
  friendsReached,
  hops,
  layAt,
  moves,
  planRound,
  reaches,
  solutions,
  spend,
  stickerWord,
  type Move,
  type Plan,
} from './logic';

/** Every authored map of every level, with its rack in authored order and shuffled. */
const plans: Plan[] = Object.keys(MAPS).flatMap((lv) =>
  MAPS[Number(lv)].maps.flatMap((_, i) => {
    const pick = (i + 0.5) / MAPS[Number(lv)].maps.length;
    let n = 0;
    // The first draw picks the map; the rest shuffle the rack.
    return [0.13, 0.77].map((r) => planRound(Number(lv), () => (n++ === 0 ? pick : r)));
  }),
);
const name = (p: Plan) => `level ${p.level} ${p.start.word} (${p.rack.join('')})`;

function apply(r: TrailRound, m: Move) {
  if ('tile' in m) return r.tapTile(m.tile);
  if ('cell' in m) return r.tapCell(m.cell);
  if ('word' in m) return r.tapWord(m.word);
  if ('undo' in m) return r.undo();
  return r.go();
}

/** Follows the next moves (as the hint and the ghost finger do) and returns how many taps it took. */
function playOut(r: TrailRound, cap = 40) {
  let n = 0;
  while (!r.done && n < cap) {
    const m = r.nextMove();
    if (!m) break;
    apply(r, m);
    n++;
  }
  return n;
}

function spell(r: TrailRound, word: string, cross: readonly [number, number]) {
  const at = board(r.words).get(`${cross[0]},${cross[1]}`)!;
  let usedCell = false;
  let last: ReturnType<TrailRound['tapTile']> = { kind: 'none' };
  for (const ch of word) {
    if (!usedCell && ch === at.letter) {
      usedCell = true;
      last = r.tapCell(cross);
      continue;
    }
    const t = r.plan.rack.findIndex((l, i) => l === ch && r.free(i));
    expect(t, `a free ${ch} for ${word}`).toBeGreaterThanOrEqual(0);
    last = r.tapTile(t);
  }
  return last;
}

describe('Word Trails ladder', () => {
  it('is school levels 1–3 and grown-up 4–6, each with a name and two maps', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 3 }, grownup: { min: 4, max: 6 } });
    for (const lv of [1, 2, 3, 4, 5, 6]) {
      expect(describeLevel(lv)).toBe(MAPS[lv].name);
      expect(MAPS[lv].maps).toHaveLength(2);
    }
    expect(describeLevel(99)).toBe(MAPS[1].name);
  });

  it('a seeded round keeps the map and only shuffles the rack', () => {
    for (const p of plans) {
      const a = MAPS[p.level].maps.find((m) => m.start.word === p.start.word)!;
      expect([...p.rack].sort()).toEqual([...a.rack].sort());
      expect(p.start).toEqual(a.start);
      expect(p.frog).toEqual([a.start.col, a.start.row]);
    }
  });
});

describe.each(plans.map((p) => [name(p), p] as const))('%s', (_, plan) => {
  it('fits the map: the starting word on it, each friend on its own empty square', () => {
    const cells = cellsOf(plan.start);
    expect(cells.every(([c, r]) => c >= 0 && c < COLS && r >= 0 && r < ROWS)).toBe(true);
    expect(plan.friends).toHaveLength(plan.level >= 4 ? 2 : 1);
    expect(new Set(plan.friends.map(String)).size).toBe(plan.friends.length);
    for (const [fc, fr] of plan.friends) {
      expect(fc >= 0 && fc < COLS && fr >= 0 && fr < ROWS).toBe(true);
      expect(board([plan.start]).has(`${fc},${fr}`)).toBe(false);
    }
    expect(friendsReached(plan, [plan.start])).toEqual([]);
  });

  it('is solvable; school maps accept more than one trail', () => {
    const all = solutions(plan);
    // A grown-up map may have one way through: finding it, and keeping its letters, is the puzzle.
    expect(all.length).toBeGreaterThanOrEqual(plan.level >= 4 ? 1 : 2);
    for (const s of all) expect(reaches(plan, [plan.start, ...s])).toBe(true);
    // Every accepted word is a reviewed trail word.
    for (const s of all) for (const w of s) expect(WORDS.has(w.word)).toBe(true);
  });

  it('has a first crossing that lays fine but does not reach the friend (a free look)', () => {
    const first = moves([plan.start], plan.rack);
    expect(first.some((m) => !reaches(plan, [plan.start, m.laid]))).toBe(true);
  });

  it('the next moves from a fresh round finish it with no miss', () => {
    const r = new TrailRound(plan);
    expect(playOut(r)).toBeLessThanOrEqual(3 * Math.floor(plan.rack.length / 2) + 1);
    expect(r.done).toBe(true);
    expect(r.misses).toBe(0);
  });

  it('the next moves recover from every first crossing that does not reach', () => {
    for (const m of moves([plan.start], plan.rack).filter((x) => !reaches(plan, [plan.start, x.laid]))) {
      const r = new TrailRound(plan);
      const cross = cellsOf(m.laid)[m.at];
      const out = spell(r, m.laid.word, cross);
      expect(out.kind).toBe('placed');
      playOut(r);
      expect(r.done, `after ${m.laid.word}`).toBe(true);
    }
  });

  it('the next moves recover from a half-spelled word line', () => {
    const r = new TrailRound(plan);
    const t = plan.rack.findIndex((l) => l !== plan.rack[0]);
    r.tapTile(t);
    r.tapTile(0);
    playOut(r);
    expect(r.done).toBe(true);
  });
});

describe('spelling a crossing', () => {
  const sand = plans.find((p) => p.start.word === 'SAND')!;

  it('a word crossing the trail is laid down through its letter', () => {
    const r = new TrailRound(sand);
    const out = spell(r, 'PAN', [2, 2]);
    expect(out).toEqual({ kind: 'placed', word: 'PAN', reaches: true, more: true });
    expect(r.laid[0].laid).toEqual({ word: 'PAN', col: 2, row: 0, dir: 'down' });
    expect(r.lettersLeft.sort()).toEqual(['I', 'T']);
  });

  it('the map letter can sit first, in the middle or last', () => {
    const r = new TrailRound(sand);
    expect(spell(r, 'NAP', [2, 2])).toMatchObject({ kind: 'placed', reaches: false });
    expect(r.laid[0].laid).toEqual({ word: 'NAP', col: 2, row: 2, dir: 'down' });
  });

  it('the third letter waits for a map letter', () => {
    const r = new TrailRound(sand);
    r.tapTile(sand.rack.indexOf('P'));
    r.tapTile(sand.rack.indexOf('A'));
    expect(r.tapTile(sand.rack.indexOf('T'))).toEqual({ kind: 'needtrail' });
    expect(r.line).toHaveLength(2);
  });

  it('only one map letter per word, and not a square two words share', () => {
    const r = new TrailRound(sand);
    r.tapCell([1, 2]);
    expect(r.tapCell([2, 2])).toEqual({ kind: 'onetrail' });
    r.tapWord(0);
    spell(r, 'PAN', [2, 2]);
    expect(r.tapCell([2, 2])).toEqual({ kind: 'crossed' });
    expect(r.tapCell([4, 4])).toEqual({ kind: 'none' });
  });

  it('a non-word and a word with no room give the letters back, with no miss', () => {
    const r = new TrailRound(sand);
    r.tapTile(sand.rack.indexOf('T'));
    r.tapTile(sand.rack.indexOf('P'));
    expect(r.tapCell([2, 2])).toEqual({ kind: 'notword' });
    expect(r.line).toEqual([]);
    // TIP down from the A at (1,2)? There is no A in TIP; PAT with A at (1,2) fits; ANT across is not possible.
    expect(layAt([sand.start], [1, 2], 'PAT', 1)).toEqual({ word: 'PAT', col: 1, row: 1, dir: 'down' });
    expect(layAt([sand.start], [0, 2], 'PAT', 1)).toBeNull();
    expect(r.misses).toBe(0);
  });

  it('a word that runs off the map has no room', () => {
    const r = new TrailRound(sand);
    // S at the start of SAND is on row 2: a word ending in S cannot hang below the map, but one ending there going up fits.
    expect(layAt([sand.start], [0, 2], 'SIT', 0)).toEqual({ word: 'SIT', col: 0, row: 2, dir: 'down' });
    const pet = plans.find((p) => p.start.word === 'PET')!;
    expect(layAt([pet.start], [2, 2], 'TEN', 1)).toEqual({ word: 'TEN', col: 2, row: 1, dir: 'down' });
    const log = plans.find((p) => p.start.word === 'LOG')!;
    expect(layAt([log.start], [1, 4], 'POT', 1)).toBeNull();
    expect(r.misses).toBe(0);
  });

  it('the back arrow takes the last word off and its letters back', () => {
    const r = new TrailRound(sand);
    spell(r, 'NAP', [2, 2]);
    expect(r.undo()).toBe('NAP');
    expect(r.laid).toEqual([]);
    expect(r.lettersLeft.sort()).toEqual([...sand.rack].sort());
    expect(r.undo()).toBeNull();
  });
});

describe('walking the trail', () => {
  const moss = plans.find((p) => p.start.word === 'MOSS')!;

  it('the same word in a different place: SUN through the first S stops beside the friend', () => {
    const r = new TrailRound(moss);
    spell(r, 'SUN', [2, 2]);
    const walk = r.go();
    expect(walk.reached).toBe(false);
    expect(walk.path.at(-1)).toEqual([2, 4]);
    // B and I could still make BIN across the N, so this walk is free.
    expect(walk.counted).toBe(false);
    expect(r.misses).toBe(0);
    r.undo();
    spell(r, 'SUN', [3, 2]);
    expect(r.go()).toMatchObject({ reached: true });
    expect(r.done).toBe(true);
  });

  it('a walk that stops short with no word left to lay is one miss; two light the glow', () => {
    const cup = plans.find((p) => p.start.word === 'CUP')!;
    const r = new TrailRound(cup);
    // MAP spends the only A; lay whatever still fits until no word is left to lay, short of the friend.
    spell(r, 'MAP', [2, 4]);
    for (let m = moves(r.words, r.lettersLeft).find((x) => !reaches(cup, [...r.words, x.laid])); m;) {
      spell(r, m.laid.word, cellsOf(m.laid)[m.at]);
      m = moves(r.words, r.lettersLeft).find((x) => !reaches(cup, [...r.words, x.laid]));
    }
    expect(moves(r.words, r.lettersLeft).filter((x) => !reaches(cup, [...r.words, x.laid]))).toEqual([]);
    expect(reaches(cup, r.words)).toBe(false);
    expect(moves(r.words, r.lettersLeft)).toEqual([]);
    expect(r.go().counted).toBe(true);
    expect(r.glowing).toBe(false);
    expect(r.go().counted).toBe(true);
    expect(r.glowing).toBe(true);
    expect(r.misses).toBe(2);
    playOut(r);
    expect(r.done).toBe(true);
  });

  it('the hops follow letters only, from the frog', () => {
    const log = plans.find((p) => p.start.word === 'LOG')!;
    const words = [log.start, { word: 'PIG', col: 2, row: 2, dir: 'down' as const }];
    expect(hops(log, words)).toEqual([
      [0, 4],
      [1, 4],
      [2, 4],
      [2, 3],
      [2, 2],
    ]);
    expect(reaches(log, words)).toBe(false);
    expect(reaches(log, [...words, { word: 'PAN', col: 2, row: 2, dir: 'across' }])).toBe(true);
  });

  it('level 3 needs two crossings: no single word reaches', () => {
    for (const p of plans.filter((x) => x.level === 3))
      expect(moves([p.start], p.rack).some((m) => reaches(p, [p.start, m.laid]))).toBe(false);
  });

  it('a hint counts one and points somewhere useful', () => {
    const r = new TrailRound(moss);
    const m = r.takeHint();
    expect(m).not.toBeNull();
    expect(r.hints).toBe(1);
  });

  it('every trail word is three capital letters', () => {
    for (const w of WORDS) expect(w).toMatch(/^[A-Z]{3}$/);
  });

  it('the sticker word is one of its three', () => {
    expect(['MAP', 'SUN', 'POT']).toContain(stickerWord(7));
    expect(stickerWord(-3)).toBe(stickerWord(3));
  });
});

describe('the grown-up rung: two friends', () => {
  const grown = plans.filter((p) => p.level >= 4);

  it('no single word reaches both friends', () => {
    for (const p of grown)
      expect(moves([p.start], p.rack).some((m) => reaches(p, [p.start, m.laid]))).toBe(false);
  });

  it('level 5 has a near friend one word away and a far one that is not; level 6 needs four words', () => {
    for (const p of grown.filter((x) => x.level === 5)) {
      const one = p.friends.filter((f) =>
        moves([p.start], p.rack).some((m) =>
          friendsReached(p, [p.start, m.laid]).some((x) => String(x) === String(f)),
        ),
      );
      expect(one, name(p)).toHaveLength(1);
      expect(Math.min(...solutions(p).map((s) => s.length))).toBe(3);
    }
    for (const p of grown.filter((x) => x.level === 6))
      expect(Math.min(...solutions(p).map((s) => s.length)), name(p)).toBe(4);
  });

  it('has a tile to save: a first word that reaches one friend and spends a letter the other one needs', () => {
    for (const p of grown) {
      const reachOne = moves([p.start], p.rack).filter(
        (m) => friendsReached(p, [p.start, m.laid]).length === 1,
      );
      const traps = reachOne.filter((m) => !canFinish(p, [p.start, m.laid], spend(p.rack, m)));
      expect(traps.length, name(p)).toBeGreaterThan(0);
      // And the trail itself never needs the trap: every solution finishes from its own first word.
      for (const s of solutions(p))
        expect(
          traps.some((t) =>
            s.some(
              (w) =>
                w.word === t.laid.word &&
                w.col === t.laid.col &&
                w.row === t.laid.row &&
                w.dir === t.laid.dir,
            ),
          ),
        ).toBe(false);
    }
  });

  it('the next moves recover from every trap: the back arrow first, then the trail, with no miss', () => {
    for (const p of grown)
      for (const m of moves([p.start], p.rack).filter(
        (x) => !canFinish(p, [p.start, x.laid], spend(p.rack, x)),
      )) {
        const r = new TrailRound(p);
        expect(spell(r, m.laid.word, cellsOf(m.laid)[m.at]).kind).toBe('placed');
        expect(r.nextMove()).toEqual({ undo: true });
        playOut(r);
        expect(r.done, `${name(p)} after ${m.laid.word}`).toBe(true);
        expect(r.misses).toBe(0);
      }
  });

  it('a word that reaches one friend says so; the walk visits it and stops short of the other', () => {
    const pond = grown.find((p) => p.start.word === 'POND')!;
    const r = new TrailRound(pond);
    // PAT reaches the lower friend and spends the T that TIN needs.
    expect(spell(r, 'PAT', [1, 2])).toEqual({ kind: 'placed', word: 'PAT', reaches: false, more: true });
    expect(canFinish(pond, r.words, r.lettersLeft)).toBe(false);
    const walk = r.go();
    expect(walk.reached).toBe(false);
    expect(walk.path).toContainEqual([1, 4]);
    // Nothing left to lay toward the other friend: a counted walk.
    expect(walk.counted).toBe(moves(r.words, r.lettersLeft).length === 0);
    r.undo();
    spell(r, 'PAD', [1, 2]);
    expect(spell(r, 'TIN', [3, 2])).toEqual({ kind: 'placed', word: 'TIN', reaches: true, more: true });
    const done = r.go();
    expect(done.reached).toBe(true);
    // The frog hops to both friends, ending on the second.
    expect(done.path).toContainEqual([1, 4]);
    expect(done.path).toContainEqual([3, 1]);
    expect(pond.friends.map(String)).toContain(String(done.path.at(-1)));
  });

  it('the solver stays quick on the biggest rack', () => {
    const t = cpuNow();
    for (const p of grown.filter((x) => x.level === 6)) solutions(p);
    expect(cpuNow() - t).toBeLessThan(1500);
  });
});
