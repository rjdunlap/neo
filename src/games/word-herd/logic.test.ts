import { describe, expect, it } from 'vitest';
import {
  HerdRound,
  LEVELS,
  LEVEL_PENS,
  SIDES,
  cellIndex,
  describeLevel,
  planRound,
  solve,
  walk,
  type Move,
  type Plan,
} from './logic';

const plans: [string, Plan][] = Object.keys(LEVEL_PENS).flatMap((k) =>
  [0.1, 0.9].map((r) => {
    const p = planRound(Number(k), () => r);
    return [`level ${k} pen ${r < 0.5 ? 'A' : 'B'}`, p] as [string, Plan];
  }),
);

/** Taps one move on a round. */
function touch(round: HerdRound, m: Move) {
  if ('tile' in m) return round.tapTile(m.tile);
  if ('side' in m) return round.tapBell(m.side);
  if ('stump' in m) return round.tapStump(m.stump);
  return round.back();
}

/** Follows the hints until the herd is home; the number of taps it took. */
function followHints(round: HerdRound, limit = 80) {
  let n = 0;
  while (!round.done && n < limit) {
    const m = round.nextMove();
    expect(m).not.toBeNull();
    touch(round, m!);
    n++;
  }
  return n;
}

describe('Word Herd ladder', () => {
  it('is school levels 1–3, each described', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 3 } });
    for (const lv of [1, 2, 3]) expect(describeLevel(lv)).toBe(LEVEL_PENS[lv].name);
  });

  it('has two pens a level, so a replay is a fresh pen', () => {
    for (const lv of [1, 2, 3]) {
      const a = planRound(lv, () => 0.1).board;
      const b = planRound(lv, () => 0.9).board;
      expect(a.herd === b.herd && a.shelter === b.shelter).toBe(false);
    }
  });
});

describe.each(plans)('%s', (_, plan) => {
  const b = plan.board;

  it('has a herd, a shelter and its stumps on grass', () => {
    expect(b.herd).toBeGreaterThanOrEqual(0);
    expect(b.shelter).toBeGreaterThanOrEqual(0);
    expect(b.herd).not.toBe(b.shelter);
    for (const s of b.stumps) expect(b.rocks.has(s) || s === b.shelter || s === b.herd).toBe(false);
    expect(b.stumps.length > 0).toBe(plan.calls.includes('WAIT'));
  });

  it('lets the rack spell every call, with letters left over to choose from', () => {
    for (const call of plan.calls) {
      const left = [...b.rack];
      for (const l of call) {
        const i = left.indexOf(l);
        expect(i, `${call} needs ${l}`).toBeGreaterThanOrEqual(0);
        left.splice(i, 1);
      }
    }
    const used = new Set(plan.calls.join(''));
    expect(b.rack.some((l) => !used.has(l))).toBe(true);
  });

  it('can be solved, and asks what the level says', () => {
    const best = solve(b, plan.calls, b.herd, new Set());
    expect(best).not.toBeNull();
    const callOnly = solve(b, ['CALL'], b.herd, new Set());
    if (plan.level === 1) {
      expect(callOnly!.length).toBeGreaterThanOrEqual(2);
    } else {
      // Without a WAIT the herd never gets there.
      expect(callOnly).toBeNull();
      expect(best!.some((a) => a.call === 'WAIT')).toBe(true);
    }
    // Level 3 needs a walk before the WAIT is any use.
    if (plan.level === 3) expect(best![0].call).toBe('CALL');
  });

  it('hints lead all the way home from the start', () => {
    const round = new HerdRound(plan);
    followHints(round);
    expect(round.done).toBe(true);
    expect(round.herd).toBe(b.shelter);
    expect(round.misses).toBe(0);
  });

  it('hints lead home after wandering taps, a stray WAIT and a half-spelled call', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let s = seed;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const round = new HerdRound(plan);
      for (let k = 0; k < 30 && !round.done; k++) {
        const pick = rnd();
        if (pick < 0.55) round.tapTile(Math.floor(rnd() * b.rack.length));
        else if (pick < 0.8) round.tapBell(SIDES[Math.floor(rnd() * 4)]);
        else if (pick < 0.9 && b.stumps.length) round.tapStump(b.stumps[Math.floor(rnd() * b.stumps.length)]);
        else round.back();
      }
      if (round.done) continue;
      followHints(round);
      expect(round.done, `seed ${seed}`).toBe(true);
    }
  });
});

