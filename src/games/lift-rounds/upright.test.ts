import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { STOPS } from '../sea-lift/logic';
import { thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { layout, seatBox, sharedLandingButton, type Box, type Layout } from './layout';

const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(390, 625, NO_INSETS, true),
  sideways: captionPlace(computeView(844, 390), true).game,
  tablet: computeView(1024, 768),
};
const targets = (boxes: Box[], what: string) => boxes.map((b, i) => ({ what: `${what}${i}`, ...b }));
const landings = (l: Layout) => targets([...l.landings.values()], 'landing ');
const buttons = (l: Layout) => targets(l.buttons, 'button ');

describe.each(Object.entries(views))('Lift Rounds on %s', (_, view) => {
  it.each([2, 3])('fits eleven landings, three riders a landing and a %i-seat car', (seats) => {
    const l = layout(view, seats)!;
    expect(l).not.toBeNull();
    // Landings and buttons apart, the bar and note apart from them all.
    expect(
      uprightProblems(view, [...landings(l), ...buttons(l), ...targets([l.bar, l.note], 'panel ')], 64),
    ).toEqual([]);
    // At the lift's landing each waiting rider is its own target: three on any landing still fit.
    for (const stop of STOPS) {
      const others = landings(l).filter((t) => t.what !== `landing ${STOPS.indexOf(stop)}`);
      expect(
        uprightProblems(view, [...targets(l.slots.get(stop)!, `rider ${stop} `), ...others], 64),
      ).toEqual([]);
    }
    // The car fits between the landings on both sides of the shaft.
    const nearest = Math.min(...[...l.landings.values()].map((b) => Math.abs(b.x - l.shaftX) - b.w / 2));
    expect(nearest).toBeGreaterThanOrEqual(l.car.w / 2);
    const caption = captionPlace(view, true);
    if (view.upright && caption.mode === 'bubble') {
      const bottom = Math.max(...[...landings(l), ...buttons(l)].map((b) => b.y + b.h / 2));
      expect(bottom).toBeLessThanOrEqual(caption.band!.y);
    }
  });
});

describe.each(Object.entries(views))('Lift Rounds level 5 on %s', (_, view) => {
  it('makes each seat of the two-seat car a target that fits between the landings at every stop', () => {
    const l = layout(view, 2, true)!;
    expect(l).not.toBeNull();
    expect(l.car.w).toBe(168);
    for (const stop of STOPS) {
      const seats = [0, 1].map((i) => seatBox(l, stop, i));
      for (const b of seats) {
        expect(Math.abs(b.x - l.shaftX) + b.w / 2).toBeLessThanOrEqual(l.car.w / 2);
        expect(b.y + b.h / 2).toBeLessThanOrEqual(l.stopY(stop) + l.landings.get(stop)!.h / 2);
      }
      expect(
        uprightProblems(view, [...targets(seats, `seat ${stop} `), ...landings(l), ...buttons(l)], 64),
      ).toEqual([]);
    }
    const nearest = Math.min(...[...l.landings.values()].map((b) => Math.abs(b.x - l.shaftX) - b.w / 2));
    expect(nearest).toBeGreaterThanOrEqual(l.car.w / 2);
    // The wider car narrows the landings: three waiting riders still fit on each, at 64 units.
    for (const stop of STOPS) {
      const others = landings(l).filter((t) => t.what !== `landing ${STOPS.indexOf(stop)}`);
      expect(
        uprightProblems(view, [...targets(l.slots.get(stop)!, `rider ${stop} `), ...others], 64),
      ).toEqual([]);
    }
  });
});

it('keeps the upright plan with Sea Lift’s pitch of 110 on the 390 × 844 phone', () => {
  const l = layout(UPRIGHT_VIEWS.phone, 2)!;
  expect(l.pitch).toBe(110);
  expect(l.landings.get(0)!.w).toBeGreaterThan(l.landings.get(0)!.h);
});

it.each([2, 3])('keeps comfortable targets at 390 × 844 with %i seats', (seats) => {
  const l = layout(UPRIGHT_VIEWS.phone, seats)!;
  const all = [...l.landings.values(), ...[...l.slots.values()].flat(), ...l.buttons];
  const smallest = Math.min(...all.map((b) => Math.min(b.w, b.h)));
  expect(thumbPx(smallest)).toBe(44.7);
});

it('keeps comfortable targets at 390 × 844 at level 5, the car seats included', () => {
  const l = layout(UPRIGHT_VIEWS.phone, 2, true)!;
  const seats = [0, 1].map((i) => seatBox(l, 0, i));
  const all = [...l.landings.values(), ...[...l.slots.values()].flat(), ...l.buttons, ...seats];
  const smallest = Math.min(...all.map((b) => Math.min(b.w, b.h)));
  expect(thumbPx(smallest)).toBe(35.5);
});

describe.each(Object.entries(views))('Lift Rounds level 6 on %s', (_, view) => {
  it('fits both shafts, lift buttons, and three waiting-rider spots per landing', () => {
    const l = layout(view, 2, false, true)!;
    expect(l).not.toBeNull();
    expect(l.car.w).toBe(124);
    const controls = [...buttons(l), ...targets([...l.liftButtons!], 'lift '), ...targets([l.bar], 'meter ')];
    expect(uprightProblems(view, [...landings(l), ...controls], 64)).toEqual([]);
    const half = l.car.w / 2;
    expect(l.shaftX - half).toBeGreaterThanOrEqual(0);
    expect(l.rightShaftX! + half).toBeLessThanOrEqual(view.w);
    for (const stop of STOPS) {
      const landing = l.landings.get(stop)!;
      expect(landing.x - landing.w / 2).toBeGreaterThan(l.shaftX + half);
      expect(landing.x + landing.w / 2).toBeLessThan(l.rightShaftX! - half);
      const otherLandings = landings(l).filter((t) => t.what !== `landing ${STOPS.indexOf(stop)}`);
      const riders = targets(l.slots.get(stop)!, `rider ${stop} `);
      for (const lift of ['left', 'right'] as const) {
        const ride = { what: 'shared landing ride', ...sharedLandingButton(l, lift, stop) };
        expect(uprightProblems(view, [...riders, ...otherLandings, ...controls, ride], 64)).toEqual([]);
      }
    }
  });
});

it('keeps the three waiting-rider targets 36.9 CSS pixels wide on the 390 × 844 upright phone', () => {
  const l = layout(UPRIGHT_VIEWS.phone, 2, false, true)!;
  expect(thumbPx(l.slots.get(1)![0].w)).toBe(36.9);
});
