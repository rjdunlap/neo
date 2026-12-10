import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import {
  benchLayout,
  benchLayout3,
  benchLayout5,
  benchLayoutScope,
  targets,
  targets3,
  targets5,
  targetsScope,
} from './layout';

const shortPhone = captionPlace(computeView(390, 625, NO_INSETS, true), true);
const sideways = captionPlace(computeView(625, 390, NO_INSETS), true);
const rail = captionPlace(computeView(1324, 768, NO_INSETS), true);
const tablet = captionPlace(computeView(1024, 768, NO_INSETS), true);
const views = { ...UPRIGHT_VIEWS, shortPhone: shortPhone.game, sideways: sideways.game, tablet: tablet.game };
const views3 = { ...views, rail: rail.game };

describe('Workshop Detective upright', () => {
  it.each(Object.entries(views))(
    'lays out %s: levers and Try it at least 100 units, the rest 64, apart, inside, clear of the shell and the caption bubble',
    (_, view) => {
      const layout = benchLayout(view);
      const boxes = targets(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );

  it('records the smallest target in CSS pixels at 390 x 844: a fits or ruled-out toggle, 45.7', () => {
    const boxes = targets(benchLayout(UPRIGHT_VIEWS.phone));
    expect(thumbPx(Math.min(...boxes.map(({ w, h }) => Math.min(w, h))))).toBe(45.7);
  });
});

describe('Workshop Detective level 2 upright', () => {
  it.each(Object.entries(views))(
    'lays out %s: three levers and Try it at least 100 units, eight records, three notes, clear of the chrome and caption',
    (_, view) => {
      const layout = benchLayout3(view);
      const boxes = targets3(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );
});

describe('Workshop Detective level 5 upright', () => {
  it.each(Object.entries(views3))(
    'lays out %s: levers and Try it at least 100 units, four notes and eight toggles at least 64, clear of the chrome and caption',
    (_, view) => {
      const layout = benchLayout5(view);
      const boxes = targets5(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );
});

describe('Workshop Detective level 3 upright', () => {
  it.each(Object.entries(views3))(
    'lays out %s: three-button row (Help, We cannot tell, Check) at least 64 units, clear of the chrome and caption',
    (_, view) => {
      const layout = benchLayout3(view, true);
      expect(layout.cannotTell).toBeDefined();
      const boxes = targets3(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );
});

describe('Workshop Detective level 5 upright', () => {
  it.each(Object.entries(views3))(
    'lays out %s: levers and Try it at least 100 units, four notes and eight toggles at least 64, clear of the chrome and caption',
    (_, view) => {
      const layout = benchLayout5(view);
      const boxes = targets5(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );
});

describe('Workshop Detective level 4 upright', () => {
  it.each(Object.entries(views3))(
    'lays out %s: shelf tabs, levers and Try it, four records, the finding card and three answers, clear of the chrome and caption',
    (_, view) => {
      const layout = benchLayoutScope(view);
      const boxes = targetsScope(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      if (view.upright) for (const t of layout.tabs) expect(t.w >= 100 && t.h >= 72).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );
});

describe('Workshop Detective level 5 upright', () => {
  it.each(Object.entries(views3))(
    'lays out %s: levers and Try it at least 100 units, four notes and eight toggles at least 64, clear of the chrome and caption',
    (_, view) => {
      const layout = benchLayout5(view);
      const boxes = targets5(layout);
      expect(uprightProblems(view, boxes, 64)).toEqual([]);
      for (const b of boxes) expect(Math.min(b.w, b.h), b.what).toBeGreaterThanOrEqual(b.min);
      for (const lever of layout.levers) expect(lever.w >= 100 && lever.h >= 140).toBe(true);
      expect(layout.lamp.h).toBeGreaterThanOrEqual(160);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        const { x, y, w } = caption.band;
        for (const b of boxes) expect(b.y + b.h / 2 <= y || b.x - b.w / 2 >= x + w, b.what).toBe(true);
      }
    },
  );
});
