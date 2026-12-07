import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder } from '../../progress/difficulty';
import {
  AIMS,
  bankRound,
  coloursOn,
  describeLevel,
  LEVELS,
  planFor,
  friendsOn,
  meetsPar,
  parAim,
  parLoad,
  parPlay,
  parQueue,
  parseBoard,
  parShots,
  parStart,
  parStep,
  PAR_FLOOR,
  roundBoards,
  shoot,
  useful,
  wideOutcomes,
  type Load,
} from './logic';
import { PAR_BANK } from './par';

/**
 * Level 6, Fewest shots (docs/definitions/bubble-cannon-fewest-shots.md): the frozen bank, the loading rule and the
 * reference player's par. The pinned pars move only with a model change, which bumps the bank's version.
 */
const PINNED = { version: 1, pars: [6, 5, 6, 5, 6, 5, 5, 4, 6, 6, 5, 5] };

describe('the par bank', () => {
  it('holds twelve boards, each meeting the filter, with the pinned pars', () => {
    expect(PAR_BANK.version).toBe(PINNED.version);
    expect(PAR_BANK.boards).toHaveLength(12);
    expect(PAR_BANK.boards.map(parShots)).toEqual(PINNED.pars);
    for (const e of PAR_BANK.boards) expect(meetsPar(e), e.rows.join('/')).toBe(true);
    expect(new Set(PAR_BANK.boards.map((e) => e.rows.join('/'))).size).toBe(12);
  });

  it('has queues of twelve with every colour at least twice', () => {
    for (const e of PAR_BANK.boards) {
      const q = parQueue(e);
      expect(q).toHaveLength(12);
      for (const k of ['red', 'blue', 'yellow', 'green'])
        expect(q.filter((x) => x === k).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('gives the first loaded colour a working aim on every board', () => {
    for (const e of PAR_BANK.boards) {
      const b = parseBoard(e.rows);
      const { load } = parStart(b, parQueue(e));
      expect(load).not.toBe('rainbow');
      expect(AIMS.some((a) => useful(b, load, a))).toBe(true);
    }
  });

  it('replays the reference aims through shoot and the loading rule to finish in exactly par, every shot 6° wide', () => {
    for (const e of PAR_BANK.boards) {
      const aims = parPlay(e)!;
      const queue = parQueue(e);
      let b = parseBoard(e.rows);
      let s = parStart(b, queue);
      for (const a of aims) {
        // The aim sits inside a stretch at least PAR_FLOOR wide that gives the same outcome.
        const o = wideOutcomes(b, s.load).find((w) => w.aim === a);
        expect(o?.width).toBeGreaterThanOrEqual(PAR_FLOOR);
        b = shoot(b, s.load, a).board;
        if (friendsOn(b).length) s = parStep(b, queue, s);
      }
      expect(friendsOn(b)).toHaveLength(0);
      expect(aims.length).toBe(parShots(e));
    }
  });
});

describe('the loading rule', () => {
  const e = PAR_BANK.boards[0];
  const b = parseBoard(e.rows);
  const queue = parQueue(e);

  it('only returns a colour on the board with a working aim, and is the same for the same board and position', () => {
    for (let pos = 0; pos < 12; pos++) {
      const a = parLoad(b, queue, pos);
      expect(a).toEqual(parLoad(b, queue, pos));
      expect(a.load).not.toBe('rainbow');
      expect(coloursOn(b)).toContain(a.load);
      expect(AIMS.some((x) => useful(b, a.load, x))).toBe(true);
      // It moves past the colour it took.
      expect(queue[(a.pos + 11) % 12]).toBe(a.load);
    }
  });

  it('skips colours not on the board and wraps round, leaving them in the queue', () => {
    const one = parseBoard(['R R B B Y Y R']);
    const q = parQueue({ rows: [], queue: 'GGGYYYBBBRRR' });
    // Green is not on the board; yellow is next.
    expect(parLoad(one, q, 0)).toEqual({ load: 'yellow', pos: 4 });
    // From the reds at the end it wraps past the greens.
    expect(parLoad(one, q, 10)).toEqual({ load: 'red', pos: 11 });
    expect(parLoad(one, q, 11)).toEqual({ load: 'red', pos: 0 });
  });

  it('loads the rainbow, position unchanged, when nothing in the queue works', () => {
    const q = parQueue({ rows: [], queue: 'GGGGGGGGGGGG' });
    expect(parLoad(parseBoard(['R R B B Y Y R']), q, 5)).toEqual({ load: 'rainbow' as Load, pos: 5 });
  });

  it('keeps the waiting colour when it still works and drops it otherwise', () => {
    const s = parStart(b, queue);
    expect(parStep(b, queue, s)).toMatchObject({ load: s.waiting, dropped: false });
    const gone = parseBoard(['R R B B . . R']);
    const dropped = parStep(gone, queue, { ...s, waiting: 'yellow' });
    expect(dropped.dropped).toBe(true);
    expect(dropped.load).not.toBe('yellow');
  });

  it('gives the same loads for the same shots (no randomness)', () => {
    const run = () => {
      let board = b;
      let s = parStart(board, queue);
      const seen: Load[] = [s.load, s.waiting];
      for (let i = 0; i < 4 && friendsOn(board).length; i++) {
        const a = parAim(board, s.load)!;
        board = shoot(board, s.load, a).board;
        s = parStep(board, queue, s);
        seen.push(s.load, s.waiting);
      }
      return seen;
    };
    expect(run()).toEqual(run());
  });
});

describe('level 6 rounds', () => {
  it('draws two different bank boards a round, each restored as drawn', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rounds = roundBoards(6, new Rng(seed));
      expect(rounds).toHaveLength(2);
      expect(rounds[0].par!.index).not.toBe(rounds[1].par!.index);
      for (const r of rounds) {
        expect(r.board).toEqual(parseBoard(PAR_BANK.boards[r.par!.index].rows));
        expect(r.par!.par).toBe(PINNED.pars[r.par!.index]);
        expect(r.first).toBe(parStart(r.board, r.par!.queue).load);
      }
    }
  });

  it('a restart (a fresh draw of the same board) gives the board and queue back unchanged', () => {
    const r = bankRound(3);
    r.board.cells[0][0] = null;
    const again = bankRound(3);
    expect(again.board).toEqual(parseBoard(PAR_BANK.boards[3].rows));
    expect(again.par!.queue).toEqual(parQueue(PAR_BANK.boards[3]));
  });

  it('the glow aim is the reference player’s, and it pops something', () => {
    for (const e of PAR_BANK.boards) {
      const b = parseBoard(e.rows);
      const { load } = parStart(b, parQueue(e));
      const a = parAim(b, load)!;
      expect(a).toBe(parPlay(e)![0]);
      expect(shoot(b, load, a).popped.length).toBeGreaterThan(0);
    }
  });
});

describe('level 6 plan and bands', () => {
  it('is Fewest shots, for grown-ups only, warming up on level 5', () => {
    const plan = planFor(6);
    expect(plan).toMatchObject({ kind: 'par', floor: PAR_FLOOR, counts: true, friends: 4 });
    expect(plan.instruct).toBe('bubble-cannon.instruct-par');
    expect(describeLevel(6)).toBe('Fewest shots');
    expect(LEVELS.grownup).toEqual({ min: 5, max: 6 });
    for (const [band, range] of Object.entries(LEVELS))
      if (band !== 'grownup') expect(levelsInOrder(range!), band).not.toContain(6);
  });
});
