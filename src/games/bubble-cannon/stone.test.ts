import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  AIMS,
  AUTHORED,
  LEVELS,
  MAX_AIM,
  MIN_AIM,
  STONE,
  anchored,
  at,
  bubbles,
  coloursOn,
  describeLevel,
  dropOnly,
  friendsOn,
  group,
  isStone,
  jammed,
  keepOrLoad,
  letGo,
  loadNext,
  makeBoard,
  meetsPlan,
  neckAims,
  neighbours,
  parseBoard,
  planFor,
  roundBoards,
  shoot,
  solverShots,
  widestRun,
  type Board,
  type Cell,
  type Load,
} from './logic';

// Level 7, Stone bubbles (docs/definitions/bubble-cannon-stone-bubbles.md).
const key = (c: Cell) => c.r * 10 + c.c;
const plan = planFor(7);
const stones = (b: Board) => bubbles(b).filter((x) => x.colour === STONE);

describe('the stone', () => {
  it('parses as S, is never a colour on the board, and the cannon never loads it', () => {
    const b = AUTHORED[7].board;
    expect(isStone(at(b, { r: 3, c: 0 }))).toBe(true);
    expect(stones(b)).toHaveLength(8);
    expect(coloursOn(b)).not.toContain(STONE);
    for (let seed = 1; seed <= 20; seed++) expect(loadNext(b, new Rng(seed))).not.toBe(STONE);
    for (const x of stones(b)) expect(x.friend).toBeUndefined();
  });

  it('is never part of a colour group, and no shot pops one', () => {
    const b = AUTHORED[7].board;
    for (const x of bubbles(b))
      if (x.colour !== STONE) expect(group(b, x).every((c) => !isStone(at(b, c)))).toBe(true);
    for (const x of stones(b)) expect(group(b, x)).toEqual([]);
    for (const load of ['red', 'blue', 'yellow', 'rainbow'] as Load[])
      for (const a of AIMS.filter((_, i) => i % 3 === 0))
        expect(shoot(b, load, a).popped.some((x) => x.colour === STONE)).toBe(false);
  });

  it('falls with what its holder held, and stays when the beam still holds it', () => {
    // A stone (1,2) hangs only from a blue pair on the beam and holds a duck; another stone (1,0) hangs from the beam's red.
    const b = parseBoard(['R B B . . . .', 'S . S . . .', '. . Yd . . . .']);
    const shot = AIMS.map((a) => shoot(b, 'blue', a)).find((s) => s.popped.length >= 2)!;
    expect(shot).toBeDefined();
    expect(shot.popped.every((x) => x.colour === 'blue')).toBe(true);
    expect(shot.dropped.map((x) => [x.r, x.c, x.colour]).sort()).toEqual([
      [1, 2, STONE],
      [2, 2, 'yellow'],
    ]);
    expect(shot.friendsDown.map((x) => x.friend)).toEqual(['duck']);
    expect(isStone(at(shot.board, { r: 1, c: 0 }))).toBe(true);
    const held = anchored(shot.board);
    for (const x of bubbles(shot.board)) expect(held.has(key(x))).toBe(true);
  });

  it('a rainbow whose first contact is a stone bursts and leaves the board unchanged, and is never a miss', () => {
    // A lone stone hanging from the beam, straight above the cannon.
    const b = parseBoard(['. . . S . . .']);
    const s = shoot(b, 'rainbow', 90);
    expect(s.path.contact.touched).toEqual({ r: 0, c: 3 });
    expect(s.cell).toBeNull();
    expect(s.drifted).toBe(false);
    expect(s.touchedOwn).toBe(true);
    expect(s.board).toEqual(b);
  });
});

describe('the authored board', () => {
  it('meets the filter: both friends drop-only, an 11° blue neck window, and the solver in 2 shots', () => {
    const r = AUTHORED[7];
    expect(meetsPlan(plan, r)).toBe(true);
    for (const f of friendsOn(r.board)) expect(dropOnly(r.board, f)).toBe(true);
    expect(widestRun(neckAims(r.board, 'blue', r.necks!))).toBe(11);
    expect(solverShots(r.board, 'blue', plan.cap)).toBe(2);
  });
});

describe('seeded boards', () => {
  it('meet the plan over 50 seeds and never fall back to the authored board', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const r = makeBoard(7, 1, new Rng(seed));
      expect(r.fallback, `seed ${seed}`).toBeUndefined();
      expect(meetsPlan(plan, r), `seed ${seed}`).toBe(true);
      expect(stones(r.board).length).toBeGreaterThan(0);
      // Every friend sits on a shelf: no empty cell in the row below touches it.
      for (const f of friendsOn(r.board))
        for (const n of neighbours(f.r, f.c))
          if (n.r === f.r + 1) expect(at(r.board, n), `seed ${seed}`).not.toBeNull();
      expect(solverShots(r.board, r.first, plan.cap)).toBeLessThanOrEqual(plan.cap);
    }
  });

  it('are the same for the same seed', () => {
    expect(roundBoards(7, new Rng(4))).toEqual(roundBoards(7, new Rng(4)));
  });
});

describe('letting go with stones', () => {
  it('random play at level 7 always finishes a board: every friend comes down, or the beam lets go', () => {
    const stuck: string[] = [];
    let lets = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const rng = new Rng(seed * 53 + 7);
      let b: Board = makeBoard(7, 1, rng).board;
      let load: Load = loadNext(b, rng);
      let waiting: Load = loadNext(b, rng);
      let shots = 0;
      while (friendsOn(b).length && !jammed(b) && shots < 120) {
        b = shoot(b, load, MIN_AIM + rng.next() * (MAX_AIM - MIN_AIM)).board;
        shots++;
        load = keepOrLoad(b, waiting, rng);
        waiting = loadNext(b, rng);
      }
      if (friendsOn(b).length && !jammed(b)) stuck.push(`seed ${seed}`);
      if (jammed(b)) {
        lets++;
        const out = letGo(b);
        expect(out.friends.length).toBe(friendsOn(b).length);
        expect(bubbles(out.board)).toHaveLength(0);
      }
    }
    expect(stuck).toEqual([]);
    expect(lets).toBeGreaterThanOrEqual(0);
  });
});

describe('level 7 in the ladder', () => {
  it('is Stone bubbles, school only, straight after Drop the bunch, with no level renumbered', () => {
    expect(describeLevel(7)).toBe('Stone bubbles');
    expect(plan).toMatchObject({
      kind: 'stone',
      rows: 5,
      colours: 3,
      floor: 10,
      cap: 6,
      friends: 2,
      counts: true,
    });
    expect(plan.instruct).toBe('bubble-cannon.instruct-stone');
    expect(LEVELS.school).toEqual({ min: 2, max: 7, order: [2, 3, 4, 7, 5] });
    expect(LEVELS.prek).toEqual({ min: 1, max: 4 });
    expect(LEVELS.preschool).toEqual({ min: 1, max: 2 });
    expect(LEVELS.grownup).toEqual({ min: 5, max: 6 });
  });
});
