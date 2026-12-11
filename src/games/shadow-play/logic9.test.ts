import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { stepLevel } from '../../progress/difficulty';
import {
  CUTOUTS,
  LEVELS,
  PICTURES,
  PICTURE_PIECES,
  SHAPES,
  accepted,
  boardFor,
  boardKey,
  demoBoard,
  describeLevel,
  everyPieceShows,
  follow,
  hintFor,
  hintLine,
  inPicturePool,
  joined,
  lampsAt,
  litAt,
  oneAnswer,
  partHeight,
  pictureArrangements,
  pictureDemoBoard,
  pictureOfKey,
  picturesAt,
  readsAs,
  rulesOf,
  takingTurnsAt,
  wholeSquares,
  type Arrangement,
  type Cutout,
  type PictureName,
  type Shape,
} from './logic';
import { VOICE } from './voice';

const cut = (shape: Shape, w: number, h: number): Cutout => ({ shape, w, h });
const pooled = (picture: PictureName): Arrangement[] =>
  [...pictureArrangements(picture)].filter((arr) => inPicturePool(picture, arr));
const isFaceOn = (arr: Arrangement) => arr.every((p) => !p.turned);

const POOLS: Record<PictureName, [number, number, number]> = {
  boat: [35, 10, 25],
  duck: [32, 14, 18],
  whale: [36, 18, 18],
  snail: [38, 17, 21],
  camel: [48, 19, 29],
};

describe('Shadow Play level 9: ramp and slope', () => {
  // A 2 x 2 piece at mark 6 (scale 2) on the middle rail: 4 wide, 4 tall, from 10 to 14.
  const edge = 0.001;
  it('a ramp is nothing at its left edge, half at the centre and full at its right edge', () => {
    const p = { cutout: cut('ramp', 2, 2), mark: 6, turned: false };
    expect(partHeight(p, 1, 10)).toBe(0);
    expect(partHeight(p, 1, 10 + edge)).toBeCloseTo(0, 2);
    expect(partHeight(p, 1, 12)).toBeCloseTo(2, 9);
    expect(partHeight(p, 1, 14 - edge)).toBeCloseTo(4, 2);
    expect(partHeight(p, 1, 14)).toBe(0);
  });

  it('a slope is the ramp mirrored: full at its left edge', () => {
    const p = { cutout: cut('slope', 2, 2), mark: 6, turned: false };
    expect(partHeight(p, 1, 10 + edge)).toBeCloseTo(4, 2);
    expect(partHeight(p, 1, 12)).toBeCloseTo(2, 9);
    expect(partHeight(p, 1, 14 - edge)).toBeCloseTo(0, 2);
  });

  it('a turned ramp or slope is narrower but keeps its tall edge on the same side', () => {
    // Turned at mark 6: 2 wide, from 11 to 13.
    const ramp = { cutout: cut('ramp', 2, 2), mark: 6, turned: true };
    const slope = { cutout: cut('slope', 2, 2), mark: 6, turned: true };
    expect(partHeight(ramp, 1, 11 + edge)).toBeCloseTo(0, 2);
    expect(partHeight(ramp, 1, 13 - edge)).toBeCloseTo(4, 2);
    expect(partHeight(slope, 1, 11 + edge)).toBeCloseTo(4, 2);
    expect(partHeight(slope, 1, 13 - edge)).toBeCloseTo(0, 2);
  });
});

describe('Shadow Play level 9: rules', () => {
  it('leaves the old shapes and cut-outs alone', () => {
    expect(SHAPES).toEqual(['block', 'tent', 'dome']);
    expect(CUTOUTS).toHaveLength(12);
    expect(CUTOUTS.every((c) => (SHAPES as readonly string[]).includes(c.shape))).toBe(true);
  });

  it('plays level 3 rules with one lamp, lit by the player', () => {
    expect(rulesOf(9)).toBe(3);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(picturesAt)).toEqual([9]);
    expect(litAt(9)).toBe(false);
    expect(lampsAt(9)).toEqual([0]);
    expect(takingTurnsAt(9)).toBe(false);
  });

  it('describes level 9 as a picture', () => {
    expect(describeLevel(9).toLowerCase()).toContain('picture');
  });

  it('puts level 9 between 3 and 4 and steps through it', () => {
    const grown = LEVELS.grownup as NonNullable<typeof LEVELS.grownup>;
    expect(grown.order).toEqual([1, 2, 3, 9, 4, 8, 5]);
    expect(stepLevel(3, 1, grown)).toBe(9);
    expect(stepLevel(9, 1, grown)).toBe(4);
    expect(stepLevel(9, -1, grown)).toBe(3);
  });
});