describe('Word Herd rules', () => {
  const level = (lv: number, r = 0.1) => new HerdRound(planRound(lv, () => r));
  const spell = (round: HerdRound, word: string) => {
    for (const l of word) {
      const i = round.board.rack.findIndex((x, j) => x === l && !round.tray.includes(j));
      round.tapTile(i);
    }
  };

  it('builds a call letter by letter, and a letter no call goes on with is a miss', () => {
    const round = level(1);
    const t = round.board.rack.indexOf('T');
    expect(round.tapTile(t)).toMatchObject({ kind: 'wrong', letter: 'T', glow: false });
    expect(round.misses).toBe(1);
    expect(round.tray).toEqual([]);
    const c = round.board.rack.indexOf('C');
    expect(round.tapTile(c)).toMatchObject({ kind: 'letter', spelled: 'C' });
    // B goes on with nothing after C: the second miss lights the next letter.
    const out = round.tapTile(round.board.rack.indexOf('B'));
    expect(out).toMatchObject({ kind: 'wrong', glow: true });
    expect(round.hints).toBe(1);
    expect(round.glowing).toBe(true);
    expect(round.nextMove()).toEqual({ tile: round.board.rack.indexOf('A') });
  });

  it('only hears WAIT from level 2', () => {
    const round = level(1);
    expect(round.tapTile(round.board.rack.indexOf('C'))).toMatchObject({ kind: 'letter' });
    round.back();
    const r2 = level(2);
    expect(r2.tapTile(r2.board.rack.indexOf('W'))).toMatchObject({ kind: 'letter' });
    expect(level(1).plan.calls).toEqual(['CALL']);
  });

  it('a bell needs CALL in the tray; a bell with a rock or the fence right there moves nothing and keeps the call', () => {
    // Level 1 pen A: the herd starts in the bottom-left corner.
    const round = level(1);
    expect(round.tapBell('up')).toEqual({ kind: 'spellcall' });
    spell(round, 'CALL');
    expect(round.ready).toBe('CALL');
    expect(round.tapBell('left')).toEqual({ kind: 'blocked', side: 'left', by: 'fence' });
    expect(round.ready).toBe('CALL');
    expect(round.misses).toBe(0);
    const out = round.tapBell('up');
    expect(out).toMatchObject({ kind: 'walk', home: false });
    expect(round.herd).toBe(cellIndex({ c: 0, r: 0 }));
    expect(round.tray).toEqual([]);
  });

  it('a WAIT on a stump stops the herd there, once', () => {
    // Level 2 pen A: the stump is right above the herd and the shelter left of the stump.
    const round = level(2);
    const stump = round.board.stumps[0];
    expect(round.tapStump(stump)).toEqual({ kind: 'spellwait' });
    spell(round, 'WAIT');
    expect(round.tapStump(stump)).toEqual({ kind: 'wait', stump });
    expect(round.waits.has(stump)).toBe(true);
    spell(round, 'CALL');
    expect(round.tapBell('up')).toMatchObject({ kind: 'walk', held: stump });
    expect(round.herd).toBe(stump);
    expect(round.waits.size).toBe(0);
    spell(round, 'CALL');
    expect(round.tapBell('left')).toMatchObject({ kind: 'walk', home: true });
    expect(round.done).toBe(true);
  });

  it('the back arrow takes letters off, then undoes walks (giving back a spent WAIT) and WAITs', () => {
    const round = level(2);
    const stump = round.board.stumps[0];
    const start = round.herd;
    spell(round, 'WAIT');
    round.tapStump(stump);
    spell(round, 'CALL');
    round.tapBell('up');
    spell(round, 'CA');
    expect(round.back()).toEqual({ kind: 'letter', letter: 'A' });
    expect(round.back()).toEqual({ kind: 'letter', letter: 'C' });
    expect(round.back()).toEqual({ kind: 'unwalk', from: stump, to: start, restored: stump });
    expect(round.waits.has(stump)).toBe(true);
    expect(round.back()).toEqual({ kind: 'unwait', stump });
    expect(round.waits.size).toBe(0);
    expect(round.back()).toEqual({ kind: 'nothing' });
    expect(round.misses + round.hints).toBe(0);
  });

  it('a hint backs out of a call the way does not need', () => {
    const round = level(2);
    // The first move is a WAIT; CALL in the tray is off the way.
    spell(round, 'CA');
    expect(round.nextMove()).toEqual({ back: true });
  });

  it('wrongTile names a letter that would be a miss', () => {
    const round = level(3);
    const i = round.wrongTile()!;
    expect(round.tapTile(i).kind).toBe('wrong');
  });

  it('walk stops at a rock, the fence, the shelter or a WAIT', () => {
    const b = planRound(1, () => 0.1).board;
    // From the bottom-left corner up the first column to the top.
    expect(walk(b, b.herd, 'up', new Set()).to).toBe(cellIndex({ c: 0, r: 0 }));
    // Along the top row into the shelter, which stops it.
    expect(walk(b, cellIndex({ c: 0, r: 0 }), 'right', new Set()).to).toBe(b.shelter);
    // Up the third column the rock stops it below.
    expect(walk(b, cellIndex({ c: 2, r: 4 }), 'up', new Set()).to).toBe(cellIndex({ c: 2, r: 2 }));
    expect(walk(b, b.herd, 'up', new Set([cellIndex({ c: 0, r: 2 })])).held).toBe(cellIndex({ c: 0, r: 2 }));
  });
});
