import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { lakeLayout } from './lake-layout';
import { answersFor, cluesFor, forecastLayout, UPRIGHT_FLOOR, type Box } from './logic';

const views = { ...UPRIGHT_VIEWS, minimum: computeView(768, 1024, NO_INSETS, true) };
const box = (what: string, b: Box): Target => ({ what, ...b });

describe.each(Object.entries(views))('Forecast Detective upright on %s', (_, v) => {
  it.each([1, 2, 3, 4, 5])(
    'level %i: lays out, targets fit, apart, clear of Home and the guide, hung from the bottom',
    (level) => {
      const l = forecastLayout(v, level);
      expect(l).not.toBeNull();
      if (!l) return;
      expect(l.cards.length).toBe(answersFor(level).length);
      const t: Target[] = [
        box('rule', l.rule),
        ...cluesFor(level).map((k) => box(k, l.flaps[k])),
        ...l.cards.map((c, i) => box(`card ${i}`, c)),
        box('check', l.checkBtn),
      ];
      expect(uprightProblems(v, t)).toEqual([]);
      const lowest = Math.max(...t.map((b) => b.y + b.h / 2));
      expect(v.h - lowest).toBeLessThanOrEqual(UPRIGHT_FLOOR + 1);
      expect(l.scene.h).toBeGreaterThanOrEqual(160);
    },
  );
});

describe.each(Object.entries({ ...views, sideways: { w: 1024, h: 768 }, wide: { w: 1366, h: 768 } }))(
  'Lantern Lake on %s',
  (_, v) => {
    it('fits its six flaps, rule, eight cards and Check around the shell', () => {
      const l = lakeLayout(v);
      const targets = [
        box('rule', l.rule),
        ...Object.entries(l.flaps).map(([clue, b]) => box(clue, b)),
        ...l.cards.map((b, i) => box(`card ${i}`, b)),
        box('check', l.check),
      ];
      expect(targets).toHaveLength(16);
      expect(uprightProblems(v, targets)).toEqual([]);
      expect(l.scene.h).toBeGreaterThanOrEqual(200);
      if (v.w < v.h) expect(v.h - l.check.y - l.check.h / 2).toBe(UPRIGHT_FLOOR);
    });
  },
);

describe.each(Object.entries({ ...views, sideways: { w: 1024, h: 768 }, wide: { w: 1366, h: 768 } }))(
  'Lantern Lake level 7 on %s',
  (_, v) => {
    it('fits its eight flaps, rule, twelve cards and Check around the shell, every target at least 90', () => {
      const l = lakeLayout(v, 3);
      const targets = [
        box('rule', l.rule),
        ...Object.entries(l.flaps).map(([clue, b]) => box(clue, b)),
        ...l.cards.map((b, i) => box(`card ${i}`, b)),
        box('check', l.check),
      ];
      expect(Object.keys(l.flaps)).toHaveLength(8);
      expect(l.cards).toHaveLength(12);
      expect(targets).toHaveLength(22);
      for (const t of targets) expect(Math.min(t.w, t.h)).toBeGreaterThanOrEqual(90);
      // Grown-up only, so the 64-unit grown-up floor applies; every target is 90 or more anyway.
      expect(uprightProblems(v, targets, 64)).toEqual([]);
      expect(l.scene.h).toBeGreaterThanOrEqual(180);
      if (v.w < v.h) expect(v.h - l.check.y - l.check.h / 2).toBe(UPRIGHT_FLOOR);
    });
  },
);

describe.each(Object.entries({ ...views, sideways: { w: 1024, h: 768 }, wide: { w: 1366, h: 768 } }))(
  'Lantern Lake level 8 on %s',
  (_, v) => {
    it('fits its seven flaps, rule, eight cards and Check around the shell, every target at least 90', () => {
      const l = lakeLayout(v, 2, true);
      const targets = [
        box('rule', l.rule),
        ...Object.entries(l.flaps).map(([clue, b]) => box(clue, b)),
        ...l.cards.map((b, i) => box(`card ${i}`, b)),
        box('check', l.check),
      ];
      expect(Object.keys(l.flaps).sort()).toEqual(
        ['farEast', 'farWest', 'nearEast', 'nearWest', 'temp', 'turn', 'wind'].sort(),
      );
      expect(targets).toHaveLength(17);
      for (const t of targets) expect(Math.min(t.w, t.h)).toBeGreaterThanOrEqual(90);
      expect(uprightProblems(v, targets, 64)).toEqual([]);
      expect(l.scene.h).toBeGreaterThanOrEqual(200);
      if (v.w < v.h) {
        expect(v.h - l.check.y - l.check.h / 2).toBe(UPRIGHT_FLOOR);
        // The two vanes sit side by side in the second row, tonight's first.
        expect(l.flaps.turn.y).toBe(l.flaps.wind.y);
        expect(l.flaps.turn.x).toBeGreaterThan(l.flaps.wind.x);
      }
      // Level 6's board is unchanged by the turning variant.
      const six = lakeLayout(v);
      expect(l.cards).toEqual(six.cards);
      expect(l.check).toEqual(six.check);
    });
  },
);

describe.each(
  Object.entries({
    ...views,
    sideways: { w: 1024, h: 768 },
    wide: { w: 1366, h: 768 },
    phoneSide: { w: 1662, h: 768 },
  }),
)('Lantern Lake level 9 on %s', (_, v) => {
  it('fits its ten flaps, rule, twelve cards and Check around the shell, every target at least 90', () => {
    const l = lakeLayout(v, 3, true);
    const targets = [
      box('rule', l.rule),
      ...Object.entries(l.flaps).map(([clue, b]) => box(clue, b)),
      ...l.cards.map((b, i) => box(`card ${i}`, b)),
      box('check', l.check),
    ];
    expect(Object.keys(l.flaps)).toHaveLength(10);
    expect(l.cards).toHaveLength(12);
    expect(targets).toHaveLength(24);
    for (const t of targets) expect(Math.min(t.w, t.h)).toBeGreaterThanOrEqual(90);
    expect(uprightProblems(v, targets, 64)).toEqual([]);
    // The second row: the three vanes in night order, then the rule card and the thermometer.
    const second = [l.flaps.wind, l.flaps.turn, l.flaps.third, l.rule, l.flaps.temp];
    for (const b of second) expect(b.y).toBe(l.flaps.wind.y);
    for (let i = 1; i < second.length; i++) expect(second[i].x).toBeGreaterThan(second[i - 1].x);
    expect(l.flaps.wind.y).toBeGreaterThan(l.flaps.outerWest.y);
    if (v.w < v.h) {
      expect(v.h - l.check.y - l.check.h / 2).toBe(UPRIGHT_FLOOR);
      expect(l.scene.h).toBeGreaterThanOrEqual(180);
    } else {
      expect(l.scene.h).toBeGreaterThanOrEqual(168);
    }
    expect(l.scene.y - l.scene.h / 2).toBeGreaterThan(l.flaps.wind.y + l.flaps.wind.h / 2);
    // Level 7's cards and Check are unchanged by the turning variant.
    const seven = lakeLayout(v, 3);
    expect(l.cards).toEqual(seven.cards);
    expect(l.check).toEqual(seven.check);
  });
});
