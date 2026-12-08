import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { UPRIGHT_SCREENS } from '../upright-check';
import {
  closingStop,
  corners,
  FILE_CASES,
  FIRST_SPOT,
  helpFor,
  isOpenCase,
  judgeCase,
  judgeStaged,
  LEVELS,
  lensLayout,
  LensTally,
  rightClose,
  ringBox,
  ringHits,
  SIDES,
  SPOTS,
  stagedHelp,
  stagedRoundFor,
  STAGED_CASE_IDS,
  STAGED_CASES,
  stepSpot,
  STOPS,
  survivors,
  survivorsAt,
  viewAt,
  unknownEvidenceAt,
  type FileAnswer,
  type Spot,
  type Staged,
  type Stop,
} from './logic';

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i * 7919 + 1);
const views = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  'phone upright 390x844': computeView(390, 844),
  ...Object.fromEntries(Object.entries(UPRIGHT_SCREENS).map(([k, v]) => [`upright ${k}`, v])),
};
const answersOf = (s: Staged): FileAnswer[] => [...s.case.candidates, 'cant-tell'];
/** Every staged case at both sides. */
const allStaged: Staged[] = STAGED_CASE_IDS.flatMap((id) =>
  SIDES.map((at) => ({ case: FILE_CASES[STAGED_CASES[id]], at })),
);

describe('level 12 staged cases and the stage', () => {
  it('there are nine staged cases, none of them cork or red onion skin', () => {
    expect(STAGED_CASE_IDS.length).toBe(9);
    const ids = Object.values(STAGED_CASES);
    expect(new Set(ids).size).toBe(9);
    expect(ids).not.toContain('O3');
    expect(ids).not.toContain('O4');
  });
  it('stepSpot walks the three spots and stops at both ends', () => {
    expect(SPOTS).toEqual(['left', 'middle', 'right']);
    expect(FIRST_SPOT).toBe('middle');
    expect(stepSpot('middle', 'left')).toBe('left');
    expect(stepSpot('middle', 'right')).toBe('right');
    expect(stepSpot('left', 'left')).toBeNull();
    expect(stepSpot('right', 'right')).toBeNull();
    expect(stepSpot('left', 'right')).toBe('middle');
    expect(stepSpot('right', 'left')).toBe('middle');
  });
});

describe('level 12 views', () => {
  it('is clear exactly at stops 3–4 off the thing’s spot, and the built evidence everywhere else', () => {
    for (const s of allStaged)
      for (const stop of STOPS)
        for (const spot of SPOTS) {
          const v = viewAt(s, stop, spot);
          const clear = stop >= 3 && spot !== s.at;
          expect(v === 'clear', `${s.case.id} ${s.at} ${stop} ${spot}`).toBe(clear);
          if (!clear) expect(v).toEqual(unknownEvidenceAt(s.case.unknown, stop));
        }
  });
  it('the first microscope view (middle, stop 3 and 4) is always plain water', () => {
    for (const s of allStaged)
      for (const stop of [3, 4] as Stop[]) expect(viewAt(s, stop, FIRST_SPOT)).toBe('clear');
  });
  it('an empty spot rules nothing out; on the thing’s spot survivorsAt is survivors', () => {
    for (const s of allStaged)
      for (const stop of STOPS)
        for (const spot of SPOTS) {
          const got = survivorsAt(s, stop, spot);
          if (viewAt(s, stop, spot) === 'clear')
            expect([...got].sort()).toEqual([...s.case.candidates].sort());
          if (spot === s.at) expect(got).toEqual(survivors(s.case, stop));
        }
  });
});

