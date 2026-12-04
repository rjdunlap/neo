import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { BOARDS, stackLayout, spansOf, SPARE, type Board, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const boards: [string, Board][] = Object.entries(BOARDS).flatMap(([lv, { boards: bs }]) =>
  bs.map((b) => [`level ${lv} ${b.rack}`, b] as [string, Board]),
);

function targets(l: NonNullable<ReturnType<typeof stackLayout>>): Target[] {
  return [
    t('go', l.go),
    t('back arrow', l.back),
    t('block button', l.make),
    ...l.tiles.map((b, i) => t(`tile ${i}`, b)),
  ];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Word Stack on %s', (name, v) => {
  it.each(boards)(
    '%s: every target fits, apart, clear of Home and the guide; the gap fits the scene',
    (_, b) => {
      const l = stackLayout(v, b);
      expect(l, name).not.toBeNull();
      expect(l!.upright).toBe(v.h > v.w);
      expect(uprightProblems(v, targets(l!))).toEqual([]);
      // The near cliff's two letters and the far cliff's run fit inside the scene, which is clear of Home and help.
      const sLeft = l!.scene.x - l!.scene.w / 2;
      expect(l!.x0 - 2 * l!.cell).toBeGreaterThanOrEqual(sLeft - 0.5);
      const widest = Math.max(...spansOf(b).map((sp) => sp.gap));
      expect(l!.x0 + (widest + SPARE + 1) * l!.cell).toBeLessThanOrEqual(l!.scene.x + l!.scene.w / 2 + 0.5);
      // One deck per span, top first, each with room for its frogs above it inside the scene.
      expect(l!.decks.length).toBe(spansOf(b).length);
      for (const [i, d] of l!.decks.entries()) {
        expect(d - l!.cell * 1.2).toBeGreaterThanOrEqual(l!.scene.y - l!.scene.h / 2);
        if (i > 0) expect(d - l!.cell * 1.3).toBeGreaterThan(l!.decks[i - 1] + l!.cell * 0.3);
      }
      expect(l!.scene.y + l!.scene.h / 2).toBeLessThan(l!.tray.y - l!.tray.h / 2);
      if (l!.upright) expect(l!.scene.y - l!.scene.h / 2).toBeGreaterThanOrEqual(210);
      else expect(sLeft).toBeGreaterThanOrEqual(115);
    },
  );
});

describe('Word Stack sizes on the phone', () => {
  it('tiles and buttons are comfortable to a thumb at 390 × 844, and letters on blocks stay readable', () => {
    for (const [, b] of boards) {
      const l = stackLayout(UPRIGHT_VIEWS.phone, b)!;
      for (const x of [...l.tiles, l.back, l.make, l.go])
        expect(thumbPx(Math.min(x.w, x.h))).toBeGreaterThanOrEqual(52);
      expect(thumbPx(l.cell)).toBeGreaterThanOrEqual(28);
    }
  });
});
