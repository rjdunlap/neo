import { describe, expect, it } from 'vitest';
import { EVERYDAY_THREE } from '../../content/everyday-words';
import {
  BOARDS,
  COMMON_THREE,
  LEVELS,
  LONGER,
  StackRound,
  WORDS,
  bridges,
  describeLevel,
  finished,
  holds,
  leftOver,
  planRound,
  rackWords,
  reachLimit,
  solve,
  solveAll,
  spanned,
  starts,
  stickerWord,
  type Board,
  type Move,
} from './logic';

const every = Object.entries(BOARDS).flatMap(([lv, { boards }]) =>
  boards.map((b) => [`level ${lv} ${b.rack}`, Number(lv), b] as [string, number, Board]),
);
/** The school levels: one gap each. */
const all = every.filter(([, , b]) => !b.lower);
/** The grown-up rung: two gaps sharing one rack. */
const twoGaps = every.filter(([, , b]) => !!b.lower);

/** The words a player reading the rack left to right tries first, which do not make a bridge. */
const FIRST_TRIES: Record<string, string[]> = {
  CATSON: ['CAT'],
  BUSOAT: ['BUS'],
  BOATSUNP: ['BOAT', 'SUN'],
  FROGSUNT: ['FROG', 'SUN'],
  CATSDOGUNE: ['CATS', 'DOG'],
  PIGSHENBUT: ['PIGS', 'HEN'],
};

const roundOf = (level: number, board: Board) => new StackRound({ level, board });

/** Spells a word from free rack tiles and makes it. */
function lay(r: StackRound, word: string) {
  for (const ch of word) {
    const i = [...r.rack].findIndex((c, k) => c === ch && r.free(k));
    expect(i, `${ch} of ${word}`).toBeGreaterThanOrEqual(0);
    expect(r.tapTile(i)).toBe(true);
  }
  return r.make();
}

function follow(r: StackRound, limit = 60) {
  for (let n = 0; n < limit && !r.done; n++) {
    const m: Move | null = r.nextMove();
    expect(m).not.toBeNull();
    if ('tile' in m!) expect(r.tapTile(m.tile)).toBe(true);
    else if ('make' in m!) expect(r.make().kind).toBe('made');
    else if ('back' in m!) expect(r.back().kind).not.toBe('nothing');
    else expect(r.go().kind).not.toBe('tip');
  }
  return r.done;
}

describe('Word Stack ladder', () => {
  it('is school levels 1 to 3 and grown-up level 4, each described', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 3 }, grownup: { min: 4, max: 4 } });
    for (const lv of [1, 2, 3, 4]) expect(describeLevel(lv)).toBe(BOARDS[lv].name);
    expect(new Set([1, 2, 3, 4].map(describeLevel)).size).toBe(4);
  });

  it('a seeded round picks one of the level’s boards, and an unknown level plays level 1', () => {
    expect(planRound(2, () => 0).board).toBe(BOARDS[2].boards[0]);
    expect(planRound(2, () => 0.99).board).toBe(BOARDS[2].boards[1]);
    expect(planRound(9, () => 0).level).toBe(1);
  });

  it('only reviewed everyday words make blocks, three to five letters', () => {
    for (const w of COMMON_THREE) {
      expect(w).toMatch(/^[A-Z]{3}$/);
      expect(EVERYDAY_THREE.has(w)).toBe(false);
    }
    for (const w of LONGER) {
      expect(w).toMatch(/^[A-Z]{4,5}$/);
      expect(EVERYDAY_THREE.has(w)).toBe(false);
    }
    expect([...WORDS].every((w) => EVERYDAY_THREE.has(w) || COMMON_THREE.has(w) || LONGER.has(w))).toBe(true);
  });

  it('the obvious reads on each rack are accepted words', () => {
    const reads: Record<string, string[]> = {
      CATSON: ['CAT', 'CATS', 'NOT', 'SON', 'COAST', 'COAT'],
      BUSOAT: ['BUS', 'BOAT', 'BOATS', 'OUT', 'ABOUT'],
      BOATSUNP: ['BOAT', 'BOATS', 'SUN', 'PANTS', 'PUT', 'BUT', 'OUT'],
      FROGSUNT: ['FROG', 'FROGS', 'SUN', 'NUT', 'FUN'],
      CATSDOGUNE: ['CAT', 'CATS', 'DOG', 'DOGS', 'SUN', 'AND', 'ONE', 'USE', 'NOT', 'OCEAN'],
      PIGSHENBUT: ['PIG', 'PIGS', 'HEN', 'BUT', 'THE', 'SHE', 'HIS', 'THEN', 'THIN', 'HUNT', 'PUSH'],
      COATSPWONSOC: ['COATS', 'COAST', 'TACOS', 'SPOON', 'CAT', 'CATS', 'COW', 'COWS', 'SNOW', 'SOON', 'NOW'],
      THREEPBGAWES: ['THREE', 'THERE', 'WHERE', 'WATER', 'BAG', 'GAP', 'PETS', 'BEST', 'WEB'],
    };
    for (const [rack, words] of Object.entries(reads)) {
      expect(
        every.some(([, , b]) => b.rack === rack),
        rack,
      ).toBe(true);
      for (const w of words) expect(rackWords(rack), `${w} on ${rack}`).toContain(w);
    }
  });
});

