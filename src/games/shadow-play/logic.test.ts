import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { landing, stepLevel } from '../../progress/difficulty';
import {
  CUTOUTS,
  LEVELS,
  MARKS,
  accepted,
  apart,
  boardFor,
  boardKey,
  candidateArrangements,
  boardsPerRound,
  countsAsMiss,
  demoBoard,
  describeLevel,
  faceOnArrangements,
  firstWrong,
  follow,
  hintFor,
  hintLine,
  hopAt,
  inPool,
  joined,
  lampShift,
  lampsAt,
  onScreen,
  partCentre,
  profile,
  nearestMark,
  oneAnswer,
  openArrangements,
  part,
  partHeight,
  sameShadow,
  scaleAt,
  shadowHeight,
  slide,
  stepNearer,
  swap,
  tappedMark,
  litAt,
  rulesOf,
  takingTurnsAt,
  turnCutout,
  valuesAt,
  wholeSquares,
  type Arrangement,
  type Cutout,
  type Mark,
  type Shape,
} from './logic';

const cut = (shape: Shape, w: number, h: number) =>
  CUTOUTS.find((c) => c.shape === shape && c.w === w && c.h === h) as Cutout;
const at = (cutout: Cutout, mark: Mark, turned = false) => ({ cutout, mark, turned });

describe('Shadow Play light model', () => {
  it('scales a shadow by the screen’s distance over the cut-out’s: ×6, ×4, ×3 and ×2', () => {
    expect(MARKS.map(scaleAt)).toEqual([6, 4, 3, 2]);
    expect(part(at(cut('tent', 1, 2), 3))).toEqual({ shape: 'tent', w: 4, h: 8 });
    // Twice as far from the lamp, half the shadow.
    expect(part(at(cut('tent', 1, 2), 6))).toEqual({ shape: 'tent', w: 2, h: 4 });
    // Turned, the shadow is half as wide and just as tall.
    expect(part(at(cut('block', 2, 1), 4, true))).toEqual({ shape: 'block', w: 3, h: 3 });
  });

  it('gives each shape its part, centred on its rail’s spot', () => {
    const block = at(cut('block', 2, 2), 6);
    const tent = at(cut('tent', 2, 2), 6);
    const dome = at(cut('dome', 2, 2), 6);
    // Each is 4 wide and 4 tall on the middle rail: from 10 to 14.
    for (const p of [block, tent, dome]) {
      expect(partHeight(p, 1, 12)).toBe(4);
      expect(partHeight(p, 1, 9.9)).toBe(0);
      expect(partHeight(p, 1, 14)).toBe(0);
      expect(partHeight(p, 0, 6)).toBe(4);
    }
    expect(partHeight(block, 1, 13.9)).toBe(4);
    expect(partHeight(tent, 1, 13)).toBe(2);
    expect(partHeight(dome, 1, 13)).toBeCloseTo(4 * Math.sqrt(0.75), 10);
  });

  it('makes the whole shadow the tallest part at every point, and compares shadows by region', () => {
    const arr = [at(cut('block', 2, 1), 2), at(cut('tent', 2, 2), 2), at(cut('block', 1, 1), 6)];
    expect(shadowHeight(arr, 12)).toBe(12);
    expect(shadowHeight(arr, 7)).toBe(6);
    expect(shadowHeight(arr, 18)).toBe(2);
    expect(sameShadow(arr, arr)).toBe(true);
    expect(sameShadow(arr, slide(arr, 2, 4))).toBe(false);
    // A small tent wholly behind a big block casts nothing of its own.
    const hidden = [at(cut('block', 2, 2), 2), at(cut('tent', 1, 1), 6), at(cut('block', 2, 2), 2)];
    expect(sameShadow(hidden, slide(hidden, 1, 4))).toBe(true);
    expect(oneAnswer(hidden)).toBe(false);
  });
});

