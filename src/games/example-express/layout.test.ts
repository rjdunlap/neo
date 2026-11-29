import { describe, it, expect } from 'vitest';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { overlaps, petCorner, landButtons } from '../../content/lands';
import { layout, type Box } from './layout';
it('keeps every active panel target full size, apart and clear of pet and shell in both safe orientations', () => {
  for (const view of [
    computeView(1024, 768),
    computeView(768, 1024),
    computeView(1024, 768, { top: 20, bottom: 20, left: 30, right: 30 }),
    computeView(768, 1024, { top: 24, bottom: 21, left: 0, right: 0 }),
  ]) {
    const l = layout(view);
    // Main L1 docks/L2 Examples use the same reserved area. Panels replace slots/shelf/tray.
    for (const boxes of [
      [...l.slots, ...l.docks, ...l.controls, l.replay],
      [...l.shelf, l.controls[2], l.replay],
      // Level 3: the lesson with Examples beside both docks, and the eight-parcel shelf over Back.
      [...l.slots, ...l.lesson, ...l.controls, l.replay],
      [...l.shelf8, l.controls[2], l.replay],
      [...l.tools, l.replay],
      [...l.docks, l.prev, l.next, l.controls[1], l.controls[2], l.replay],
      // Level 4: fixed lesson picker with staged training cards or trace docks/parcel.
      [...l.lessons4, l.controls[0], l.controls[1], l.controls[3], l.replay],
      [...l.cards4, ...l.lessons4, l.controls[0], l.controls[1], l.controls[3], l.replay],
      [...l.docks4, l.parcel4, ...l.lessons4, l.controls[1], l.replay],
      // Level 5: cards, slots, docks and controls; the parcels panel over Back; the tools panel.
      [...l.cards5, ...l.slots5, ...l.docks5, ...l.controls],
      [...l.shelf5, l.controls[2]],
    ]) {
      const rect = (b: Box) => ({ x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h });
      for (const [i, b] of boxes.entries()) {
        expect(b.w).toBeGreaterThanOrEqual(100);
        expect(b.h).toBeGreaterThanOrEqual(100);
        const r = rect(b);
        expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= view.w && r.y + r.h <= view.h).toBe(true);
        expect(overlaps(r, petCorner(view.h))).toBe(false);
        for (const corner of landButtons(view.w)) expect(overlaps(r, corner)).toBe(false);
        for (const other of boxes.slice(i + 1)) expect(overlaps(r, rect(other))).toBe(false);
      }
    }
  }
});

describe.each(Object.entries(UPRIGHT_VIEWS))('Example Express upright on %s', (_, view) => {
  it('every panel fits 768 wide, clear of Home and the guide, and hangs up from the bottom edge', () => {
    const l = layout(view);
    const panels: Record<string, Box[]> = {
      'levels 1 and 2 main': [...l.slots, ...l.docks, ...l.controls, l.replay],
      shelf: [...l.shelf, l.controls[2], l.replay],
      'level 3 lesson': [...l.slots, ...l.lesson, ...l.controls, l.replay],
      'level 3 shelf': [...l.shelf8, l.controls[2], l.replay],
      tray: [...l.tools, l.replay],
      'check strip': [...l.docks, l.prev, l.next, l.controls[1], l.controls[2], l.replay],
      'level 5 main': [...l.cards5, ...l.slots5, ...l.docks5, ...l.controls],
      'level 5 parcels': [...l.shelf5, l.controls[2]],
      'level 5 tools': [...l.tools],
      parcel: [l.parcel, l.parcel5],
      caption: [l.shelfCaption],
    };
    for (const [name, boxes] of Object.entries(panels)) {
      const targets: Target[] = boxes.map((b, i) => ({
        what: `${name} ${i}`,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
      }));
      // The caption and parcel are shown art, not taps: only their place is checked.
      const min = name === 'caption' || name === 'parcel' ? 40 : 100;
      expect(uprightProblems(view, targets, min)).toEqual([]);
    }
    const lowest = Math.max(...l.controls.map((b) => b.y + b.h / 2));
    expect(view.h - lowest).toBeLessThanOrEqual(45);
  });
});

const level4Views = {
  ...UPRIGHT_VIEWS,
  compact360: computeView(360, 640, NO_INSETS, true),
  compact360Captioned: captionPlace(computeView(360, 640, NO_INSETS, true), true).game,
};

describe.each(Object.entries(level4Views))('Example Express level 4 upright on %s', (_, view) => {
  it('fits level 4 targets, stage cards, trace docks and controls clear of guide, Home and caption', () => {
    const l = layout(view);
    const panels: Record<string, Box[]> = {
      'level 4 idle': [...l.cards4, ...l.lessons4, l.controls[0], l.controls[1], l.controls[3], l.replay],
      'level 4 trace': [...l.docks4, l.parcel4, ...l.lessons4, l.controls[1], l.replay],
    };
    // Level 5 is also school's top level, so it keeps 100 units on the 360 × 640 phone too.
    for (const [name, boxes] of Object.entries({
      'level 5 main': [...l.cards5, ...l.slots5, ...l.docks5, ...l.controls],
      'level 5 parcels': [...l.shelf5, l.controls[2]],
    }))
      expect(
        uprightProblems(
          view,
          boxes.map((b, i) => ({ what: `${name} ${i}`, ...b })),
          100,
        ),
      ).toEqual([]);
    for (const [name, boxes] of Object.entries(panels)) {
      const targets: Target[] = boxes.map((b, i) => ({
        what: `${name} ${i}`,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
      }));
      expect(uprightProblems(view, targets, 64)).toEqual([]);
    }
  });
});
