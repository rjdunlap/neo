import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { BOARDS, hopLayout, planRound, type Box, type Section } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const parts: [string, Section][] = Object.keys(BOARDS).flatMap((k) =>
  [0.1, 0.9].flatMap((r) =>
    planRound(Number(k), () => r).sections.map(
      (s, i) => [`level ${k} ${s.spots[0].word} part ${i + 1}`, s] as [string, Section],
    ),
  ),
);

function targets(l: NonNullable<ReturnType<typeof hopLayout>>): Target[] {
  return [t('jump', l.jump), t('back arrow', l.back), ...l.spots.map((b, i) => t(`platform ${i}`, b))];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Word Hop on %s', (name, v) => {
  it.each(parts)('%s: every target fits, apart, clear of Home and the guide', (_, s) => {
    const l = hopLayout(v, s);
    expect(l, name).not.toBeNull();
    expect(l!.upright).toBe(v.h > v.w);
    expect(uprightProblems(v, targets(l!))).toEqual([]);
  });
});

describe('Word Hop sizes on the phone', () => {
  it('platforms and buttons are comfortable to a thumb at 390 × 844', () => {
    for (const [, s] of parts) {
      const l = hopLayout(UPRIGHT_VIEWS.phone, s)!;
      for (const b of [...l.spots, l.back, l.jump]) {
        expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
      }
    }
  });
});
