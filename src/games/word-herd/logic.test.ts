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
  walkAll,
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
  it('is school levels 1–3 and grown-up level 4, each described', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 3 }, grownup: { min: 4, max: 4 } });
    for (const lv of [1, 2, 3, 4]) expect(describeLevel(lv)).toBe(LEVEL_PENS[lv].name);
  });

  it('has two pens a level, so a replay is a fresh pen', () => {
    for (const lv of [1, 2, 3, 4]) {
      const a = planRound(lv, () => 0.1).board;
      const b = planRound(lv, () => 0.9).board;
      expect(a.herds[0] === b.herds[0] && a.shelter === b.shelter).toBe(false);
    }
  });
});

describe.each(plans)('%s', (_, plan) => {
  const b = plan.board;

  it('has a herd, a shelter and its stumps on grass', () => {
    expect(b.herds[0]).toBeGreaterThanOrEqual(0);
    expect(b.shelter).toBeGreaterThanOrEqual(0);
    expect(b.herds[0]).not.toBe(b.shelter);
    for (const s of b.stumps) expect(b.rocks.has(s) || s === b.shelter || b.herds.includes(s)).toBe(false);
    // Two herds only on the grown-up rung, never on each other.
    expect(b.herds.length).toBe(plan.keep ? 2 : 1);
    expect(new Set([...b.herds, b.shelter]).size).toBe(b.herds.length + 1);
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
    // The grown-up rack is exactly CALL and WAIT: a standing WAIT keeping its letters is the choice there.
    const used = new Set(plan.calls.join(''));
    if (plan.keep) expect([...b.rack].sort().join('')).toBe([...'CALLWAIT'].sort().join(''));
    else expect(b.rack.some((l) => !used.has(l))).toBe(true);
  });

  it('can be solved, and asks what the level says', () => {
    const best = solve(b, plan.calls, b.herds, new Set(), plan.keep);
    expect(best).not.toBeNull();
    const callOnly = solve(b, ['CALL'], b.herds, new Set(), plan.keep);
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
    expect(round.herds.every((h) => h === b.shelter)).toBe(true);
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
    expect(round.tapBell('up')).toMatchObject({ kind: 'walk', held: [stump] });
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
    expect(round.back()).toEqual({ kind: 'unwalk', from: [stump], to: [start], restored: [stump] });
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
    expect(walk(b, b.herds[0], 'up', new Set()).to).toBe(cellIndex({ c: 0, r: 0 }));
    // Along the top row into the shelter, which stops it.
    expect(walk(b, cellIndex({ c: 0, r: 0 }), 'right', new Set()).to).toBe(b.shelter);
    // Up the third column the rock stops it below.
    expect(walk(b, cellIndex({ c: 2, r: 4 }), 'up', new Set()).to).toBe(cellIndex({ c: 2, r: 2 }));
    expect(walk(b, b.herds[0], 'up', new Set([cellIndex({ c: 0, r: 2 })])).held).toBe(
      cellIndex({ c: 0, r: 2 }),
    );
  });
});

