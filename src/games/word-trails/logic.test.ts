import { describe, expect, it } from 'vitest';
import {
  COLS,
  LEVELS,
  MAPS,
  ROWS,
  TrailRound,
  WORDS,
  board,
  cellsOf,
  describeLevel,
  hops,
  layAt,
  moves,
  planRound,
  reaches,
  solutions,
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
  it('is school levels 1–3, each with a name and two maps', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 3 } });
    for (const lv of [1, 2, 3]) {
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
  it('fits the map: the starting word on it, the friend on an empty square', () => {
    const cells = cellsOf(plan.start);
    expect(cells.every(([c, r]) => c >= 0 && c < COLS && r >= 0 && r < ROWS)).toBe(true);
    const [fc, fr] = plan.friend;
    expect(fc >= 0 && fc < COLS && fr >= 0 && fr < ROWS).toBe(true);
    expect(board([plan.start]).has(`${fc},${fr}`)).toBe(false);
    expect(reaches(plan, [plan.start])).toBe(false);
  });

  it('is solvable, with more than one accepted trail', () => {
    const all = solutions(plan);
    expect(all.length).toBeGreaterThanOrEqual(2);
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
    expect(playOut(r)).toBeLessThanOrEqual(12);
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
    expect(out).toEqual({ kind: 'placed', word: 'PAN', reaches: true });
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
