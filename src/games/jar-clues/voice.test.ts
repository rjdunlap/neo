import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CLUES,
  clueLines,
  fault,
  faultLine,
  fresh,
  hint,
  hintLine,
  makeBoard,
  planFor,
  toggled,
} from './logic';
import { VOICE } from './voice';

const has = (key: string) => key in VOICE;

describe('Jar Clues voice', () => {
  it('has the closed list: one line per clue, the either and picture-clue lines, the fault, hint and stage lines, and no slots', () => {
    const keys = Object.keys(VOICE);
    expect(keys.filter((k) => k.startsWith('jarclues.clue.')).length).toBe(CLUES.length + 2);
    for (const k of [
      'game.jar-clues',
      'jarclues.start',
      'jarclues.guess',
      'jarclues.fault.standing',
      'jarclues.fault.crossed',
      'jarclues.fault.either',
      'jarclues.clue.either',
      'jarclues.clue.jar',
      'jarclues.reading.more',
      'jarclues.reading.less',
      'jarclues.fault.on-mark',
      'jarclues.hint.holds',
      'jarclues.last',
      'jarclues.holds',
      'jarclues.close',
    ])
      expect(has(k), k).toBe(true);
    expect(
      Object.values(VOICE)
        .flat()
        .filter((t) => t.includes('{')),
    ).toEqual([]);
  });

  it('has a line for every clue, fault and hint a board can produce', () => {
    const used = new Set<string>([hintLine(null)]);
    const rng = new Rng(5);
    for (const level of [1, 2, 3, 4, 5, 6, 7])
      for (let s = 0; s < 120; s++) {
        const b = makeBoard(level, new Rng(600 + s));
        for (const c of b.clues) for (const id of clueLines(c)) used.add(id);
        for (let k = 1; k <= b.clues.length; k++) {
          const top = planFor(level).top;
          let m = fresh(top);
          for (let j = 0; j < 8; j++) m = toggled(m, rng.int(1, top));
          const f = fault(b, k, m);
          if (f) used.add(faultLine(f));
          used.add(hintLine(hint(b, k, m)));
        }
      }
    expect([...used].filter((k) => !has(k))).toEqual([]);
    expect([...used].filter((k) => k.startsWith('jarclues.hint.')).length).toBe(5);
  });
});