describe('Word Herd grown-up rung (level 4)', () => {
  const pens = [0.1, 0.9].map((r) => planRound(4, () => r));
  const free = (round: HerdRound, l: string) =>
    round.board.rack.findIndex((x, j) => x === l && !round.tray.includes(j) && !round.kept.has(j));
  const spell = (round: HerdRound, word: string) => {
    for (const l of word) round.tapTile(free(round, l));
  };

  it.each(pens.map((p, i) => [i ? 'B' : 'A', p] as const))('pen %s: the kept letters matter', (_, plan) => {
    const b = plan.board;
    const kept = solve(b, plan.calls, b.herds, new Set(), true)!;
    const loose = solve(b, plan.calls, b.herds, new Set(), false)!;
    // With letters coming back after every call the pen takes fewer calls, by standing two WAITs at once.
    expect(loose.length).toBeLessThan(kept.length);
    expect(kept.length).toBeGreaterThanOrEqual(6);
  });

  it.each(pens.map((p, i) => [i ? 'B' : 'A', p] as const))(
    'pen %s: one herd stops the other, and a WAIT holds one while the other walks on',
    (_, plan) => {
      const b = plan.board;
      let herds = [...b.herds];
      let waits = new Set<number>();
      let blocks = false,
        holds = false;
      for (const a of solve(b, plan.calls, b.herds, new Set(), true)!) {
        if (a.call === 'WAIT') {
          waits.add(a.stump);
          continue;
        }
        const m = walkAll(b, herds, a.side, waits);
        herds.forEach((h, i) => {
          if (h !== b.shelter && m.steps[i].held < 0 && walk(b, h, a.side, waits).to !== m.to[i])
            blocks = true;
        });
        m.steps.forEach((s, i) => {
          if (s.held >= 0 && m.steps[1 - i].path.length > 0) holds = true;
        });
        herds = m.to;
        waits = m.waits;
      }
      expect(blocks).toBe(true);
      expect(holds).toBe(true);
    },
  );

  it('the nearer herd walks first, and the one behind stops against it', () => {
    // Pen A: the white herd at (2, 1), the brown herd at (3, 0) against the top fence.
    const b = pens[0].board;
    const m = walkAll(b, b.herds, 'right', new Set());
    // Called right, the white herd walks to (3, 1); the brown herd is already at the fence.
    expect(m.to).toEqual([cellIndex({ c: 3, r: 1 }), cellIndex({ c: 3, r: 0 })]);
    // Called up, the brown herd is at the fence and the white herd stops right below it: nothing moves.
    expect(walkAll(b, m.to, 'up', new Set()).moved).toBe(false);
    // Called down, the white herd (nearer the bottom) walks first and the brown herd follows to stop on top of it.
    const down = walkAll(b, m.to, 'down', new Set());
    expect(down.to).toEqual([cellIndex({ c: 3, r: 4 }), cellIndex({ c: 3, r: 3 })]);
  });

  it('a standing WAIT keeps its tiles until a herd stops on it, and the back arrow gives them back', () => {
    const round = new HerdRound(pens[0]);
    const stump = round.board.stumps[0];
    spell(round, 'WAIT');
    expect(round.tapStump(stump)).toMatchObject({ kind: 'wait', stump });
    expect(round.kept.size).toBe(4);
    // The rack has one W: a second WAIT cannot be spelled while this one stands, so W is a miss.
    expect(free(round, 'W')).toBe(-1);
    // CALL still can: the second A is free.
    spell(round, 'CALL');
    expect(round.ready).toBe('CALL');
    round.back();
    round.back();
    round.back();
    round.back();
    expect(round.back()).toMatchObject({ kind: 'unwait', stump });
    expect(round.kept.size).toBe(0);
  });

  it('undo after a walk that used a WAIT puts both herds back and the WAIT, with its tiles, on its stump', () => {
    const round = new HerdRound(pens[0]);
    const start = [...round.herds];
    // Follow the hints until a walk uses a WAIT.
    for (let n = 0; n < 60 && !round.done; n++) {
      const before = round.history.length;
      const out = (() => {
        const m = round.nextMove()!;
        if ('tile' in m) return round.tapTile(m.tile);
        if ('side' in m) return round.tapBell(m.side);
        if ('stump' in m) return round.tapStump(m.stump);
        return round.back();
      })();
      if (out.kind === 'walk' && out.held.length) {
        const keptBefore = round.kept.size;
        expect(keptBefore).toBe(0);
        const herdsNow = [...round.herds];
        expect(round.back()).toMatchObject({ kind: 'unwalk', from: herdsNow, restored: out.held });
        expect(round.waits.has(out.held[0])).toBe(true);
        expect(round.kept.size).toBe(4);
        expect(round.history.length).toBe(before);
        expect(round.herds).not.toEqual(herdsNow);
        return;
      }
    }
    expect.unreachable(`no walk used a WAIT from ${start}`);
  });

  it('a herd in the barn stays there and stops nothing; the round ends with both inside', () => {
    for (const plan of pens) {
      const round = new HerdRound(plan);
      let first = -1;
      for (let n = 0; n < 60 && !round.done; n++) {
        const m = round.nextMove()!;
        if ('tile' in m) round.tapTile(m.tile);
        else if ('side' in m) round.tapBell(m.side);
        else if ('stump' in m) round.tapStump(m.stump);
        else round.back();
        const home = round.herds.filter((h) => h === plan.board.shelter).length;
        if (home === 1 && first < 0) first = n;
        if (first >= 0) expect(home).toBeGreaterThanOrEqual(1);
      }
      expect(round.done).toBe(true);
      expect(first).toBeGreaterThanOrEqual(0);
    }
  });
});
