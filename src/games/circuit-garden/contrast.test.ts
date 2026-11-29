import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { CONTRAST_BOARDS, contrastAnswer, contrastCheck, makeContrast } from './contrast';
import { bypass } from './logic';
import { STATES, wsEdges, wsLit } from './workshop';

describe('level 4, Two ways to switch', () => {
  it('shares the terminal graph and distinguishes the circuits with either one-switch test', () => {
    const series = STATES.map((state) => wsLit(CONTRAST_BOARDS.series, state));
    const parallel = STATES.map((state) => wsLit(CONTRAST_BOARDS.parallel, state));
    expect(series).toEqual([false, false, false, true]);
    expect(parallel).toEqual([false, true, true, true]);
    for (const placement of Object.values(CONTRAST_BOARDS))
      for (const state of STATES) expect(bypass(wsEdges(placement, state))).toBe(false);
  });

  it('deals both briefs and both answer positions reproducibly with one correct choice', () => {
    const cases = new Set<string>();
    for (let seed = 1; seed <= 160; seed++) {
      const round = makeContrast(new Rng(seed));
      expect(makeContrast(new Rng(seed))).toEqual(round);
      expect([...round.boards].sort()).toEqual(['parallel', 'series']);

      const expected = round.brief === 'either' ? [false, true, true, true] : [false, false, false, true];
      const passing = round.boards.flatMap((topology, index) =>
        STATES.every((state, row) => wsLit(CONTRAST_BOARDS[topology], state) === expected[row])
          ? [index]
          : [],
      );
      expect(passing).toEqual([contrastAnswer(round)]);
      cases.add(`${round.brief}:${passing[0]}`);
    }
    expect([...cases].sort()).toEqual(['both:0', 'both:1', 'either:0', 'either:1']);
  });

  it('requires a distinguishing observation before grading either board', () => {
    for (const boards of [
      ['series', 'parallel'],
      ['parallel', 'series'],
    ] as const)
      for (const brief of ['either', 'both'] as const) {
        const round = { brief, boards };
        for (let mask = 0; mask < 16; mask++) {
          const seen = STATES.map((_, row) => Boolean(mask & (1 << row)));
          const distinguishing = seen[1] || seen[2];
          const answer = contrastAnswer(round);
          expect(contrastCheck(round, seen, answer)).toBe(distinguishing ? 'right' : 'observe');
          expect(contrastCheck(round, seen, 1 - answer)).toBe(distinguishing ? 'wrong' : 'observe');
          if (distinguishing) expect(contrastCheck(round, seen, null)).toBe('choose');
        }
      }
  });
});