describe('a rigid block holds when supports stand on both sides of its middle', () => {
  const gap2: Board = { gap: 2, posts: [], rack: '' };
  const post: Board = { gap: 5, posts: [2], rack: '' };
  it('over a gap of two, three letters tip into it and four span it', () => {
    expect(holds(gap2, -1, 3)).toBe(false);
    expect(holds(gap2, -1, 4)).toBe(true);
  });
  it('two blocks can share a post where they meet', () => {
    expect(holds(post, -1, 3)).toBe(true);
    expect(holds(post, 2, 4)).toBe(true);
  });
  it('a block resting on one support only, past its middle or exactly under it, tips', () => {
    expect(holds(post, 3, 3)).toBe(false);
    expect(holds(post, 3, 4)).toBe(false);
    expect(holds(post, -1, 2)).toBe(false);
  });
  it('blocks lie one after another from a letter back on the near cliff', () => {
    expect(starts([3, 4, 2])).toEqual([-1, 2, 6]);
  });
});

describe.each(all)('%s', (_, level, b) => {
  it('every rack word is a reviewed word, and a bridge can be built', () => {
    expect(rackWords(b.rack).every((w) => WORDS.has(w))).toBe(true);
    const s = solve(b);
    expect(s).not.toBeNull();
    expect(finished(b, s!)).toBe(true);
  });

  it('the words read first along the rack do not make a bridge, so a better fit is worth finding', () => {
    const tries = FIRST_TRIES[b.rack];
    expect(tries, 'a first try is listed').toBeDefined();
    expect(b.rack.startsWith(tries[0])).toBe(true);
    const r = roundOf(level, b);
    for (const w of tries) expect(lay(r, w).kind).toBe('made');
    const out = r.go();
    expect(out.kind).toBe('tip');
    expect(r.misses).toBe(1);
  });

  it('the hint leads to a bridge from the start, and back out of the first tries', () => {
    expect(follow(roundOf(level, b))).toBe(true);
    const r = roundOf(level, b);
    for (const w of FIRST_TRIES[b.rack]) lay(r, w);
    expect(follow(r)).toBe(true);
    expect(r.misses).toBe(0);
  });
});

describe('a round', () => {
  const b = BOARDS[2].boards[0];

  it('accepts any bridge that holds: SUN then BOAT crosses', () => {
    const r = roundOf(2, b);
    expect(lay(r, 'SUN')).toEqual({ kind: 'made', word: 'SUN' });
    expect(lay(r, 'BOAT')).toEqual({ kind: 'made', word: 'BOAT' });
    expect(r.go()).toEqual({ kind: 'across' });
    expect(r.done && r.misses === 0 && r.hints === 0).toBe(true);
  });

  it('a non-word, a too-short word and an empty tray are free and keep the letters', () => {
    const r = roundOf(2, b);
    expect(r.make()).toEqual({ kind: 'empty' });
    r.tapTile(0);
    r.tapTile(1);
    expect(r.make()).toEqual({ kind: 'short' });
    r.tapTile(4);
    expect(r.make()).toEqual({ kind: 'notword', word: 'BOS' });
    expect(r.trayWord).toBe('BOS');
    expect(r.misses).toBe(0);
  });

  it('a tile is used once; the back arrow returns the last letter, then the last block', () => {
    const r = roundOf(2, b);
    lay(r, 'SUN');
    const sTile = r.blocks[0].tiles[0];
    expect(r.tapTile(sTile)).toBe(false);
    r.tapTile(0);
    expect(r.back()).toEqual({ kind: 'letter' });
    expect(r.back()).toEqual({ kind: 'unmake', word: 'SUN', uncross: false });
    expect(r.free(sTile)).toBe(true);
    expect(r.back()).toEqual({ kind: 'nothing' });
  });

  it('a bridge that holds but stops short is free; one that tips is a miss, and every second lights the next step', () => {
    const r = roundOf(2, b);
    lay(r, 'SUN');
    expect(r.go()).toEqual({ kind: 'short' });
    expect(r.blocks[0].settled).toBe(true);
    expect(r.misses).toBe(0);
    lay(r, 'TAP');
    const first = r.go();
    expect(first.kind).toBe('tip');
    expect(r.misses).toBe(1);
    expect(r.glowing).toBe(false);
    lay(r, 'TAP');
    const second = r.go();
    expect(second).toMatchObject({ kind: 'tip', word: 'TAP', glow: true });
    expect(r.hints).toBe(1);
    expect(r.glowing).toBe(true);
    expect(r.words).toEqual(['SUN']);
  });

  it('a tipping block brings back every block after it', () => {
    const r = roundOf(3, BOARDS[3].boards[1]);
    for (const w of ['PIGS', 'HEN', 'TUB']) lay(r, w);
    expect(r.go()).toMatchObject({ kind: 'tip', at: 1, word: 'HEN', after: 1 });
    expect(r.words).toEqual(['PIGS']);
    expect(r.free(r.rack.indexOf('T'))).toBe(true);
  });

  it('a word with no room before the bridge’s limit stays in the tray', () => {
    const big: Board = { gap: 2, posts: [], rack: 'BOATSCATS' };
    const r = roundOf(1, big);
    expect(lay(r, 'BOATS').kind).toBe('made');
    expect(-1 + 5 + 4).toBeGreaterThan(reachLimit(big));
    expect(lay(r, 'CATS')).toEqual({ kind: 'noroom', word: 'CATS' });
    expect(r.trayWord).toBe('CATS');
  });

  it('Show a hint counts one and lights a step', () => {
    const r = roundOf(1, BOARDS[1].boards[0]);
    expect(r.takeHint()).toEqual({ tile: 0 });
    expect(r.hints).toBe(1);
    expect(r.glowing).toBe(true);
  });
});

