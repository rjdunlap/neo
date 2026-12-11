import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { landing, stepLevel } from '../../progress/difficulty';
import { HOW_TO } from './howto';
import {
  LEVELS,
  MARKS,
  PICTURES,
  PICTURE_PIECES,
  accepted,
  boardFor,
  boardKey,
  boardsPerRound,
  demoBoard,
  describeLevel,
  follow,
  hintFor,
  hintLine,
  inPicturePool,
  lampsAt,
  litAt,
  oneAnswer,
  openArrangements,
  pictureArrangements,
  pictureOfKey,
  picturesAt,
  rulesOf,
  sameShadow,
  steppingAt,
  takingTurnsAt,
  tappedMark,
  valuesAt,
  type Arrangement,
  type Board,
  type PictureName,
} from './logic';
import { VOICE } from './voice';

/** Level 10's pool: level 9's pooled boards with every piece face-on (shadow-play-school-pictures.md). */
const faceOnPool = (picture: PictureName): Arrangement[] =>
  [...pictureArrangements(picture)].filter(
    (arr) => arr.every((p) => !p.turned) && inPicturePool(picture, arr),
  );

const COUNTS: Record<PictureName, number> = { boat: 10, duck: 14, whale: 18, snail: 17, camel: 19 };

describe('Shadow Play level 10: school shadow pictures', () => {
  it('plays level 2’s rules on the pictures, lit, stepping, one lamp, two boards a round', () => {
    expect(rulesOf(10)).toBe(2);
    expect([litAt(10), steppingAt(10), picturesAt(10), takingTurnsAt(10)]).toEqual([true, true, true, false]);
    expect(lampsAt(10)).toEqual([0]);
    expect(boardsPerRound(10)).toBe(2);
    expect(valuesAt(10)).toBe(3);
    expect(tappedMark(10, 3, 4.1)).toBe(2);
    expect(describeLevel(10)).toMatch(/school/i);
    expect(describeLevel(10)).not.toBe(describeLevel(9));
  });

  it('sits after 7 at school; the grown-up ladder is unchanged and a carried 10 lands on 1', () => {
    expect(LEVELS.school).toEqual({ min: 6, max: 10, order: [6, 7, 10] });
    const school = LEVELS.school as NonNullable<typeof LEVELS.school>;
    const grown = LEVELS.grownup as NonNullable<typeof LEVELS.grownup>;
    expect(stepLevel(7, 1, school)).toBe(10);
    expect(stepLevel(10, -1, school)).toBe(7);
    expect(stepLevel(10, 1, school)).toBe(10);
    expect(grown).toEqual({ min: 1, max: 9, order: [1, 2, 3, 9, 4, 8, 5] });
    expect(landing(10, grown, [6, 7, 10])).toBe(1);
  });

  const pools = Object.fromEntries(PICTURES.map((p) => [p, faceOnPool(p)])) as Record<
    PictureName,
    Arrangement[]
  >;

  it('has 10, 14, 18, 17 and 19 face-on boards (78), each alone among its picture’s 64 face-on arrangements', () => {
    expect(Object.fromEntries(PICTURES.map((p) => [p, pools[p].length]))).toEqual(COUNTS);
    expect(PICTURES.reduce((n, p) => n + pools[p].length, 0)).toBe(78);
    for (const picture of PICTURES) {
      const cutouts = PICTURE_PIECES[picture].map((p) => p.cutout);
      const open = [...openArrangements(cutouts, 10)];
      expect(open).toHaveLength(64);
      for (const solution of pools[picture]) {
        expect(oneAnswer(solution, 10)).toBe(true);
        expect(open.filter((arr) => sameShadow(solution, arr, 10))).toHaveLength(1);
      }
    }
  });

  it('deals only face-on pooled boards, never the previous board’s picture', () => {
    const rng = new Rng(1010);
    let last: string | undefined;
    for (let i = 0; i < 60; i++) {
      const board = boardFor(10, rng, last);
      const picture = board.picture as PictureName;
      expect(board.level).toBe(10);
      expect(board.solution.every((p) => !p.turned)).toBe(true);
      expect(inPicturePool(picture, board.solution)).toBe(true);
      expect(board.start.every((p, rail) => !p.turned && p.mark !== board.solution[rail].mark)).toBe(true);
      if (last) expect(picture).not.toBe(pictureOfKey(last));
      last = boardKey(board.solution);
    }
  });

  it('walks every board from every start to the picture in at most 3 hints, each line in VOICE', () => {
    const voice = VOICE as Record<string, unknown>;
    for (const picture of PICTURES)
      for (const solution of pools[picture]) {
        const others = solution.map((p) => MARKS.filter((m) => m !== p.mark));
        for (const a of others[0])
          for (const b of others[1])
            for (const c of others[2]) {
              const start: Arrangement = solution.map((p, i) => ({ ...p, mark: [a, b, c][i] }));
              const board: Board = { level: 10, solution, start, picture };
              let arr = start;
              let steps = 0;
              for (let hint = hintFor(board, arr); hint; hint = hintFor(board, arr)) {
                expect(hint.kind).toBe('mark');
                expect(voice[hintLine(board, hint)], hintLine(board, hint)).toBeDefined();
                arr = follow(arr, hint);
                expect(++steps).toBeLessThanOrEqual(3);
              }
              expect(accepted(board, arr)).toBe(true);
            }
      }
  });

  it('shows the boat at mark 3 on its card, in the face-on pool, as level 10', () => {
    const board = demoBoard(10);
    expect(board.level).toBe(10);
    expect(board.picture).toBe('boat');
    expect(pools.boat.some((arr) => boardKey(arr) === boardKey(board.solution))).toBe(true);
  });

  it('has its two lines and a card of its own', () => {
    const voice = VOICE as Record<string, string[]>;
    expect(voice['shadowpicschool.start'][0]).toMatch(/picture/);
    expect(voice['shadowpicschool.next'][0]).toMatch(/Nearer the lamp is bigger/);
    for (const picture of PICTURES) expect(voice[`shadowpic.${picture}`]).toBeDefined();
    const at10 = [...HOW_TO.steps, ...(HOW_TO.finish ?? []), ...(HOW_TO.note ?? [])].filter(
      (s) => typeof s !== 'string' && (s.from ?? 0) <= 10 && (s.to ?? 99) >= 10,
    );
    expect(at10).toHaveLength(4);
  });
});
