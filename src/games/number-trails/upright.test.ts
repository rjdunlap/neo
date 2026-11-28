import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import {
  ARRANGEMENTS,
  askLayout,
  CARD_H,
  CARD_W,
  MAX_THINGS,
  spotsFor,
  tensMark,
  THING_HIT,
  thingSpots,
  writingBox,
} from './logic';

/**
 * Number Trails upright (docs/definitions/phone-portrait.md): the writing box, the finished 1 of a teen, the things she taps
 * and level 5's three number cards are inside the view, clear of Home, help and the guide, and apart, on the phone views and a
 * short one. Upright the writing box grows to the screen's width.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
/** Things are tap circles: their boxes may meet on a diagonal while the circles stay `THING_GAP` apart (logic.test.ts). */
const boxes = (problems: string[]) => problems.filter((p) => p !== 'thing overlaps thing');

describe.each(Object.entries(views))('Number Trails upright on %s', (_, v) => {
  it('lays the writing box and the finished 1 clear of the corners', () => {
    const b = writingBox(v);
    expect(b.size).toBeGreaterThanOrEqual(520);
    const mark = tensMark(v);
    expect(
      uprightProblems(v, [
        { what: 'writing box', x: b.x + b.size / 2, y: b.y + b.size / 2, w: b.size, h: b.size },
        {
          what: 'the finished 1',
          x: mark.x,
          y: (mark.top + mark.bottom) / 2,
          w: 24,
          h: mark.bottom - mark.top,
        },
      ]).filter((p) => !p.startsWith('the finished 1 is') && !p.includes('overlaps')),
    ).toEqual([]);
  });

  it('lays every group above three cards, all apart and clear of the corners', () => {
    const { things, cards } = askLayout(v);
    const cardTargets: Target[] = cards.map((c, i) => ({
      what: `card ${i}`,
      x: c.x,
      y: c.y,
      w: CARD_W,
      h: CARD_H,
    }));
    for (let count = 0; count <= 9; count++)
      for (const arrangement of ARRANGEMENTS) {
        const spots = spotsFor(arrangement, count, things)!;
        expect(spots).not.toBeNull();
        expect(
          boxes(uprightProblems(v, [...spots.map((s) => square('thing', s, THING_HIT * 2)), ...cardTargets])),
        ).toEqual([]);
      }
  });

  it('lays every pile of things to wake clear of the corners', () => {
    const room = { x: 150, y: 140, w: v.w - 190, h: v.h - 190 };
    for (let count = 1; count <= MAX_THINGS; count++)
      expect(
        boxes(
          uprightProblems(
            v,
            thingSpots(count, room)!.map((s) => square('thing', s, THING_HIT * 2)),
          ),
        ),
      ).toEqual([]);
  });
});