describe('level 12 judging', () => {
  it('on plain water the folder at stop 4 is the one new miss, and every other press is free with see.clear', () => {
    for (const s of allStaged)
      for (const stop of STOPS)
        for (const spot of SPOTS) {
          if (viewAt(s, stop, spot) !== 'clear') continue;
          for (const a of answersOf(s)) {
            const v = judgeStaged(s, stop, spot, a);
            expect(v.line, `${s.case.id} ${stop} ${spot} ${a}`).toBe('lens.file.see.clear');
            expect(v.result).toBe(a === 'cant-tell' && stop === 4 ? 'miss' : 'free');
          }
        }
  });
  it('off the clear views it is the built judge; the folder is right on S7 and S8’s own spot at stop 4', () => {
    for (const s of allStaged)
      for (const stop of STOPS)
        for (const a of answersOf(s))
          if (viewAt(s, stop, s.at) !== 'clear')
            expect(judgeStaged(s, stop, s.at, a)).toEqual(judgeCase(s.case, stop, a));
    for (const id of ['S7', 'S8'] as const)
      for (const at of SIDES) {
        const s = { case: FILE_CASES[STAGED_CASES[id]], at };
        expect(judgeStaged(s, 4, at, 'cant-tell').result).toBe('right');
        expect(judgeStaged(s, 4, 'middle', 'cant-tell').result).toBe('miss');
      }
  });
  it('the right close on the thing’s spot is right at its closing stop for every staged case', () => {
    for (const s of allStaged)
      expect(judgeStaged(s, closingStop(s.case), s.at, rightClose(s.case)).result).toBe('right');
  });
});

describe('level 12 rounds', () => {
  it('three files over 500 seeds: left or right, no unknown twice, at most one open, one stop-4 close', () => {
    const sides = new Set<string>();
    const seen = new Set<string>();
    for (const seed of seeds(500)) {
      const files = stagedRoundFor(new Rng(seed), false);
      expect(files.length).toBe(3);
      expect(new Set(files.map((f) => f.case.unknown)).size).toBe(3);
      expect(new Set(files.map((f) => f.case.id)).size).toBe(3);
      expect(files.filter((f) => isOpenCase(f.case)).length).toBeLessThanOrEqual(1);
      expect(files.some((f) => closingStop(f.case) === 4)).toBe(true);
      for (const f of files) {
        expect(['left', 'right']).toContain(f.at);
        sides.add(f.at);
        seen.add(f.case.id);
        expect(Object.values(STAGED_CASES)).toContain(f.case.id);
        expect([...f.cards].sort()).toEqual([...f.case.candidates].sort());
        // No file closes without a move: the middle is plain water at both microscope stops.
        expect(viewAt(f, 3, FIRST_SPOT)).toBe('clear');
      }
    }
    expect([...sides].sort()).toEqual(['left', 'right']);
    expect(seen.size).toBe(9);
  });
  it('the same seed gives the same round', () => {
    for (const seed of seeds(20)) {
      const a = stagedRoundFor(new Rng(seed), false);
      const b = stagedRoundFor(new Rng(seed), false);
      expect(a.map((f) => [f.case.id, f.at, f.cards])).toEqual(b.map((f) => [f.case.id, f.at, f.cards]));
    }
  });
  it('the authored round is the bubble at the right, the drifting dot at the left, the green ball at the right', () => {
    const files = stagedRoundFor(new Rng(5), true);
    expect(files.map((f) => [f.case.id, f.at])).toEqual([
      ['N2', 'right'],
      ['O1', 'left'],
      ['N1', 'right'],
    ]);
  });
});

