import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { STOPS } from '../sea-lift/logic';
import { thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { layout, type Box, type Layout } from './layout';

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

it('keeps the upright plan with Sea Lift’s pitch of 110 on the 390 × 844 phone', () => {
  const l = layout(UPRIGHT_VIEWS.phone, 2)!;
  expect(l.pitch).toBe(110);
  expect(l.landings.get(0)!.w).toBeGreaterThan(l.landings.get(0)!.h);
});

it('gives every landing, waiting rider and button a comfortable size at 390 × 844', () => {
  const l = layout(UPRIGHT_VIEWS.phone, 2)!;
  const all = [...l.landings.values(), ...[...l.slots.values()].flat(), ...l.buttons];
  const smallest = Math.min(...all.map((b) => Math.min(b.w, b.h)));
  expect(thumbPx(smallest)).toBe(44.7);
});
