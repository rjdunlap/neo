import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { MINIS } from './clues';
import { couchPlan, couchStart, couchStep, type CouchState } from './couch';
import { makeGrown, makeMini, type GrownPuzzle } from './grown';
import { key, lettersOf, planFor } from './logic';

const play = (p: GrownPuzzle, planted?: string) => {
  let s: CouchState = couchStart(p);
  let presses = 0;
  for (let a = couchPlan(p, s, planted); a && presses < 5000; a = couchPlan(p, s, planted)) {
    s = couchStep(p, s, a).state;
    presses++;
  }
  return { s, presses };
};

describe('crossword couch rules and bot', () => {
  const grids = [
    ...MINIS.map((m) => makeMini(m)),
    ...Array.from({ length: 50 }, (_, i) => makeGrown(planFor(5), new Rng(i))),
  ];

  it('the bot finishes every mini and 50 level 5 grids with exactly one miss and no hints', () => {
    for (const p of grids) {
      const keys = [...lettersOf(p.words).keys()];
      const { s, presses } = play(p, keys[Math.floor(keys.length / 2)]);
      expect(s.solved, p.id).toBe(true);
      expect(s.misses, p.id).toBe(1);
      expect(s.hints).toBe(0);
      // Through the wheel, a 5 by 5 mini stays a reasonable number of presses.
      expect(presses / keys.length).toBeLessThan(9);
    }
  });

  it('a clean bot run has no miss', () => {
    for (const p of grids.slice(0, 5)) expect(play(p).s.misses).toBe(0);
  });

  it('the wheel opens on the last letter written, writes, moves on and closes at the end of the word', () => {
    const p = makeMini(MINIS[0]);
    let s = couchStart(p);
    s = couchStep(p, s, { type: 'bottom' }).state;
    expect(s.wheel).toBe('a');
    s = couchStep(p, s, { type: 'move', move: 'right' }).state;
    expect(s.wheel).toBe('b');
    const first = s.cursor.key;
    s = couchStep(p, s, { type: 'bottom' }).state;
    expect(s.fills.get(first)).toBe('b');
    expect(s.cursor.key).not.toBe(first);
    expect(s.wheel).toBe('b');
    s = couchStep(p, s, { type: 'top' }).state;
    expect(s.wheel).toBeNull();
    // A letter key writes from the grid and leaves the wheel closed.
    s = couchStep(p, s, { type: 'letter', letter: 'Q' }).state;
    expect(s.wheel).toBeNull();
    expect([...s.fills.values()]).toContain('q');
  });

  it('erasing keeps the wheel open on the square it lands on', () => {
    const p = makeMini(MINIS[0]);
    let s = couchStep(p, couchStart(p), { type: 'bottom' }).state;
    s = couchStep(p, s, { type: 'bottom' }).state;
    s = couchStep(p, s, { type: 'erase' }).state;
    expect(s.wheel).not.toBeNull();
    expect(s.fills.size).toBe(0);
  });

  it('a locked square opens the wheel on the word’s next open square; help counts a hint', () => {
    const p = makeMini(MINIS[0]);
    let s = couchStart(p);
    const start = s.cursor.key;
    s = couchStep(p, s, { type: 'help' }).state;
    expect(s.hints).toBe(1);
    const locked = [...s.revealed][0];
    s = { ...s, cursor: { key: locked, dir: s.cursor.dir } };
    s = couchStep(p, s, { type: 'bottom' }).state;
    expect(s.cursor.key).not.toBe(locked);
    expect(s.wheel).not.toBeNull();
    const across = p.words
      .filter((w) => w.dir === 'across')
      .sort((a, b) => a.row - b.row || a.col - b.col)[0];
    expect(start).toBe(key(across.row, across.col));
  });
});
