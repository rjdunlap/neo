import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  firstShowOrigin,
  FIRST_CENTER,
  BRIDGE_Y,
  leafHome,
  plankHome,
  riverBanks,
  sockHome,
} from './first-layout';
import { friendsFor, leavesFor, planFor } from './logic';
import { secondPlaces } from './second-logic';
import { CRANK_RING, CUP_HIT, JUG_HIT, MEADOW, thirdPlaces, TRAY_HIT } from './third-logic';

/**
 * Quick Tricks held upright (chunk 31, docs/definitions/phone-portrait.md): the second show (levels 4–6) and the third
 * (level 9), on the upright phone views and a short one, with each act's targets as the scene shows them together. The
 * places come from `secondPlaces`, `thirdPlaces` and the first show's shared board. Round buttons are 100 across.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const B = 100;
const rect = (
  what: string,
  p: { x: number; y: number },
  h: { dx: number; dy: number; w: number; h: number },
): Target => ({
  what,
  x: p.x + h.dx + h.w / 2,
  y: p.y + h.dy + h.h / 2,
  w: h.w,
  h: h.h,
});

describe.each(Object.entries(views))('Quick Tricks upright on %s', (_, v) => {
  it.each([3, 4])('second show with %i friends: each act fits and is clear', (friends) => {
    const P = secondPlaces(v.w, v.h, friends);
    // Act one: the parcel to its slot, Turn; act two: the bowl to a seat (the nearest within 76 takes it); act
    // three: berries, Undo and Submit.
    expect(
      uprightProblems(v, [
        square('parcel', P.parcel, 190),
        square('slot', P.target, 190),
        square('turn', P.turn, B),
      ]),
    ).toEqual([]);
    const seatPitch = friends > 1 ? P.seats[1].x - P.seats[0].x : 124;
    expect(
      uprightProblems(v, [
        ...P.seats.map((s, i) => ({
          what: `seat ${i + 1}`,
          ...s,
          w: Math.min(152, seatPitch - 1e-3),
          h: 152,
        })),
        square('bowl', P.bowl, 130),
      ]),
    ).toEqual([]);
    expect(seatPitch).toBeGreaterThanOrEqual(100);
    expect(
      uprightProblems(v, [
        square('berry', P.berry, B),
        square('undo', P.undo, B),
        square('submit', P.submit, B),
      ]),
    ).toEqual([]);
    expect(uprightProblems(v, [square('next', P.next, B)])).toEqual([]);
  });

  it('third show: each act fits and is clear', () => {
    const P = thirdPlaces(v.w, v.h);
    expect(uprightProblems(v, [square('crank ring', P.handle, 2 * CRANK_RING)])).toEqual([]);
    expect(
      uprightProblems(v, [
        rect('jug', P.jug, JUG_HIT),
        rect('cup', P.cup, CUP_HIT),
        rect('tray', P.tray, TRAY_HIT),
      ]),
    ).toEqual([]);
    // Act three: a loop is drawn round fireflies in the meadow, over the jar.
    const meadow = {
      what: 'meadow',
      x: P.meadow.x + MEADOW.w / 2,
      y: P.meadow.y + MEADOW.h / 2,
      w: MEADOW.w,
      h: MEADOW.h,
    };
    expect(uprightProblems(v, [meadow, square('jar', P.jar, 120), square('next', P.next, B)])).toEqual([]);
  });
});

describe.each(Object.entries(views))('Quick Tricks first show upright on %s', (_, v) => {
  const origin = firstShowOrigin(v);
  const at = (what: string, { x, y }: { x: number; y: number }, w: number, h = w): Target => ({
    what,
    x: x + origin.x,
    y: y + origin.y,
    w,
    h,
  });

  it.each([1, 2, 3, 7, 8])('level %i leaves and shelter fit the board', (level) => {
    const plan = planFor(level);
    const leaves = leavesFor(plan).map((leaf, i) => {
      const home = leafHome(i);
      return at('leaf', { x: home.x, y: home.y - 5 }, leaf.width, 110);
    });
    const shelters = friendsFor(plan).map((dx) => at('shelter', { x: FIRST_CENTER + dx, y: 340 }, 120, 110));
    expect(uprightProblems(v, [...leaves, ...shelters])).toEqual([]);
  });

  it.each([2, 3, 4, 5])('all %i socks have separate homes', (count) => {
    const socks = Array.from({ length: count }, (_, i) => {
      const home = sockHome(i, count);
      return at('sock', { x: home.x + 10, y: home.y }, 140, 160);
    });
    expect(uprightProblems(v, socks)).toEqual([]);
  });

  it('the stretch handle and both gaps are reachable; planks fit beneath the river', () => {
    const caption = captionPlace(v, true);
    if (caption.mode === 'bubble') expect(plankHome(2).y + origin.y + 55).toBeLessThan(caption.band!.y);
    const [left, right] = riverBanks(false);
    expect(
      uprightProblems(v, [
        at('handle', { x: left + 80, y: BRIDGE_Y }, 110),
        at('far bank', { x: right + 45, y: BRIDGE_Y }, 100),
      ]),
    ).toEqual([]);
    const [start] = riverBanks(true);
    expect(
      uprightProblems(v, [
        at('near gap', { x: start + 80, y: BRIDGE_Y }, 160, 100),
        at('far gap', { x: start + 390, y: BRIDGE_Y }, 260, 100),
        ...[0, 1, 2].map((i) => at('plank', plankHome(i), 370, 110)),
      ]),
    ).toEqual([]);
  });
});
