import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { PLACES, VERDICTS, sampleLayout, type Box } from './logic';

const views = { ...UPRIGHT_VIEWS, minimum: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  standard: computeView(1024, 768, NO_INSETS),
  wide: computeView(1366, 768, NO_INSETS),
  phone: computeView(844, 390, NO_INSETS),
};
const box = (what: string, b: Box): Target => ({ what, ...b });

describe.each([
  ...Object.entries(views).map(([k, v]) => [`upright ${k}`, v] as const),
  ...Object.entries(sideways).map(([k, v]) => [`sideways ${k}`, v] as const),
])('Sample Safari on %s', (_, v) => {
  it.each([true, false])('sunny on the left %s: the look and stamp step, and the fix step, fit', (left) => {
    const l = sampleLayout(v, left);
    expect(l).not.toBeNull();
    if (!l) return;
    const common = [box('claim', l.claim), ...l.cards.map((c, i) => box(`card ${i}`, c))];
    const step = [
      ...PLACES.map((p) => box(`${p} window`, l.windows[p])),
      ...VERDICTS.map((s) => box(`${s} stamp`, l.stamps[s])),
    ];
    // Sideways the stamps sit in the claim's column and the windows under the grid; upright, rows under the grid.
    expect(uprightProblems(v, [...common, ...step])).toEqual([]);
    expect(uprightProblems(v, [...common, ...l.chips.map((c, i) => box(`chip ${i}`, c))])).toEqual([]);
  });
});