describe('Shadow Play pools', () => {
  it('has the definition’s pool counts, every pooled board passing both filters', () => {
    let near = 0;
    let joinedFaceOn = 0;
    let dark = 0;
    // The school levels reuse levels 1 and 2's pools (shadow-play-school.md): 6 is level 1's, 7 is level 2's.
    let school6 = 0;
    let school7 = 0;
    for (const arr of faceOnArrangements()) {
      if (inPool(6, arr)) school6++;
      if (inPool(7, arr)) school7++;
      expect(wholeSquares(arr)).toBe(true);
      if (apart(arr)) {
        near++;
        // Every apart face-on board has one answer, because no edge is hidden.
        if (!oneAnswer(arr) || !inPool(1, arr)) throw new Error('an apart board with two answers');
      }
      if (joined(arr)) {
        joinedFaceOn++;
        if (oneAnswer(arr)) dark++;
        if (inPool(2, arr) !== oneAnswer(arr)) throw new Error('level 2 pool disagrees with its filters');
      } else if (inPool(2, arr)) throw new Error('a level 2 board that is not joined');
    }
    expect({ near, joinedFaceOn, dark }).toEqual({ near: 44496, joinedFaceOn: 30672, dark: 30516 });
    expect({ school6, school7 }).toEqual({ school6: 44496, school7: 30516 });
  }, 60_000);

  it.each([
    [3, 52056, 51627],
    [4, 41976, 38050],
    [5, 17928, 17928],
  ])(
    'derives the level %i pool from the full light model',
    (level, candidates, unique) => {
      let total = 0;
      let kept = 0;
      for (const solution of candidateArrangements(level)) {
        total++;
        if (inPool(level, solution)) kept++;
      }
      expect({ total, kept }).toEqual({ total: candidates, kept: unique });
    },
    60_000,
  );

  it('samples pooled boards whose start has every cut-out off its solution mark, never repeating the last', () => {
    const rng = new Rng(7);
    for (const level of [1, 2, 3, 4, 5, 6, 7]) {
      let last: string | undefined;
      for (let i = 0; i < 300; i++) {
        const board = boardFor(level, rng, last);
        expect(inPool(level, board.solution)).toBe(true);
        expect(boardKey(board.solution)).not.toBe(last);
        if (level === 4)
          expect(board.start.some((p, rail) => p.cutout !== board.solution[rail].cutout)).toBe(true);
        board.start.forEach((p, rail) => {
          const solution =
            level === 4 ? board.solution.find((want) => want.cutout === p.cutout)! : board.solution[rail];
          expect(p.cutout).toBe(solution.cutout);
          expect(p.turned).toBe(false);
          expect(p.mark).not.toBe(solution.mark);
        });
        last = boardKey(board.solution);
      }
    }
    expect([1, 2, 3, 4, 5, 6, 7].map(boardsPerRound)).toEqual([2, 1, 1, 1, 1, 2, 2]);
  });

  it('keeps the school levels face-on with the lamp lit: levels 1 and 2’s rules, nothing to turn', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(rulesOf)).toEqual([1, 2, 3, 4, 5, 1, 2]);
    expect([1, 2, 3, 4, 5, 6, 7].map(litAt)).toEqual([true, false, false, false, false, true, true]);
    const rng = new Rng(61);
    for (const level of [6, 7]) {
      for (let i = 0; i < 40; i++) {
        const board = boardFor(level, rng);
        expect(board.solution.every((p) => !p.turned)).toBe(true);
        expect([
          ...openArrangements(
            board.solution.map((p) => p.cutout),
            level,
          ),
        ]).toHaveLength(64);
      }
      expect([...candidateArrangements(level)].some((arr) => arr.some((p) => p.turned))).toBe(false);
    }
  });

  it('steps a school handle one mark nearer the lamp, 6 → 4 → 3 → 2 → 6, even when the tap is over a neighbouring mark', () => {
    expect([6, 4, 3, 2].map(stepNearer)).toEqual([4, 3, 2, 6]);
    let mark: Mark = 6;
    const seen: Mark[] = [];
    for (let i = 0; i < 4; i++) seen.push((mark = tappedMark(6, mark, mark)));
    expect(seen).toEqual([4, 3, 2, 6]);
    // A 100-wide handle at mark 3 reaches over marks 2 and 4: a tap there still steps it, at both school levels.
    expect(tappedMark(6, 3, 4.1)).toBe(2);
    expect(tappedMark(7, 3, 2.1)).toBe(2);
    expect(tappedMark(7, 2, 3.9)).toBe(6);
    // The grown-up levels go to the mark nearest the finger, as built.
    expect(tappedMark(1, 3, 4.1)).toBe(4);
    expect(tappedMark(2, 3, 2.1)).toBe(2);
  });

  it('puts the how-to card’s boards in their pools', () => {
    for (const level of [1, 2, 3, 4, 5, 6, 7, 8]) expect(inPool(level, demoBoard(level).solution)).toBe(true);
    expect(demoBoard(6)).toEqual(demoBoard(1));
    expect(demoBoard(7)).toEqual(demoBoard(2));
    const tent = demoBoard(1);
    expect(part(tent.start[1]).h * 2).toBe(part(tent.solution[1]).h);
    expect(demoBoard(2).solution.map((p) => part(p).h)).toEqual([4, 6, 6]);
  });

  it('has a ladder and a description for each level', () => {
    expect(LEVELS.grownup).toEqual({ min: 1, max: 9, order: [1, 2, 3, 9, 4, 8, 5] });
    expect(LEVELS.school).toEqual({ min: 6, max: 10, order: [6, 7, 10] });
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(describeLevel)).size).toBe(8);
    expect(describeLevel(8)).toMatch(/take turns/i);
    expect(describeLevel(5)).toMatch(/second lamp/i);
    expect(describeLevel(6)).toMatch(/school/i);
    expect(describeLevel(7)).toMatch(/school/i);
    expect([5, 6, 7].map(valuesAt)).toEqual([6, 3, 3]);
  });
});