/** The grown-up rung's first read: a five-letter word that spans the top gap but strands the lower one. */
const TRAPS: Record<string, { trap: string; only: string }> = {
  COATSPWONSOC: { trap: 'COATS', only: 'SPOON' },
  THREEPBGAWES: { trap: 'THREE', only: 'WHERE' },
};

describe.each(twoGaps)('%s (two gaps, one rack)', (_, level, b) => {
  const lower = b.lower!;

  it('both gaps can be bridged from the one rack, the top by a five-letter word alone', () => {
    const plan = solveAll(b)!;
    expect(plan).not.toBeNull();
    expect(spanned(b, plan[0]) && spanned(lower, plan[1])).toBe(true);
    expect(leftOver(b.rack, [...plan[0], ...plan[1]]).length).toBe(
      b.rack.length - plan.flat().join('').length,
    );
    expect(rackWords(b.rack).every((w) => WORDS.has(w))).toBe(true);
    for (const row of bridges(b, b.rack)) expect(row.map((w) => w.length)).toEqual([5]);
  });

  it('several words span the top, but only one leaves letters for the lower bridge', () => {
    const tops = [...bridges(b, b.rack)].map((r) => r.join('+'));
    expect(tops.length).toBeGreaterThanOrEqual(4);
    const good = tops.filter((t) => !bridges(lower, leftOver(b.rack, t.split('+'))).next().done);
    expect(good).toEqual([TRAPS[b.rack].only]);
    expect(tops).toContain(TRAPS[b.rack].trap);
    expect(b.rack.startsWith(TRAPS[b.rack].trap)).toBe(true);
  });

  it('the first read crosses the top for free, then the hint takes it back and leads both frogs across', () => {
    const r = roundOf(level, b);
    expect(lay(r, TRAPS[b.rack].trap).kind).toBe('made');
    expect(r.go()).toEqual({ kind: 'crossed' });
    expect(r.crossed && r.span === 1 && !r.done).toBe(true);
    expect(solveAll(b, [r.wordsOf(0), []], true)).toBeNull();
    expect(r.nextMove()).toEqual({ back: true });
    expect(r.back()).toEqual({ kind: 'unmake', word: TRAPS[b.rack].trap, uncross: true });
    expect(r.crossed).toBe(false);
    expect(follow(r)).toBe(true);
    expect(r.misses).toBe(0);
    expect(r.wordsOf(0)).toEqual([TRAPS[b.rack].only]);
  });

  it('the hint leads across both gaps from the start', () => {
    const r = roundOf(level, b);
    expect(follow(r)).toBe(true);
    expect(r.wordsOf(1).length).toBeGreaterThan(0);
    expect(r.misses + r.hints).toBe(0);
  });

  it('blocks go over the lower gap once the top is crossed, and a block that tips there is a miss', () => {
    const r = roundOf(level, b);
    lay(r, TRAPS[b.rack].only);
    expect(r.go().kind).toBe('crossed');
    expect(r.at).toBe(-1);
    // A first block on the post, then a three-letter word that rests on the post alone.
    const first = solveAll(b, [r.wordsOf(0), []], true)![1][0];
    lay(r, first);
    const w = r.wrongWord()!;
    expect(holds(lower, r.at, w.length)).toBe(false);
    expect(lay(r, w).kind).toBe('made');
    expect(r.blocks.at(-1)!.span).toBe(1);
    expect(r.go().kind).toBe('tip');
    expect(r.misses).toBe(1);
    expect(r.wordsOf(0)).toEqual([TRAPS[b.rack].only]);
    expect(r.wordsOf(1)).toEqual([first]);
    expect(r.crossed).toBe(true);
  });
});

it('a scripted play’s wrong word tips on level 1', () => {
  for (const b of BOARDS[1].boards) {
    const r = roundOf(1, b);
    const w = r.wrongWord()!;
    expect(holds(b, -1, w.length)).toBe(false);
    lay(r, w);
    expect(r.go().kind).toBe('tip');
  }
});

it('a sticker shows one of its words, by seed', () => {
  expect(stickerWord(0)).toBe('BOAT');
  expect(stickerWord(4)).toBe(stickerWord(1));
});