describe('Shadow Play level 9: pools', () => {
  for (const picture of PICTURES) {
    it(`the ${picture} pool has ${POOLS[picture][0]} boards, every one valid`, () => {
      const all = [...pictureArrangements(picture)];
      expect(all).toHaveLength(512);
      const pool = all.filter((arr) => inPicturePool(picture, arr));
      const [total, faceOn, turned] = POOLS[picture];
      expect(pool).toHaveLength(total);
      expect(pool.filter(isFaceOn)).toHaveLength(faceOn);
      expect(pool.filter((arr) => !isFaceOn(arr))).toHaveLength(turned);
      for (const arr of pool) {
        expect(wholeSquares(arr)).toBe(true);
        expect(joined(arr)).toBe(true);
        expect(readsAs(picture, arr)).toBe(true);
        expect(everyPieceShows(arr)).toBe(true);
        expect(oneAnswer(arr, 9)).toBe(true);
        expect(pictureOfKey(boardKey(arr))).toBe(picture);
      }
    });
  }

  it('pictureOfKey round-trips boardKey for every picture and rejects other keys', () => {
    for (const picture of PICTURES)
      for (const arr of pictureArrangements(picture)) {
        expect(pictureOfKey(boardKey(arr))).toBe(picture);
      }
    expect(pictureOfKey('block11@3 block11@3 block11@3')).toBeUndefined();
  });

  it('the how-to board is the boat face-on at mark 3, in the boat pool', () => {
    const b = pictureDemoBoard();
    expect(b.picture).toBe('boat');
    expect(b.level).toBe(9);
    expect(b.solution.every((p) => p.mark === 3 && !p.turned)).toBe(true);
    expect(inPicturePool('boat', b.solution)).toBe(true);
    expect(demoBoard(9).solution).toEqual(b.solution);
    expect(accepted(b, b.solution)).toBe(true);
    expect(accepted(b, b.start)).toBe(false);
  });
});

describe('Shadow Play level 9: boards and hints', () => {
  it('never repeats the previous picture; every board is pooled, face-on at the start', () => {
    const seen = new Set<PictureName>();
    for (let seed = 1; seed <= 12; seed++) {
      const rng = new Rng(seed);
      let previous: string | undefined;
      for (let round = 0; round < 30; round++) {
        const b = boardFor(9, rng, previous);
        const picture = b.picture as PictureName;
        expect(PICTURES).toContain(picture);
        seen.add(picture);
        if (previous) expect(picture).not.toBe(pictureOfKey(previous));
        expect(b.level).toBe(9);
        expect(b.solution.map((p) => p.cutout)).toEqual(PICTURE_PIECES[picture].map((p) => p.cutout));
        expect(inPicturePool(picture, b.solution)).toBe(true);
        expect(isFaceOn(b.start)).toBe(true);
        b.start.forEach((p, i) => {
          expect(p.cutout).toBe(b.solution[i].cutout);
          expect(p.mark).not.toBe(b.solution[i].mark);
        });
        expect(accepted(b, b.start)).toBe(false);
        previous = boardKey(b.solution);
      }
    }
    expect([...seen].sort()).toEqual([...PICTURES].sort());
  });

  it('is the same board for the same seed', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const a = boardFor(9, new Rng(seed));
      const b = boardFor(9, new Rng(seed));
      expect(boardKey(a.solution)).toBe(boardKey(b.solution));
      expect(boardKey(a.start)).toBe(boardKey(b.start));
    }
  });

  it('the hint walk finishes within 6 steps with every line in VOICE', () => {
    const voice = VOICE as Record<string, unknown>;
    const walked = new Set<PictureName>();
    for (const picture of PICTURES) {
      const pool = pooled(picture);
      for (let i = 0; i < pool.length; i += 3) {
        const rng = new Rng(100 + i);
        const solution = pool[i];
        const b = boardFor(9, rng);
        // Walk both a dealt board and a pooled solution of this picture.
        const boards = [
          b,
          {
            level: 9,
            solution,
            picture,
            start: solution.map((p) => ({ ...p, turned: false, mark: p.mark === 2 ? 3 : 2 })),
          },
        ];
        for (const board of boards) {
          let arr = board.start;
          let steps = 0;
          for (let hint = hintFor(board, arr); hint; hint = hintFor(board, arr)) {
            expect(voice[hintLine(board, hint)], hintLine(board, hint)).toBeDefined();
            arr = follow(arr, hint);
            expect(++steps).toBeLessThanOrEqual(6);
          }
          expect(accepted(board, arr)).toBe(true);
          walked.add(board.picture as PictureName);
        }
      }
    }
    expect([...walked].sort()).toEqual([...PICTURES].sort());
  });
});