describe('Shadow Play answers, misses and hints', () => {
  const rng = new Rng(11);
  const sampled = [1, 2, 6, 7].flatMap((level) => Array.from({ length: 40 }, () => boardFor(level, rng)));

  it('accepts only the solution among a sampled board’s arrangements, and a wrong one always names a rail', () => {
    for (const board of sampled) {
      const open = [...openArrangements(board.solution.map((p) => p.cutout))];
      expect(open).toHaveLength(64);
      const right = open.filter((arr) => accepted(board, arr));
      expect(right).toHaveLength(1);
      expect(firstWrong(board, right[0])).toBeNull();
      for (const arr of open) {
        if (arr === right[0]) continue;
        const wrong = firstWrong(board, arr);
        expect(wrong).not.toBeNull();
        if (!wrong) continue;
        // The first rail from the left whose mark differs, too tall when it stands nearer the lamp than it should.
        const rail = arr.findIndex((p, i) => p.mark !== board.solution[i].mark);
        expect(wrong.rail).toBe(rail);
        expect(wrong.fault).toBe(arr[rail].mark < board.solution[rail].mark ? 'tall' : 'short');
      }
    }
  });

  it('walks hints from any arrangement to the solution in at most three steps, each setting one more value', () => {
    for (const board of sampled)
      for (const begin of openArrangements(board.solution.map((p) => p.cutout))) {
        let arr: Arrangement = begin;
        let steps = 0;
        for (let hint = hintFor(board, arr); hint; hint = hintFor(board, arr)) {
          const right = (a: Arrangement) => a.filter((p, i) => p.mark === board.solution[i].mark).length;
          const before = right(arr);
          arr = follow(arr, hint);
          expect(right(arr)).toBe(before + 1);
          steps++;
        }
        expect(steps).toBeLessThanOrEqual(valuesAt(board.level));
        expect(accepted(board, arr)).toBe(true);
      }
  });

  it('counts one miss per distinct wrong arrangement lit, on each board', () => {
    const board = sampled.at(-1)!;
    const seen = new Set<string>();
    expect(countsAsMiss(seen, 0, board.start)).toBe(true);
    expect(countsAsMiss(seen, 0, board.start)).toBe(false);
    const other = slide(board.start, 0, board.solution[0].mark as Mark);
    expect(countsAsMiss(seen, 0, other)).toBe(true);
    expect(countsAsMiss(seen, 0, board.start)).toBe(false);
    expect(countsAsMiss(seen, 1, board.start)).toBe(true);
  });

  it('never opens a lit board already finished, so nothing at levels 1, 6 or 7 is checked or missed', () => {
    for (const board of sampled.filter((b) => litAt(b.level)))
      expect(accepted(board, board.start)).toBe(false);
  });

  it('turns a cut-out and swaps whole pieces without changing their settings', () => {
    const { start } = demoBoard(4);
    const turned = turnCutout(start, 0);
    expect(turned[0]).toEqual({ ...start[0], turned: true });
    expect(turnCutout(turned, 0)).toEqual(start);
    expect(swap(turned, 0, 1)).toEqual([turned[1], turned[0], turned[2]]);
    const seen = new Set<string>();
    for (const arrangement of [start, turned, swap(start, 0, 1)])
      expect(countsAsMiss(seen, 0, arrangement)).toBe(true);
    expect(countsAsMiss(seen, 0, swap(turned, 0, 0))).toBe(false);
  });

  it.each([3, 4])('exhausts every starting arrangement on eight level %i boards', (level) => {
    const rng = new Rng(47);
    for (let i = 0; i < 8; i++) {
      const board = boardFor(level, rng);
      let arrangements = 0;
      let winners = 0;
      for (const start of openArrangements(
        board.solution.map((p) => p.cutout),
        level,
      )) {
        arrangements++;
        if (accepted(board, start)) winners++;
        else if (!firstWrong(board, start)) throw new Error('wrong shadow without an explanation');
        let arr = start;
        let walked = 0;
        for (let hint = hintFor(board, arr); hint; hint = hintFor(board, arr)) {
          if (++walked > valuesAt(level)) throw new Error('hint walk did not converge');
          const next = follow(arr, hint);
          for (let rail = 0; rail < hint.rail; rail++)
            if (next[rail] !== arr[rail]) throw new Error('hint unsettled an earlier rail');
          if (hint.kind === 'swap' && next[hint.rail].cutout !== board.solution[hint.rail].cutout)
            throw new Error('swap hint brought the wrong cut-out');
          arr = next;
        }
        if (!accepted(board, arr)) throw new Error('hint walk did not fill the outline');
      }
      expect(arrangements).toBe(level === 3 ? 512 : 3072);
      expect(winners).toBe(1);
    }
  });

  it('snaps a slide to the nearest mark', () => {
    expect([1, 2.4, 2.6, 3.4, 3.6, 4.9, 5.1, 9].map(nearestMark)).toEqual([2, 2, 3, 3, 4, 4, 6, 6]);
  });
});