describe('level 12 help', () => {
  it('helpFor(12) needs a staged file and follows stagedHelp', () => {
    expect(helpFor(12, {})).toBeNull();
    for (const s of allStaged) {
      expect(helpFor(12, { staged: s })).toEqual(helpFor(12, { staged: s, spot: 'middle' }));
      expect(helpFor(12, { staged: s, spot: s.at })).toEqual({ do: 'turn', stop: closingStop(s.case) });
    }
  });
  it('following the hint from the middle at stop 2 moves at most twice, then the right close works', () => {
    for (const s of allStaged) {
      let spot: Spot = FIRST_SPOT;
      let moves = 0;
      for (let i = 0; i < 5; i++) {
        const h = helpFor(12, { staged: s, spot })!;
        if (h.do !== 'move') {
          expect(h.do).toBe('turn');
          break;
        }
        const next = stepSpot(spot, h.toward);
        expect(next, `${s.case.id} ${s.at} from ${spot}`).not.toBeNull();
        spot = next!;
        moves++;
      }
      expect(moves).toBeGreaterThanOrEqual(1);
      expect(moves).toBeLessThanOrEqual(2);
      expect(spot).toBe(s.at);
      const h = stagedHelp(s, spot);
      expect(h).toEqual({ do: 'turn', stop: closingStop(s.case) });
      const stop = (h as { stop: Stop }).stop;
      expect(judgeStaged(s, stop, spot, rightClose(s.case)).result).toBe('right');
    }
  });
  it('a hint from an end spot on the wrong side walks back through the middle in two moves', () => {
    const s: Staged = { case: FILE_CASES.N1, at: 'right' };
    expect(helpFor(12, { staged: s, spot: 'left' })).toEqual({ do: 'move', toward: 'right' });
  });
  it('the authored story counts one miss and one hint', () => {
    const [bubble, dot, ball] = stagedRoundFor(new Rng(5), true);
    const tally = new LensTally();
    const note = (v: { result: string }) => v.result === 'miss' && tally.miss();
    // Bubble: stop 3 in the middle is plain water, free; move right; the bubble card closes it at stop 3.
    expect(judgeStaged(bubble, 3, 'middle', 'bubble')).toEqual({
      result: 'free',
      line: 'lens.file.see.clear',
    });
    expect(stepSpot('middle', 'right')).toBe('right');
    const close = judgeStaged(bubble, 3, 'right', 'bubble');
    expect(close.result).toBe('right');
    // Dot: the folder at stop 4 in the middle is a miss; move left; the folder is right.
    note(judgeStaged(dot, 4, 'middle', 'cant-tell'));
    expect(stepSpot('middle', 'left')).toBe('left');
    expect(judgeStaged(dot, 4, 'left', 'cant-tell')).toEqual({ result: 'right', line: 'lens.file.yes.open' });
    // Ball: a hint at stop 1 in the middle points right, then stop 3 shows a dot, stop 4 closes it.
    tally.hint();
    expect(helpFor(12, { staged: ball, spot: 'middle' })).toEqual({ do: 'move', toward: 'right' });
    expect(judgeStaged(ball, 4, 'right', 'green-ball').result).toBe('right');
    expect([tally.misses, tally.hints]).toEqual([1, 1]);
  });
});

describe('level 12 ladder and layout', () => {
  it('a grown-up plays 9–12', () => {
    expect(LEVELS.grownup).toEqual({ min: 9, max: 12 });
  });
  for (const [name, v] of Object.entries(views))
    it(`${name}: two stage buttons of at least 87, clear of everything and both corners`, () => {
      const l = lensLayout(v, 12);
      expect(l).not.toBeNull();
      expect(l!.stage.length).toBe(2);
      const rest = [...l!.stops, ...(l!.answer ? [l!.answer] : []), ...l!.choices];
      for (const r of l!.stage) {
        expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(87);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(v.w);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
        for (const o of [...rest, ...l!.stage.filter((x) => x !== r), ...corners(v)])
          expect(r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h).toBe(false);
        expect(ringHits(l!.lens, r)).toBe(false);
      }
      for (const k of corners(v)) expect(ringHits(l!.lens, k)).toBe(false);
      expect(ringBox(l!.lens).w).toBeGreaterThanOrEqual(360);
      // Left arrow is left of the right arrow.
      expect(l!.stage[0].x).toBeLessThan(l!.stage[1].x);
      expect(l!.choices.length).toBe(4);
    });
  it('other levels have no stage', () => {
    for (const v of Object.values(views)) expect(lensLayout(v, 9)!.stage).toEqual([]);
  });
});