describe('Shadow Play level 5, a second lamp', () => {
  const screenWidth = 24;

  it('shifts a shadow 12 / d - 1 squares: 5, 3, 2 and 1 at marks 2, 3, 4 and 6', () => {
    expect(MARKS.map(lampShift)).toEqual([5, 3, 2, 1]);
    expect(lampsAt(5)).toEqual([-1, 1]);
    for (const level of [1, 2, 3, 4]) expect(lampsAt(level)).toEqual([0]);
  });

  it('moves each lamp’s part the level 3 part by the shift, the right lamp left and the left lamp right', () => {
    for (const mark of MARKS)
      for (const rail of [0, 1, 2]) {
        const placed = at(cut('tent', 2, 2), mark, true);
        const spot = [6, 12, 18][rail];
        expect(partCentre(placed, rail)).toBe(spot);
        expect(partCentre(placed, rail, 1)).toBe(spot - lampShift(mark));
        expect(partCentre(placed, rail, -1)).toBe(spot + lampShift(mark));
        const { h } = part(placed);
        expect(partHeight(placed, rail, spot - lampShift(mark), 1)).toBe(h);
        expect(partHeight(placed, rail, spot + lampShift(mark), -1)).toBe(h);
        expect(partHeight(placed, rail, spot - lampShift(mark) + part(placed).w, 1)).toBe(0);
      }
    // The default side is the single lamp.
    const arr = [at(cut('dome', 2, 2), 3), at(cut('block', 1, 1), 6), at(cut('tent', 2, 1), 4)];
    expect(profile(arr)).toEqual(profile(arr, 0));
    expect(shadowHeight(arr, 7)).toBe(shadowHeight(arr, 7, 0));
  });

  it('keeps every pooled board joined, wholly on the screen under both lamps, and with one answer', () => {
    let kept = 0;
    for (const arr of candidateArrangements(5)) {
      if (!joined(arr) || !onScreen(arr, 5) || !arr.some((p) => p.turned)) throw new Error('bad candidate');
      if (oneAnswer(arr, 5)) kept++;
    }
    expect(kept).toBe(17928);
  }, 60_000);

  it('rejects boards that leave the screen under a lamp', () => {
    // A block 2 wide at mark 2 casts 12 wide, and the 5 shift sends it past the left edge.
    const wide = [at(cut('block', 2, 1), 2), at(cut('block', 1, 1), 6), at(cut('block', 1, 1), 6)];
    expect(onScreen(wide, 5)).toBe(false);
    const fine = demoBoard(5).solution;
    expect(onScreen(fine, 5)).toBe(true);
    for (const p of fine) expect(part(p).w).toBeLessThanOrEqual(screenWidth);
  });

  it('accepts only the solution among a sampled board’s 512 arrangements, and each rail’s mark changes the shadows', () => {
    const rng = new Rng(55);
    for (let i = 0; i < 12; i++) {
      const board = boardFor(5, rng);
      const open = [
        ...openArrangements(
          board.solution.map((p) => p.cutout),
          5,
        ),
      ];
      expect(open).toHaveLength(512);
      const right = open.filter((arr) => accepted(board, arr));
      expect(right).toHaveLength(1);
      expect(boardKey(right[0])).toBe(boardKey(board.solution));
      expect(firstWrong(board, right[0])).toBeNull();
      for (const arr of open)
        if (arr !== right[0] && !firstWrong(board, arr))
          throw new Error('wrong shadow without an explanation');
      for (let rail = 0; rail < 3; rail++)
        for (const mark of MARKS) {
          if (mark === board.solution[rail].mark) continue;
          const moved = slide(board.solution, rail, mark);
          expect(sameShadow(board.solution, moved, 5)).toBe(false);
          expect(accepted(board, moved)).toBe(false);
        }
    }
  }, 60_000);

  it('opens boards face-on, off the solution marks, in the solution’s order', () => {
    const rng = new Rng(99);
    for (let i = 0; i < 100; i++) {
      const board = boardFor(5, rng);
      expect(board.level).toBe(5);
      expect(board.solution.every((p, r) => p.cutout === board.start[r].cutout)).toBe(true);
      expect(board.solution.some((p) => p.turned)).toBe(true);
      for (const [r, p] of board.start.entries()) {
        expect(p.turned).toBe(false);
        expect(p.mark).not.toBe(board.solution[r].mark);
      }
      expect(accepted(board, board.start)).toBe(false);
    }
  });

  it('walks hints from sampled arrangements to the solution in at most six steps', () => {
    const rng = new Rng(21);
    for (let i = 0; i < 6; i++) {
      const board = boardFor(5, rng);
      const open = [
        ...openArrangements(
          board.solution.map((p) => p.cutout),
          5,
        ),
      ];
      for (const begin of open.filter((_, n) => n % 3 === 0)) {
        let arr: Arrangement = begin;
        let steps = 0;
        for (let hint = hintFor(board, arr); hint; hint = hintFor(board, arr)) {
          arr = follow(arr, hint);
          if (++steps > valuesAt(5)) throw new Error('hint walk did not converge');
        }
        expect(steps).toBeLessThanOrEqual(6);
        expect(accepted(board, arr)).toBe(true);
      }
    }
  }, 60_000);

  it('counts one miss per distinct arrangement lit', () => {
    const board = demoBoard(5);
    const seen = new Set<string>();
    expect(countsAsMiss(seen, 0, board.start)).toBe(true);
    expect(countsAsMiss(seen, 0, board.start)).toBe(false);
    const turned = turnCutout(board.start, 0);
    expect(countsAsMiss(seen, 0, turned)).toBe(true);
    expect(countsAsMiss(seen, 0, turnCutout(turned, 0))).toBe(false);
    expect(accepted(board, board.solution)).toBe(true);
  });
});

describe('Shadow Play level 8, lamps that take turns', () => {
  it('hops twice the level 5 shift: 10, 6, 4 and 2, and 24 / (hop + 2) returns the mark', () => {
    expect([2, 3, 4, 6].map(hopAt)).toEqual([10, 6, 4, 2]);
    for (const mark of MARKS) {
      expect(hopAt(mark)).toBe(2 * lampShift(mark));
      expect(24 / (hopAt(mark) + 2)).toBe(mark);
    }
  });

  it('runs level 5 rules with the lamps one at a time', () => {
    expect(rulesOf(8)).toBe(5);
    expect(lampsAt(8)).toEqual([-1, 1]);
    expect(litAt(8)).toBe(false);
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(takingTurnsAt)).toEqual([8]);
  });

  it('has the level 5 pool board for board', () => {
    for (const arr of candidateArrangements(5)) expect(inPool(8, arr)).toBe(inPool(5, arr));
  }, 60_000);

  it('steps 1, 2, 3, 4, 8, 5 and sends a saved school level to level 1', () => {
    const grown = LEVELS.grownup as NonNullable<typeof LEVELS.grownup>;
    expect(stepLevel(4, 1, grown)).toBe(8);
    expect(stepLevel(8, 1, grown)).toBe(5);
    expect(stepLevel(5, -1, grown)).toBe(8);
    expect(landing(6, grown, [6, 7])).toBe(1);
    expect(landing(7, grown, [6, 7])).toBe(1);
  });

  it('hints each mark by the hop of the rail’s solution mark, and walks to the solution in at most six steps', () => {
    const rng = new Rng(88);
    for (let i = 0; i < 6; i++) {
      const board = boardFor(8, rng);
      expect(board.level).toBe(8);
      expect(inPool(8, board.solution)).toBe(true);
      const open = [
        ...openArrangements(
          board.solution.map((p) => p.cutout),
          8,
        ),
      ];
      for (const begin of open.filter((_, n) => n % 3 === 0)) {
        let arr: Arrangement = begin;
        let steps = 0;
        for (let hint = hintFor(board, arr); hint; hint = hintFor(board, arr)) {
          if (hint.kind === 'mark')
            expect(hintLine(board, hint)).toBe(
              `shadowhop.mark.${['left', 'middle', 'right'][hint.rail]}.${board.solution[hint.rail].mark}`,
            );
          arr = follow(arr, hint);
          if (++steps > 6) throw new Error('hint walk did not converge');
        }
        expect(accepted(board, arr)).toBe(true);
      }
    }
  }, 60_000);

  it('uses level 5’s board for the how-to card', () => {
    const demo = demoBoard(8);
    expect(demo.level).toBe(8);
    expect(inPool(8, demo.solution)).toBe(true);
    expect(demo.solution).toEqual(demoBoard(5).solution);
  });
});
